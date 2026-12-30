import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  QURAN_QR_PASS_DURATION_MS,
  buildQuranPassShareUrl,
  canReadQuranComparison,
  extractQuranPassCode,
  formatRemainingCountdown,
  getActiveRecipientQuranPass,
  issueHourlyQuranQrPass,
  redeemQuranAccessCode
} from '@core/quranQrAccessService';

describe('quranQrAccessService', () => {
  it('mengekstrak kode QR dari input kode langsung maupun URL Vercel', () => {
    expect(extractQuranPassCode('qrn-ab12-cd34')).toBe('QRN-AB12-CD34');
    expect(
      extractQuranPassCode('https://wellbeing-apps.vercel.app/?quran_pass=QRN-XY89-ZW12')
    ).toBe('QRN-XY89-ZW12');
    expect(buildQuranPassShareUrl('QRN-AB12-CD34')).toBe(
      'https://wellbeing-apps.vercel.app/?quran_pass=QRN-AB12-CD34'
    );
  });

  it('menerbitkan QR random berlaku 1 jam dan otomatis menerbitkan baru setelah lewat 1 jam', async () => {
    const storage = new MemoryStorageAdapter();
    const t0 = 1_700_000_000_000;

    const first = await issueHourlyQuranQrPass('gen@example.com', {
      nowMs: t0,
      storage
    });
    expect(first.ok).toBe(true);
    expect(first.pass?.code).toMatch(/^QRN-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(first.pass?.expiresAtMs).toBe(t0 + QURAN_QR_PASS_DURATION_MS);

    // Dalam 1 jam yang sama, tetap mengembalikan pass yang aktif
    const sameHour = await issueHourlyQuranQrPass('gen@example.com', {
      nowMs: t0 + 30 * 60 * 1000,
      storage
    });
    expect(sameHour.pass?.code).toBe(first.pass?.code);

    // Setelah 1 jam, otomatis membuat kode baru dan menolak kode lama
    const afterOneHour = await issueHourlyQuranQrPass('gen@example.com', {
      nowMs: t0 + QURAN_QR_PASS_DURATION_MS,
      storage
    });
    expect(afterOneHour.pass?.code).not.toBe(first.pass?.code);

    const oldRedeem = await redeemQuranAccessCode(first.pass!.code, {
      nowMs: t0 + QURAN_QR_PASS_DURATION_MS,
      storage,
      lookupLocalOnly: true
    });
    expect(oldRedeem.ok).toBe(false);
  });

  it('mengunci kembali akses pembaca tepat saat masa berlaku 1 jam habis', async () => {
    const storage = new MemoryStorageAdapter();
    const t0 = 1_700_000_000_000;

    const issued = await issueHourlyQuranQrPass('gen@example.com', {
      nowMs: t0,
      storage
    });
    const redeemed = await redeemQuranAccessCode(issued.pass!.code, {
      nowMs: t0 + 10_000,
      storage,
      lookupLocalOnly: true
    });
    expect(redeemed.ok).toBe(true);
    expect(canReadQuranComparison(null, t0 + 20_000, storage)).toBe(true);
    expect(getActiveRecipientQuranPass(t0 + 20_000, storage)).not.toBeNull();

    // Tepat saat expired (>= expiresAtMs), akses langsung terkunci lagi
    expect(canReadQuranComparison(null, t0 + QURAN_QR_PASS_DURATION_MS, storage)).toBe(false);
    expect(getActiveRecipientQuranPass(t0 + QURAN_QR_PASS_DURATION_MS, storage)).toBeNull();
  });

  it('mengizinkan Admin atau pemilik akses Generate QR membaca tanpa kode, dan memformat countdown', () => {
    const storage = new MemoryStorageAdapter();
    expect(
      canReadQuranComparison(
        {
          uid: '1',
          displayName: 'Gen',
          email: 'gen@example.com',
          isAdmin: false,
          isWhitelisted: true,
          canGenerateQuranQr: true
        },
        1_700_000_000_000,
        storage
      )
    ).toBe(true);

    expect(formatRemainingCountdown(65_000, 0)).toBe('01:05');
  });
});
