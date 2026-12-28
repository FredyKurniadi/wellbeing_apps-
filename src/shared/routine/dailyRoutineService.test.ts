import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import { loadPlannerState } from '@modules/planner/plannerService';
import {
  BIBLE_ROUTINE_STEPS,
  createDefaultDailyRoutineState,
  EVENING_ROUTINE_STEPS,
  isRoutinePeriodComplete,
  MORNING_ROUTINE_STEPS,
  syncDailyRoutinesToPlanner,
  toggleRoutineStepDone,
  updateDailyRoutineSettings
} from './dailyRoutineService';

describe('dailyRoutineService', () => {
  it('menyinkronkan Todo Pagi, Todo Malam, dan Baca Alkitab ke jadwal planner', () => {
    const storage = new MemoryStorageAdapter();
    const now = new Date(2026, 11, 28, 8, 0, 0);
    const state = createDefaultDailyRoutineState();

    syncDailyRoutinesToPlanner(state, storage, now);
    const planner = loadPlannerState(storage);

    const prefIds = planner.schedules.map((s) => s.mandatoryPrefId);
    expect(prefIds).toContain('routine_morning');
    expect(prefIds).toContain('routine_evening');
    expect(prefIds).toContain('routine_bible');
  });

  it('otomatis menandai jadwal planner selesai saat semua langkah Todo Pagi dicentang', () => {
    const storage = new MemoryStorageAdapter();
    const now = new Date(2026, 11, 28, 8, 0, 0);
    let state = createDefaultDailyRoutineState();

    syncDailyRoutinesToPlanner(state, storage, now);

    for (const step of MORNING_ROUTINE_STEPS) {
      state = toggleRoutineStepDone(state, step.id, '2026-12-28', storage, now);
    }

    expect(isRoutinePeriodComplete(state, 'morning', '2026-12-28')).toBe(true);
    const planner = loadPlannerState(storage);
    const morningSchedule = planner.schedules.find(
      (s) => s.mandatoryPrefId === 'routine_morning' && s.date === '2026-12-28'
    );
    expect(morningSchedule?.status).toBe('completed');
  });

  it('menyelaraskan jam pengaturan terpusat ke planner, mistake_tracker, dan bible_study', () => {
    const storage = new MemoryStorageAdapter();
    const now = new Date(2026, 11, 28, 8, 0, 0);
    storage.setItem('mistake_tracker_v1', {
      reminder: { enabled: true, reminderTime: '21:00' }
    });
    storage.setItem('bible_study_v1', {
      readingPlan: { enabled: true, dailyTime: '07:00', unit: 'chapter', dailyTargetCount: 1 }
    });

    let state = createDefaultDailyRoutineState();
    state = updateDailyRoutineSettings(
      state,
      { morningTime: '05:30', eveningTime: '22:15', bibleTime: '06:45' },
      storage,
      now
    );

    expect(EVENING_ROUTINE_STEPS.length).toBe(3);
    expect(BIBLE_ROUTINE_STEPS.length).toBe(1);

    const planner = loadPlannerState(storage);
    expect(
      planner.schedules.find((s) => s.mandatoryPrefId === 'routine_evening')?.startTime
    ).toBe('22:15');
    expect(
      storage.getItem<{ reminder: { reminderTime: string } } | null>('mistake_tracker_v1', null)
        ?.reminder.reminderTime
    ).toBe('22:15');
    expect(
      storage.getItem<{ readingPlan: { dailyTime: string } } | null>('bible_study_v1', null)
        ?.readingPlan.dailyTime
    ).toBe('06:45');
  });
});
