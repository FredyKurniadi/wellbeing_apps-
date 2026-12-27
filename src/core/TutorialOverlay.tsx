import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Info, Sparkles, X } from 'lucide-react';

export interface TutorialStep {
  id: string;
  targetSelector: string;
  title: string;
  description: string;
  notes: string;
}

export const TUTORIAL_STEPS_BY_MODULE: Record<string, TutorialStep[]> = {
  hub: [
    {
      id: 'hub_grid',
      targetSelector: '[data-tutorial="hub-grid"]',
      title: 'Beranda Aplikasi (Hub)',
      description:
        'Semua aplikasi terpisah dalam kartu fokus 2 kolom agar layar HP tetap lega dan nyaman satu tangan.',
      notes: 'Anda sedang di Mode Tutorial terisolasi: semua isian percobaan otomatis terhapus saat keluar atau menutup aplikasi.'
    },
    {
      id: 'hub_theme',
      targetSelector: '[data-tutorial="theme-btn"]',
      title: 'Tema Light & Dark Mode',
      description: 'Ketuk ikon ini untuk mengganti tampilan terang atau gelap.',
      notes: 'Pilihan tema tersimpan lokal di perangkat.'
    },
    {
      id: 'hub_backup',
      targetSelector: '[data-tutorial="backup-btn"]',
      title: 'Backup, Pulihkan, & Reset Data',
      description:
        'Ekspor cadangan ke JSON, impor kembali di perangkat lain, atau tekan Reset Semua Data jika ingin menghapus semua data coba-coba.',
      notes: 'Disarankan export JSON berkala sebelum mengganti HP atau menghapus aplikasi.'
    },
    {
      id: 'hub_version',
      targetSelector: '[data-tutorial="version-btn"]',
      title: 'Cek Versi & Riwayat Update',
      description:
        'Lihat nomor versi aplikasi saat ini beserta daftar pembaruan fitur, lalu salin catatannya untuk dikirim ke teman.',
      notes: 'Gunakan tombol Salin Catatan Update agar teman tahu apa yang baru di versi terbaru.'
    },
    {
      id: 'hub_guide',
      targetSelector: '[data-tutorial="guide-btn"]',
      title: 'Panduan Kontekstual (?)',
      description:
        'Setiap aplikasi memiliki tombol (?) sendiri berisi cara pakai, template CSV, dan seluruh rumus perhitungan.',
      notes: 'Anda juga bisa menjalankan Coba Tutorial dari dalam masing-masing aplikasi.'
    }
  ],
  profile: [
    {
      id: 'prof_tabs',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Data Diri Terpusat (3 Tab)',
      description:
        'Tab "Data Diri" menyimpan tanggal lahir (umur otomatis), tinggi/berat, cedera, & kondisi kesehatan. Tab "Harian & Bulanan" memisahkan log harian dan evaluasi bulanan.',
      notes: 'Data di sini otomatis dibaca oleh modul Olahraga, Makanan, Smart Band, & Jadwal.'
    },
    {
      id: 'prof_guide',
      targetSelector: '[data-tutorial="guide-btn"]',
      title: 'Foto Progres & Jadwal Wajib',
      description:
        'Di Tab Harian & Bulanan, pilih foto tubuh lalu tekan "Simpan Foto Progres" (maks 1 foto/bulan). Ketuk riwayat foto atau riwayat bulanan kapan saja untuk melihat & mengedit.',
      notes: 'Saat form Harian/Bulanan disubmit, jadwal wajib di Planner otomatis ditandai Selesai beserta ringkasannya.'
    }
  ],
  lesson_learnt: [
    {
      id: 'll_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Lesson Learnt Harian',
      description:
        'Catat poin pembelajaran harian dengan tanggal pengisian (default hari ini, bisa diubah ke hari lampau) serta kategori khusus.',
      notes: 'Kategori yang masih berisi catatan dilindungi dari penghapusan agar data tidak hilang.'
    }
  ],
  finance: [
    {
      id: 'fin_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Keuangan & Arus Kas',
      description:
        'Catat Transaksi Terealisasi (Operasi/Investasi/Pendanaan), log Opsi Keputusan (Opportunity Cost) dengan fitur Exit ke Cash, serta Hutang-Piutang.',
      notes: 'Seluruh rumus saldo, rasio arus kas, dan grafik tersedia di tombol Panduan (?).'
    }
  ],
  bible_study: [
    {
      id: 'bs_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Baca Alkitab & Progres 66 Kitab',
      description:
        'Simpan ringkasan perikop, terjemahan, & link eksternal, lihat info penulis/sejarah kitab, pantau progres 66 kitab, dan gunakan panduan baca deterministik.',
      notes: 'Tanggal baca default hari ini dan dapat diisi mundur untuk bacaan hari sebelumnya.'
    }
  ],
  planner: [
    {
      id: 'pl_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Jadwal & Todo Terpadu',
      description:
        'Atur jadwal sekali/berulang dengan deteksi bentrok (bisa pilih paralel, geser jadwal baru, atau geser jadwal lama) serta Todo backlog + sub-checklist.',
      notes: 'Jadwal wajib isi data memiliki tombol "Selesaikan" yang langsung membuka Data Diri, dan jadwal selesai menampilkan ringkasan isian yang bisa diedit.'
    }
  ],
  study: [
    {
      id: 'st_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Modul Belajar + Pomodoro + Prompt AI',
      description:
        'Gunakan Pomodoro Timer, Todo Belajar (terhubung ke Jadwal), serta alur Prompt AI 2 tahap + Reader Markdown/LaTeX/Kode untuk belajar mandiri.',
      notes: 'Semua tombol Salin Prompt mendukung fallback clipboard di HP/Android.'
    }
  ],
  workout: [
    {
      id: 'wo_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Olahraga & Kebugaran',
      description:
        'Jalankan Timer Sesi terstruktur (melihat daftar gerakan sebelum/sedang/sesudah + rest timer), Cek Kondisi Pra-Latihan, Prompt AI JSON, & Panduan Otot/Nutrisi.',
      notes: 'Hanya sesi yang menyelesaikan minimal 1 set yang dicatat ke Riwayat Sesi.'
    }
  ],
  nutrition: [
    {
      id: 'nu_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Makanan & Minuman',
      description:
        'Catat makanan & air minum (per ½ gelas / 1 gelas / ml kecil), cek dampak makanan kurang sehat vs batas aman harian, skor kepatuhan saran, serta rekap H/M/B.',
      notes: 'Baik catatan makanan maupun air minum masuk ke histori dan bisa dihapus jika salah input.'
    }
  ],
  smart_band: [
    {
      id: 'sb_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Laporan Smart Band (Opsional)',
      description:
        'Catat manual atau import CSV metrik langkah, tidur, RHR, SpO2 untuk menghitung Skor Kesiapan & Sleep Debt.',
      notes: 'Semua data bersifat opsional. Template CSV siap download tersedia di Tab Panduan atau tombol (?).'
    }
  ],
  prompt_builder: [
    {
      id: 'pb_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Prompt Studio (Rakit, Pustaka, & Buat)',
      description:
        'Rakit prompt dengan multi-pilih Framework, Rules, Pipelines, Skills, lampiran file, dan format Markdown/XML. Bagikan atau import preset lewat Tab Pustaka.',
      notes: 'Preset bawaan untuk Laporan/Sitasi, Matematika LaTeX, Ibadah/CG, & Ask-First sudah siap dipakai.'
    }
  ],
  mistake_tracker: [
    {
      id: 'mt_main',
      targetSelector: '[data-tutorial="module-content"]',
      title: 'Tracker Kesalahan / Dosa Harian',
      description:
        'Hitung berapa kali suatu kesalahan terulang sepanjang hari dengan tombol +1/-1, lihat rekap pengulangan, dan aktifkan pengingat evaluasi malam custom.',
      notes: 'Anda bisa menambah pilihan kesalahan baru dan mengubah jam pengingat malam di Tab Pengingat & Pilihan.'
    }
  ]
};

interface TutorialOverlayProps {
  open: boolean;
  moduleId: string;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onCloseVisualOnly: () => void;
  onExitAndWipe: () => void;
}

export function TutorialOverlay({
  open,
  moduleId,
  stepIndex,
  onStepChange,
  onCloseVisualOnly,
  onExitAndWipe
}: TutorialOverlayProps) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const steps = TUTORIAL_STEPS_BY_MODULE[moduleId] ?? TUTORIAL_STEPS_BY_MODULE.hub;
  const step = steps[stepIndex] ?? steps[0];

  useEffect(() => {
    if (!open || !step) return;

    const updateRect = () => {
      const el = document.querySelector(step.targetSelector);
      if (!el) {
        setRect(null);
        return;
      }
      setRect(el.getBoundingClientRect());
    };

    const el = document.querySelector(step.targetSelector);
    if (el) {
      el.scrollIntoView({ behavior: 'auto', block: 'center' });
    }
    const raf = window.requestAnimationFrame(updateRect);
    const timer = window.setTimeout(updateRect, 120);

    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [open, step, moduleId, stepIndex]);

  if (!open || !step) return null;

  const isLast = stepIndex >= steps.length - 1;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 760;

  const pad = 6;
  const spotTop = rect ? Math.max(0, rect.top - pad) : 0;
  const spotLeft = rect ? Math.max(0, rect.left - pad) : 0;
  const spotRight = rect ? Math.min(vw, rect.right + pad) : 0;
  const spotBottom = rect ? Math.min(vh, rect.bottom + pad) : 0;
  const spotW = Math.max(0, spotRight - spotLeft);
  const spotH = Math.max(0, spotBottom - spotTop);

  // Tempatkan kartu instruksi di sisi yang paling lega
  const spaceBelow = vh - spotBottom;
  const spaceAbove = spotTop;
  const placeAtTop = rect ? spaceAbove > spaceBelow && spaceBelow < 240 : false;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true">
      {/* 4 panel gelap presisi mengelilingi area terang */}
      {rect ? (
        <>
          <div
            className="fixed left-0 right-0 top-0 bg-slate-950/75"
            style={{ height: spotTop }}
          />
          <div
            className="fixed left-0 right-0 bottom-0 bg-slate-950/75"
            style={{ top: spotBottom }}
          />
          <div
            className="fixed left-0 bg-slate-950/75"
            style={{ top: spotTop, height: spotH, width: spotLeft }}
          />
          <div
            className="fixed right-0 bg-slate-950/75"
            style={{ top: spotTop, height: spotH, left: spotRight }}
          />
          <div
            className="pointer-events-none fixed rounded-2xl border-2 border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.45)]"
            style={{ top: spotTop, left: spotLeft, width: spotW, height: spotH }}
          />
        </>
      ) : (
        <div className="fixed inset-0 bg-slate-950/80" />
      )}

      {/* Kartu Instruksi + Notes */}
      <div
        className="fixed left-1/2 z-50 w-[min(92vw,390px)] -translate-x-1/2"
        style={
          rect
            ? placeAtTop
              ? { top: Math.max(16, spotTop - 250) }
              : { top: Math.min(vh - 250, spotBottom + 12) }
            : { top: '28%' }
        }
      >
        <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4 text-white shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              <Sparkles className="h-3 w-3" />
              <span>
                Tutorial {stepIndex + 1} / {steps.length}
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
          <p className="mt-1 text-xs leading-relaxed text-slate-200">{step.description}</p>

          <div className="mt-2 flex items-start gap-1.5 rounded-xl bg-slate-800/90 p-2 text-[11px] text-sky-200">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span>
              <strong>Catatan:</strong> {step.notes}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onExitAndWipe}
              className="rounded-xl px-2 py-2 text-[11px] font-semibold text-rose-300 active:bg-slate-800"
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
      </div>
    </div>
  );
}
