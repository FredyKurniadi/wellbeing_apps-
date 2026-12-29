import { useEffect, useState } from 'react';
import { Coffee, ExternalLink, PlaySquare } from 'lucide-react';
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
        // Offline fallback
      });
  }, [open]);

  const playlistUrl = envPlaylistUrl || feed.playlistUrl?.trim() || '';

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Video Tutorial & Donasi"
    >
      <div className="space-y-4 text-xs">
        {/* Video Tutorial (YouTube) */}
        <section className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-extrabold text-slate-900 dark:text-white">
              <PlaySquare className="h-4 w-4 text-rose-600" />
              <span>Video Tutorial (YouTube)</span>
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
                    {t.duration || (t.status === 'planned' ? 'Segera' : 'Tersedia')}
                  </span>
                </div>
                <p className="mt-1 font-bold text-slate-900 dark:text-white">
                  {t.title}
                </p>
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
                    Video siap diunggah ke Playlist YouTube.
                  </p>
                )}
              </div>
            ))}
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
        </section>
      </div>
    </BottomSheet>
  );
}
