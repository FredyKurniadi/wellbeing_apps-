import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Maximize2,
  Minimize2,
  PlaySquare,
  RefreshCw,
  WifiOff
} from 'lucide-react';

interface BookVideoPlayerProps {
  src: string;
  title: string;
  isOnline: boolean;
}

export function BookVideoPlayer({ src, title, isOnline }: BookVideoPlayerProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Muat video ke RAM (Blob URL) saat dibuka, dan langsung hapus dari RAM saat ditutup / selesai
  useEffect(() => {
    if (!open || !isOnline) {
      setBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;
    const controller = new AbortController();

    const loadToRam = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(src, {
          cache: 'no-store',
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/html')) {
          throw new Error('Video belum tersedia di server (tunggu beberapa detik lalu coba lagi).');
        }
        const blob = await res.blob();
        if (cancelled) return;
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
      } catch (err) {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) {
          return;
        }
        setError(
          err instanceof Error
            ? `Gagal memuat video: ${err.message}`
            : 'Gagal memuat video dari server.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadToRam();

    return () => {
      cancelled = true;
      controller.abort();
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, isOnline, src, reloadTick]);

  // Sinkronkan status fullscreen & kunci orientasi sesuai rasio video (portrait/landscape)
  useEffect(() => {
    const onFullscreenChange = () => {
      const active = document.fullscreenElement === containerRef.current;
      setIsFullscreen(active);
      if (!active) {
        try {
          (screen.orientation as { unlock?: () => void } | undefined)?.unlock?.();
        } catch {
          // Abaikan jika browser tidak mendukung unlock
        }
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    const videoEl = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;

    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => undefined);
      return;
    }

    if (el && el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        try {
          const lockFn = (
            screen.orientation as { lock?: (o: string) => Promise<void> } | undefined
          )?.lock;
          if (lockFn) {
            await lockFn.call(screen.orientation, orientation);
          }
        } catch {
          // Sebagian browser HP tidak mengizinkan lock tanpa PWA standalone
        }
        return;
      } catch {
        // Fallback ke iOS webkitEnterFullscreen
      }
    }

    if (videoEl?.webkitEnterFullscreen) {
      videoEl.webkitEnterFullscreen();
    }
  };

  return (
    <div className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/25">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 text-left text-xs font-extrabold text-indigo-800 dark:text-indigo-200"
      >
        <span className="flex items-center gap-2">
          <PlaySquare className="h-4 w-4 shrink-0" />
          <span>{title}</span>
        </span>
        <span className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1 text-[10px] font-bold text-white">
          {open ? 'Tutup Video' : 'Putar Video'}
        </span>
      </button>

      {open && (
        <div className="mt-2.5 space-y-2">
          {!isOnline ? (
            <p className="flex items-center gap-1.5 rounded-lg bg-amber-50 p-2.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>Video membutuhkan koneksi internet (dimuat ke RAM, tidak disimpan di perangkat).</span>
            </p>
          ) : loading ? (
            <div className="flex min-h-[160px] flex-col items-center justify-center gap-2 rounded-xl bg-slate-900 text-xs text-slate-200">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-400" />
              <span>Memuat video ke RAM...</span>
            </div>
          ) : error ? (
            <div className="space-y-2 rounded-xl bg-rose-50 p-3 text-[11px] text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
              <p className="font-semibold">{error}</p>
              <button
                type="button"
                onClick={() => setReloadTick((t) => t + 1)}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Coba Muat Ulang</span>
              </button>
            </div>
          ) : blobUrl ? (
            <div
              ref={containerRef}
              className={`relative flex flex-col items-center justify-center overflow-hidden rounded-xl bg-black ${
                isFullscreen ? 'h-screen w-screen' : ''
              }`}
            >
              <video
                ref={videoRef}
                src={blobUrl}
                controls
                playsInline
                controlsList="nodownload"
                onContextMenu={(e) => e.preventDefault()}
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  if (v.videoWidth > 0 && v.videoHeight > 0) {
                    setOrientation(
                      v.videoHeight >= v.videoWidth ? 'portrait' : 'landscape'
                    );
                  }
                }}
                onEnded={() => {
                  if (document.fullscreenElement) {
                    void document.exitFullscreen().catch(() => undefined);
                  }
                }}
                className={
                  isFullscreen
                    ? orientation === 'portrait'
                      ? 'h-full w-auto max-w-full object-contain'
                      : 'h-auto w-full max-h-full object-contain'
                    : orientation === 'portrait'
                      ? 'max-h-[480px] w-auto max-w-full rounded-xl'
                      : 'aspect-video w-full rounded-xl'
                }
              />
              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                className="absolute right-2.5 top-2.5 flex items-center gap-1 rounded-lg bg-black/70 px-2.5 py-1.5 text-[10px] font-bold text-white backdrop-blur-xs"
                aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh sesuai orientasi video'}
              >
                {isFullscreen ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" />
                    <span>Keluar</span>
                  </>
                ) : (
                  <>
                    <Maximize2 className="h-3.5 w-3.5" />
                    <span>
                      Fullscreen ({orientation === 'portrait' ? 'Portrait' : 'Landscape'})
                    </span>
                  </>
                )}
              </button>
            </div>
          ) : null}
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Video dimuat sementara di RAM saat ditonton dan otomatis dihapus saat ditutup.
          </p>
        </div>
      )}
    </div>
  );
}
