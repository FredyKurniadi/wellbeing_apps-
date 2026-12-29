import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import type { PlannerState } from '@modules/planner/types';
import {
  collectDuePlannerReminders,
  DEFAULT_NOTIFICATION_PREFS,
  type NotificationPrefs
} from './localNotificationService';

describe('localNotificationService', () => {
  const samplePlannerState: PlannerState = {
    categories: [],
    schedules: [
      {
        id: 'sch_1',
        title: 'Belajar Kalkulus',
        categoryId: 'pkat_1',
        date: '2026-12-30',
        startTime: '10:00',
        endTime: '10:30',
        note: 'Bab Limit',
        status: 'scheduled',
        createdAt: '2026-12-30T00:00:00Z',
        updatedAt: '2026-12-30T00:00:00Z'
      }
    ],
    todos: [
      {
        id: 'td_1',
        title: 'Kerjakan Latihan',
        categoryId: 'pkat_1',
        note: '',
        priority: 'high',
        duration: '30m',
        subTasks: [],
        status: 'active',
        createdAt: '2026-12-30T00:00:00Z',
        updatedAt: '2026-12-30T00:00:00Z'
      }
    ],
    principlePrefs: []
  };

  it('memicu notifikasi jadwal dalam jendela leadMinutes dan tidak duplikat pada panggilan ulang', () => {
    const storage = new MemoryStorageAdapter();
    const prefs: NotificationPrefs = {
      ...DEFAULT_NOTIFICATION_PREFS,
      enabled: true,
      leadMinutes: 10,
      todoDailyReminder: true,
      todoReminderHour: 9
    };

    const now = new Date('2026-12-30T09:52:00');
    const first = collectDuePlannerReminders(samplePlannerState, prefs, now, storage);
    expect(first).toHaveLength(2);
    expect(first[0].title).toContain('Belajar Kalkulus');
    expect(first[0].body).toContain('8 menit lagi');
    expect(first[1].title).toContain('Pengingat Todo');

    const second = collectDuePlannerReminders(samplePlannerState, prefs, now, storage);
    expect(second).toHaveLength(0);
  });

  it('tidak memicu notifikasi jika enabled=false atau jadwal belum masuk jendela waktu', () => {
    const storage = new MemoryStorageAdapter();
    const disabled = collectDuePlannerReminders(
      samplePlannerState,
      DEFAULT_NOTIFICATION_PREFS,
      new Date('2026-12-30T09:55:00'),
      storage
    );
    expect(disabled).toHaveLength(0);

    const tooEarly = collectDuePlannerReminders(
      samplePlannerState,
      { ...DEFAULT_NOTIFICATION_PREFS, enabled: true, leadMinutes: 10, todoDailyReminder: false },
      new Date('2026-12-30T08:00:00'),
      storage
    );
    expect(tooEarly).toHaveLength(0);
  });
});
