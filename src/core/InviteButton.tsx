import { useState } from 'react';
import { Check, Copy, Share2 } from 'lucide-react';
import { copyTextToClipboard } from '@shared/ui/clipboard';

export const APP_INVITE_URL = 'https://wellbeing-apps.vercel.app/';

export const APP_INVITE_MESSAGE =
  `Yuk pakai Wellbeing Hub — aplikasi catatan harian, Alkitab, jadwal, keuangan, olahraga, & refleksi (offline-first, data tersimpan lokal di HP sendiri).\n` +
  `Buka di Chrome HP lalu pilih Install app:\n${APP_INVITE_URL}`;

interface InviteButtonProps {
  variant?: 'tile' | 'card';
}

export function InviteButton({ variant = 'tile' }: InviteButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = async () => {
    const ok = await copyTextToClipboard(APP_INVITE_MESSAGE);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Wellbeing Hub',
          text: APP_INVITE_MESSAGE,
          url: APP_INVITE_URL,
        });
        return;
      } catch {
        // Fallback ke salin clipboard jika user membatalkan dialog share
      }
    }
    await handleCopyInvite();
  };

  if (variant === 'card') {
    return (
      <section className="space-y-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/50 dark:bg-emerald-950/25">
        <div className="flex items-center gap-1.5 font-extrabold text-emerald-900 dark:text-emerald-200">
          <Share2 className="h-4 w-4" />
          <span>Ajak Orang Lain Bergabung</span>
        </div>
        <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
          Bagikan tautan resmi aplikasi agar teman atau keluarga bisa ikut memakai Wellbeing Hub secara gratis di HP masing-masing.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopyInvite}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white active:bg-emerald-700"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" />
                <span>Link Ajakan Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Salin Link Ajak Bergabung</span>
              </>
            )}
          </button>
          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              aria-label="Bagikan link aplikasi"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 text-xs font-bold text-emerald-800 active:bg-emerald-100 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-200"
            >
              <Share2 className="h-4 w-4" />
              <span>Share</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopyInvite}
      className="col-span-2 flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 text-xs font-semibold text-emerald-900 active:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>Link Ajakan Tersalin! Tempel ke WhatsApp/Chat</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <span>Salin Link Ajak Bergabung</span>
        </>
      )}
    </button>
  );
}
