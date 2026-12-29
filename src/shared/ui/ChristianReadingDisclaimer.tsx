import { BookOpenCheck, ExternalLink, Info, Sparkles } from 'lucide-react';

interface ChristianReadingDisclaimerProps {
  sourceLabel?: string;
  showEvidenceButton?: boolean;
  onOpenEvidence?: () => void;
}

export function ChristianReadingDisclaimer({
  sourceLabel = 'GRII (Gereja Reformed Injili Indonesia) / STEMI',
  showEvidenceButton = true,
  onOpenEvidence
}: ChristianReadingDisclaimerProps) {
  const handleGoToEvidence = () => {
    if (onOpenEvidence) {
      onOpenEvidence();
      return;
    }
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem('wellbeing_bible_target_tab', 'evidence');
      window.dispatchEvent(
        new CustomEvent('wellbeing:open-module', {
          detail: { moduleId: 'bible_study' }
        })
      );
    }
  };

  return (
    <div className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs dark:border-amber-900/50 dark:bg-amber-950/25">
      {/* Ajakan Doa Sebelum Membaca */}
      <div className="flex items-start gap-2 rounded-xl bg-white/80 p-2.5 dark:bg-slate-900/70">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
          <strong className="text-amber-900 dark:text-amber-200">
            Doa Sebelum Membaca:
          </strong>{' '}
          Sebelum membaca, luangkan waktu sejenak untuk berdoa meminta pimpinan
          Roh Kudus agar dimampukan memahami kebenaran Firman Tuhan dengan hati
          yang terbuka dan bijaksana.
        </p>
      </div>

      {/* Sumber Bacaan & Website GRII */}
      <div className="space-y-1.5 px-0.5 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-slate-800 dark:text-slate-100">
            Sumber Bacaan:
          </span>
          <span>{sourceLabel}</span>
          <a
            href="https://grii.org"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 underline decoration-indigo-300 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
          >
            <span>grii.org</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://www.stemi.id"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 underline decoration-sky-300 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-300"
          >
            <span>stemi.id</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Catatan Netralitas & Standar Kebenaran */}
        <details className="rounded-xl border border-amber-200/80 bg-white/60 p-2.5 dark:border-amber-900/40 dark:bg-slate-900/50">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[11px] font-bold text-amber-900 dark:text-amber-200">
            <span className="flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 shrink-0" />
              <span>Catatan Sumber, Netralitas Gereja &amp; Standar Kebenaran</span>
            </span>
            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
              Baca
            </span>
          </summary>
          <div className="mt-2 space-y-1.5 border-t border-amber-200/60 pt-2 text-[11px] leading-relaxed text-slate-700 dark:border-amber-900/40 dark:text-slate-300">
            <p>
              Pencantuman sumber bacaan ini <strong>bukan</strong> untuk
              mendukung suatu gereja atau denominasi tertentu. Tujuannya agar
              bagi pembaca yang merasa terberkati oleh bacaan ini, tidak bingung
              atau kecewa apabila dialihkan ke gereja yang berbeda ajarannya,
              dan bagi yang memiliki pertanyaan dapat bertanya ke gereja yang
              ajarannya sejalan.
            </p>
            <p>
              Aplikasi ini tidak mengacu pada satu ajaran gereja tertentu, dan
              hingga versi terbaru saat ini pembuat aplikasi tidak memiliki
              kerja sama dengan gereja mana pun.
            </p>
            <p>
              <strong>Standar kebenaran</strong> yang dianut pembuat aplikasi
              adalah <strong>ALKITAB</strong>. Jika pembuat aplikasi lupa
              menulis sumber atau menurut Anda sumbernya kurang kredibel, Anda
              berhak menilai kebenarannya berdasarkan Alkitab. Jangan menerima
              ajaran begitu saja—penulis tidaklah sempurna dan bisa salah.
            </p>
            <p>
              Kebenaran Alkitab itu sendiri sangat boleh untuk dipertanyakan dan
              diuji secara jujur.
            </p>
          </div>
        </details>
      </div>

      {showEvidenceButton && (
        <button
          type="button"
          onClick={handleGoToEvidence}
          className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 text-[11px] font-bold text-amber-900 transition-colors active:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200"
        >
          <BookOpenCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Lihat Argumen &amp; Bukti Kebenaran Alkitab &rarr;</span>
        </button>
      )}
    </div>
  );
}
