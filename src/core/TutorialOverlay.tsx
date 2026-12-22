import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Sparkles, X } from 'lucide-react';

export interface TutorialStep {
  id: string;
  targetSelector: string;
  title: string;
  description: string;
  requireHub?: boolean;
}

export const APP_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'welcome_hub',
    targetSelector: '[data-tutorial="hub-grid"]',
    title: 'Selamat Datang di Mode Tutorial',
    description:
      'Semua data yang Anda coba di mode ini terpisah dari data asli dan akan otomatis terhapus saat tutorial selesai atau aplikasi ditutup.',
    requireHub: true
  },
  {
    id: 'theme_btn',
    targetSelector: '[data-tutorial="theme-btn"]',
    title: 'Tema Light & Dark Mode',
    description: 'Ketuk tombol ini untuk mengganti tampilan terang atau gelap sesuai kenyamanan mata.',
    requireHub: true
  },
  {
    id: 'backup_btn',
    targetSelector: '[data-tutorial="backup-btn"]',
    title: 'Backup & Reset Data',
    description:
      'Simpan cadangan data ke file JSON, pulihkan data, atau gunakan tombol Reset Semua Data jika ingin mengosongkan aplikasi.',
    requireHub: true
  },
  {
    id: 'guide_btn',
    targetSelector: '[data-tutorial="guide-btn"]',
    title: 'Panduan Kontekstual (?)',
    description:
      'Setiap modul punya tombol panduan (?) di pojok kanan atas yang menjelaskan cara pakai dan seluruh rumus perhitungannya.',
    requireHub: true
  },
  {
    id: 'profile_module',
    targetSelector: '[data-tutorial="module-profile"]',
    title: '1. Mulai dari Data Diri',
    description:
      'Isi tanggal lahir, tinggi/berat badan, kondisi kesehatan, & jadwal wajib pengisian data sekali di sini agar dipakai bersama modul Olahraga, Makanan, dan Jadwal.',
    requireHub: true
  },
  {
    id: 'planner_module',
    targetSelector: '[data-tutorial="module-planner"]',
    title: '2. Jadwal & Todo Terpadu',
    description:
      'Atur agenda & daftar tugas. Jadwal wajib isi data punya tombol "Selesaikan" yang langsung membuka form Data Diri, dan bentrok jadwal terdeteksi otomatis.',
    requireHub: true
  },
  {
    id: 'try_free',
    targetSelector: '[data-tutorial="tutorial-banner"]',
    title: 'Siap Mencoba Bebas!',
    description:
      'Anda bisa menekan "Selesai" sekarang untuk langsung hapus data tutorial, atau tutup panduan ini dan coba-coba isi data di modul mana pun — data tutorial otomatis terhapus saat Anda keluar.',
    requireHub: true
  }
];

interface TutorialOverlayProps {
  open: boolean;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onCloseVisualOnly: () => void;
  onExitAndWipe: () => void;
}

export function TutorialOverlay({
  open,
  stepIndex,
  onStepChange,
  onCloseVisualOnly,
  onExitAndWipe
}: TutorialOverlayProps) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = APP_TUTORIAL_STEPS[stepIndex];

  useEffect(() => {
    if (!open || !step) return;

    const measure = () => {
      const el = document.querySelector(step.targetSelector);
      if (!el) {
        setRect(null);
        return;
      }
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        const updated = document.querySelector(step.targetSelector);
        if (updated) {
          setRect(updated.getBoundingClientRect());
        }
      }, 180);
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, step]);

  if (!open || !step) return null;

  const isLast = stepIndex === APP_TUTORIAL_STEPS.length - 1;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 700;
  const showCardAbove = rect ? rect.top > viewportHeight * 0.48 : false;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      {/* Backdrop gelap bila target belum ditemukan */}
      {!rect && <div className="fixed inset-0 bg-slate-950/80" />}

      {/* Spotlight Cutout */}
      {rect && (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-emerald-400 transition-all duration-200"
          style={{
            top: Math.max(4, rect.top - 6),
            left: Math.max(4, rect.left - 6),
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.78)'
          }}
        />
      )}

      {/* Kartu Instruksi & Panah Penunjuk */}
      <div
        className="fixed left-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2"
        style={
          rect
            ? showCardAbove
              ? { bottom: Math.max(16, viewportHeight - rect.top + 18) }
              : { top: Math.min(viewportHeight - 210, rect.bottom + 18) }
            : { top: '32%' }
        }
      >
        {rect && !showCardAbove && (
          <div className="mb-1 flex justify-center">
            <ArrowUp className="h-6 w-6 animate-bounce text-emerald-400" />
          </div>
        )}

        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              <Sparkles className="h-3 w-3" />
              <span>
                Tutorial {stepIndex + 1} / {APP_TUTORIAL_STEPS.length}
              </span>
            </span>
            <button
              type="button"
              onClick={onCloseVisualOnly}
              className="rounded-lg p-1 text-slate-400 hover:text-white"
              aria-label="Tutup sorotan dan coba bebas"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <h3 className="mt-2 text-sm font-bold text-white">{step.title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">{step.description}</p>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onExitAndWipe}
              className="rounded-xl px-2.5 py-2 text-[11px] font-semibold text-rose-300 active:bg-slate-800"
            >
              Keluar &amp; Hapus
            </button>

            <div className="flex items-center gap-1.5">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={() => onStepChange(stepIndex - 1)}
                  className="flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-700 px-2.5 text-xs font-semibold text-slate-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Prev</span>
                </button>
              )}
              {isLast ? (
                <>
                  <button
                    type="button"
                    onClick={onCloseVisualOnly}
                    className="min-h-[36px] rounded-xl border border-emerald-500/50 px-2.5 text-xs font-semibold text-emerald-300"
                  >
                    Coba Bebas
                  </button>
                  <button
                    type="button"
                    onClick={onExitAndWipe}
                    className="min-h-[36px] rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950"
                  >
                    Selesai
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onStepChange(stepIndex + 1)}
                  className="flex min-h-[36px] items-center gap-1 rounded-xl bg-indigo-500 px-3 text-xs font-bold text-white"
                >
                  <span>Lanjut</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {rect && showCardAbove && (
          <div className="mt-1 flex justify-center">
            <ArrowDown className="h-6 w-6 animate-bounce text-emerald-400" />
          </div>
        )}
      </div>
    </div>
  );
}
