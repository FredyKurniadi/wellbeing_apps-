export interface StorageAdapter {
  getItem<T>(key: string, fallback: T): T;
  setItem<T>(key: string, value: T): void;
  removeItem(key: string): void;
  listKeys(prefix?: string): string[];
}

const APP_STORAGE_PREFIX = 'wellbeing_apps:';
const TUTORIAL_STORAGE_PREFIX = 'wellbeing_apps_tutorial:';
let isImportingBackup = false;

/**
 * Implementasi StorageAdapter berbasis localStorage untuk PWA offline-first.
 */
export class LocalStorageAdapter implements StorageAdapter {
  private prefix: string;

  constructor(prefix: string = APP_STORAGE_PREFIX) {
    this.prefix = prefix;
  }

  setPrefix(nextPrefix: string): void {
    this.prefix = nextPrefix;
  }

  getPrefix(): string {
    return this.prefix;
  }

  private fullKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  getItem<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(this.fullKey(key));
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  setItem<T>(key: string, value: T): void {
    window.localStorage.setItem(this.fullKey(key), JSON.stringify(value));
    const HOUSEKEEPING_KEYS = new Set([
      'wellbeing_drive_sync_meta_v1',
      'wellbeing_drive_token_v1',
      'wellbeing_inbox_v1',
      'usage_tracker_v1',
      'wellbeing_last_auto_update_open_ms'
    ]);
    if (
      !isImportingBackup &&
      typeof window !== 'undefined' &&
      this.prefix === APP_STORAGE_PREFIX &&
      !HOUSEKEEPING_KEYS.has(key)
    ) {
      window.dispatchEvent(
        new CustomEvent('wellbeing-local-data-changed', { detail: { key } })
      );
    }
  }

  removeItem(key: string): void {
    window.localStorage.removeItem(this.fullKey(key));
  }

  listKeys(prefix: string = ''): string[] {
    const targetPrefix = `${this.prefix}${prefix}`;
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(targetPrefix)) {
        keys.push(k.slice(this.prefix.length));
      }
    }
    return keys;
  }
}

/**
 * Implementasi in-memory untuk unit testing yang cepat dan terisolasi.
 */
export class MemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<string, string>();

  getItem<T>(key: string, fallback: T): T {
    const raw = this.store.get(key);
    if (raw === undefined) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  setItem<T>(key: string, value: T): void {
    this.store.set(key, JSON.stringify(value));
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  listKeys(prefix: string = ''): string[] {
    return Array.from(this.store.keys()).filter((k) => k.startsWith(prefix));
  }
}

export const defaultStorage = new LocalStorageAdapter();

/**
 * Menghapus seluruh sisa data sandbox tutorial di localStorage (saat selesai atau saat app dibuka ulang).
 */
export function clearTutorialStorage(): void {
  if (typeof window === 'undefined') return;
  const keysToDelete: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k && k.startsWith(TUTORIAL_STORAGE_PREFIX)) {
      keysToDelete.push(k);
    }
  }
  for (const k of keysToDelete) {
    window.localStorage.removeItem(k);
  }
}

export function setTutorialStorageMode(enabled: boolean): void {
  clearTutorialStorage();
  defaultStorage.setPrefix(enabled ? TUTORIAL_STORAGE_PREFIX : APP_STORAGE_PREFIX);
}

export function isTutorialStorageMode(): boolean {
  return defaultStorage.getPrefix() === TUTORIAL_STORAGE_PREFIX;
}

export const CURRENT_BACKUP_SCHEMA_VERSION = 16;

/**
 * Mengekspor seluruh data aplikasi ber-prefix wellbeing_apps menjadi JSON string.
 */
export function exportAllAppData(storage: StorageAdapter = defaultStorage): string {
  const keys = storage.listKeys();
  const payload: Record<string, unknown> = {};
  for (const key of keys) {
    payload[key] = storage.getItem(key, null);
  }
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      version: CURRENT_BACKUP_SCHEMA_VERSION,
      data: payload
    },
    null,
    2
  );
}

type BackupStepMigrator = (data: Record<string, unknown>) => Record<string, unknown>;

/**
 * Daftar migrasi bertahap dari versi `v` ke `v + 1`.
 * Setiap ada perubahan struktur data di masa depan, cukup tambahkan entri baru
 * untuk versi sebelumnya dan naikkan `CURRENT_BACKUP_SCHEMA_VERSION`.
 */
const BACKUP_MIGRATIONS: Record<number, BackupStepMigrator> = {
  // v1 -> v2
  1: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const workout = next['workout_v1'] as Record<string, unknown> | undefined;
    if (workout && typeof workout === 'object') {
      if (!Array.isArray(workout.progressPhotos)) {
        workout.progressPhotos = [];
      }
      if (!next['shared_profile_v1'] && workout.profile && typeof workout.profile === 'object') {
        const wp = workout.profile as Record<string, unknown>;
        next['shared_profile_v1'] = {
          core: {
            age: typeof wp.age === 'number' ? wp.age : 25,
            gender: wp.gender ?? 'male',
            heightCm: typeof wp.heightCm === 'number' ? wp.heightCm : 170,
            weightKg: typeof wp.weightKg === 'number' ? wp.weightKg : 65,
            fitnessLevel: wp.fitnessLevel ?? 'beginner',
            primaryGoal: wp.primaryGoal ?? 'hypertrophy',
            injuries: Array.isArray(wp.injuries) ? wp.injuries : [],
            healthConditions: [],
            medicalNotes: typeof wp.medicalNotes === 'string' ? wp.medicalNotes : '',
            updatedAt: typeof wp.updatedAt === 'string' ? wp.updatedAt : new Date().toISOString()
          },
          schedulePreferences: [],
          dailyLogs: [],
          monthlyLogs: []
        };
      }
    }

    const nutrition = next['nutrition_v1'] as Record<string, unknown> | undefined;
    if (nutrition && typeof nutrition === 'object' && !Array.isArray(nutrition.waterLogs)) {
      nutrition.waterLogs = [];
    }
    return next;
  },
  // v2 -> v3: pastikan study_v1 memiliki array tracks
  2: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const study = next['study_v1'] as Record<string, unknown> | undefined;
    if (study && typeof study === 'object' && !Array.isArray(study.tracks)) {
      study.tracks = [];
    }
    return next;
  },
  // v3 -> v4: pastikan prompt_builder_v1 (jika ada) memiliki array lengkap
  3: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const pb = next['prompt_builder_v1'] as Record<string, unknown> | undefined;
    if (pb && typeof pb === 'object') {
      if (!Array.isArray(pb.categories)) pb.categories = [];
      if (!Array.isArray(pb.components)) pb.components = [];
      if (!Array.isArray(pb.templates)) pb.templates = [];
      if (!Array.isArray(pb.history)) pb.history = [];
    }
    return next;
  },
  // v4 -> v5: pastikan lesson_learnt_v1 memiliki sources dan mistake_tracker_v1 (jika ada) lengkap
  4: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const ll = next['lesson_learnt_v1'] as Record<string, unknown> | undefined;
    if (ll && typeof ll === 'object' && !Array.isArray(ll.sources)) {
      ll.sources = ['Kesadaran Sendiri', 'Kritik dari Orang Lain'];
    }
    const mt = next['mistake_tracker_v1'] as Record<string, unknown> | undefined;
    if (mt && typeof mt === 'object') {
      if (!Array.isArray(mt.definitions)) mt.definitions = [];
      if (!Array.isArray(mt.logs)) mt.logs = [];
      if (!mt.reminder || typeof mt.reminder !== 'object') {
        mt.reminder = { enabled: true, reminderTime: '21:00' };
      }
    }
    return next;
  },
  // v5 -> v6: pastikan planner_v1 memiliki principlePrefs jika ada
  5: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const planner = next['planner_v1'] as Record<string, unknown> | undefined;
    if (planner && typeof planner === 'object' && !Array.isArray(planner.principlePrefs)) {
      planner.principlePrefs = [];
    }
    return next;
  },
  // v6 -> v7: pastikan bible_study_v1 memiliki readVersesByChapter & devotionLogs
  6: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const bible = next['bible_study_v1'] as Record<string, unknown> | undefined;
    if (bible && typeof bible === 'object') {
      if (!bible.readVersesByChapter || typeof bible.readVersesByChapter !== 'object') {
        bible.readVersesByChapter = {};
      }
      if (!Array.isArray(bible.devotionLogs)) {
        bible.devotionLogs = [];
      }
    }
    return next;
  },
  // v7 -> v8: pastikan daily_routine_v1 (jika ada) memiliki completedByDate
  7: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const routine = next['daily_routine_v1'] as Record<string, unknown> | undefined;
    if (routine && typeof routine === 'object') {
      if (!routine.completedByDate || typeof routine.completedByDate !== 'object') {
        routine.completedByDate = {};
      }
    }
    return next;
  },
  // v8 -> v9: pastikan shared_profile_v1.core (jika ada) memiliki geminiModel default
  8: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const profile = next['shared_profile_v1'] as Record<string, unknown> | undefined;
    if (profile && typeof profile === 'object' && profile.core && typeof profile.core === 'object') {
      const core = profile.core as Record<string, unknown>;
      if (typeof core.geminiModel !== 'string' || !core.geminiModel) {
        core.geminiModel = 'gemini-3.5-flash-lite';
      }
    }
    return next;
  },
  // v9 -> v10: pastikan notes_v1 dan usage_tracker_v1 (jika ada) memiliki struktur array valid
  9: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const notes = next['notes_v1'] as Record<string, unknown> | undefined;
    if (notes && typeof notes === 'object') {
      if (!Array.isArray(notes.categories)) notes.categories = [];
      if (!Array.isArray(notes.items)) notes.items = [];
    }
    const usage = next['usage_tracker_v1'] as Record<string, unknown> | undefined;
    if (usage && typeof usage === 'object' && !Array.isArray(usage.segments)) {
      usage.segments = [];
    }
    return next;
  },
  // v10 -> v11: pastikan books_v1 (jika ada) memiliki categories & items array
  10: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const books = next['books_v1'] as Record<string, unknown> | undefined;
    if (books && typeof books === 'object') {
      if (!Array.isArray(books.categories)) books.categories = [];
      if (!Array.isArray(books.items)) books.items = [];
    }
    return next;
  },
  // v11 -> v12: normalisasi tags pada item buku di books_v1
  11: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const books = next['books_v1'] as Record<string, unknown> | undefined;
    if (books && typeof books === 'object' && Array.isArray(books.items)) {
      books.items = books.items.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const rec = item as Record<string, unknown>;
        return {
          ...rec,
          tags: Array.isArray(rec.tags) ? rec.tags : []
        };
      });
    }
    return next;
  },
  // v12 -> v13: pastikan bible_study_v1 memiliki array churches
  12: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const bible = next['bible_study_v1'] as Record<string, unknown> | undefined;
    if (bible && typeof bible === 'object' && !Array.isArray(bible.churches)) {
      bible.churches = [];
    }
    return next;
  },
  // v13 -> v14: pastikan wellbeing_inbox_v1 memiliki array messages
  13: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    const inbox = next['wellbeing_inbox_v1'] as Record<string, unknown> | undefined;
    if (inbox && typeof inbox === 'object' && !Array.isArray(inbox.messages)) {
      inbox.messages = [];
    }
    return next;
  },
  // v14 -> v15: pastikan wellbeing_feedback_v1 berupa array
  14: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    if (
      next['wellbeing_feedback_v1'] !== undefined &&
      !Array.isArray(next['wellbeing_feedback_v1'])
    ) {
      next['wellbeing_feedback_v1'] = [];
    }
    return next;
  },
  // v15 -> v16: pastikan wellbeing_allowed_users_v1 berupa array
  15: (raw) => {
    const next: Record<string, unknown> = { ...raw };
    if (
      next['wellbeing_allowed_users_v1'] !== undefined &&
      !Array.isArray(next['wellbeing_allowed_users_v1'])
    ) {
      next['wellbeing_allowed_users_v1'] = [];
    }
    return next;
  }
};

/**
 * Memigrasikan data backup secara berantai dari versi apa pun (v1..v_{n-1})
 * menuju `CURRENT_BACKUP_SCHEMA_VERSION` (v_n).
 */
export function migrateBackupData(
  fromVersion: number,
  rawData: Record<string, unknown>
): Record<string, unknown> {
  let current: Record<string, unknown> = { ...rawData };
  const startVersion = Math.max(1, Math.floor(fromVersion));
  for (let v = startVersion; v < CURRENT_BACKUP_SCHEMA_VERSION; v++) {
    const stepMigrator = BACKUP_MIGRATIONS[v];
    if (stepMigrator) {
      current = stepMigrator(current);
    }
  }
  return current;
}

/**
 * Mengimpor JSON backup ke storage aplikasi dengan migrasi skema otomatis.
 */
export function importAllAppData(
  jsonString: string,
  storage: StorageAdapter = defaultStorage
): number {
  const parsed = JSON.parse(jsonString) as { version?: number; data?: Record<string, unknown> };
  if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
    throw new Error('Format file backup tidak valid.');
  }
  const sourceVersion = typeof parsed.version === 'number' ? parsed.version : 1;
  const migratedData = migrateBackupData(sourceVersion, parsed.data);
  const entries = Object.entries(migratedData);
  isImportingBackup = true;
  try {
    for (const [key, value] of entries) {
      storage.setItem(key, value);
    }
  } finally {
    isImportingBackup = false;
  }
  return entries.length;
}

/**
 * Menghapus seluruh data aplikasi yang tersimpan di perangkat (untuk reset / coba-coba).
 */
export function clearAllAppData(storage: StorageAdapter = defaultStorage): number {
  const keys = storage.listKeys();
  for (const key of keys) {
    storage.removeItem(key);
  }
  return keys.length;
}
