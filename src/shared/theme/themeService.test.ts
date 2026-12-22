import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  loadThemeMode,
  saveThemeMode,
  toggleThemeMode
} from './themeService';

describe('themeService', () => {
  it('menggunakan light sebagai default dan menyimpan pilihan dark/light', () => {
    const storage = new MemoryStorageAdapter();
    expect(loadThemeMode(storage)).toBe('light');

    saveThemeMode('dark', storage);
    expect(loadThemeMode(storage)).toBe('dark');

    expect(toggleThemeMode('dark')).toBe('light');
    expect(toggleThemeMode('light')).toBe('dark');
  });
});
