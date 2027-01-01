export const VERCEL_APP_URL = 'https://wellbeing-apps.vercel.app/';
export const AUTO_UPDATE_INTERVAL_MS = 60 * 60 * 1000; // 1 jam
export const AUTO_UPDATE_STORAGE_KEY = 'wellbeing_last_auto_update_open_ms';

export function getLastAutoUpdateOpenMs(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(AUTO_UPDATE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function setLastAutoUpdateOpenMs(timestampMs: number = Date.now()): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(AUTO_UPDATE_STORAGE_KEY, String(timestampMs));
  } catch {
    // Abaikan jika localStorage dibatasi
  }
}

export function ensureInitialAutoUpdateTimestamp(nowMs: number = Date.now()): number {
  const existing = getLastAutoUpdateOpenMs();
  if (existing !== null) return existing;
  setLastAutoUpdateOpenMs(nowMs);
  return nowMs;
}

export function isHourlyAutoUpdateDue(
  lastOpenMs: number | null,
  nowMs: number = Date.now(),
  intervalMs: number = AUTO_UPDATE_INTERVAL_MS
): boolean {
  if (lastOpenMs === null) return false;
  return nowMs - lastOpenMs >= intervalMs;
}

export function buildVercelUpdateUrl(nowMs: number = Date.now()): string {
  return `${VERCEL_APP_URL}?v=${nowMs}`;
}

export async function refreshServiceWorkers(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
    }
  } catch {
    // Abaikan jika browser membatasi serviceWorker
  }
}

export function claimHourlyAutoUpdateSlot(
  nowMs: number = Date.now(),
  intervalMs: number = AUTO_UPDATE_INTERVAL_MS
): boolean {
  const lastOpenMs = ensureInitialAutoUpdateTimestamp(nowMs);
  if (!isHourlyAutoUpdateDue(lastOpenMs, nowMs, intervalMs)) {
    return false;
  }
  // Catat timestamp SEBELUM membuka tab agar tab baru / event lain tidak ikut memicu ulang
  setLastAutoUpdateOpenMs(nowMs);
  return true;
}

export async function triggerVercelUpdateOpen(options?: {
  nowMs?: number;
  forceRecord?: boolean;
  openWindow?: (url: string, target: string, features: string) => Window | null;
}): Promise<boolean> {
  const nowMs = options?.nowMs ?? Date.now();
  // Selalu catat timestamp sebelum await/open karena window.open dengan 'noopener,noreferrer'
  // mengembalikan null meskipun tab berhasil dibuka.
  setLastAutoUpdateOpenMs(nowMs);
  await refreshServiceWorkers();

  const openFn =
    options?.openWindow ??
    (typeof window !== 'undefined' ? window.open.bind(window) : undefined);

  if (!openFn) return false;

  const opened = openFn(
    buildVercelUpdateUrl(nowMs),
    '_blank',
    'noopener,noreferrer'
  );

  return opened !== null;
}
