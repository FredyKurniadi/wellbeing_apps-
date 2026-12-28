import { useState } from 'react';
import { Eye, EyeOff, Info, KeyRound, Lock, Sparkles } from 'lucide-react';
import { hasGeminiApiKey, saveGeminiApiKey } from '@shared/ai/geminiClient';
import { BottomSheet } from '@shared/ui/BottomSheet';

interface GeminiActionButtonProps {
  label: string;
  loadingLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  onAction: () => void | Promise<void>;
  className?: string;
}

/**
 * Tombol aksi Gemini 1-klik:
 * - Jika API Key sudah terisi -> langsung menjalankan `onAction`.
 * - Jika API Key belum diisi -> tampil terkunci (Lock) dengan keterangan
 *   "Klik untuk aktifkan" yang membuka form pengisian API Key + panduan (i).
 */
export function GeminiActionButton({
  label,
  loadingLabel = 'Memproses Gemini...',
  loading = false,
  disabled = false,
  onAction,
  className = ''
}: GeminiActionButtonProps) {
  const [unlocked, setUnlocked] = useState(() => hasGeminiApiKey());
  const [modalOpen, setModalOpen] = useState(false);
  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

  const isKeyPresent = unlocked || hasGeminiApiKey();

  const handleClick = () => {
    if (!isKeyPresent) {
      setModalOpen(true);
      return;
    }
    void onAction();
  };

  const handleSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!keyInput.trim()) return;
    saveGeminiApiKey(keyInput);
    setUnlocked(true);
    setModalOpen(false);
    setKeyInput('');
  };

  return (
    <>
      <button
        type="button"
        disabled={isKeyPresent && (loading || disabled)}
        onClick={handleClick}
        className={
          isKeyPresent
            ? `flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-50 dark:bg-emerald-600 ${className}`
            : `flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 rounded-xl border border-slate-300 bg-slate-100 px-3 py-1.5 text-slate-700 active:bg-slate-200 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 ${className}`
        }
      >
        {isKeyPresent ? (
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 shrink-0" />
            <span>{loading ? loadingLabel : label}</span>
          </span>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold">
              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{label}</span>
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
              Klik untuk aktifkan (API Key Gemini)
            </span>
          </>
        )}
      </button>

      <BottomSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Aktifkan Gemini AI (Opsional)"
      >
        <form onSubmit={handleSaveKey} className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-100">
              <KeyRound className="h-4 w-4 text-violet-600" />
              <span>API Key Gemini Pribadi</span>
            </label>
            <button
              type="button"
              onClick={() => setInfoOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg bg-violet-100 px-2 py-1 text-[11px] font-bold text-violet-800 dark:bg-violet-900/60 dark:text-violet-200"
            >
              <Info className="h-3.5 w-3.5" />
              <span>Cara Dapat Key</span>
            </button>
          </div>

          {infoOpen && (
            <div className="space-y-1.5 rounded-xl border border-violet-200 bg-violet-50/60 p-3 text-[11px] leading-relaxed text-slate-700 dark:border-violet-900/60 dark:bg-violet-950/30 dark:text-slate-200">
              <p className="font-bold">Cara Lengkap Mendapatkan API Key Gemini Gratis:</p>
              <ol className="list-decimal space-y-1 pl-4">
                <li>
                  Buka <strong>aistudio.google.com</strong> di browser lalu masuk dengan akun Google.
                </li>
                <li>
                  Pilih <strong>Get API key</strong> &rarr; <strong>Create API key</strong> (gratis
                  tanpa kartu kredit).
                </li>
                <li>
                  Jika muncul <em>&ldquo;Choose an imported project&rdquo;</em>:
                  <ul className="mt-0.5 list-disc space-y-0.5 pl-4">
                    <li>
                      Klik <strong>Import projects</strong>. Jika daftarnya masih kosong, buka{' '}
                      <strong>console.cloud.google.com</strong> &rarr; ketuk{' '}
                      <strong>Create Project</strong> (cukup isi nama bebas, mis.{' '}
                      <code>wellbeing-ai</code>, lalu klik <strong>Create</strong> —{' '}
                      <strong>tidak perlu</strong> membuat OAuth, Client ID/Key, atau billing).
                    </li>
                    <li>
                      Kembali ke AI Studio &rarr; klik <strong>Import projects</strong> &rarr;
                      centang project tadi &rarr; <strong>Import</strong>, lalu pilih project
                      tersebut.
                    </li>
                  </ul>
                </li>
                <li>
                  Klik <strong>Create key</strong>, salin kuncinya (diawali <code>AIza...</code>),
                  lalu tempel di kolom di bawah.
                </li>
              </ol>
              <p className="pt-1 text-[10px] text-slate-500 dark:text-slate-400">
                Pemilihan model (<code>gemini-2.5-flash</code> / <code>flash-lite</code>) diatur
                otomatis oleh sistem. Tanpa API Key, tombol <em>Salin Prompt &amp; Paste Manual</em>{' '}
                tetap berfungsi 100%.
              </p>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <input
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Tempel API Key Gemini (AIza...) di sini"
              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              aria-label={showKey ? 'Sembunyikan' : 'Tampilkan'}
            >
              {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={!keyInput.trim()}
            className="min-h-[44px] w-full rounded-xl bg-violet-600 text-xs font-bold text-white disabled:opacity-45"
          >
            Simpan &amp; Aktifkan Gemini
          </button>
        </form>
      </BottomSheet>
    </>
  );
}
