import { useEffect, useState } from 'react';
import { Check, Coffee, ExternalLink, Mail, Play, PlaySquare, Send, WifiOff } from 'lucide-react';
import { submitPublicFeedback } from '@core/authAndFeedbackService';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { InviteButton } from './InviteButton';

interface TutorialEntry {
  id: string;
  version: string;
  title: string;
  videoUrl?: string;
  status?: 'planned' | 'published';
}

interface TutorialsFeed {
  tutorials?: TutorialEntry[];
}

interface SupportAndTutorialsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SupportAndTutorialsModal({
  open,
  onClose
}: SupportAndTutorialsModalProps) {
  const [feed, setFeed] = useState<TutorialsFeed>({ tutorials: [] });
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [donorEmail, setDonorEmail] = useState('');
  const [donorNote, setDonorNote] = useState('');
  const [donorSubmitting, setDonorSubmitting] = useState(false);
  const [donorStatus, setDonorStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const donationUrl =
    (import.meta.env.VITE_DONATION_URL as string | undefined)?.trim() ||
    'https://trakteer.id/wellbeinghub';

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setActiveVideoId(null);
      return;
    }
    const customUrl = (
      import.meta.env.VITE_TUTORIALS_FEED_URL as string | undefined
    )?.trim();
    fetch(customUrl || '/tutorials.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: TutorialsFeed | null) => {
        if (data && typeof data === 'object') setFeed(data);
      })
      .catch(() => {
        // Offline fallback
      });
  }, [open]);

  const handleSubmitDonationConfirmation = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonorStatus(null);
    const trimmedEmail = donorEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setDonorStatus({
        ok: false,
        text: 'Masukkan alamat email Google yang valid agar Admin bisa mengenali donasi Anda.'
      });
      return;
    }
    setDonorSubmitting(true);
    const res = await submitPublicFeedback({
      senderName: donorNote.trim() || 'Donatur Wellbeing Hub',
      senderEmail: trimmedEmail,
      category: 'donation_confirmation',
      title: `Konfirmasi Donasi (${trimmedEmail})`,
      message:
        donorNote.trim() ||
        'Konfirmasi donasi sukarela melalui halaman Video & Donasi.'
    });
    setDonorSubmitting(false);
    if (!res.ok) {
      setDonorStatus({ ok: false, text: res.error ?? 'Gagal mengirim konfirmasi.' });
      return;
    }
    setDonorEmail('');
    setDonorNote('');
    setDonorStatus({
      ok: true,
      text: 'Terima kasih! Konfirmasi donasi & email Anda sudah terkirim ke Admin.'
    });
  };

  return (
    <BottomSheet open={open} onClose={onClose} title="Video Tutorial & Donasi">
      <div className="space-y-4 text-xs">
        {/* Video Tutorial In-App (Online Only, Tanpa Link Eksternal) */}
        <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white">
              <PlaySquare className="h-4 w-4 text-rose-600" />
              <span>Video Tutorial</span>
            </div>
            <span className="text-[10px] font-semibold text-slate-500">
              Putar di dalam aplikasi (butuh internet)
            </span>
          </div>

          {!isOnline && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>Tidak ada koneksi internet. Hubungkan internet untuk memutar video.</span>
            </div>
          )}

          <div className="space-y-2.5">
            {(feed.tutorials ?? []).map((t) => {
              const videoSrc = (t.videoUrl ?? '').trim();
              const isPlaying = activeVideoId === t.id && Boolean(videoSrc);
              return (
                <div
                  key={t.id}
                  className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      v{t.version}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 dark:text-white">{t.title}</p>

                  {videoSrc ? (
                    isPlaying ? (
                      isOnline ? (
                        <div
                          className="mx-auto aspect-[9/16] w-full max-w-[260px] select-none overflow-hidden rounded-xl border border-slate-200 bg-black dark:border-slate-700"
                          onContextMenu={(e) => e.preventDefault()}
                        >
                          <video
                            src={videoSrc}
                            controls
                            autoPlay
                            playsInline
                            controlsList="nodownload noplaybackrate"
                            disablePictureInPicture
                            onContextMenu={(e) => e.preventDefault()}
                            className="h-full w-full object-contain"
                          />
                        </div>
                      ) : (
                        <p className="text-[11px] text-rose-600">
                          Video membutuhkan koneksi internet untuk diputar.
                        </p>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={!isOnline}
                        onClick={() => setActiveVideoId(t.id)}
                        className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-[11px] font-bold text-white disabled:opacity-50"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Putar Video di Aplikasi</span>
                      </button>
                    )
                  ) : (
                    <p className="text-[10px] italic text-amber-700 dark:text-amber-300">
                      Video tutorial sedang disiapkan (file .mp4 akan di-host langsung di Vercel tanpa link eksternal).
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Donasi Sukarela (Trakteer) */}
        <section className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25">
          <div className="flex items-center gap-1.5 font-extrabold text-amber-900 dark:text-amber-200">
            <Coffee className="h-4 w-4" />
            <span>Dukung Pengembangan (Donasi Sukarela)</span>
          </div>
          {donationUrl ? (
            <a
              href={donationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 text-xs font-bold text-white"
            >
              <Coffee className="h-4 w-4" />
              <span>Dukung via Trakteer</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <p className="rounded-xl bg-white/80 p-2.5 text-[11px] text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
              Tautan donasi Trakteer akan ditambahkan segera.
            </p>
          )}

          {/* Form Opsional Konfirmasi Donasi ke Admin */}
          <form
            onSubmit={handleSubmitDonationConfirmation}
            className="space-y-2 border-t border-amber-200/80 pt-2.5 dark:border-amber-900/40"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-950 dark:text-amber-100">
              <Mail className="h-3.5 w-3.5" />
              <span>Sudah Berdonasi? Konfirmasi ke Admin (Opsional)</span>
            </div>
            <p className="text-[11px] leading-relaxed text-amber-900/85 dark:text-amber-200/90">
              Jika Anda menuliskan alamat email Google Anda, Admin akan menerima konfirmasi bahwa email tersebut yang berdonasi dan Anda berkesempatan mendapatkan akses ke buku-buku yang terkunci.
            </p>
            <input
              type="email"
              value={donorEmail}
              onChange={(e) => setDonorEmail(e.target.value)}
              placeholder="Email Google Anda (opsional, untuk akses buku terkunci)"
              className="min-h-[38px] w-full rounded-xl border border-amber-200 bg-white px-3 text-xs text-slate-900 dark:border-amber-800/60 dark:bg-slate-900 dark:text-white"
            />
            <input
              type="text"
              value={donorNote}
              onChange={(e) => setDonorNote(e.target.value)}
              placeholder="Nama di Trakteer / catatan / nominal (opsional)"
              className="min-h-[38px] w-full rounded-xl border border-amber-200 bg-white px-3 text-xs text-slate-900 dark:border-amber-800/60 dark:bg-slate-900 dark:text-white"
            />
            {donorStatus && (
              <p
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                  donorStatus.ok
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                }`}
              >
                {donorStatus.ok && <Check className="h-3.5 w-3.5 shrink-0" />}
                <span>{donorStatus.text}</span>
              </p>
            )}
            <button
              type="submit"
              disabled={!isOnline || donorSubmitting}
              className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 text-[11px] font-bold text-amber-900 active:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {donorSubmitting ? 'Mengirim Konfirmasi...' : 'Kirim Konfirmasi Donasi ke Admin'}
              </span>
            </button>
          </form>
        </section>

        {/* Ajak Orang Lain Bergabung */}
        <InviteButton variant="card" />
      </div>
    </BottomSheet>
  );
}
