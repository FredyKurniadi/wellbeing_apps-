import { doc, getDoc, setDoc } from 'firebase/firestore';
import { getFirestoreDb, type AuthUserSession } from '@core/authAndFeedbackService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export const QURAN_QR_PASS_DURATION_MS = 60 * 60 * 1000; // 1 jam
export const ISSUER_QURAN_PASS_STORAGE_KEY = 'wellbeing_issuer_quran_pass_v1';
export const RECIPIENT_QURAN_PASS_STORAGE_KEY = 'wellbeing_recipient_quran_pass_v1';
export const VERCEL_BASE_URL = 'https://wellbeing-apps.vercel.app/';

export interface QuranQrPassRecord {
  code: string;
  issuerEmail: string;
  createdAtMs: number;
  expiresAtMs: number;
}

export interface RecipientQuranGrant {
  code: string;
  issuerEmail: string;
  redeemedAtMs: number;
  expiresAtMs: number;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRandomQuranCode(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]);
  return `QRN-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}`;
}

export function buildQuranPassShareUrl(code: string): string {
  return `${VERCEL_BASE_URL}?quran_pass=${encodeURIComponent(code.trim().toUpperCase())}`;
}

export function extractQuranPassCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const parsed = new URL(trimmed);
      const param = parsed.searchParams.get('quran_pass');
      if (param) return param.trim().toUpperCase();
    }
  } catch {
    // Abaikan jika bukan URL valid
  }
  const match = trimmed.toUpperCase().match(/QRN-[A-Z0-9]{4}-[A-Z0-9]{4}/);
  if (match) return match[0];
  return trimmed.toUpperCase();
}

export function formatRemainingCountdown(
  expiresAtMs: number,
  nowMs: number = Date.now()
): string {
  const diffSec = Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function loadIssuerQuranPass(
  issuerEmail: string,
  nowMs: number = Date.now(),
  storage: StorageAdapter = defaultStorage
): QuranQrPassRecord | null {
  const saved = storage.getItem<QuranQrPassRecord | null>(
    ISSUER_QURAN_PASS_STORAGE_KEY,
    null
  );
  if (!saved || !saved.code || !saved.expiresAtMs) return null;
  if (saved.issuerEmail.toLowerCase() !== issuerEmail.trim().toLowerCase()) {
    return null;
  }
  if (nowMs >= saved.expiresAtMs) {
    storage.removeItem(ISSUER_QURAN_PASS_STORAGE_KEY);
    return null;
  }
  return saved;
}

export async function issueHourlyQuranQrPass(
  issuerEmail: string,
  options?: {
    nowMs?: number;
    forceNew?: boolean;
    storage?: StorageAdapter;
  }
): Promise<{ ok: boolean; pass?: QuranQrPassRecord; error?: string }> {
  const storage = options?.storage ?? defaultStorage;
  const nowMs = options?.nowMs ?? Date.now();
  const normalizedIssuer = issuerEmail.trim().toLowerCase();
  if (!normalizedIssuer) {
    return { ok: false, error: 'Email penerbit QR tidak valid.' };
  }

  if (!options?.forceNew) {
    const existing = loadIssuerQuranPass(normalizedIssuer, nowMs, storage);
    if (existing) {
      return { ok: true, pass: existing };
    }
  }

  const code = generateRandomQuranCode();
  const pass: QuranQrPassRecord = {
    code,
    issuerEmail: normalizedIssuer,
    createdAtMs: nowMs,
    expiresAtMs: nowMs + QURAN_QR_PASS_DURATION_MS
  };

  const db = getFirestoreDb();
  if (db) {
    try {
      await setDoc(doc(db, 'quran_qr_passes', code), pass);
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan QR/kode ke server.'
      };
    }
  }

  storage.setItem(ISSUER_QURAN_PASS_STORAGE_KEY, pass);
  return { ok: true, pass };
}

export function getActiveRecipientQuranPass(
  nowMs: number = Date.now(),
  storage: StorageAdapter = defaultStorage
): RecipientQuranGrant | null {
  const saved = storage.getItem<RecipientQuranGrant | null>(
    RECIPIENT_QURAN_PASS_STORAGE_KEY,
    null
  );
  if (!saved || !saved.code || !saved.expiresAtMs) return null;
  if (nowMs >= saved.expiresAtMs) {
    storage.removeItem(RECIPIENT_QURAN_PASS_STORAGE_KEY);
    return null;
  }
  return saved;
}

export function clearRecipientQuranPass(
  storage: StorageAdapter = defaultStorage
): void {
  storage.removeItem(RECIPIENT_QURAN_PASS_STORAGE_KEY);
}

export async function redeemQuranAccessCode(
  rawInput: string,
  options?: {
    nowMs?: number;
    storage?: StorageAdapter;
    lookupLocalOnly?: boolean;
  }
): Promise<{ ok: boolean; grant?: RecipientQuranGrant; error?: string }> {
  const storage = options?.storage ?? defaultStorage;
  const nowMs = options?.nowMs ?? Date.now();
  const code = extractQuranPassCode(rawInput);

  if (!code) {
    return { ok: false, error: 'Masukkan kode atau pindai QR terlebih dahulu.' };
  }

  let pass: QuranQrPassRecord | null = null;
  const db = options?.lookupLocalOnly ? null : getFirestoreDb();
  if (db) {
    try {
      const snap = await getDoc(doc(db, 'quran_qr_passes', code));
      if (snap.exists()) {
        const data = snap.data();
        pass = {
          code: String(data.code ?? code),
          issuerEmail: String(data.issuerEmail ?? ''),
          createdAtMs: Number(data.createdAtMs ?? 0),
          expiresAtMs: Number(data.expiresAtMs ?? 0)
        };
      }
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal memverifikasi kode ke server. Pastikan koneksi internet aktif.'
      };
    }
  } else {
    const localIssuerPass = storage.getItem<QuranQrPassRecord | null>(
      ISSUER_QURAN_PASS_STORAGE_KEY,
      null
    );
    if (localIssuerPass && localIssuerPass.code.toUpperCase() === code) {
      pass = localIssuerPass;
    }
  }

  if (!pass) {
    return {
      ok: false,
      error: 'Kode atau QR tidak ditemukan / sudah tidak berlaku.'
    };
  }

  if (nowMs >= pass.expiresAtMs) {
    return {
      ok: false,
      error:
        'QR atau kode ini sudah kedaluwarsa (batas 1 jam telah berakhir). Minta QR terbaru.'
    };
  }

  const grant: RecipientQuranGrant = {
    code: pass.code,
    issuerEmail: pass.issuerEmail,
    redeemedAtMs: nowMs,
    expiresAtMs: pass.expiresAtMs
  };
  storage.setItem(RECIPIENT_QURAN_PASS_STORAGE_KEY, grant);
  return { ok: true, grant };
}

export function canReadQuranComparison(
  session: AuthUserSession | null,
  nowMs: number = Date.now(),
  storage: StorageAdapter = defaultStorage
): boolean {
  if (session?.isAdmin || session?.canGenerateQuranQr) {
    return true;
  }
  return getActiveRecipientQuranPass(nowMs, storage) !== null;
}
