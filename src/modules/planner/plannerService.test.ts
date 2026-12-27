import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import {
  addTodoItem,
  createScheduleItems,
  DEFAULT_PLANNER_CATEGORIES,
  deletePlannerCategory,
  demoteScheduleToTodo,
  getOrderedPrinciples,
  isScheduleOverdue,
  movePrincipleOrder,
  promoteTodoToSchedule,
  querySchedules,
  queryTodos,
  rescheduleItem,
  resetPrinciplePrefs,
  setScheduleStatus,
  setTodoStatus,
  syncMandatoryProfileSchedules,
  togglePrincipleEnabled
} from './plannerService';
import { DEFAULT_SCHEDULE_PREFERENCES } from '@shared/profile/profileService';
import type { PlannerState } from './types';

describe('plannerService', () => {
  const now = new Date(2026, 11, 17, 14, 0, 0); // 17 Des 2026 14:00
  const emptyState: PlannerState = {
    categories: [...DEFAULT_PLANNER_CATEGORIES],
    schedules: [],
    todos: []
  };

  it('men-generate jadwal berulang harian/mingguan dengan tanggal mulai & akhir spesifik', () => {
    const res = createScheduleItems(
      emptyState,
      {
        title: 'Olahraga Pagi',
        categoryId: 'pcat_health',
        startDate: '2026-12-17',
        endDate: '2026-12-19',
        startTime: '06:00',
        endTime: '07:00',
        recurrence: 'daily'
      },
      now
    );

    expect(res.ok).toBe(true);
    expect(res.created).toHaveLength(3);
    expect(res.created.map((c) => c.date)).toEqual([
      '2026-12-17',
      '2026-12-18',
      '2026-12-19'
    ]);
  });

  it('mendeteksi bentrok waktu dan mendeteksi jadwal lewat waktu (overdue)', () => {
    const first = createScheduleItems(
      emptyState,
      {
        title: 'Meeting Tim',
        categoryId: 'pcat_work',
        startDate: '2026-12-17',
        startTime: '09:00',
        endTime: '10:30',
        recurrence: 'once'
      },
      now
    );

    // Jam 09:00-10:30 sudah lewat karena `now` adalah 14:00
    expect(isScheduleOverdue(first.created[0], now)).toBe(true);

    // Jadwal baru 10:00-11:00 bertabrakan dengan 09:00-10:30
    const second = createScheduleItems(
      first.state,
      {
        title: 'Review Dokumen',
        categoryId: 'pcat_work',
        startDate: '2026-12-17',
        startTime: '10:00',
        endTime: '11:00',
        recurrence: 'once'
      },
      now
    );
    expect(second.ok).toBe(true);
    expect(second.overlaps).toHaveLength(1);
  });

  it('memisahkan kegiatan selanjutnya vs selesai/batal dan mendukung filter custom tanggal', () => {
    let state = emptyState;
    const s1 = createScheduleItems(
      state,
      {
        title: 'Agenda 17 Des',
        categoryId: 'pcat_work',
        startDate: '2026-12-17',
        startTime: '16:00',
        endTime: '17:00',
        recurrence: 'once'
      },
      now
    );
    state = s1.state;

    const s2 = createScheduleItems(
      state,
      {
        title: 'Agenda 25 Des',
        categoryId: 'pcat_personal',
        startDate: '2026-12-25',
        startTime: '10:00',
        endTime: '11:00',
        recurrence: 'once'
      },
      now
    );
    state = setScheduleStatus(s2.state, s2.created[0].id, 'completed', now);

    const customRes = querySchedules(state, {
      preset: 'custom',
      customStartDate: '2026-12-17',
      customEndDate: '2026-12-26',
      now
    });
    expect(customRes.upcoming).toHaveLength(1);
    expect(customRes.history).toHaveLength(1);

    // Reschedule & Cancel
    const resched = rescheduleItem(
      state,
      s1.created[0].id,
      { date: '2026-12-18', startTime: '08:00', endTime: '09:00' },
      now
    );
    expect(resched.ok).toBe(true);
    expect(resched.state.schedules.find((s) => s.id === s1.created[0].id)?.date).toBe(
      '2026-12-18'
    );
  });

  it('mendukung todo tidak terjadwalkan, promote ke jadwal, demote kembali ke todo, dan proteksi kategori', () => {
    const added = addTodoItem(
      emptyState,
      {
        title: 'Rapikan meja kerja',
        categoryId: 'pcat_personal',
        priority: 'high',
        duration: '<15m',
        subTaskTitles: ['Buang kertas lama', 'Lap meja']
      },
      now
    );
    expect(added.ok).toBe(true);
    expect(added.todo?.subTasks).toHaveLength(2);

    // Kategori terpakai tidak bisa dihapus
    const blockedCat = deletePlannerCategory(added.state, 'pcat_personal');
    expect(blockedCat.ok).toBe(false);
    expect(blockedCat.error).toBe(CATEGORY_NOT_EMPTY_ERROR);

    // Promote Todo -> Jadwal
    const promoted = promoteTodoToSchedule(
      added.state,
      added.todo!.id,
      { date: '2026-12-18', startTime: '15:00', endTime: '15:30' },
      now
    );
    expect(promoted.ok).toBe(true);
    expect(promoted.state.todos).toHaveLength(0);
    expect(promoted.state.schedules).toHaveLength(1);

    // Demote Jadwal -> Todo
    const demoted = demoteScheduleToTodo(
      promoted.state,
      promoted.created[0].id,
      now
    );
    expect(demoted.ok).toBe(true);
    expect(demoted.state.schedules).toHaveLength(0);
    expect(demoted.state.todos).toHaveLength(1);

    // Cancel Todo memindahkannya ke history
    const cancelled = setTodoStatus(
      demoted.state,
      demoted.state.todos[0].id,
      'cancelled',
      now
    );
    const todoLists = queryTodos(cancelled, {});
    expect(todoLists.active).toHaveLength(0);
    expect(todoLists.history).toHaveLength(1);
  });

  it('menggeser jadwal wajib harian (+1 jam) dan bulanan (+1 hari) saat lewat waktu', () => {
    const morning = new Date('2026-12-17T08:00:00');
    let state = syncMandatoryProfileSchedules(
      emptyState,
      [
        { ...DEFAULT_SCHEDULE_PREFERENCES[0], preferredTime: '09:00', durationMinutes: 20 },
        { ...DEFAULT_SCHEDULE_PREFERENCES[1], dayOfMonth: 17, preferredTime: '07:00', durationMinutes: 30 }
      ],
      morning
    );
    expect(state.schedules).toHaveLength(2);

    // Simulasikan waktu lewat (10:15) -> harian geser ke jam berikutnya (11:xx), bulanan geser ke besok (18 Des)
    const later = new Date('2026-12-17T10:15:00');
    state = syncMandatoryProfileSchedules(state, DEFAULT_SCHEDULE_PREFERENCES, later);
    const daily = state.schedules.find((s) => s.mandatoryType === 'daily_checkin');
    const monthly = state.schedules.find((s) => s.mandatoryType === 'monthly_checkin');

    expect(daily?.startTime).toBe('11:00');
    expect(monthly?.date).toBe('2026-12-18');
  });

  it('mendukung pengurutan prioritas, sembunyikan, dan reset 10 prinsip manajemen waktu/todo', () => {
    let state = emptyState;
    const initial = getOrderedPrinciples(state);
    expect(initial).toHaveLength(10);
    expect(initial[0].id).toBe('pr_capture');

    // Naikkan prinsip ke-4 (pr_consequence) satu tingkat -> indeks 2
    state = movePrincipleOrder(state, 'pr_consequence', 'up');
    expect(getOrderedPrinciples(state)[2].id).toBe('pr_consequence');

    // Sembunyikan pr_one_system
    state = togglePrincipleEnabled(state, 'pr_one_system');
    expect(getOrderedPrinciples(state).find((p) => p.id === 'pr_one_system')?.enabled).toBe(false);

    // Reset ke default
    state = resetPrinciplePrefs(state);
    expect(getOrderedPrinciples(state)[0].id).toBe('pr_capture');
    expect(getOrderedPrinciples(state).every((p) => p.enabled)).toBe(true);
  });
});
