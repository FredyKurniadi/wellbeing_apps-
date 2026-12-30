import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { ClipboardCopy, QrCode, RefreshCw } from 'lucide-react';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import {
  buildQuranPassShareUrl,
  formatRemainingCountdown,
  issueHourlyQuranQrPass,
  type QuranQrPassRecord
} from '@core/quranQrAccessService';

interface QuranQrGeneratorCardProps {
  issuerEmail: string;
}

export function QuranQrGeneratorCard({ issuerEmail }: QuranQrGeneratorCardProps) {
  const [pass, setPass] = useState<QuranQrPassRecord | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  const ensureActivePass = async (forceNew = false) => {
    setLoading(true);
    setError(null);
    const res = await issueHourlyQuranQrPass(issuerEmail, {
      nowMs: Date.now(),
      forceNew
    });
    if (!res.ok || !res.pass) {
      setError(res.error ?? 'Gagal membuat QR akses.');
      setLoading(false);
      return;
    }
    setPass(res.pass);
    setNowMs(Date.now());
    try {
      const url = buildQuranPassShareUrl(res.pass.code);
      const dataUrl = await QRCode.toDataURL(url, {
        width: 220,
        margin: 2
      });
      setQrDataUrl(dataUrl);
    } catch {
      setQrDataUrl('');
    }
    setLoading(false);
  };

  useEffect(() => {
    void ensureActivePass(false);
  }, [issuerEmail]);

  // Countdown tiap detik & otomatis buat QR random baru saat genap 1 jam
  useEffect(() => {
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (pass && current >= pass.expiresAtMs && !loading) {
        void ensureActivePass(true);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pass, loading, issuerEmail]);

  const handleCopy = async (text: string, label: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedLabel(label);
      window.setTimeout(() => setCopiedLabel(null), 2000);
    }
  };

  return (
    <div className="space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/30">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <QrCode className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
          <p className="text-[11px] font-bold text-indigo-900 dark:text-indigo-200">
            Generator QR / Kode Akses (Injil vs Al-Quran)
          </p>
        </div>
        {pass && (
          <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
            ⏱ {formatRemainingCountdown(pass.expiresAtMs, nowMs)}
          </span>
        )}
      </div>

      <p className="text-[10px] leading-relaxed text-indigo-800/90 dark:text-indigo-300">
        Bagikan QR atau kode di bawah kepada pembaca. Berlaku <strong>1 jam</strong>; setelah 1 jam sistem otomatis membuat QR random baru dan QR lama langsung hangus (pembaca otomatis terkunci lagi).
      </p>

      {error && (
        <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      )}

      {qrDataUrl && (
        <div className="flex justify-center rounded-xl bg-white p-3 shadow-2xs">
          <img
            src={qrDataUrl}
            alt="QR Akses Perbandingan Injil & Al-Quran"
            className="h-44 w-44 rounded-lg"
          />
        </div>
      )}

      {pass && (
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 dark:border-indigo-800 dark:bg-slate-900">
            <span className="font-mono text-xs font-extrabold tracking-wider text-slate-900 dark:text-white">
              {pass.code}
            </span>
            <button
              type="button"
              onClick={() => void handleCopy(pass.code, 'kode')}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-bold text-white"
            >
              <ClipboardCopy className="h-3 w-3" />
              <span>{copiedLabel === 'kode' ? 'Tersalin!' : 'Salin Kode'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() =>
                void handleCopy(buildQuranPassShareUrl(pass.code), 'link')
              }
              className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-xl border border-indigo-300 bg-white px-2.5 text-[10px] font-bold text-indigo-700 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-200"
            >
              <ClipboardCopy className="h-3.5 w-3.5" />
              <span>{copiedLabel === 'link' ? 'Link Tersalin!' : 'Salin Link QR'}</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void ensureActivePass(true)}
              className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-xl bg-slate-800 px-2.5 text-[10px] font-bold text-white disabled:opacity-50 dark:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Buat Ulang</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
