import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'theme_mode_v1';

export function loadThemeMode(
  storage: StorageAdapter = defaultStorage
): ThemeMode {
  const saved = storage.getItem<string>(THEME_STORAGE_KEY, 'light');
  return saved === 'dark' ? 'dark' : 'light';
}

export function saveThemeMode(
  mode: ThemeMode,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(THEME_STORAGE_KEY, mode);
}

export function toggleThemeMode(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

/**
 * Menerapkan class `dark` pada elemen <html> dan memperbarui meta theme-color.
 */
export function applyThemeToDocument(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', mode === 'dark' ? '#020617' : '#f8fafc');
  }
}
