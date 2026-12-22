export interface StorageAdapter {
  getItem<T>(key: string, fallback: T): T;
  setItem<T>(key: string, value: T): void;
  removeItem(key: string): void;
  listKeys(prefix?: string): string[];
}

const APP_STORAGE_PREFIX = 'wellbeing_apps:';
const TUTORIAL_STORAGE_PREFIX = 'wellbeing_apps_tutorial:';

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
      version: 1,
      data: payload
    },
    null,
    2
  );
}

/**
 * Mengimpor JSON backup ke storage aplikasi. Mengembalikan jumlah key yang dipulihkan.
 */
export function importAllAppData(
  jsonString: string,
  storage: StorageAdapter = defaultStorage
): number {
  const parsed = JSON.parse(jsonString) as { version?: number; data?: Record<string, unknown> };
  if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
    throw new Error('Format file backup tidak valid.');
  }
  const entries = Object.entries(parsed.data);
  for (const [key, value] of entries) {
    storage.setItem(key, value);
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
