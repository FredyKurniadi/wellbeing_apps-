import { useRef, useState } from 'react';
import { Cloud, Download, ExternalLink, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import {
  clearCachedDriveToken,
  isGoogleDriveSyncConfigured,
  loadCachedDriveToken,
  loadDriveSyncMeta,
  requestGoogleDriveAccessToken,
  saveDriveSyncMeta,
  syncWithGoogleDrive
} from '@shared/storage/googleDriveSyncService';
import {
  clearAllAppData,
  exportAllAppData,
  importAllAppData
} from '@shared/storage/storageAdapter';
import { getTodayIsoDate } from '@shared/date/dateUtils';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
  driveAccessToken?: string | null;
  onDriveAccessTokenChange?: (token: string | null) => void;
}

export function BackupModal({
  open,
  onClose,
  onImported,
  driveAccessToken,
  onDriveAccessTokenChange
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [driveSyncing, setDriveSyncing] = useState(false);
  const [driveConflict, setDriveConflict] = useState(false);
  const [driveMeta, setDriveMeta] = useState(() => loadDriveSyncMeta());
  const driveConfigured = isGoogleDriveSyncConfigured();

  const runDriveSync = async (forceDirection?: 'push_local' | 'pull_remote') => {
    setDriveSyncing(true);
    setDriveConflict(false);
    setIsError(false);

    let token = driveAccessToken ?? loadCachedDriveToken();
    if (!token) {
      const auth = await requestGoogleDriveAccessToken('select_account');
      if (!auth.ok || !auth.accessToken) {
        setDriveSyncing(false);
        setIsError(true);
        setStatusMessage(auth.error ?? 'Login Google Drive dibatalkan.');
        return;
      }
      token = auth.accessToken;
      onDriveAccessTokenChange?.(token);
    }

    let res = await syncWithGoogleDrive({
      accessToken: token,
      forceDirection
    });

    // Jika token kedaluwarsa (HTTP 401), minta token baru lalu ulangi 1x
    if (!res.ok && res.error?.includes('401')) {
      clearCachedDriveToken();
      const reauth = await requestGoogleDriveAccessToken('select_account');
      if (reauth.ok && reauth.accessToken) {
        token = reauth.accessToken;
        onDriveAccessTokenChange?.(token);
        res = await syncWithGoogleDrive({
          accessToken: token,
          forceDirection
        });
      }
    }

    setDriveSyncing(false);

    if (res.action === 'conflict') {
      setDriveConflict(true);
      setIsError(true);
      setStatusMessage(res.error ?? 'Terjadi konflik data lokal & Drive.');
      return;
    }

    if (!res.ok) {
      setIsError(true);
      setStatusMessage(res.error ?? 'Gagal sinkronisasi dengan Google Drive.');
      return;
    }

    if (res.meta) setDriveMeta(res.meta);
    if (res.action === 'pull_remote') {
      onImported();
      setStatusMessage(
        `Berhasil mengambil ${res.restoredModules ?? 0} data modul dari Google Drive pribadi Anda.`
      );
    } else if (res.action === 'push_local') {
      setStatusMessage('Data saat ini & data lampau berhasil disinkronkan ke Google Drive pribadi Anda.');
    } else {
      setStatusMessage('Data perangkat dan Google Drive sudah sama (terbaru).');
    }
  };

  const handleExport = () => {
    const json = exportAllAppData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wellbeing-backup-${getTodayIsoDate()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setIsError(false);
    setStatusMessage('Backup berhasil diunduh ke perangkat Anda.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const restoredCount = importAllAppData(text);
      setIsError(false);
      setStatusMessage(`Berhasil memulihkan ${restoredCount} data modul.`);
      onImported();
    } catch (err) {
      setIsError(true);
      setStatusMessage(
        err instanceof Error ? err.message : 'Gagal membaca file backup.'
      );
    } finally {
      e.target.value = '';
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Backup & Pulihkan Data">
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Seluruh data tersimpan 100% lokal di HP Anda. Gunakan fitur ini untuk
          mencadangkan atau memindahkan data ke perangkat lain.
        </p>

        <div className="space-y-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/25">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-950 dark:text-indigo-200">
              <Cloud className="h-4 w-4 text-indigo-600" />
              <span>Sinkronisasi Otomatis Google Drive (SSO)</span>
            </span>
            {driveMeta.autoSyncEnabled && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                Aktif
              </span>
            )}
          </div>
          <p className="text-[11px] leading-relaxed text-indigo-900/90 dark:text-indigo-200/90">
            Hubungkan akun Google Anda agar data baru maupun data lampau otomatis tersimpan ke Google Drive pribadi Anda (0% di server kami) dan langsung sama saat dibuka di laptop atau HP lain.
          </p>
          {!driveConfigured ? (
            <p className="rounded-xl bg-amber-50 p-2 text-[10px] font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Sinkronisasi Google Drive otomatis sedang dalam penyiapan. Gunakan tombol Export / Import JSON di bawah untuk sementara.
            </p>
          ) : (
            <div className="space-y-2">
              <button
                type="button"
                disabled={driveSyncing}
                onClick={() => void runDriveSync()}
                className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${driveSyncing ? 'animate-spin' : ''}`} />
                <span>
                  {driveSyncing
                    ? 'Menyinkronkan...'
                    : driveAccessToken
                      ? 'Sinkronkan Google Drive Sekarang'
                      : 'Login Google (SSO) & Sinkronkan Drive'}
                </span>
              </button>
              {driveMeta.lastSyncedAt && (
                <div className="space-y-1.5 text-[10px] text-slate-600 dark:text-slate-300">
                  <div className="flex items-center justify-between">
                    <span>
                      Terakhir sinkron: {driveMeta.lastSyncedAt.slice(0, 16).replace('T', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next = { ...driveMeta, autoSyncEnabled: false };
                        saveDriveSyncMeta(next);
                        setDriveMeta(next);
                        clearCachedDriveToken();
                        onDriveAccessTokenChange?.(null);
                        setStatusMessage('Sinkronisasi otomatis Google Drive dimatikan.');
                      }}
                      className="font-bold text-rose-600 underline"
                    >
                      Putuskan
                    </button>
                  </div>
                  {driveMeta.fileId && (
                    <a
                      href={`https://drive.google.com/file/d/${encodeURIComponent(driveMeta.fileId)}/view`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-indigo-700 underline dark:text-indigo-300"
                    >
                      <span>Lihat File Sync di Google Drive Saya (My Drive)</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              )}
              {driveConflict && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void runDriveSync('pull_remote')}
                    className="min-h-[36px] rounded-lg bg-amber-600 px-2 text-[10px] font-bold text-white"
                  >
                    Pakai Data Drive
                  </button>
                  <button
                    type="button"
                    onClick={() => void runDriveSync('push_local')}
                    className="min-h-[36px] rounded-lg bg-slate-800 px-2 text-[10px] font-bold text-white"
                  >
                    Pakai Data Perangkat Ini
                  </button>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  disabled={driveSyncing}
                  onClick={() => void runDriveSync('push_local')}
                  className="min-h-[34px] rounded-lg border border-indigo-200 bg-white px-2 text-[10px] font-bold text-indigo-700 disabled:opacity-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200"
                >
                  Kirim Perangkat Ini → Drive
                </button>
                <button
                  type="button"
                  disabled={driveSyncing}
                  onClick={() => void runDriveSync('pull_remote')}
                  className="min-h-[34px] rounded-lg border border-indigo-200 bg-white px-2 text-[10px] font-bold text-indigo-700 disabled:opacity-50 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-200"
                >
                  Ambil Drive → Perangkat Ini
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white active:bg-slate-800 dark:bg-indigo-600 dark:active:bg-indigo-700"
        >
          <Download className="h-4 w-4" />
          Export Backup (JSON)
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleImportFile}
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:active:bg-slate-700"
        >
          <Upload className="h-4 w-4" />
          Import Backup (JSON)
        </button>

        <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 text-xs font-bold text-rose-700 active:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Semua Data (Hapus Permanen)
          </button>
        </div>

        {statusMessage && (
          <div
            className={`rounded-xl px-4 py-3 text-sm ${
              isError
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }`}
          >
            {statusMessage}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Semua Data Aplikasi?"
        message="Seluruh catatan (Data Diri, Keuangan, Jadwal, Belajar, Olahraga, Makanan, Alkitab, Smart Band) akan dihapus permanen. Lanjutkan jika ingin memulai dari awal."
        confirmLabel="Ya, Hapus Semua"
        cancelLabel="Batal"
        destructive
        onConfirm={() => {
          clearAllAppData();
          setResetConfirmOpen(false);
          onImported();
          onClose();
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </BottomSheet>
  );
}
