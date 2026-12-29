import { generateId } from '@shared/categories/categoryService';
import { getTodayIsoDate } from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export const USAGE_TRACKER_STORAGE_KEY = 'usage_tracker_v1';
export const USAGE_RETENTION_DAYS = 3;

export function pruneUsageSegments(
  segments: UsageSegment[],
  referenceDate: Date = new Date(),
  days: number = USAGE_RETENTION_DAYS
): UsageSegment[] {
  const cutoff = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - (days - 1)
  );
  const cutoffIso = getTodayIsoDate(cutoff);
  return segments.filter((s) => s.date >= cutoffIso);
}

export type HalfDayPeriod = 'morning' | 'evening';

export interface UsageSegment {
  id: string;
  date: string; // YYYY-MM-DD
  period: HalfDayPeriod; // morning: 00:00-12:00, evening: 12:00-24:00
  moduleId: string;
  moduleTitle: string;
  startMinute: number; // 0..720 dalam blok 12 jam tersebut
  endMinute: number; // 0..720 dalam blok 12 jam tersebut
  durationSeconds: number;
  startLabel: string; // HH:mm
  endLabel: string; // HH:mm
}

export interface UsageTrackerState {
  segments: UsageSegment[];
}

export function createEmptyUsageTrackerState(): UsageTrackerState {
  return { segments: [] };
}

export function loadUsageTrackerState(
  storage: StorageAdapter = defaultStorage
): UsageTrackerState {
  const saved = storage.getItem<UsageTrackerState | null>(
    USAGE_TRACKER_STORAGE_KEY,
    null
  );
  if (!saved || !Array.isArray(saved.segments)) {
    return createEmptyUsageTrackerState();
  }
  return { segments: pruneUsageSegments(saved.segments) };
}

export function saveUsageTrackerState(
  state: UsageTrackerState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(USAGE_TRACKER_STORAGE_KEY, state);
}

function formatHHmm(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * Mencatat sesi buka–tutup aplikasi ke `usage_tracker_v1`.
 * Jika sesi melewati pukul 12:00 siang atau 00:00 tengah malam, otomatis dipecah
 * ke blok 12 jam Pagi (00:00–12:00) dan Malam (12:00–24:00).
 */
export function recordAppUsageInterval(
  state: UsageTrackerState,
  input: {
    moduleId: string;
    moduleTitle: string;
    startMs: number;
    endMs: number;
  }
): UsageTrackerState {
  if (input.endMs - input.startMs < 1000) return state;

  const newSegments: UsageSegment[] = [];
  let cursor = input.startMs;

  while (cursor < input.endMs) {
    const d = new Date(cursor);
    const dateIso = getTodayIsoDate(d);
    const isMorning = d.getHours() < 12;
    const period: HalfDayPeriod = isMorning ? 'morning' : 'evening';

    // Batas akhir blok 12 jam saat ini (12:00 siang atau 00:00 besok)
    const boundary = new Date(d);
    if (isMorning) {
      boundary.setHours(12, 0, 0, 0);
    } else {
      boundary.setHours(24, 0, 0, 0);
    }

    const chunkEnd = Math.min(input.endMs, boundary.getTime());
    const durationSeconds = Math.max(1, Math.round((chunkEnd - cursor) / 1000));

    const endDateObj = new Date(chunkEnd);
    const startTotalMins = d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;
    const endTotalMins =
      chunkEnd === boundary.getTime()
        ? isMorning
          ? 720
          : 1440
        : endDateObj.getHours() * 60 + endDateObj.getMinutes() + endDateObj.getSeconds() / 60;

    const baseOffset = isMorning ? 0 : 720;
    const startMinute = Math.max(0, Math.min(720, Math.round((startTotalMins - baseOffset) * 10) / 10));
    const endMinute = Math.max(
      startMinute + 1,
      Math.min(720, Math.round((endTotalMins - baseOffset) * 10) / 10)
    );

    const endLabel =
      chunkEnd === boundary.getTime() ? (isMorning ? '12:00' : '24:00') : formatHHmm(endDateObj);

    newSegments.push({
      id: generateId('useg'),
      date: dateIso,
      period,
      moduleId: input.moduleId,
      moduleTitle: input.moduleTitle,
      startMinute,
      endMinute,
      durationSeconds,
      startLabel: formatHHmm(d),
      endLabel
    });

    cursor = chunkEnd;
  }

  // Simpan maksimal 3 hari terakhir agar penyimpanan di perangkat pengguna tidak membengkak
  const refDate = new Date(input.endMs);
  const combined = pruneUsageSegments([...state.segments, ...newSegments], refDate);
  const trimmed = combined.length > 500 ? combined.slice(combined.length - 500) : combined;

  return { segments: trimmed };
}

export interface ModuleUsageAccumulation {
  moduleId: string;
  moduleTitle: string;
  morningSeconds: number;
  eveningSeconds: number;
  totalSeconds: number;
  morningSegments: UsageSegment[];
  eveningSegments: UsageSegment[];
}

export interface DailyUsageSummary {
  date: string;
  totalMorningSeconds: number;
  totalEveningSeconds: number;
  totalDaySeconds: number;
  allMorningSegments: UsageSegment[];
  allEveningSegments: UsageSegment[];
  byModule: ModuleUsageAccumulation[];
  recommendedMorningMinutes: number;
  recommendedEveningMinutes: number;
}

export function formatDurationShort(totalSeconds: number): string {
  const sec = Math.max(0, Math.round(totalSeconds));
  if (sec < 60) return `${sec} dtk`;
  const mins = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (mins < 60) return remSec > 0 ? `${mins}m ${remSec}d` : `${mins} mnt`;
  const hrs = Math.floor(mins / 60);
  const remMin = mins % 60;
  return remMin > 0 ? `${hrs}j ${remMin}m` : `${hrs} jam`;
}

export function summarizeUsageForDate(
  state: UsageTrackerState,
  targetDate: string = getTodayIsoDate()
): DailyUsageSummary {
  const [ty, tm, td] = targetDate.split('-').map(Number);
  const refDate =
    ty && tm && td ? new Date(ty, tm - 1, td) : new Date();
  const recentSegments = pruneUsageSegments(state.segments, refDate);
  const daySegments = recentSegments.filter((s) => s.date === targetDate);
  const allMorningSegments = daySegments.filter((s) => s.period === 'morning');
  const allEveningSegments = daySegments.filter((s) => s.period === 'evening');

  const totalMorningSeconds = allMorningSegments.reduce((s, x) => s + x.durationSeconds, 0);
  const totalEveningSeconds = allEveningSegments.reduce((s, x) => s + x.durationSeconds, 0);

  const map = new Map<string, ModuleUsageAccumulation>();
  for (const seg of daySegments) {
    const existing = map.get(seg.moduleId) ?? {
      moduleId: seg.moduleId,
      moduleTitle: seg.moduleTitle,
      morningSeconds: 0,
      eveningSeconds: 0,
      totalSeconds: 0,
      morningSegments: [],
      eveningSegments: []
    };
    if (seg.period === 'morning') {
      existing.morningSeconds += seg.durationSeconds;
      existing.morningSegments.push(seg);
    } else {
      existing.eveningSeconds += seg.durationSeconds;
      existing.eveningSegments.push(seg);
    }
    existing.totalSeconds += seg.durationSeconds;
    map.set(seg.moduleId, existing);
  }

  const byModule = Array.from(map.values()).sort((a, b) => b.totalSeconds - a.totalSeconds);

  // Hitung rata-rata harian pagi & malam berdasarkan 3 hari terakhir untuk estimasi penjadwalan diri
  const morningByDay = new Map<string, number>();
  const eveningByDay = new Map<string, number>();
  for (const seg of recentSegments) {
    if (seg.period === 'morning') {
      morningByDay.set(seg.date, (morningByDay.get(seg.date) ?? 0) + seg.durationSeconds);
    } else {
      eveningByDay.set(seg.date, (eveningByDay.get(seg.date) ?? 0) + seg.durationSeconds);
    }
  }

  const avgMorningSec =
    morningByDay.size > 0
      ? Array.from(morningByDay.values()).reduce((a, b) => a + b, 0) / morningByDay.size
      : totalMorningSeconds;
  const avgEveningSec =
    eveningByDay.size > 0
      ? Array.from(eveningByDay.values()).reduce((a, b) => a + b, 0) / eveningByDay.size
      : totalEveningSeconds;

  return {
    date: targetDate,
    totalMorningSeconds,
    totalEveningSeconds,
    totalDaySeconds: totalMorningSeconds + totalEveningSeconds,
    allMorningSegments,
    allEveningSegments,
    byModule,
    recommendedMorningMinutes: Math.max(5, Math.ceil(avgMorningSec / 60)),
    recommendedEveningMinutes: Math.max(5, Math.ceil(avgEveningSec / 60))
  };
}
