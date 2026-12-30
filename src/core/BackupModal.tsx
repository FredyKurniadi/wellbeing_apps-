import { useRef, useState } from 'react';
import { Download, ExternalLink, FolderOpen, RotateCcw, Upload } from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { loadSharedProfileState } from '@shared/profile/profileService';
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
}

export function BackupModal({ open, onClose, onImported }: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const driveFolderUrl = open
    ? loadSharedProfileState().core?.personalDriveFolderUrl
    : undefined;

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

        {driveFolderUrl ? (
          <a
            href={driveFolderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 text-xs font-bold text-sky-800 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200"
          >
            <FolderOpen className="h-4 w-4" />
            <span>Buka Folder Drive Pribadi Saya</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : (
          <p className="rounded-xl bg-slate-100 px-3 py-2 text-[11px] text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
            Tips: Anda dapat menyimpan tautan folder Google Drive pribadi di menu{' '}
            <strong>Data Diri</strong> untuk akses cepat saat pindah perangkat.
          </p>
        )}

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
