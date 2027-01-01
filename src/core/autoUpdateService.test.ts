import { describe, expect, it, vi } from 'vitest';
import {
  AUTO_UPDATE_INTERVAL_MS,
  AUTO_UPDATE_STORAGE_KEY,
  buildVercelUpdateUrl,
  claimHourlyAutoUpdateSlot,
  isHourlyAutoUpdateDue,
  setLastAutoUpdateOpenMs,
  triggerVercelUpdateOpen
} from '@core/autoUpdateService';

describe('autoUpdateService', () => {
  it('menganggap belum jatuh tempo jika belum ada timestamp awal', () => {
    expect(isHourlyAutoUpdateDue(null, 1_000_000)).toBe(false);
  });

  it('mengembalikan false sebelum 1 jam dan true tepat/setelah 1 jam', () => {
    const start = 1_700_000_000_000;
    expect(
      isHourlyAutoUpdateDue(start, start + AUTO_UPDATE_INTERVAL_MS - 1)
    ).toBe(false);
    expect(
      isHourlyAutoUpdateDue(start, start + AUTO_UPDATE_INTERVAL_MS)
    ).toBe(true);
    expect(
      isHourlyAutoUpdateDue(start, start + AUTO_UPDATE_INTERVAL_MS + 5000)
    ).toBe(true);
  });

  it('membentuk URL Vercel dengan query versi timestamp', () => {
    expect(buildVercelUpdateUrl(123456)).toBe(
      'https://wellbeing-apps.vercel.app/?v=123456'
    );
  });

  it('mengembalikan true saat window.open berhasil dan false saat diblokir popup blocker', async () => {
    const okOpen = vi.fn(() => ({} as Window));
    const blockedOpen = vi.fn(() => null);

    const okResult = await triggerVercelUpdateOpen({
      nowMs: 555,
      openWindow: okOpen
    });
    expect(okResult).toBe(true);
    expect(okOpen).toHaveBeenCalledWith(
      'https://wellbeing-apps.vercel.app/?v=555',
      '_blank',
      'noopener,noreferrer'
    );

    const blockedResult = await triggerVercelUpdateOpen({
      nowMs: 666,
      openWindow: blockedOpen
    });
    expect(blockedResult).toBe(false);
  });

  it('hanya mengizinkan 1 kali klaim per jam agar tab tidak terbuka berulang kali', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        }
      }
    });

    const start = 1_700_000_000_000;
    setLastAutoUpdateOpenMs(start);

    // Tepat 1 jam berlalu -> klaim pertama berhasil
    expect(claimHourlyAutoUpdateSlot(start + AUTO_UPDATE_INTERVAL_MS)).toBe(true);
    expect(store.get(AUTO_UPDATE_STORAGE_KEY)).toBe(
      String(start + AUTO_UPDATE_INTERVAL_MS)
    );
    // Klaim kedua sesudahnya (mis. tab lain atau event pointer/visibility) -> ditolak
    expect(claimHourlyAutoUpdateSlot(start + AUTO_UPDATE_INTERVAL_MS + 1000)).toBe(
      false
    );

    vi.unstubAllGlobals();
  });
});
