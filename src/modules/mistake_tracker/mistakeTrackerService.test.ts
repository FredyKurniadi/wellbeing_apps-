import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  addMistakeDefinition,
  computeMistakeStats,
  incrementMistakeCount,
  isEveningReminderDue,
  loadMistakeTrackerState,
  markEveningReviewDone,
  syncMistakeReminderToPlanner,
  updateReminderSettings
} from './mistakeTrackerService';
import { loadPlannerState } from '@modules/planner/plannerService';

describe('mistakeTrackerService', () => {
  const morning = new Date(2026, 11, 28, 9, 0, 0);
  const night = new Date(2026, 11, 28, 21, 30, 0);

  it('memuat pilihan default dan menambah pilihan baru', () => {
    const storage = new MemoryStorageAdapter();
    let state = loadMistakeTrackerState(storage);
    expect(state.definitions.length).toBeGreaterThanOrEqual(5);

    const added = addMistakeDefinition(
      state,
      { title: 'Menunda Doa Pagi', category: 'Rohani' },
      morning
    );
    expect(added.ok).toBe(true);
    state = added.state;
    expect(state.definitions[0].title).toBe('Menunda Doa Pagi');
  });

  it('menghitung pengulangan harian (+1 / -1) dan statistik rekap', () => {
    const storage = new MemoryStorageAdapter();
    let state = loadMistakeTrackerState(storage);
    const targetId = state.definitions[0].id;

    state = incrementMistakeCount(state, targetId, 1, '2026-12-28', 'Pagi', morning);
    state = incrementMistakeCount(state, targetId, 1, '2026-12-28', undefined, night);
    state = incrementMistakeCount(state, targetId, 1, '2026-12-25', undefined, morning);

    const stats = computeMistakeStats(state, night);
    const row = stats.find((r) => r.definition.id === targetId)!;
    expect(row.todayCount).toBe(2);
    expect(row.weekCount).toBe(3);
    expect(row.totalCount).toBe(3);

    // Kurangi 1
    state = incrementMistakeCount(state, targetId, -1, '2026-12-28', undefined, night);
    const stats2 = computeMistakeStats(state, night);
    expect(stats2.find((r) => r.definition.id === targetId)?.todayCount).toBe(1);
  });

  it('mendukung pengingat malam custom dan sinkronisasi ke Planner', () => {
    const storage = new MemoryStorageAdapter();
    let state = loadMistakeTrackerState(storage);
    state = updateReminderSettings(state, { enabled: true, reminderTime: '21:00' });

    expect(isEveningReminderDue(state, morning)).toBe(false);
    expect(isEveningReminderDue(state, night)).toBe(true);

    state = markEveningReviewDone(state, '2026-12-28');
    expect(isEveningReminderDue(state, night)).toBe(false);

    const syncRes = syncMistakeReminderToPlanner(state, storage, morning);
    expect(syncRes.ok).toBe(true);
    const planner = loadPlannerState(storage);
    expect(planner.schedules.length).toBeGreaterThan(0);
  });
});
