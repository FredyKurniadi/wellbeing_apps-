import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { exportAllAppData, importAllAppData } from '@shared/storage/storageAdapter';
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
    </BottomSheet>
  );
}
