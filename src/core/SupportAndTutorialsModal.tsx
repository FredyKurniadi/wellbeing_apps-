import { useEffect, useState } from 'react';
import { Coffee, ExternalLink, PlaySquare, Smartphone } from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';

interface TutorialEntry {
  id: string;
  version: string;
  title: string;
  duration?: string;
  youtubeUrl?: string;
  status?: 'planned' | 'published';
  notes?: string;
}

interface TutorialsFeed {
  playlistUrl?: string;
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
  const donationUrl =
    (import.meta.env.VITE_DONATION_URL as string | undefined)?.trim() || '';
  const envPlaylistUrl =
    (import.meta.env.VITE_YOUTUBE_PLAYLIST_URL as string | undefined)?.trim() || '';

  useEffect(() => {
    if (!open) return;
    const customUrl = (
      import.meta.env.VITE_TUTORIALS_FEED_URL as string | undefined
    )?.trim();
    fetch(customUrl || '/tutorials.json', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: TutorialsFeed | null) => {
        if (data && typeof data === 'object') setFeed(data);
      })
      .catch(() => {
        // Offline fallback: tetap tampilkan panduan HP
      });
  }, [open]);

  const playlistUrl = envPlaylistUrl || feed.playlistUrl?.trim() || '';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Video Tutorial & Dukung Aplikasi"
    >
      <div className="space-y-4 text-xs">
        {/* Video Tutorial per Versi */}
        <section className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white">
              <PlaySquare className="h-4 w-4 text-rose-600" />
              <span>Video Tutorial per Versi (YouTube)</span>
            </div>
            {playlistUrl && (
              <a
                href={playlistUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[10px] font-bold text-white"
              >
                <span>Buka Playlist</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>

          <div className="space-y-2">
            {(feed.tutorials ?? []).map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    v{t.version}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {t.duration || (t.status === 'planned' ? 'Rencana' : 'Tersedia')}
                  </span>
                </div>
                <p className="mt-1 font-bold text-slate-900 dark:text-white">
                  {t.title}
                </p>
                {t.notes && (
                  <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                    {t.notes}
                  </p>
                )}
                {t.youtubeUrl ? (
                  <a
                    href={t.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 underline"
                  >
                    <span>Tonton Video</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <p className="mt-1 text-[10px] italic text-amber-700 dark:text-amber-300">
                    Video sedang direncanakan (akan diunggah ke playlist YouTube).
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Langkah di HP Pengguna */}
        <section className="space-y-1.5 rounded-2xl border border-sky-200 bg-sky-50/60 p-3.5 dark:border-sky-900/50 dark:bg-sky-950/20">
          <div className="flex items-center gap-1.5 font-extrabold text-sky-900 dark:text-sky-200">
            <Smartphone className="h-4 w-4" />
            <span>Cara Install di HP (PWA Vercel)</span>
          </div>
          <ol className="list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
            <li>Buka alamat web Vercel aplikasi ini di Chrome HP Android.</li>
            <li>
              Ketuk menu <strong>⋮</strong> (kanan atas) &rarr; pilih{' '}
              <strong>Tambahkan ke layar utama / Install app</strong>.
            </li>
            <li>
              Jika sebelumnya memakai localhost/APK lama, export backup JSON dari
              aplikasi lama lalu import ke PWA Vercel.
            </li>
          </ol>
          <p className="rounded-lg bg-white/70 px-2.5 py-1.5 text-[11px] font-semibold text-sky-900 dark:bg-slate-900/60 dark:text-sky-200">
            Update dilakukan otomatis saat ada koneksi internet.
          </p>
        </section>

        {/* Donasi Sukarela */}
        <section className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900/50 dark:bg-amber-950/25">
          <div className="flex items-center gap-1.5 font-extrabold text-amber-900 dark:text-amber-200">
            <Coffee className="h-4 w-4" />
            <span>Dukung Pengembangan (Donasi Sukarela)</span>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
            Aplikasi ini gratis tanpa iklan dan data tersimpan di HP Anda sendiri.
            Jika aplikasi ini bermanfaat, Anda dapat mendukung pengembangan secara
            sukarela.
          </p>
          {donationUrl ? (
            <a
              href={donationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 text-xs font-bold text-white"
            >
              <Coffee className="h-4 w-4" />
              <span>Kirim Dukungan (Traktir Kopi / Donasi)</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <p className="rounded-xl bg-white/80 p-2.5 text-[11px] text-slate-600 dark:bg-slate-900/70 dark:text-slate-300">
              Tautan donasi publik (<em>Buy Me a Coffee / Saweria / Trakteer</em>)
              belum dikonfigurasi di environment Vercel (<code>VITE_DONATION_URL</code>).
            </p>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}
