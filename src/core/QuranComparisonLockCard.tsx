import { useRef, useState } from 'react';
import { Camera, KeyRound, Lock, QrCode, Send } from 'lucide-react';
import { redeemQuranAccessCode } from '@core/quranQrAccessService';

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<Array<{ rawValue?: string }>>;
}

interface QuranComparisonLockCardProps {
  onUnlocked: () => void;
  onOpenRequestModal?: () => void;
}

export function QuranComparisonLockCard({
  onUnlocked,
  onOpenRequestModal
}: QuranComparisonLockCardProps) {
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleRedeem = async (rawValue: string) => {
    setError(null);
    setInfo(null);
    setLoading(true);
    const res = await redeemQuranAccessCode(rawValue);
    setLoading(false);
    if (!res.ok) {
      setError(res.error ?? 'Kode atau QR tidak valid.');
      return;
    }
    setCodeInput('');
    onUnlocked();
  };

  const handleScanImageFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setInfo(null);
    const DetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
      }
    ).BarcodeDetector;

    if (!DetectorCtor) {
      setError(
        'Browser ini belum mendukung pemindai QR gambar langsung. Silakan pindai QR lewat kamera HP Anda (nanti otomatis terbuka) atau tempel kode akses di kotak di bawah.'
      );
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new DetectorCtor({ formats: ['qr_code'] });
      const results = await detector.detect(bitmap);
      const raw = results.find((r) => Boolean(r.rawValue))?.rawValue;
      if (!raw) {
        setError('QR code tidak terbaca dari foto tersebut. Coba foto ulang atau ketik kodenya.');
        return;
      }
      setInfo('QR terbaca! Memverifikasi akses...');
      await handleRedeem(raw);
    } catch {
      setError('Gagal memproses gambar QR. Silakan masukkan kode secara manual.');
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/25">
      <div className="flex items-start gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
          <Lock className="h-4.5 w-4.5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-extrabold text-amber-950 dark:text-amber-100">
            Bacaan Perbandingan Injil &amp; Al-Quran Terkunci
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
            Untuk membaca materi ini (baik di Perpustakaan Buku maupun Baca Alkitab), masukkan <strong>Kode Akses</strong> atau pindai <strong>QR 1 Jam</strong> dari akun yang memiliki izin. Setelah 1 jam, akses otomatis terkunci kembali.
          </p>
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
          {error}
        </p>
      )}
      {info && (
        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
          {info}
        </p>
      )}

      <div className="space-y-2">
        <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
          Masukkan Kode / Link QR Akses (1 Jam):
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Contoh: QRN-AB12-CD34"
            className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-amber-300 bg-white px-3 font-mono text-xs uppercase text-slate-900 dark:border-amber-800 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            disabled={loading || !codeInput.trim()}
            onClick={() => void handleRedeem(codeInput)}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white active:bg-amber-700 disabled:opacity-50"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>{loading ? 'Cek...' : 'Buka'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void handleScanImageFile(file);
          }}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 text-[11px] font-bold text-amber-900 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
        >
          <Camera className="h-3.5 w-3.5" />
          <QrCode className="h-3.5 w-3.5" />
          <span>Pindai / Foto QR</span>
        </button>
        {onOpenRequestModal && (
          <button
            type="button"
            onClick={onOpenRequestModal}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-[11px] font-bold text-white active:bg-indigo-700"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Request Akses / QR</span>
          </button>
        )}
      </div>
    </div>
  );
}
