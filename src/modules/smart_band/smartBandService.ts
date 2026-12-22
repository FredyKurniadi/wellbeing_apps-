import { generateId } from '@shared/categories/categoryService';
import {
  getTodayIsoDate,
  isIsoDateWithinFilter,
  type TimeFilter
} from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import type { SmartBandEntry, SmartBandGoals, SmartBandState } from './types';

export const SMART_BAND_STORAGE_KEY = 'smart_band_v1';

export const DEFAULT_SMART_BAND_GOALS: SmartBandGoals = {
  dailyStepsTarget: 8000,
  dailySleepHoursTarget: 7.5,
  bedtimeReminderHHmm: '22:30'
};

export const SMART_BAND_CSV_TEMPLATE = [
  'date,steps,activeCalories,sleepHours,deepSleepHours,sleepScore,restingHr,spo2,stressScore,note',
  '2026-12-18,8450,320,7.5,1.8,84,62,98,28,Tidur nyenyak',
  '2026-12-19,6200,240,6.0,1.2,71,66,97,42,Agak kurang tidur'
].join('\n');

export function createEmptySmartBandState(): SmartBandState {
  return {
    goals: { ...DEFAULT_SMART_BAND_GOALS },
    entries: []
  };
}

export function loadSmartBandState(
  storage: StorageAdapter = defaultStorage
): SmartBandState {
  const saved = storage.getItem<SmartBandState | null>(SMART_BAND_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.entries)) {
    return createEmptySmartBandState();
  }
  return {
    goals: saved.goals ? { ...DEFAULT_SMART_BAND_GOALS, ...saved.goals } : { ...DEFAULT_SMART_BAND_GOALS },
    entries: saved.entries
  };
}

export function saveSmartBandState(
  state: SmartBandState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(SMART_BAND_STORAGE_KEY, state);
}

export function saveSmartBandGoals(
  state: SmartBandState,
  goals: Partial<SmartBandGoals>
): SmartBandState {
  return {
    ...state,
    goals: {
      ...state.goals,
      ...goals
    }
  };
}

export function upsertSmartBandEntry(
  state: SmartBandState,
  input: Omit<SmartBandEntry, 'id' | 'createdAt' | 'date'> & { date?: string },
  now: Date = new Date()
): { ok: boolean; state: SmartBandState; entry?: SmartBandEntry; error?: string } {
  const date = input.date?.trim() || getTodayIsoDate(now);
  const hasAnyMetric =
    input.steps !== undefined ||
    input.activeCalories !== undefined ||
    input.sleepHours !== undefined ||
    input.sleepScore !== undefined ||
    input.restingHr !== undefined ||
    input.spo2 !== undefined ||
    input.stressScore !== undefined ||
    Boolean(input.note?.trim());

  if (!hasAnyMetric) {
    return {
      ok: false,
      state,
      error: 'Isi minimal 1 metrik atau catatan untuk menyimpan entri.'
    };
  }

  const existing = state.entries.find((e) => e.date === date);
  const entry: SmartBandEntry = {
    id: existing?.id ?? generateId('sb'),
    date,
    steps: input.steps,
    activeCalories: input.activeCalories,
    sleepHours: input.sleepHours,
    deepSleepHours: input.deepSleepHours,
    sleepScore: input.sleepScore,
    restingHr: input.restingHr,
    spo2: input.spo2,
    stressScore: input.stressScore,
    note: input.note?.trim() || undefined,
    createdAt: existing?.createdAt ?? now.toISOString()
  };

  const nextEntries = [entry, ...state.entries.filter((e) => e.date !== date)].sort(
    (a, b) => b.date.localeCompare(a.date)
  );

  return {
    ok: true,
    entry,
    state: {
      ...state,
      entries: nextEntries
    }
  };
}

export function deleteSmartBandEntry(
  state: SmartBandState,
  entryId: string
): SmartBandState {
  return {
    ...state,
    entries: state.entries.filter((e) => e.id !== entryId)
  };
}

export function querySmartBandEntries(
  state: SmartBandState,
  timeFilter: TimeFilter,
  now: Date = new Date()
): SmartBandEntry[] {
  return state.entries
    .filter((e) => isIsoDateWithinFilter(e.date, timeFilter, now))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function getLatestSmartBandEntry(
  storage: StorageAdapter = defaultStorage
): SmartBandEntry | null {
  const state = loadSmartBandState(storage);
  if (state.entries.length === 0) return null;
  const sorted = [...state.entries].sort((a, b) => b.date.localeCompare(a.date));
  return sorted[0] ?? null;
}

export interface ReadinessAnalysis {
  hasData: boolean;
  readinessScore: number | null; // 0-100
  statusLabel: string;
  sleepDebtHours7d: number;
  avgRestingHr7d: number | null;
  warnings: string[];
}

/**
 * Menghitung Skor Kesiapan Pemulihan (0–100) & Sleep Debt 7 hari secara deterministik.
 * Rumus transparan:
 * - Skor dasar 75.
 * - Tidur: +/- hingga 15 poin terhadap target tidur (default 7.5 jam).
 * - Resting HR: jika naik > 5 bpm di atas rata-rata 7 hari -> -10 poin.
 * - SpO2: jika < 95% -> -15 poin (peringatan).
 * - Stres: jika > 60 -> -10 poin; jika < 30 -> +5 poin.
 */
export function analyzeSmartBandReadiness(
  state: SmartBandState,
  now: Date = new Date()
): ReadinessAnalysis {
  const recent7 = querySmartBandEntries(state, '1w', now);
  if (recent7.length === 0) {
    return {
      hasData: false,
      readinessScore: null,
      statusLabel: 'Tidak ada data smart band',
      sleepDebtHours7d: 0,
      avgRestingHr7d: null,
      warnings: []
    };
  }

  const latest = recent7[0];
  const hrEntries = recent7.filter((e) => typeof e.restingHr === 'number');
  const avgRestingHr7d =
    hrEntries.length > 0
      ? Math.round(
          hrEntries.reduce((s, e) => s + (e.restingHr ?? 0), 0) / hrEntries.length
        )
      : null;

  const targetSleep = state.goals.dailySleepHoursTarget || 7.5;
  const sleepEntries = recent7.filter((e) => typeof e.sleepHours === 'number');
  const sleepDebtHours7d =
    Math.round(
      sleepEntries.reduce(
        (debt, e) => debt + Math.max(0, targetSleep - (e.sleepHours ?? targetSleep)),
        0
      ) * 10
    ) / 10;

  let score = 75;
  const warnings: string[] = [];

  if (typeof latest.sleepHours === 'number') {
    const diff = latest.sleepHours - targetSleep;
    score += Math.max(-15, Math.min(15, Math.round(diff * 8)));
    if (latest.sleepHours < 6.5) {
      warnings.push(
        `Durasi tidur terakhir ${latest.sleepHours} jam (< 6.5 jam); utamakan pemulihan.`
      );
    }
  }

  if (
    typeof latest.restingHr === 'number' &&
    avgRestingHr7d !== null &&
    latest.restingHr - avgRestingHr7d >= 5
  ) {
    score -= 10;
    warnings.push(
      `Resting HR (${latest.restingHr} bpm) naik ≥5 bpm dari rata-rata 7 hari (${avgRestingHr7d} bpm).`
    );
  }

  if (typeof latest.spo2 === 'number' && latest.spo2 < 95) {
    score -= 15;
    warnings.push(`SpO2 tercatat ${latest.spo2}% (< 95%); kurangi intensitas berat.`);
  }

  if (typeof latest.stressScore === 'number') {
    if (latest.stressScore > 60) {
      score -= 10;
      warnings.push(`Skor stres tinggi (${latest.stressScore}/100).`);
    } else if (latest.stressScore < 30) {
      score += 5;
    }
  }

  const clamped = Math.max(0, Math.min(100, score));
  const statusLabel =
    clamped >= 80
      ? 'Prima (Siap Latihan Optimal)'
      : clamped >= 60
        ? 'Cukup (Latihan Sedang)'
        : 'Perlu Pemulihan (Ringan/Istirahat)';

  return {
    hasData: true,
    readinessScore: clamped,
    statusLabel,
    sleepDebtHours7d,
    avgRestingHr7d,
    warnings
  };
}

export interface SmartBandPeriodAvg {
  count: number;
  avgSteps: number | null;
  avgSleepHours: number | null;
  avgRestingHr: number | null;
  avgSpo2: number | null;
}

export function calculateSmartBandPeriodAverages(
  state: SmartBandState,
  now: Date = new Date()
): { daily: SmartBandPeriodAvg; weekly: SmartBandPeriodAvg; monthly: SmartBandPeriodAvg } {
  const calc = (tf: TimeFilter): SmartBandPeriodAvg => {
    const list = querySmartBandEntries(state, tf, now);
    const avgOf = (getter: (e: SmartBandEntry) => number | undefined, decimals = 0) => {
      const vals = list.map(getter).filter((v): v is number => typeof v === 'number');
      if (vals.length === 0) return null;
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const factor = Math.pow(10, decimals);
      return Math.round(mean * factor) / factor;
    };
    return {
      count: list.length,
      avgSteps: avgOf((e) => e.steps, 0),
      avgSleepHours: avgOf((e) => e.sleepHours, 1),
      avgRestingHr: avgOf((e) => e.restingHr, 0),
      avgSpo2: avgOf((e) => e.spo2, 1)
    };
  };

  return {
    daily: calc('1d'),
    weekly: calc('1w'),
    monthly: calc('1m')
  };
}

function parseOptionalNumber(val: string | undefined): number | undefined {
  if (!val) return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : undefined;
}

export function importSmartBandCsv(
  state: SmartBandState,
  csvText: string,
  now: Date = new Date()
): { ok: boolean; state: SmartBandState; importedCount: number; error?: string } {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      ok: false,
      state,
      importedCount: 0,
      error: 'CSV harus memiliki baris header dan minimal 1 baris data.'
    };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const dateIdx = headers.indexOf('date');
  if (dateIdx < 0) {
    return {
      ok: false,
      state,
      importedCount: 0,
      error: 'Header CSV wajib memiliki kolom "date" (format YYYY-MM-DD).'
    };
  }

  const col = (name: string) => headers.indexOf(name.toLowerCase());
  let nextState = state;
  let importedCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',');
    const rawDate = cells[dateIdx]?.trim();
    if (!rawDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) continue;

    const res = upsertSmartBandEntry(
      nextState,
      {
        date: rawDate,
        steps: parseOptionalNumber(cells[col('steps')]),
        activeCalories: parseOptionalNumber(cells[col('activecalories')]),
        sleepHours: parseOptionalNumber(cells[col('sleephours')]),
        deepSleepHours: parseOptionalNumber(cells[col('deepsleephours')]),
        sleepScore: parseOptionalNumber(cells[col('sleepscore')]),
        restingHr: parseOptionalNumber(cells[col('restinghr')]),
        spo2: parseOptionalNumber(cells[col('spo2')]),
        stressScore: parseOptionalNumber(cells[col('stressscore')]),
        note: col('note') >= 0 ? cells[col('note')]?.trim() : undefined
      },
      now
    );
    if (res.ok) {
      nextState = res.state;
      importedCount += 1;
    }
  }

  if (importedCount === 0) {
    return {
      ok: false,
      state,
      importedCount: 0,
      error: 'Tidak ada baris CSV valid yang berhasil diimpor.'
    };
  }

  return { ok: true, state: nextState, importedCount };
}
