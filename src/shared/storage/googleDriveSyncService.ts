import {
  defaultStorage,
  exportAllAppData,
  importAllAppData,
  type StorageAdapter
} from '@shared/storage/storageAdapter';

export const DRIVE_SYNC_META_KEY = 'wellbeing_drive_sync_meta_v1';
export const DRIVE_TOKEN_STORAGE_KEY = 'wellbeing_drive_token_v1';
export const DRIVE_SYNC_FILENAME = 'wellbeing-hub-sync.json';
export const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

export interface CachedDriveToken {
  accessToken: string;
  expiresAtMs: number;
}

export function saveCachedDriveToken(
  accessToken: string,
  expiresInSec: number = 3500
): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const payload: CachedDriveToken = {
      accessToken,
      expiresAtMs: Date.now() + Math.max(60, expiresInSec - 60) * 1000
    };
    window.localStorage.setItem(DRIVE_TOKEN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Abaikan jika localStorage dibatasi
  }
}

export function loadCachedDriveToken(nowMs: number = Date.now()): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(DRIVE_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDriveToken;
    if (!parsed?.accessToken || !parsed?.expiresAtMs) return null;
    if (nowMs >= parsed.expiresAtMs) {
      window.localStorage.removeItem(DRIVE_TOKEN_STORAGE_KEY);
      return null;
    }
    return parsed.accessToken;
  } catch {
    return null;
  }
}

export function clearCachedDriveToken(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(DRIVE_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Abaikan
  }
}

export interface DriveSyncMeta {
  autoSyncEnabled: boolean;
  fileId?: string;
  connectedEmail?: string;
  lastSyncedAt?: string;
  lastRemoteModifiedTime?: string;
  lastLocalChangeAt?: string;
}

export interface DriveFileSummary {
  id: string;
  name: string;
  modifiedTime?: string;
}

export type SyncDecision =
  | 'pull_remote'
  | 'push_local'
  | 'up_to_date'
  | 'conflict';

export function getGoogleDriveClientId(): string {
  return (
    (import.meta.env.VITE_GOOGLE_DRIVE_CLIENT_ID as string | undefined)?.trim() ||
    ''
  );
}

export function isGoogleDriveSyncConfigured(): boolean {
  return Boolean(getGoogleDriveClientId());
}

export function loadDriveSyncMeta(
  storage: StorageAdapter = defaultStorage
): DriveSyncMeta {
  const saved = storage.getItem<DriveSyncMeta | null>(DRIVE_SYNC_META_KEY, null);
  if (!saved || typeof saved !== 'object') {
    return { autoSyncEnabled: false };
  }
  return {
    autoSyncEnabled: Boolean(saved.autoSyncEnabled),
    fileId: saved.fileId,
    connectedEmail: saved.connectedEmail,
    lastSyncedAt: saved.lastSyncedAt,
    lastRemoteModifiedTime: saved.lastRemoteModifiedTime,
    lastLocalChangeAt: saved.lastLocalChangeAt
  };
}

export function saveDriveSyncMeta(
  meta: DriveSyncMeta,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(DRIVE_SYNC_META_KEY, meta);
}

export function decideDriveSyncAction(params: {
  hasRemoteFile: boolean;
  remoteModifiedTime?: string;
  lastRemoteModifiedTime?: string;
  lastSyncedAt?: string;
  lastLocalChangeAt?: string;
  hasLocalData: boolean;
}): SyncDecision {
  const {
    hasRemoteFile,
    remoteModifiedTime,
    lastRemoteModifiedTime,
    lastSyncedAt,
    lastLocalChangeAt,
    hasLocalData
  } = params;

  if (!hasRemoteFile) {
    return 'push_local';
  }

  // Perangkat baru yang belum pernah sinkron dan belum ada perubahan data pengguna -> tarik dari Drive
  if (!lastSyncedAt && (!hasLocalData || !lastLocalChangeAt)) {
    return 'pull_remote';
  }

  const remoteChanged = Boolean(
    remoteModifiedTime &&
      (!lastRemoteModifiedTime || remoteModifiedTime !== lastRemoteModifiedTime)
  );
  const localChanged = Boolean(
    lastLocalChangeAt &&
      (!lastSyncedAt || lastLocalChangeAt > lastSyncedAt)
  );

  if (remoteChanged && localChanged) return 'conflict';
  if (remoteChanged) return 'pull_remote';
  if (localChanged) return 'push_local';
  return 'up_to_date';
}

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: GisTokenResponse) => void;
          }) => GisClient;
          revoke?: (token: string, done?: () => void) => void;
        };
      };
    };
  }
}

let gisScriptPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser tidak tersedia.'));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error('Gagal memuat layanan Google SSO.'));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export async function requestGoogleDriveAccessToken(
  promptMode: '' | 'consent' | 'select_account' = 'select_account'
): Promise<{ ok: boolean; accessToken?: string; error?: string }> {
  const clientId = getGoogleDriveClientId();
  if (!clientId) {
    return {
      ok: false,
      error:
        'Google Drive Client ID (`VITE_GOOGLE_DRIVE_CLIENT_ID`) belum dikonfigurasi.'
    };
  }

  try {
    await loadGoogleIdentityScript();
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memuat Google SSO.'
    };
  }

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    return { ok: false, error: 'Layanan OAuth2 Google belum siap.' };
  }

  return new Promise((resolve) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      resolve({
        ok: false,
        error: 'Permintaan login Google Drive timeout atau diblokir browser.'
      });
    }, 12_000);

    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_DRIVE_SCOPE,
      callback: (resp) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        if (resp.error || !resp.access_token) {
          resolve({
            ok: false,
            error: resp.error_description || resp.error || 'Login Google dibatalkan.'
          });
          return;
        }
        saveCachedDriveToken(resp.access_token, resp.expires_in ?? 3500);
        resolve({ ok: true, accessToken: resp.access_token });
      }
    });
    client.requestAccessToken({ prompt: promptMode });
  });
}

export async function findDriveSyncFile(
  accessToken: string,
  fetchFn: typeof fetch = fetch
): Promise<DriveFileSummary | null> {
  const q = encodeURIComponent(
    `name='${DRIVE_SYNC_FILENAME}' and trashed=false`
  );
  const res = await fetchFn(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime)&pageSize=1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal mencari file di Drive (HTTP ${res.status}).`);
  }
  const data = (await res.json()) as { files?: DriveFileSummary[] };
  return data.files?.[0] ?? null;
}

export async function downloadDriveSyncFile(
  accessToken: string,
  fileId: string,
  fetchFn: typeof fetch = fetch
): Promise<string> {
  const res = await fetchFn(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );
  if (!res.ok) {
    throw new Error(`Gagal mengunduh backup dari Drive (HTTP ${res.status}).`);
  }
  return res.text();
}

export async function uploadDriveSyncFile(
  accessToken: string,
  jsonContent: string,
  existingFileId?: string,
  fetchFn: typeof fetch = fetch
): Promise<DriveFileSummary> {
  const boundary = '-------wellbeing_hub_sync_boundary';
  const metadata = existingFileId
    ? { name: DRIVE_SYNC_FILENAME, mimeType: 'application/json' }
    : { name: DRIVE_SYNC_FILENAME, mimeType: 'application/json' };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${jsonContent}\r\n` +
    `--${boundary}--`;

  const url = existingFileId
    ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(
        existingFileId
      )}?uploadType=multipart&fields=id,name,modifiedTime`
    : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime';

  const res = await fetchFn(url, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary="${boundary}"`
    },
    body
  });

  if (!res.ok) {
    throw new Error(`Gagal mengunggah backup ke Drive (HTTP ${res.status}).`);
  }

  return (await res.json()) as DriveFileSummary;
}

export async function syncWithGoogleDrive(options: {
  accessToken: string;
  forceDirection?: 'push_local' | 'pull_remote';
  storage?: StorageAdapter;
  fetchFn?: typeof fetch;
  now?: Date;
}): Promise<{
  ok: boolean;
  action: SyncDecision;
  restoredModules?: number;
  meta?: DriveSyncMeta;
  error?: string;
}> {
  const storage = options.storage ?? defaultStorage;
  const fetchFn = options.fetchFn ?? fetch;
  const nowIso = (options.now ?? new Date()).toISOString();
  const meta = loadDriveSyncMeta(storage);

  try {
    const remoteFile = await findDriveSyncFile(options.accessToken, fetchFn);
    const hasLocalData = storage.listKeys().some((k) => k !== DRIVE_SYNC_META_KEY);

    const decision =
      options.forceDirection ??
      decideDriveSyncAction({
        hasRemoteFile: Boolean(remoteFile),
        remoteModifiedTime: remoteFile?.modifiedTime,
        lastRemoteModifiedTime: meta.lastRemoteModifiedTime,
        lastSyncedAt: meta.lastSyncedAt,
        lastLocalChangeAt: meta.lastLocalChangeAt,
        hasLocalData
      });

    if (decision === 'conflict') {
      return {
        ok: false,
        action: 'conflict',
        error:
          'Data di perangkat ini dan di Google Drive sama-sama berubah sejak sinkronisasi terakhir. Pilih sumber mana yang ingin dipertahankan.'
      };
    }

    if (decision === 'pull_remote' && remoteFile) {
      const jsonText = await downloadDriveSyncFile(
        options.accessToken,
        remoteFile.id,
        fetchFn
      );
      const restoredCount = importAllAppData(jsonText, storage);
      const nextMeta: DriveSyncMeta = {
        ...meta,
        autoSyncEnabled: true,
        fileId: remoteFile.id,
        lastSyncedAt: nowIso,
        lastRemoteModifiedTime: remoteFile.modifiedTime,
        lastLocalChangeAt: nowIso
      };
      saveDriveSyncMeta(nextMeta, storage);
      return {
        ok: true,
        action: 'pull_remote',
        restoredModules: restoredCount,
        meta: nextMeta
      };
    }

    if (decision === 'push_local') {
      const jsonText = exportAllAppData(storage);
      const uploaded = await uploadDriveSyncFile(
        options.accessToken,
        jsonText,
        remoteFile?.id ?? meta.fileId,
        fetchFn
      );
      const nextMeta: DriveSyncMeta = {
        ...meta,
        autoSyncEnabled: true,
        fileId: uploaded.id,
        lastSyncedAt: nowIso,
        lastRemoteModifiedTime: uploaded.modifiedTime ?? nowIso,
        lastLocalChangeAt: nowIso
      };
      saveDriveSyncMeta(nextMeta, storage);
      return { ok: true, action: 'push_local', meta: nextMeta };
    }

    return { ok: true, action: 'up_to_date', meta };
  } catch (err) {
    return {
      ok: false,
      action: 'up_to_date',
      error: err instanceof Error ? err.message : 'Gagal sinkronisasi Google Drive.'
    };
  }
}
