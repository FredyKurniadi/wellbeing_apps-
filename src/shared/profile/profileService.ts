import { generateId } from '@shared/categories/categoryService';
import { getTodayIsoDate } from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export const SHARED_PROFILE_STORAGE_KEY = 'shared_profile_v1';

export type SharedGender = 'male' | 'female' | 'other';
export type SharedFitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type SharedGoal = 'hypertrophy' | 'fat_loss' | 'stamina' | 'recovery';

export type NutritionConditionTag =
  | 'maag_gerd'
  | 'hipertensi'
  | 'gula_darah'
  | 'kolesterol'
  | 'alergi';

export interface AppDataSchedulePref {
  id: string;
  moduleId: string;
  label: string;
  frequency: 'daily' | 'monthly';
  preferredTime: string; // HH:mm
  durationMinutes: number;
  dayOfMonth?: number; // 1-28 untuk bulanan
  enabled: boolean;
}

export interface DailyCheckRecord {
  id: string;
  date: string;
  time?: string;
  weightKg?: number;
  sleepHours?: number;
  energyLevel: number; // 1-5
  notes: string;
  createdAt: string;
}

export interface MonthlyEvalRecord {
  id: string;
  monthKey: string; // YYYY-MM
  date: string;
  time?: string;
  weightKg?: number;
  waistCm?: number;
  evaluationNote: string;
  createdAt: string;
}

export interface SharedProfileCore {
  fullName?: string;
  birthDate?: string; // YYYY-MM-DD
  age: number;
  gender: SharedGender;
  heightCm: number;
  weightKg: number;
  fitnessLevel: SharedFitnessLevel;
  primaryGoal: SharedGoal;
  injuries: string[];
  healthConditions: NutritionConditionTag[];
  medicalNotes: string;
  geminiApiKey?: string;
  geminiModel?: string;
  personalDriveFolderUrl?: string;
  updatedAt: string;
}

export function calculateAgeFromBirthDate(
  birthDate: string,
  now: Date = new Date()
): number {
  const parts = birthDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 25;
  const [y, m, d] = parts;
  let age = now.getFullYear() - y;
  const monthDiff = now.getMonth() + 1 - m;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < d)) {
    age -= 1;
  }
  return age;
}

export interface SharedProfileState {
  core: SharedProfileCore | null;
  schedulePreferences: AppDataSchedulePref[];
  dailyLogs: DailyCheckRecord[];
  monthlyLogs: MonthlyEvalRecord[];
}

export const DEFAULT_SCHEDULE_PREFERENCES: AppDataSchedulePref[] = [
  {
    id: 'pref_daily_checkin',
    moduleId: 'all_daily',
    label: 'Isi Data Harian Aplikasi (Makan, Olahraga, Lesson Learnt, Keuangan)',
    frequency: 'daily',
    preferredTime: '20:30',
    durationMinutes: 20,
    enabled: true
  },
  {
    id: 'pref_monthly_eval',
    moduleId: 'all_monthly',
    label: 'Isi Data Bulanan & Foto Progres Fisik',
    frequency: 'monthly',
    preferredTime: '09:00',
    durationMinutes: 30,
    dayOfMonth: 1,
    enabled: true
  }
];

export function createEmptySharedProfileState(): SharedProfileState {
  return {
    core: null,
    schedulePreferences: DEFAULT_SCHEDULE_PREFERENCES.map((p) => ({ ...p })),
    dailyLogs: [],
    monthlyLogs: []
  };
}

export function loadSharedProfileState(
  storage: StorageAdapter = defaultStorage
): SharedProfileState {
  const saved = storage.getItem<SharedProfileState | null>(
    SHARED_PROFILE_STORAGE_KEY,
    null
  );
  if (!saved) {
    // Fallback baca profil dasar dari workout_v1 jika pengguna sudah mengisinya sebelumnya
    const workoutSaved = storage.getItem<{ profile?: Partial<SharedProfileCore> | null } | null>(
      'workout_v1',
      null
    );
    const base = createEmptySharedProfileState();
    if (workoutSaved?.profile && typeof workoutSaved.profile.weightKg === 'number') {
      base.core = {
        age: workoutSaved.profile.age ?? 25,
        gender: (workoutSaved.profile.gender as SharedGender) ?? 'male',
        heightCm: workoutSaved.profile.heightCm ?? 170,
        weightKg: workoutSaved.profile.weightKg,
        fitnessLevel: (workoutSaved.profile.fitnessLevel as SharedFitnessLevel) ?? 'beginner',
        primaryGoal: (workoutSaved.profile.primaryGoal as SharedGoal) ?? 'hypertrophy',
        injuries: Array.isArray(workoutSaved.profile.injuries)
          ? workoutSaved.profile.injuries
          : [],
        healthConditions: [],
        medicalNotes: workoutSaved.profile.medicalNotes ?? '',
        updatedAt: workoutSaved.profile.updatedAt ?? new Date().toISOString()
      };
    }
    return base;
  }

  return {
    core: saved.core ?? null,
    schedulePreferences:
      Array.isArray(saved.schedulePreferences) && saved.schedulePreferences.length > 0
        ? saved.schedulePreferences
        : DEFAULT_SCHEDULE_PREFERENCES.map((p) => ({ ...p })),
    dailyLogs: Array.isArray(saved.dailyLogs) ? saved.dailyLogs : [],
    monthlyLogs: Array.isArray(saved.monthlyLogs) ? saved.monthlyLogs : []
  };
}

export function saveSharedProfileState(
  state: SharedProfileState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(SHARED_PROFILE_STORAGE_KEY, state);
}

export function updateSharedProfileCore(
  state: SharedProfileState,
  input: Omit<SharedProfileCore, 'updatedAt' | 'age'> & { age?: number },
  now: Date = new Date()
): { ok: boolean; state: SharedProfileState; error?: string } {
  const computedAge = input.birthDate
    ? calculateAgeFromBirthDate(input.birthDate, now)
    : (input.age ?? 25);

  if (computedAge < 10 || computedAge > 100) {
    return {
      ok: false,
      state,
      error: 'Tanggal lahir tidak valid (usia harus 10–100 tahun).'
    };
  }
  if (input.heightCm < 100 || input.heightCm > 250) {
    return { ok: false, state, error: 'Tinggi badan harus antara 100–250 cm.' };
  }
  if (input.weightKg < 25 || input.weightKg > 300) {
    return { ok: false, state, error: 'Berat badan harus antara 25–300 kg.' };
  }

  const trimmedDriveUrl = input.personalDriveFolderUrl?.trim() || '';
  if (trimmedDriveUrl && !/^https?:\/\//i.test(trimmedDriveUrl)) {
    return {
      ok: false,
      state,
      error: 'Link folder Google Drive harus diawali http:// atau https://.'
    };
  }

  return {
    ok: true,
    state: {
      ...state,
      core: {
        ...input,
        age: computedAge,
        medicalNotes: input.medicalNotes.trim(),
        geminiApiKey: input.geminiApiKey?.trim() || undefined,
        geminiModel: input.geminiModel?.trim() || undefined,
        personalDriveFolderUrl: trimmedDriveUrl || undefined,
        updatedAt: now.toISOString()
      }
    }
  };
}

export function updateSchedulePreference(
  state: SharedProfileState,
  prefId: string,
  updates: Partial<AppDataSchedulePref>
): SharedProfileState {
  return {
    ...state,
    schedulePreferences: state.schedulePreferences.map((p) =>
      p.id === prefId ? { ...p, ...updates } : p
    )
  };
}

export function addDailyCheckRecord(
  state: SharedProfileState,
  input: {
    date?: string;
    time?: string;
    weightKg?: number;
    sleepHours?: number;
    energyLevel: number;
    notes: string;
  },
  now: Date = new Date()
): SharedProfileState {
  const date = input.date?.trim() || getTodayIsoDate(now);
  const time =
    input.time?.trim() ||
    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const record: DailyCheckRecord = {
    id: generateId('dchk'),
    date,
    time,
    weightKg: input.weightKg,
    sleepHours: input.sleepHours,
    energyLevel: Math.min(5, Math.max(1, Math.round(input.energyLevel))),
    notes: input.notes.trim(),
    createdAt: now.toISOString()
  };

  // Jika berat badan harian diisi, perbarui juga berat badan terkini di profil inti
  const nextCore =
    input.weightKg && state.core
      ? { ...state.core, weightKg: input.weightKg, updatedAt: now.toISOString() }
      : state.core;

  return {
    ...state,
    core: nextCore,
    dailyLogs: [record, ...state.dailyLogs.filter((d) => d.date !== date)]
  };
}

export function addMonthlyEvalRecord(
  state: SharedProfileState,
  input: {
    date?: string;
    time?: string;
    weightKg?: number;
    waistCm?: number;
    evaluationNote: string;
  },
  now: Date = new Date()
): SharedProfileState {
  const date = input.date?.trim() || getTodayIsoDate(now);
  const time =
    input.time?.trim() ||
    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const monthKey = date.slice(0, 7);
  const record: MonthlyEvalRecord = {
    id: generateId('meval'),
    monthKey,
    date,
    time,
    weightKg: input.weightKg,
    waistCm: input.waistCm,
    evaluationNote: input.evaluationNote.trim(),
    createdAt: now.toISOString()
  };

  return {
    ...state,
    monthlyLogs: [record, ...state.monthlyLogs.filter((m) => m.monthKey !== monthKey)]
  };
}
