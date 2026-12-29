import { useState } from 'react';
import { ClipboardCopy, ExternalLink, History, RefreshCw } from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import {
  APP_CHANGELOG,
  APP_VERSION,
  formatChangelogShareText
} from '@core/changelog';

interface ChangelogModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChangelogModal({ open, onClose }: ChangelogModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(formatChangelogShareText());
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleForceOpenAndUpdate = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
      }
    } catch {
      // Abaikan jika browser membatasi serviceWorker
    }
    window.open('https://wellbeing-apps.vercel.app/?v=' + Date.now(), '_blank', 'noopener,noreferrer');
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`Versi Aplikasi v${APP_VERSION}`}
    >
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 p-3 dark:bg-slate-800">
          <div>
            <p className="font-bold text-slate-900 dark:text-white">
              Versi Terpasang: v{APP_VERSION}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              100% offline mandiri di HP Anda
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3 text-[11px] font-bold text-white"
          >
            <ClipboardCopy className="h-3.5 w-3.5" />
            <span>{copied ? 'Tersalin!' : 'Salin Info Update'}</span>
          </button>
        </div>

        <div className="space-y-1.5 rounded-xl border border-sky-200 bg-sky-50/70 p-3 dark:border-sky-900/50 dark:bg-sky-950/25">
          <p className="text-[11px] font-bold text-sky-900 dark:text-sky-200">
            Buka &amp; Update ke Versi Terbaru (Vercel):
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://wellbeing-apps.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.preventDefault();
                void handleForceOpenAndUpdate();
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-sky-600 px-3 text-[11px] font-bold text-white active:bg-sky-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Buka &amp; Update Sekarang</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href="https://wellbeing-apps.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-semibold text-sky-700 underline dark:text-sky-300"
            >
              https://wellbeing-apps.vercel.app/
            </a>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
            <History className="h-4 w-4 text-indigo-600" />
            <span>Riwayat Update</span>
          </h3>

          {APP_CHANGELOG.map((entry) => (
            <section
              key={entry.version}
              className="space-y-1.5 rounded-xl border border-slate-200 p-3 dark:border-slate-700"
            >
              <div className="flex items-center justify-between">
                <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  v{entry.version}
                </span>
                <span className="text-[10px] text-slate-500">{entry.date}</span>
              </div>
              <p className="font-bold text-slate-900 dark:text-white">{entry.title}</p>
              <ul className="list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                {entry.changes.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </BottomSheet>
  );
}
