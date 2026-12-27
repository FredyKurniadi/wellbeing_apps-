import { generateId } from '@shared/categories/categoryService';
import { getTodayIsoDate, isIsoDateWithinFilter } from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import {
  createScheduleItems,
  loadPlannerState,
  savePlannerState
} from '@modules/planner/plannerService';
import type {
  MistakeDailyLog,
  MistakeDefinition,
  MistakeStatRow,
  MistakeTrackerState
} from './types';

export const MISTAKE_TRACKER_STORAGE_KEY = 'mistake_tracker_v1';
const BUILTIN_DATE = '2026-12-28T00:00:00.000Z';

export const DEFAULT_MISTAKE_DEFINITIONS: MistakeDefinition[] = [
  {
    id: 'mdef_lie',
    title: 'Berbohong / Tidak Jujur',
    category: 'Integritas',
    createdAt: BUILTIN_DATE
  },
  {
    id: 'mdef_anger',
    title: 'Marah / Emosi Berlebihan',
    category: 'Pengendalian Diri',
    createdAt: BUILTIN_DATE
  },
  {
    id: 'mdef_gossip',
    title: 'Menggosip / Menghakimi Orang',
    category: 'Relasi',
    createdAt: BUILTIN_DATE
  },
  {
    id: 'mdef_harsh',
    title: 'Berkata Kasar / Menyakiti Hati',
    category: 'Relasi',
    createdAt: BUILTIN_DATE
  },
  {
    id: 'mdef_sloth',
    title: 'Malas / Menunda Kewajiban',
    category: 'Disiplin',
    createdAt: BUILTIN_DATE
  },
  {
    id: 'mdef_envy',
    title: 'Iri Hati / Mengeluh',
    category: 'Hati & Pikiran',
    createdAt: BUILTIN_DATE
  }
];

export function createInitialMistakeTrackerState(): MistakeTrackerState {
  return {
    definitions: [...DEFAULT_MISTAKE_DEFINITIONS],
    logs: [],
    reminder: {
      enabled: true,
      reminderTime: '21:00'
    }
  };
}

export function loadMistakeTrackerState(
  storage: StorageAdapter = defaultStorage
): MistakeTrackerState {
  const saved = storage.getItem<Partial<MistakeTrackerState> | null>(
    MISTAKE_TRACKER_STORAGE_KEY,
    null
  );
  if (!saved || !Array.isArray(saved.definitions)) {
    const initial = createInitialMistakeTrackerState();
    storage.setItem(MISTAKE_TRACKER_STORAGE_KEY, initial);
    return initial;
  }
  return {
    definitions: saved.definitions,
    logs: Array.isArray(saved.logs) ? saved.logs : [],
    reminder: saved.reminder ?? { enabled: true, reminderTime: '21:00' }
  };
}

export function saveMistakeTrackerState(
  state: MistakeTrackerState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(MISTAKE_TRACKER_STORAGE_KEY, state);
}

export function addMistakeDefinition(
  state: MistakeTrackerState,
  input: { title: string; category?: string; note?: string },
  now: Date = new Date()
): { ok: boolean; state: MistakeTrackerState; definition?: MistakeDefinition; error?: string } {
  const title = input.title.trim();
  if (!title) return { ok: false, state, error: 'Nama kesalahan/dosa wajib diisi.' };
  if (state.definitions.some((d) => d.title.toLowerCase() === title.toLowerCase())) {
    return { ok: false, state, error: 'Pilihan kesalahan ini sudah ada.' };
  }
  const def: MistakeDefinition = {
    id: generateId('mdef'),
    title,
    category: (input.category ?? '').trim() || 'Umum',
    note: input.note?.trim() || undefined,
    createdAt: now.toISOString()
  };
  return {
    ok: true,
    definition: def,
    state: {
      ...state,
      definitions: [def, ...state.definitions]
    }
  };
}

export function updateMistakeDefinition(
  state: MistakeTrackerState,
  id: string,
  updates: { title?: string; category?: string; note?: string }
): { ok: boolean; state: MistakeTrackerState; error?: string } {
  const target = state.definitions.find((d) => d.id === id);
  if (!target) return { ok: false, state, error: 'Pilihan tidak ditemukan.' };
  const nextTitle = updates.title !== undefined ? updates.title.trim() : target.title;
  if (!nextTitle) return { ok: false, state, error: 'Nama pilihan wajib diisi.' };
  return {
    ok: true,
    state: {
      ...state,
      definitions: state.definitions.map((d) =>
        d.id === id
          ? {
              ...d,
              title: nextTitle,
              category:
                updates.category !== undefined
                  ? updates.category.trim() || 'Umum'
                  : d.category,
              note: updates.note !== undefined ? updates.note.trim() || undefined : d.note
            }
          : d
      )
    }
  };
}

export function deleteMistakeDefinition(
  state: MistakeTrackerState,
  id: string
): MistakeTrackerState {
  return {
    ...state,
    definitions: state.definitions.filter((d) => d.id !== id),
    logs: state.logs.filter((l) => l.mistakeId !== id)
  };
}

export function incrementMistakeCount(
  state: MistakeTrackerState,
  mistakeId: string,
  delta: number,
  date: string = getTodayIsoDate(),
  note?: string,
  now: Date = new Date()
): MistakeTrackerState {
  const existing = state.logs.find(
    (l) => l.mistakeId === mistakeId && l.date === date
  );
  const currentCount = existing?.count ?? 0;
  const nextCount = Math.max(0, currentCount + delta);
  const nextNote = note !== undefined ? note.trim() : (existing?.note ?? '');
  const isoNow = now.toISOString();

  if (nextCount === 0 && !nextNote) {
    return {
      ...state,
      logs: state.logs.filter(
        (l) => !(l.mistakeId === mistakeId && l.date === date)
      )
    };
  }

  if (existing) {
    return {
      ...state,
      logs: state.logs.map((l) =>
        l.id === existing.id
          ? { ...l, count: nextCount, note: nextNote, updatedAt: isoNow }
          : l
      )
    };
  }

  const created: MistakeDailyLog = {
    id: generateId('mlog'),
    mistakeId,
    date,
    count: nextCount,
    note: nextNote,
    updatedAt: isoNow
  };

  return {
    ...state,
    logs: [created, ...state.logs]
  };
}

export function updateReminderSettings(
  state: MistakeTrackerState,
  updates: { enabled?: boolean; reminderTime?: string }
): MistakeTrackerState {
  return {
    ...state,
    reminder: {
      ...state.reminder,
      enabled: updates.enabled ?? state.reminder.enabled,
      reminderTime: updates.reminderTime ?? state.reminder.reminderTime
    }
  };
}

export function markEveningReviewDone(
  state: MistakeTrackerState,
  date: string = getTodayIsoDate()
): MistakeTrackerState {
  return {
    ...state,
    reminder: {
      ...state.reminder,
      lastReviewedDate: date
    }
  };
}

export function isEveningReminderDue(
  state: MistakeTrackerState,
  now: Date = new Date()
): boolean {
  if (!state.reminder.enabled) return false;
  const todayIso = getTodayIsoDate(now);
  if (state.reminder.lastReviewedDate === todayIso) return false;

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentHm = `${hh}:${mm}`;
  return currentHm >= state.reminder.reminderTime;
}

export function syncMistakeReminderToPlanner(
  state: MistakeTrackerState,
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): { ok: boolean; error?: string } {
  const startTime = state.reminder.reminderTime || '21:00';
  const [h, m] = startTime.split(':').map(Number);
  const endMinutes = (Number.isNaN(h) ? 21 : h) * 60 + (Number.isNaN(m) ? 0 : m) + 15;
  const endH = String(Math.floor(endMinutes / 60) % 24).padStart(2, '0');
  const endM = String(endMinutes % 60).padStart(2, '0');

  const planner = loadPlannerState(storage);
  const today = getTodayIsoDate(now);
  const endYear = new Date(now);
  endYear.setDate(endYear.getDate() + 30);
  const endDate = getTodayIsoDate(endYear);

  const res = createScheduleItems(
    planner,
    {
      title: '[Evaluasi Malam] Catat & Hitung Kesalahan Harian',
      newCategoryName: 'Refleksi',
      startDate: today,
      endDate,
      startTime,
      endTime: `${endH}:${endM}`,
      recurrence: 'daily',
      note: 'Pengingat evaluasi malam dari Tracker Kesalahan/Dosa.'
    },
    now
  );
  if (!res.ok) return { ok: false, error: res.error };
  savePlannerState(res.state, storage);
  return { ok: true };
}

export function computeMistakeStats(
  state: MistakeTrackerState,
  now: Date = new Date()
): MistakeStatRow[] {
  const todayIso = getTodayIsoDate(now);
  return state.definitions
    .map((definition) => {
      const myLogs = state.logs.filter((l) => l.mistakeId === definition.id);
      const todayCount = myLogs
        .filter((l) => l.date === todayIso)
        .reduce((s, l) => s + l.count, 0);
      const weekCount = myLogs
        .filter((l) => isIsoDateWithinFilter(l.date, '1w', now))
        .reduce((s, l) => s + l.count, 0);
      const monthCount = myLogs
        .filter((l) => isIsoDateWithinFilter(l.date, '1m', now))
        .reduce((s, l) => s + l.count, 0);
      const totalCount = myLogs.reduce((s, l) => s + l.count, 0);
      return {
        definition,
        todayCount,
        weekCount,
        monthCount,
        totalCount
      };
    })
    .sort((a, b) => b.totalCount - a.totalCount || b.monthCount - a.monthCount);
}
