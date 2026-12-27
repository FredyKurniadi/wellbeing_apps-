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

export const DEVOTION_SOURCE_OPTIONS: string[] = [
  'Aplikasi Baca Alkitab (di Wellbeing Hub)',
  'Rencana Baca Alkitab 3 Tahun Selesai (mis. Leksionari / Tema GKI)',
  'Buku Renungan Pribadi / Komunitas / Care Group',
  'Lainnya (Kustom)'
];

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
      reminderTime: '21:00',
      morningEnabled: true,
      morningTime: '06:00',
      devotionSource: DEVOTION_SOURCE_OPTIONS[0]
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
    reminder: {
      enabled: saved.reminder?.enabled ?? true,
      reminderTime: saved.reminder?.reminderTime ?? '21:00',
      morningEnabled: saved.reminder?.morningEnabled ?? true,
      morningTime: saved.reminder?.morningTime ?? '06:00',
      devotionSource: saved.reminder?.devotionSource ?? DEVOTION_SOURCE_OPTIONS[0],
      customDevotionSource: saved.reminder?.customDevotionSource,
      lastReviewedDate: saved.reminder?.lastReviewedDate
    }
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
  updates: {
    enabled?: boolean;
    reminderTime?: string;
    morningEnabled?: boolean;
    morningTime?: string;
    devotionSource?: string;
    customDevotionSource?: string;
  }
): MistakeTrackerState {
  return {
    ...state,
    reminder: {
      ...state.reminder,
      enabled: updates.enabled ?? state.reminder.enabled,
      reminderTime: updates.reminderTime ?? state.reminder.reminderTime,
      morningEnabled: updates.morningEnabled ?? state.reminder.morningEnabled ?? true,
      morningTime: updates.morningTime ?? state.reminder.morningTime ?? '06:00',
      devotionSource:
        updates.devotionSource ?? state.reminder.devotionSource ?? DEVOTION_SOURCE_OPTIONS[0],
      customDevotionSource:
        updates.customDevotionSource !== undefined
          ? updates.customDevotionSource
          : state.reminder.customDevotionSource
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

function computeEndTimeHHmm(startTime: string, durationMinutes: number): string {
  const [h, m] = startTime.split(':').map(Number);
  const endMinutes =
    (Number.isNaN(h) ? 21 : h) * 60 + (Number.isNaN(m) ? 0 : m) + durationMinutes;
  const endH = String(Math.floor(endMinutes / 60) % 24).padStart(2, '0');
  const endM = String(endMinutes % 60).padStart(2, '0');
  return `${endH}:${endM}`;
}

export function syncMistakeReminderToPlanner(
  state: MistakeTrackerState,
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): { ok: boolean; createdCount?: number; error?: string } {
  let planner = loadPlannerState(storage);
  const today = getTodayIsoDate(now);
  const endRange = new Date(now);
  endRange.setDate(endRange.getDate() + 30);
  const endDate = getTodayIsoDate(endRange);
  let createdCount = 0;

  if (state.reminder.enabled) {
    const nightStart = state.reminder.reminderTime || '21:00';
    const nightRes = createScheduleItems(
      planner,
      {
        title: '[Doa Malam] Evaluasi Kesalahan, Pengakuan Dosa, & Syukur',
        newCategoryName: 'Refleksi & Doa',
        startDate: today,
        endDate,
        startTime: nightStart,
        endTime: computeEndTimeHHmm(nightStart, 15),
        recurrence: 'daily',
        note: 'Alur Malam: 1) Evaluasi catatan Tracker Kesalahan & Lesson Learnt → 2) Doa Pengakuan Dosa & Memohon Pengampunan → 3) Mengucap syukur atas penebusan dan penyertaan Tuhan.'
      },
      now
    );
    if (!nightRes.ok) return { ok: false, error: nightRes.error };
    planner = nightRes.state;
    createdCount += nightRes.created.length;
  }

  if (state.reminder.morningEnabled !== false) {
    const morningStart = state.reminder.morningTime || '06:00';
    const sourceLabel =
      state.reminder.devotionSource === 'Lainnya (Kustom)' &&
      state.reminder.customDevotionSource?.trim()
        ? state.reminder.customDevotionSource.trim()
        : (state.reminder.devotionSource ?? DEVOTION_SOURCE_OPTIONS[0]);

    const morningRes = createScheduleItems(
      planner,
      {
        title: '[Doa & Renungan Pagi] Baca Firman & Refleksi',
        newCategoryName: 'Refleksi & Doa',
        startDate: today,
        endDate,
        startTime: morningStart,
        endTime: computeEndTimeHHmm(morningStart, 25),
        recurrence: 'daily',
        note: `Alur Pagi: 1) Doa Pagi → 2) Baca Renungan (Sumber: ${sourceLabel}) → 3) Baca ulang evaluasi Lesson Learnt & catatan kesalahan (agar tidak diulangi) → 4) Doa Penutup & Komitmen.`
      },
      now
    );
    if (!morningRes.ok) return { ok: false, error: morningRes.error };
    planner = morningRes.state;
    createdCount += morningRes.created.length;
  }

  savePlannerState(planner, storage);
  return { ok: true, createdCount };
}

/**
 * Menghasilkan teks Doa Pengakuan Dosa & Ucapan Syukur mengikuti struktur Doa Bapa Kami.
 */
export function generateConfessionAndThanksPrayer(
  state: MistakeTrackerState,
  date: string = getTodayIsoDate()
): string {
  const dayLogs = state.logs.filter((l) => l.date === date && l.count > 0);
  const defMap = new Map(state.definitions.map((d) => [d.id, d.title]));
  const mistakeLines = dayLogs.map((l) => {
    const title = defMap.get(l.mistakeId) ?? 'Kesalahan pribadi';
    return `- ${title} (${l.count} kali)${l.note ? ` — catatan: ${l.note}` : ''}`;
  });

  const confessionBlock =
    mistakeLines.length > 0
      ? `Tuhan, hari ini (${date}) aku datang merendahkan diri dan mengakui secara jujur kesalahan serta dosa yang masih kulakukan:\n${mistakeLines.join('\n')}\nAmpunilah segala pelanggaranku, baik yang kusadari maupun yang tersembunyi, dan sucikanlah hatiku.`
      : `Tuhan, hari ini (${date}) aku datang merendahkan diri di hadapan-Mu. Ampunilah segala kelemahan, perkataan, pikiran, maupun perbuatanku yang tidak berkenan di hadapan-Mu, baik yang kusadari maupun yang luput dari ingatanku.`;

  return [
    '1. Pengagungan & Pengakuan akan Kekudusan Tuhan:',
    'Bapa kami yang di sorga, dikuduskanlah nama-Mu. Engkau Allah yang kudus, penuh kasih setia, dan mengenal kedalaman hatiku.',
    '',
    '2. Penyerahan Kehendak & Kerajaan Tuhan:',
    'Datanglah Kerajaan-Mu, jadilah kehendak-Mu dalam hidupku, keluargaku, dan pekerjaanku, bukan kehendakku sendiri yang sering egois dan lemah.',
    '',
    '3. Pengakuan Dosa & Permohonan Pengampunan:',
    confessionBlock,
    '',
    '4. Ucapan Syukur atas Penebusan:',
    'Terima kasih ya Bapa, atas kasih karunia dan pengorbanan Tuhan Yesus Kristus di kayu salib yang telah menebus dosaku, membebaskanku dari penghukuman, dan memberikanku kesempatan baru untuk bertumbuh.',
    '',
    '5. Permohonan Kekuatan & Perlindungan dari Pencobaan:',
    'Janganlah membawa aku ke dalam pencobaan, tetapi lepaskanlah aku dari yang jahat. Berilah aku hikmat, pengendalian diri, dan kepekaan terhadap Roh Kudus agar aku tidak mengulangi kesalahan yang sama esok hari.',
    '',
    '6. Penutup (Doksologi):',
    'Karena Engkaulah yang empunya Kerajaan, dan kuasa, dan kemuliaan sampai selama-lamanya. Dalam nama Tuhan Yesus Kristus aku berdoa. Amin.'
  ].join('\n');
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
