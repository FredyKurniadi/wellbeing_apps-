import { getTodayIsoDate } from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import {
  addMinutesToHHmm,
  createScheduleItems,
  loadPlannerState,
  savePlannerState,
  setScheduleStatus
} from '@modules/planner/plannerService';

export const DAILY_ROUTINE_STORAGE_KEY = 'daily_routine_v1';

export type RoutinePeriod = 'morning' | 'evening' | 'bible';

export interface RoutineStepDef {
  id: string;
  period: RoutinePeriod;
  label: string;
  hint: string;
  targetModuleId?: 'bible_study' | 'lesson_learnt' | 'mistake_tracker';
  targetTab?: string;
  actionLabel?: string;
}

export interface DailyRoutineState {
  morningEnabled: boolean;
  morningTime: string;
  eveningEnabled: boolean;
  eveningTime: string;
  bibleEnabled: boolean;
  bibleTime: string;
  completedByDate: Record<string, string[]>;
  updatedAt: string;
}

export const MORNING_ROUTINE_STEPS: RoutineStepDef[] = [
  {
    id: 'morning_doa_pagi',
    period: 'morning',
    label: 'Doa Pagi',
    hint: 'Mengucap syukur & memohon hikmat sebelum beraktivitas.'
  },
  {
    id: 'morning_renungan',
    period: 'morning',
    label: 'Baca Renungan Harian',
    hint: 'Renungkan firman pagi (e-Santapan Harian / bahan renungan).',
    targetModuleId: 'bible_study',
    targetTab: 'devotion',
    actionLabel: 'Baca Renungan'
  },
  {
    id: 'morning_lesson_learnt',
    period: 'morning',
    label: 'Baca Evaluasi Lesson Learnt',
    hint: 'Ingat kembali pelajaran penting agar tidak mengulangi kesalahan.',
    targetModuleId: 'lesson_learnt',
    actionLabel: 'Lesson Learnt'
  },
  {
    id: 'morning_mistakes',
    period: 'morning',
    label: 'Baca Pengingat Kesalahan',
    hint: 'Waspadai pola kesalahan yang sering terjadi hari-hari sebelumnya.',
    targetModuleId: 'mistake_tracker',
    actionLabel: 'Tracker Kesalahan'
  },
  {
    id: 'morning_doa_penutup',
    period: 'morning',
    label: 'Doa Penutup Pagi',
    hint: 'Menyerahkan rencana & pekerjaan hari ini ke dalam tangan Tuhan.'
  }
];

export const EVENING_ROUTINE_STEPS: RoutineStepDef[] = [
  {
    id: 'evening_mistakes',
    period: 'evening',
    label: 'Evaluasi Tracker Kesalahan',
    hint: 'Catat kesalahan/dosa hari ini dengan jujur sebagai bahan evaluasi.',
    targetModuleId: 'mistake_tracker',
    actionLabel: 'Tracker Kesalahan'
  },
  {
    id: 'evening_lesson_learnt',
    period: 'evening',
    label: 'Catat / Review Lesson Learnt',
    hint: 'Tuliskan hal yang dipelajari hari ini beserta Retrieval Cues.',
    targetModuleId: 'lesson_learnt',
    actionLabel: 'Lesson Learnt'
  },
  {
    id: 'evening_doa_malam',
    period: 'evening',
    label: 'Doa Pengakuan Dosa & Syukur',
    hint: 'Mengaku dosa, menerima pengampunan, dan mengucap syukur sebelum tidur.',
    targetModuleId: 'mistake_tracker',
    actionLabel: 'Doa Malam'
  }
];

export const BIBLE_ROUTINE_STEPS: RoutineStepDef[] = [
  {
    id: 'bible_daily_read',
    period: 'bible',
    label: 'Baca Alkitab Harian',
    hint: 'Penuhi target pasal/perikop harian agar tidak menumpuk hutang baca.',
    targetModuleId: 'bible_study',
    targetTab: 'reader',
    actionLabel: 'Baca Alkitab'
  }
];

const ALL_ROUTINE_STEPS: RoutineStepDef[] = [
  ...MORNING_ROUTINE_STEPS,
  ...EVENING_ROUTINE_STEPS,
  ...BIBLE_ROUTINE_STEPS
];

export function createDefaultDailyRoutineState(): DailyRoutineState {
  return {
    morningEnabled: true,
    morningTime: '06:00',
    eveningEnabled: true,
    eveningTime: '21:00',
    bibleEnabled: true,
    bibleTime: '07:00',
    completedByDate: {},
    updatedAt: new Date().toISOString()
  };
}

export function loadDailyRoutineState(
  storage: StorageAdapter = defaultStorage
): DailyRoutineState {
  const fallback = createDefaultDailyRoutineState();
  const saved = storage.getItem<Partial<DailyRoutineState> | null>(
    DAILY_ROUTINE_STORAGE_KEY,
    null
  );
  if (!saved) return fallback;
  return {
    ...fallback,
    ...saved,
    completedByDate:
      saved.completedByDate && typeof saved.completedByDate === 'object'
        ? saved.completedByDate
        : {}
  };
}

export function saveDailyRoutineState(
  state: DailyRoutineState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(DAILY_ROUTINE_STORAGE_KEY, state);
}

export function getCompletedStepsForDate(
  state: DailyRoutineState,
  isoDate: string
): Set<string> {
  return new Set(state.completedByDate[isoDate] ?? []);
}

export function isRoutinePeriodComplete(
  state: DailyRoutineState,
  period: RoutinePeriod,
  isoDate: string
): boolean {
  const doneSet = getCompletedStepsForDate(state, isoDate);
  const steps = ALL_ROUTINE_STEPS.filter((s) => s.period === period);
  return steps.length > 0 && steps.every((s) => doneSet.has(s.id));
}

function getPrefIdForPeriod(period: RoutinePeriod): string {
  if (period === 'morning') return 'routine_morning';
  if (period === 'evening') return 'routine_evening';
  return 'routine_bible';
}

/**
 * Menyinkronkan jadwal harian Todo Pagi, Todo Malam, dan Baca Alkitab ke `planner_v1`
 * serta menyelaraskan jam pengingat di `mistake_tracker_v1` dan `bible_study_v1`.
 */
export function syncDailyRoutinesToPlanner(
  state: DailyRoutineState,
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): void {
  const today = getTodayIsoDate(now);
  let planner = loadPlannerState(storage);
  let plannerChanged = false;

  const configs: Array<{
    period: RoutinePeriod;
    prefId: string;
    enabled: boolean;
    time: string;
    durationMinutes: number;
    title: string;
    note: string;
  }> = [
    {
      period: 'morning',
      prefId: 'routine_morning',
      enabled: state.morningEnabled,
      time: state.morningTime,
      durationMinutes: 30,
      title: '[Todo Pagi] Doa, Renungan & Evaluasi',
      note: 'Alur pagi: Doa Pagi → Baca Renungan → Baca Lesson Learnt & Kesalahan → Doa Penutup.'
    },
    {
      period: 'evening',
      prefId: 'routine_evening',
      enabled: state.eveningEnabled,
      time: state.eveningTime,
      durationMinutes: 20,
      title: '[Todo Malam] Evaluasi Kesalahan & Doa Malam',
      note: 'Alur malam: Evaluasi Tracker Kesalahan → Catat Lesson Learnt → Doa Pengakuan Dosa & Syukur.'
    },
    {
      period: 'bible',
      prefId: 'routine_bible',
      enabled: state.bibleEnabled,
      time: state.bibleTime,
      durationMinutes: 20,
      title: '[Baca Alkitab] Target Baca Harian',
      note: 'Penuhi target pembacaan Alkitab harian Anda.'
    }
  ];

  for (const cfg of configs) {
    const existingToday = planner.schedules.find(
      (s) =>
        s.mandatoryPrefId === cfg.prefId &&
        s.date === today &&
        s.status !== 'cancelled'
    );
    const periodDone = isRoutinePeriodComplete(state, cfg.period, today);

    if (!cfg.enabled) continue;

    if (!existingToday) {
      const res = createScheduleItems(
        planner,
        {
          title: cfg.title,
          newCategoryName: 'Rutinitas Harian',
          startDate: today,
          startTime: cfg.time,
          endTime: addMinutesToHHmm(cfg.time, cfg.durationMinutes),
          note: cfg.note,
          recurrence: 'once',
          mandatoryType: 'daily_checkin',
          mandatoryPrefId: cfg.prefId
        },
        now
      );
      if (res.ok) {
        planner = res.state;
        plannerChanged = true;
        if (periodDone) {
          const created = planner.schedules.find(
            (s) =>
              s.mandatoryPrefId === cfg.prefId &&
              s.date === today &&
              s.status === 'scheduled'
          );
          if (created) {
            planner = setScheduleStatus(planner, created.id, 'completed', now);
          }
        }
      }
    } else {
      // Sinkronkan jam jika jadwal masih scheduled dan jam berubah
      if (
        existingToday.status === 'scheduled' &&
        existingToday.startTime !== cfg.time
      ) {
        const nextEnd = addMinutesToHHmm(cfg.time, cfg.durationMinutes);
        planner = {
          ...planner,
          schedules: planner.schedules.map((s) =>
            s.id === existingToday.id
              ? { ...s, startTime: cfg.time, endTime: nextEnd, updatedAt: now.toISOString() }
              : s
          )
        };
        plannerChanged = true;
      }

      if (periodDone && existingToday.status === 'scheduled') {
        planner = setScheduleStatus(planner, existingToday.id, 'completed', now);
        plannerChanged = true;
      } else if (!periodDone && existingToday.status === 'completed') {
        planner = setScheduleStatus(planner, existingToday.id, 'scheduled', now);
        plannerChanged = true;
      }
    }
  }

  if (plannerChanged) {
    savePlannerState(planner, storage);
  }
}

export function updateDailyRoutineSettings(
  state: DailyRoutineState,
  patch: Partial<
    Pick<
      DailyRoutineState,
      | 'morningEnabled'
      | 'morningTime'
      | 'eveningEnabled'
      | 'eveningTime'
      | 'bibleEnabled'
      | 'bibleTime'
    >
  >,
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): DailyRoutineState {
  const next: DailyRoutineState = {
    ...state,
    ...patch,
    updatedAt: now.toISOString()
  };
  saveDailyRoutineState(next, storage);
  syncDailyRoutinesToPlanner(next, storage, now);

  // Selaraskan jam pengingat di mistake_tracker_v1 & bible_study_v1 jika ada
  const mt = storage.getItem<Record<string, unknown> | null>('mistake_tracker_v1', null);
  if (mt && typeof mt === 'object') {
    const reminder = (mt.reminder as Record<string, unknown> | undefined) ?? {};
    storage.setItem('mistake_tracker_v1', {
      ...mt,
      reminder: {
        ...reminder,
        enabled: next.eveningEnabled,
        reminderTime: next.eveningTime
      }
    });
  }

  const bs = storage.getItem<Record<string, unknown> | null>('bible_study_v1', null);
  if (bs && typeof bs === 'object' && bs.readingPlan && typeof bs.readingPlan === 'object') {
    const plan = bs.readingPlan as Record<string, unknown>;
    storage.setItem('bible_study_v1', {
      ...bs,
      readingPlan: {
        ...plan,
        enabled: next.bibleEnabled,
        dailyTime: next.bibleTime
      }
    });
  }

  return next;
}

export function toggleRoutineStepDone(
  state: DailyRoutineState,
  stepId: string,
  isoDate: string = getTodayIsoDate(),
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): DailyRoutineState {
  const current = new Set(state.completedByDate[isoDate] ?? []);
  if (current.has(stepId)) {
    current.delete(stepId);
  } else {
    current.add(stepId);
  }

  const next: DailyRoutineState = {
    ...state,
    completedByDate: {
      ...state.completedByDate,
      [isoDate]: Array.from(current)
    },
    updatedAt: now.toISOString()
  };
  saveDailyRoutineState(next, storage);

  // Sinkronkan status selesai ke jadwal hari ini di planner_v1
  const stepDef = ALL_ROUTINE_STEPS.find((s) => s.id === stepId);
  if (stepDef && isoDate === getTodayIsoDate(now)) {
    syncDailyRoutinesToPlanner(next, storage, now);
    const prefId = getPrefIdForPeriod(stepDef.period);
    const periodDone = isRoutinePeriodComplete(next, stepDef.period, isoDate);
    let planner = loadPlannerState(storage);
    const targetSchedule = planner.schedules.find(
      (s) =>
        s.mandatoryPrefId === prefId &&
        s.date === isoDate &&
        s.status !== 'cancelled'
    );
    if (targetSchedule) {
      const desiredStatus = periodDone ? 'completed' : 'scheduled';
      if (targetSchedule.status !== desiredStatus) {
        planner = setScheduleStatus(planner, targetSchedule.id, desiredStatus, now);
        savePlannerState(planner, storage);
      }
    }
  }

  return next;
}
