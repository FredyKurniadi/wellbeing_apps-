import { describe, expect, it } from 'vitest';
import {
  formatDisplayDate,
  getFilterStartIsoDate,
  getTodayIsoDate,
  isIsoDateWithinFilter
} from './dateUtils';

describe('dateUtils', () => {
  const fixedNow = new Date(2026, 11, 17, 10, 30, 0); // 17 Des 2026

  it('mengembalikan tanggal lokal format YYYY-MM-DD', () => {
    expect(getTodayIsoDate(fixedNow)).toBe('2026-12-17');
  });

  it('menghitung batas awal filter 1d, 1w, dan 1m dengan akurat', () => {
    expect(getFilterStartIsoDate('1d', fixedNow)).toBe('2026-12-17');
    expect(getFilterStartIsoDate('1w', fixedNow)).toBe('2026-12-11');
    expect(getFilterStartIsoDate('1m', fixedNow)).toBe('2026-11-18');
  });

  it('memvalidasi rentang tanggal dengan isIsoDateWithinFilter', () => {
    expect(isIsoDateWithinFilter('2026-12-17', '1d', fixedNow)).toBe(true);
    expect(isIsoDateWithinFilter('2026-12-16', '1d', fixedNow)).toBe(false);

    expect(isIsoDateWithinFilter('2026-12-11', '1w', fixedNow)).toBe(true);
    expect(isIsoDateWithinFilter('2026-12-10', '1w', fixedNow)).toBe(false);

    expect(isIsoDateWithinFilter('2026-11-18', '1m', fixedNow)).toBe(true);
    expect(isIsoDateWithinFilter('2026-11-17', '1m', fixedNow)).toBe(false);
  });

  it('memformat label hari ini, kemarin, dan tanggal biasa', () => {
    expect(formatDisplayDate('2026-12-17', fixedNow)).toBe('Hari Ini • 17 Des 2026');
    expect(formatDisplayDate('2026-12-16', fixedNow)).toBe('Kemarin • 16 Des 2026');
    expect(formatDisplayDate('2026-12-10', fixedNow)).toBe('10 Des 2026');
  });
});
