import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FilePlus2,
  FolderUp,
  History,
  Layers,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
  Trash2,
  Wand2
} from 'lucide-react';
import { generateId } from '@shared/categories/categoryService';
import {
  callGeminiStateless,
  runGeminiChatTurn,
  type GeminiTurn
} from '@shared/ai/geminiClient';
import { GeminiActionButton } from '@shared/ui/GeminiActionButton';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { EmptyState } from '@shared/ui/EmptyState';
import { SimpleMarkdown } from '@shared/ui/SimpleMarkdown';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import {
  addPromptComponent,
  assemblePrompt,
  buildComponentGeneratorPrompt,
  buildCrossAiReviewPrompt,
  buildSessionAFollowUpFromReview,
  clearPromptHistoryOutput,
  createEmptyDraft,
  deletePromptComponent,
  deletePromptHistoryItem,
  deletePromptTemplate,
  exportPromptBundle,
  extractRefinedPromptFromReview,
  importPromptBundle,
  loadPromptBuilderState,
  recordPromptHistory,
  savePromptBuilderState,
  savePromptTemplate,
  updatePromptComponent,
  updatePromptTemplate
} from './promptBuilderService';
import {
  PROMPT_KIND_META,
  type PromptBuilderState,
  type PromptComponentKind,
  type PromptDraftInput,
  type PromptVariableDef
} from './types';

type SubTab = 'builder' | 'library' | 'create' | 'review';

const ALL_KINDS: PromptComponentKind[] = [
  'framework',
  'skill',
  'rule',
  'pipeline',
  'always_do',
  'avoid',
  'output_format',
  'good_example',
  'bad_example'
];

export function PromptBuilderScreen() {
  const [state, setState] = useState<PromptBuilderState>(() => loadPromptBuilderState());
  const [activeTab, setActiveTab] = useState<SubTab>('builder');
  const [toast, setToast] = useState<string | null>(null);

  // Builder Draft State
  const [draft, setDraft] = useState<PromptDraftInput>(() => createEmptyDraft());
  const [builderCatFilter, setBuilderCatFilter] = useState<string>('Semua');
  const [openKinds, setOpenKinds] = useState<Record<string, boolean>>({
    framework: true,
    rule: true
  });

  // Modals / BottomSheets in Builder & Library
  const [saveTplOpen, setSaveTplOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [tplName, setTplName] = useState('');
  const [tplCategory, setTplCategory] = useState(state.categories[0] ?? 'Umum');
  const [tplDesc, setTplDesc] = useState('');
  const [tplError, setTplError] = useState<string | null>(null);

  const [historyOpen, setHistoryOpen] = useState(false);

  // Library State
  const [libraryView, setLibraryView] = useState<'components' | 'templates'>('components');
  const [libCatFilter, setLibCatFilter] = useState<string>('Semua');
  const [libKindFilter, setLibKindFilter] = useState<string>('all');
  const [importSheetOpen, setImportSheetOpen] = useState(false);
  const [rawImportText, setRawImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  // Create / Edit Component State
  const [createMode, setCreateMode] = useState<'manual' | 'ai'>('manual');
  const [editingCompId, setEditingCompId] = useState<string | null>(null);
  const [compKind, setCompKind] = useState<PromptComponentKind>('rule');
  const [compCategory, setCompCategory] = useState<string>(state.categories[0] ?? 'Umum');
  const [compNewCategory, setCompNewCategory] = useState('');
  const [compTitle, setCompTitle] = useState('');
  const [compContent, setCompContent] = useState('');
  const [compVars, setCompVars] = useState<PromptVariableDef[]>([]);
  const [compError, setCompError] = useState<string | null>(null);

  // AI Component Generator State
  const [aiKinds, setAiKinds] = useState<PromptComponentKind[]>(['rule', 'skill']);
  const [aiAllowMultiple, setAiAllowMultiple] = useState(true);
  const [aiCategory, setAiCategory] = useState<string>(state.categories[0] ?? 'Umum');
  const [aiGoal, setAiGoal] = useState('');
  const [aiAskClarify, setAiAskClarify] = useState(true);
  const [aiExtraFields, setAiExtraFields] = useState('');
  const [aiGenPrompt, setAiGenPrompt] = useState('');
  const [aiPasteImport, setAiPasteImport] = useState('');
  const [aiImportErr, setAiImportErr] = useState<string | null>(null);

  // Cross-AI Review & Refine State (Dual Isolated Gemini Sessions A & B)
  const [reviewOldPrompt, setReviewOldPrompt] = useState('');
  const [reviewAiOutput, setReviewAiOutput] = useState('');
  const [reviewComplaint, setReviewComplaint] = useState('');
  const [reviewCriticPrompt, setReviewCriticPrompt] = useState('');
  const [reviewRawResult, setReviewRawResult] = useState('');
  const [sessionAHistory, setSessionAHistory] = useState<GeminiTurn[]>([]);
  const [sessionAOutput, setSessionAOutput] = useState('');
  const [readingOutputModal, setReadingOutputModal] = useState<{
    title: string;
    content: string;
  } | null>(null);
  const [geminiSessionBusy, setGeminiSessionBusy] = useState<
    null | 'session_a' | 'session_b' | 'refine_a'
  >(null);
  const sessionAOutputRef = useRef<HTMLDivElement | null>(null);
  const reviewResultRef = useRef<HTMLDivElement | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'component' | 'template';
    id: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    savePromptBuilderState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const backRef = useRef({
    activeTab,
    saveTplOpen,
    historyOpen,
    importSheetOpen,
    deleteTarget
  });
  backRef.current = {
    activeTab,
    saveTplOpen,
    historyOpen,
    importSheetOpen,
    deleteTarget
  };

  useEffect(() => {
    const onBack = (ev: Event) => {
      const cur = backRef.current;
      if (cur.deleteTarget) {
        ev.preventDefault();
        setDeleteTarget(null);
        return;
      }
      if (cur.saveTplOpen) {
        ev.preventDefault();
        setSaveTplOpen(false);
        return;
      }
      if (cur.historyOpen) {
        ev.preventDefault();
        setHistoryOpen(false);
        return;
      }
      if (cur.importSheetOpen) {
        ev.preventDefault();
        setImportSheetOpen(false);
        return;
      }
      if (cur.activeTab !== 'builder') {
        ev.preventDefault();
        setActiveTab('builder');
      }
    };
    window.addEventListener('wellbeing:back', onBack);
    return () => window.removeEventListener('wellbeing:back', onBack);
  }, []);

  const assembled = useMemo(
    () => assemblePrompt(draft, state.components),
    [draft, state.components]
  );

  const toggleComponentId = (id: string) => {
    setDraft((prev) => {
      const exists = prev.selectedComponentIds.includes(id);
      return {
        ...prev,
        selectedComponentIds: exists
          ? prev.selectedComponentIds.filter((x) => x !== id)
          : [...prev.selectedComponentIds, id]
      };
    });
  };

  const addAttachmentRow = () => {
    setDraft((prev) => ({
      ...prev,
      attachments: [
        ...prev.attachments,
        { id: generateId('att'), fileName: '', purpose: '' }
      ]
    }));
  };

  const updateAttachmentRow = (
    id: string,
    field: 'fileName' | 'purpose',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      attachments: prev.attachments.map((a) =>
        a.id === id ? { ...a, [field]: value } : a
      )
    }));
  };

  const removeAttachmentRow = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.id !== id)
    }));
  };

  const handleCopyFinalPrompt = async () => {
    if (!assembled.prompt) {
      setToast('Isi minimal Tugas Utama atau pilih komponen dahulu.');
      return;
    }
    const ok = await copyTextToClipboard(assembled.prompt);
    setState((prev) => recordPromptHistory(prev, draft, assembled.prompt));
    setToast(
      ok
        ? 'Prompt tersalin & dicatat ke riwayat!'
        : 'Gagal salin otomatis, silakan salin dari kotak pratinjau.'
    );
  };

  const handleShareComponents = async (
    comps: typeof state.components,
    tpls: typeof state.templates = [],
    label = 'Preset'
  ) => {
    const bundle = exportPromptBundle(comps, tpls);
    const ok = await copyTextToClipboard(bundle);
    setToast(
      ok
        ? `${label} tersalin! Siap dikirim ke orang lain.`
        : 'Gagal menyalin bundle ke clipboard.'
    );
  };

  const handleSaveManualComponent = (e: React.FormEvent) => {
    e.preventDefault();
    setCompError(null);
    const finalCat =
      compCategory === '__NEW__' ? compNewCategory.trim() || 'Umum' : compCategory;

    if (editingCompId) {
      const res = updatePromptComponent(state, editingCompId, {
        kind: compKind,
        category: finalCat,
        title: compTitle,
        content: compContent,
        variables: compVars
      });
      if (!res.ok) {
        setCompError(res.error ?? 'Gagal memperbarui komponen.');
        return;
      }
      setState(res.state);
      setEditingCompId(null);
      setCompTitle('');
      setCompContent('');
      setCompVars([]);
      setToast('Komponen diperbarui!');
      setActiveTab('library');
      return;
    }

    const res = addPromptComponent(state, {
      kind: compKind,
      category: finalCat,
      title: compTitle,
      content: compContent,
      variables: compVars
    });
    if (!res.ok || !res.component) {
      setCompError(res.error ?? 'Gagal menyimpan komponen.');
      return;
    }
    setState(res.state);
    setCompTitle('');
    setCompContent('');
    setCompVars([]);
    setCompNewCategory('');
    setToast('Komponen disimpan ke Pustaka!');
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 max-w-xs -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg dark:bg-slate-800">
          {toast}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('builder')}
          className={`min-h-[40px] rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'builder'
              ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Rakit
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`min-h-[40px] rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'library'
              ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Pustaka ({state.components.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('create')}
          className={`min-h-[40px] rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'create'
              ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          {editingCompId ? 'Edit' : 'Buat'}
        </button>
        <button
          type="button"
          onClick={() => {
            if (!reviewOldPrompt.trim() && assembled.prompt) {
              setReviewOldPrompt(assembled.prompt);
            }
            setActiveTab('review');
          }}
          className={`min-h-[40px] rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'review'
              ? 'bg-white text-amber-700 shadow-sm dark:bg-slate-900 dark:text-amber-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Review AI
        </button>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: RAKIT PROMPT */}
      {/* ========================================================= */}
      {activeTab === 'builder' && (
        <div className="space-y-4">
          {editingTemplateId && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs dark:border-amber-800 dark:bg-amber-950/40">
              <span className="font-semibold text-amber-900 dark:text-amber-200">
                Mode Edit Template: <strong>{tplName}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  setEditingTemplateId(null);
                  setTplName('');
                  setTplDesc('');
                }}
                className="font-bold text-rose-600"
              >
                Batal
              </button>
            </div>
          )}

          {/* Quick Template & History Bar */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTplError(null);
                if (!editingTemplateId) {
                  setTplName('');
                  setTplDesc('');
                }
                setSaveTplOpen(true);
              }}
              className="flex min-h-[36px] items-center gap-1 rounded-xl bg-indigo-50 px-2.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              <span>{editingTemplateId ? 'Perbarui Template' : 'Simpan Template'}</span>
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <History className="h-3.5 w-3.5" />
              <span>Riwayat ({state.history.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDraft(createEmptyDraft());
                setToast('Form prompt dikosongkan.');
              }}
              className="flex min-h-[36px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {/* Template Cepat */}
          {state.templates.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Muat Paket / Template Cepat
              </p>
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {state.templates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setDraft({
                        ...createEmptyDraft(),
                        ...tpl.draft,
                        attachments: tpl.draft.attachments.map((a) => ({ ...a })),
                        selectedComponentIds: [...tpl.draft.selectedComponentIds],
                        variableValues: { ...tpl.draft.variableValues },
                        customByKind: { ...tpl.draft.customByKind }
                      });
                      setToast(`Template "${tpl.name}" dimuat!`);
                    }}
                    className="shrink-0 rounded-xl border border-indigo-200 bg-indigo-50/50 px-3 py-2 text-left dark:border-indigo-900/60 dark:bg-indigo-950/30"
                  >
                    <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      {tpl.name}
                    </p>
                    <p className="text-[10px] text-indigo-700 dark:text-indigo-400">
                      {tpl.category}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tugas Utama & Konteks */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-100">
                Apa yang Perlu Dikerjakan AI (Tugas Utama)
              </label>
              <textarea
                rows={3}
                value={draft.task}
                onChange={(e) => setDraft((p) => ({ ...p, task: e.target.value }))}
                placeholder="Contoh: Analisis laporan keuangan Q3 di lampiran dan buatkan rekomendasi efisiensi biaya..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                Konteks Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={draft.context}
                onChange={(e) => setDraft((p) => ({ ...p, context: e.target.value }))}
                placeholder="Latar belakang, kondisi saat ini, batasan waktu/biaya, dll."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </section>

          {/* Lampiran File (Nama File + Digunakan untuk apa) */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Paperclip className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                  File yang Dilampirkan ke AI (Opsional)
                </h2>
              </div>
              <button
                type="button"
                onClick={addAttachmentRow}
                className="flex min-h-[34px] items-center gap-1 rounded-lg bg-slate-100 px-2.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah File</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Catat nama file (PDF, Excel, gambar, contoh laporan) yang akan Anda unggah langsung
              di chat AI beserta fungsinya.
            </p>
            {draft.attachments.map((att) => (
              <div
                key={att.id}
                className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/50"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={att.fileName}
                    onChange={(e) => updateAttachmentRow(att.id, 'fileName', e.target.value)}
                    placeholder="Nama file (mis. laporan_q3.pdf)"
                    className="min-h-[36px] flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => removeAttachmentRow(att.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-600"
                    aria-label="Hapus lampiran"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={att.purpose}
                  onChange={(e) => updateAttachmentRow(att.id, 'purpose', e.target.value)}
                  placeholder="Digunakan untuk apa? (mis. Sumber data utama / Contoh format gaya penulisan)"
                  className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            ))}
          </section>

          {/* Komponen Multi-Select per Kategori/Kasus */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                  Komponen Prompt (Pilih 0, 1, atau Banyak)
                </h2>
              </div>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {draft.selectedComponentIds.length} aktif
              </span>
            </div>

            {/* Filter Kategori Kasus */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {['Semua', ...state.categories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setBuilderCatFilter(cat)}
                  className={`min-h-[30px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                    builderCatFilter === cat
                      ? 'bg-slate-900 text-white dark:bg-indigo-600'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              {ALL_KINDS.map((kind) => {
                const meta = PROMPT_KIND_META[kind];
                const isOpen = Boolean(openKinds[kind]);
                const allOfKind = state.components.filter((c) => c.kind === kind);
                const visibleOfKind =
                  builderCatFilter === 'Semua'
                    ? allOfKind
                    : allOfKind.filter(
                        (c) => c.category === builderCatFilter || c.category === 'Umum'
                      );
                const selectedCount = allOfKind.filter((c) =>
                  draft.selectedComponentIds.includes(c.id)
                ).length;
                const hasCustom = Boolean((draft.customByKind[kind] ?? '').trim());

                return (
                  <div
                    key={kind}
                    className="rounded-xl border border-slate-200 dark:border-slate-700"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenKinds((prev) => ({ ...prev, [kind]: !prev[kind] }))
                      }
                      className="flex min-h-[42px] w-full items-center justify-between gap-2 px-3 py-2 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          {meta.label}
                        </span>
                        {(selectedCount > 0 || hasCustom) && (
                          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            {selectedCount + (hasCustom ? 1 : 0)}
                          </span>
                        )}
                      </div>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="space-y-2.5 border-t border-slate-100 p-3 dark:border-slate-800">
                        {visibleOfKind.length === 0 ? (
                          <p className="text-[11px] text-slate-500">
                            Belum ada preset di kategori ini. Tulis manual di bawah atau buat di
                            Tab Buat Komponen.
                          </p>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {visibleOfKind.map((comp) => {
                              const active = draft.selectedComponentIds.includes(comp.id);
                              return (
                                <button
                                  key={comp.id}
                                  type="button"
                                  onClick={() => toggleComponentId(comp.id)}
                                  className={`flex min-h-[34px] items-center gap-1 rounded-lg border px-2.5 py-1 text-left text-[11px] font-semibold transition-colors ${
                                    active
                                      ? 'border-indigo-600 bg-indigo-600 text-white'
                                      : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                                  }`}
                                >
                                  {active && <Check className="h-3 w-3 shrink-0" />}
                                  <span>{comp.title}</span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <textarea
                          rows={2}
                          value={draft.customByKind[kind] ?? ''}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              customByKind: {
                                ...prev.customByKind,
                                [kind]: e.target.value
                              }
                            }))
                          }
                          placeholder={`Tambahan khusus ${meta.shortLabel} (opsional)...`}
                          className="w-full rounded-lg border border-slate-200 p-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Dynamic Variables requested by selected Rules/Pipelines */}
          {assembled.activeVariables.length > 0 && (
            <section className="space-y-2.5 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
              <h2 className="text-xs font-bold text-amber-900 dark:text-amber-300">
                Isian Tambahan dari Komponen Terpilih
              </h2>
              {assembled.activeVariables.map((v) => (
                <div key={v.key}>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    {v.label}
                  </label>
                  <input
                    type="text"
                    value={draft.variableValues[v.key] ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        variableValues: {
                          ...prev.variableValues,
                          [v.key]: e.target.value
                        }
                      }))
                    }
                    placeholder={v.placeholder ?? `Isi ${v.label}...`}
                    className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              ))}
            </section>
          )}

          {/* Rekomendasi & Hasil yang Diharapkan */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-100">
                Rekomendasi / Arahan Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={draft.recommendation}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, recommendation: e.target.value }))
                }
                placeholder="Mis. Prioritaskan solusi berbiaya rendah atau gunakan bahasa Indonesia formal."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-slate-100">
                Apa yang Diharapkan (Kriteria Sukses, Opsional)
              </label>
              <textarea
                rows={2}
                value={draft.expectedOutcome}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, expectedOutcome: e.target.value }))
                }
                placeholder="Mis. Jawaban bisa langsung dipresentasikan ke tim tanpa perlu edit besar."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </section>

          {/* Output Prompt Siap Kirim */}
          <section className="space-y-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xs font-bold text-indigo-950 dark:text-indigo-200">
                  Prompt Siap Kirim ke AI
                </h2>
                <p className="text-[10px] text-slate-500">
                  {assembled.wordCount} kata • {assembled.charCount} karakter
                </p>
              </div>
              <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, outputStyle: 'markdown' }))}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                    draft.outputStyle === 'markdown'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Markdown
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, outputStyle: 'xml' }))}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                    draft.outputStyle === 'xml'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  XML Tags
                </button>
              </div>
            </div>

            <textarea
              readOnly
              rows={8}
              value={
                assembled.prompt ||
                'Isi Tugas Utama atau pilih komponen di atas untuk melihat hasil prompt siap kirim...'
              }
              className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-[11px] leading-relaxed dark:border-slate-700 dark:bg-slate-900"
            />

            <button
              type="button"
              onClick={handleCopyFinalPrompt}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-xs font-bold text-white active:bg-indigo-700"
            >
              <Copy className="h-4 w-4" />
              <span>Salin Prompt Siap Kirim</span>
            </button>

            <div className="space-y-2 pt-1">
              <GeminiActionButton
                label="Jalankan di Gemini (Session A Terisolasi)"
                loadingLabel="Menjalankan Session A..."
                loading={geminiSessionBusy === 'session_a'}
                disabled={geminiSessionBusy !== null || !assembled.prompt}
                className="bg-violet-600 dark:bg-violet-600"
                onAction={async () => {
                  if (!assembled.prompt) {
                    setToast('Isi minimal Tugas Utama atau pilih komponen dahulu.');
                    return;
                  }
                  setGeminiSessionBusy('session_a');
                  const res = await callGeminiStateless(assembled.prompt);
                  setGeminiSessionBusy(null);
                  if (!res.ok || !res.text) {
                    setToast(res.error ?? 'Gagal memanggil Gemini (Session A).');
                    return;
                  }
                    setSessionAHistory(res.nextHistory ?? []);
                    setSessionAOutput(res.text);
                    setState((prev) =>
                      recordPromptHistory(prev, draft, assembled.prompt, new Date(), res.text)
                    );
                    setToast('Jawaban Gemini (Session A) diterima & tersimpan di Riwayat!');
                  }}
                />

              {sessionAOutput && (
                <div
                  ref={sessionAOutputRef}
                  className="space-y-2.5 rounded-xl border border-violet-200 bg-violet-50/40 p-3 dark:border-violet-900/50 dark:bg-violet-950/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-bold text-violet-900 dark:text-violet-200">
                      Output Akhir Session A ({Math.floor(sessionAHistory.length / 2)} putaran):
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setReadingOutputModal({
                            title: draft.task.trim() || 'Output Akhir Session A',
                            content: sessionAOutput
                          })
                        }
                        className="rounded-lg bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white dark:bg-sky-600"
                      >
                        Baca Penuh
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextToClipboard(sessionAOutput);
                          setToast(ok ? 'Output akhir tersalin!' : 'Gagal salin.');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-violet-300 bg-white px-2.5 py-1 text-[10px] font-bold text-violet-800 dark:border-violet-700 dark:bg-slate-800 dark:text-violet-200"
                      >
                        <Copy className="h-3 w-3" />
                        <span>Salin Output</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReviewOldPrompt(assembled.prompt);
                          setReviewAiOutput(sessionAOutput);
                          setActiveTab('review');
                        }}
                        className="rounded-lg bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Nilai di Session B &rarr;
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSessionAOutput('');
                          setSessionAHistory([]);
                          setToast('Output Session A dihapus.');
                        }}
                        className="rounded-lg border border-rose-200 px-2 py-1 text-[10px] font-bold text-rose-600 dark:border-rose-900/50"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                  <div className="max-h-[460px] overflow-y-auto rounded-xl border border-violet-200 bg-white p-3.5 text-sm dark:border-violet-800 dark:bg-slate-900">
                    <SimpleMarkdown content={sessionAOutput} />
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: PUSTAKA & BAGIKAN */}
      {/* ========================================================= */}
      {activeTab === 'library' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                const comps =
                  libCatFilter === 'Semua'
                    ? state.components
                    : state.components.filter((c) => c.category === libCatFilter);
                const tpls =
                  libCatFilter === 'Semua'
                    ? state.templates
                    : state.templates.filter((t) => t.category === libCatFilter);
                void handleShareComponents(
                  comps,
                  tpls,
                  `Paket ${libCatFilter} (${comps.length} komponen)`
                );
              }}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white active:bg-indigo-700"
            >
              <Share2 className="h-4 w-4" />
              <span>Salin Paket</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setImportError(null);
                setRawImportText('');
                setImportSheetOpen(true);
              }}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FolderUp className="h-4 w-4" />
              <span>Import dari Teman</span>
            </button>
          </div>

          {/* Toggle Komponen vs Template */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setLibraryView('components')}
              className={`min-h-[36px] rounded-lg text-[11px] font-bold ${
                libraryView === 'components'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Komponen ({state.components.length})
            </button>
            <button
              type="button"
              onClick={() => setLibraryView('templates')}
              className={`min-h-[36px] rounded-lg text-[11px] font-bold ${
                libraryView === 'templates'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Template Utuh ({state.templates.length})
            </button>
          </div>

          {/* Filter Kategori */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {['Semua', ...state.categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setLibCatFilter(cat)}
                className={`min-h-[30px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                  libCatFilter === cat
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {libraryView === 'components' ? (
            <div className="space-y-2.5">
              <select
                value={libKindFilter}
                onChange={(e) => setLibKindFilter(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">Semua Jenis Komponen</option>
                {ALL_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {PROMPT_KIND_META[k].label}
                  </option>
                ))}
              </select>

              {state.components
                .filter(
                  (c) =>
                    (libCatFilter === 'Semua' || c.category === libCatFilter) &&
                    (libKindFilter === 'all' || c.kind === libKindFilter)
                )
                .map((comp) => (
                  <article
                    key={comp.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {PROMPT_KIND_META[comp.kind].shortLabel}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {comp.category}
                      </span>
                      {comp.variables && comp.variables.length > 0 && (
                        <span className="rounded bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                          {comp.variables.length} isian form
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      {comp.title}
                    </h3>
                    <p className="mt-1 whitespace-pre-line text-xs text-slate-600 dark:text-slate-300">
                      {comp.content}
                    </p>
                    <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          void handleShareComponents([comp], [], comp.title)
                        }
                        className="flex min-h-[34px] items-center gap-1 rounded-lg bg-indigo-50 px-2.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Salin Bagikan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCompId(comp.id);
                          setCompKind(comp.kind);
                          setCompCategory(comp.category);
                          setCompNewCategory('');
                          setCompTitle(comp.title);
                          setCompContent(comp.content);
                          setCompVars(comp.variables ? [...comp.variables] : []);
                          setCompError(null);
                          setCreateMode('manual');
                          setActiveTab('create');
                        }}
                        className="flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            type: 'component',
                            id: comp.id,
                            title: comp.title
                          })
                        }
                        className="flex min-h-[34px] items-center px-2 text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {state.templates
                .filter((t) => libCatFilter === 'Semua' || t.category === libCatFilter)
                .map((tpl) => (
                  <article
                    key={tpl.id}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {tpl.category}
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {tpl.name}
                    </h3>
                    {tpl.description && (
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                        {tpl.description}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTemplateId(null);
                          setDraft({
                            ...createEmptyDraft(),
                            ...tpl.draft,
                            attachments: tpl.draft.attachments.map((a) => ({ ...a })),
                            selectedComponentIds: [...tpl.draft.selectedComponentIds],
                            variableValues: { ...tpl.draft.variableValues },
                            customByKind: { ...tpl.draft.customByKind }
                          });
                          setActiveTab('builder');
                          setToast(`Template "${tpl.name}" dimuat!`);
                        }}
                        className="min-h-[34px] rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white"
                      >
                        Pakai
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTemplateId(tpl.id);
                          setTplName(tpl.name);
                          setTplCategory(tpl.category);
                          setTplDesc(tpl.description ?? '');
                          setDraft({
                            ...createEmptyDraft(),
                            ...tpl.draft,
                            attachments: tpl.draft.attachments.map((a) => ({ ...a })),
                            selectedComponentIds: [...tpl.draft.selectedComponentIds],
                            variableValues: { ...tpl.draft.variableValues },
                            customByKind: { ...tpl.draft.customByKind }
                          });
                          setActiveTab('builder');
                          setToast('Ubah kombinasi Skill/Rule/dll di Rakit Prompt, lalu tekan Perbarui Template.');
                        }}
                        className="flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleShareComponents([], [tpl], tpl.name)
                        }
                        className="flex min-h-[34px] items-center gap-1 rounded-lg bg-indigo-50 px-2.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Bagikan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteTarget({
                            type: 'template',
                            id: tpl.id,
                            title: tpl.name
                          })
                        }
                        className="flex min-h-[34px] items-center px-2 text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 3: BUAT / GENERATE KOMPONEN */}
      {/* ========================================================= */}
      {activeTab === 'create' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setCreateMode('manual')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-[11px] font-bold ${
                createMode === 'manual'
                  ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              <span>Form Terstruktur</span>
            </button>
            <button
              type="button"
              onClick={() => setCreateMode('ai')}
              className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg text-[11px] font-bold ${
                createMode === 'ai'
                  ? 'bg-white text-violet-700 shadow-sm dark:bg-slate-900 dark:text-violet-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Generate via AI Web</span>
            </button>
          </div>

          {createMode === 'manual' ? (
            <form
              onSubmit={handleSaveManualComponent}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Jenis Komponen
                  </label>
                  <select
                    value={compKind}
                    onChange={(e) =>
                      setCompKind(e.target.value as PromptComponentKind)
                    }
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {ALL_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {PROMPT_KIND_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Kategori / Kasus
                  </label>
                  <select
                    value={compCategory}
                    onChange={(e) => setCompCategory(e.target.value)}
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {state.categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    <option value="__NEW__">+ Kategori Baru...</option>
                  </select>
                </div>
              </div>

              {compCategory === '__NEW__' && (
                <input
                  type="text"
                  value={compNewCategory}
                  onChange={(e) => setCompNewCategory(e.target.value)}
                  placeholder="Nama kategori/kasus baru (mis. Desain UI/UX)"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              )}

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Judul Komponen
                </label>
                <input
                  type="text"
                  value={compTitle}
                  onChange={(e) => setCompTitle(e.target.value)}
                  placeholder="Mis. Rule Verifikasi Angka Keuangan"
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Isi Instruksi / Langkah
                </label>
                <textarea
                  rows={4}
                  value={compContent}
                  onChange={(e) => setCompContent(e.target.value)}
                  placeholder="Tulis instruksi lengkap. Gunakan {{nama_isian}} jika ingin meminta input form ke pengguna saat komponen ini dipilih."
                  className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              {/* Optional Dynamic Form Variables */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Pertanyaan Form Tambahan (Opsional)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCompVars((prev) => [
                        ...prev,
                        {
                          key: `isian_${prev.length + 1}`,
                          label: '',
                          placeholder: ''
                        }
                      ])
                    }
                    className="rounded-lg bg-white px-2 py-1 text-[10px] font-bold text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300"
                  >
                    + Tambah Isian
                  </button>
                </div>
                {compVars.map((v, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5">
                    <input
                      type="text"
                      value={v.key}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^a-zA-Z0-9_]/g, '_');
                        setCompVars((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, key: clean } : item
                          )
                        );
                      }}
                      placeholder="key"
                      className="col-span-4 min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    />
                    <input
                      type="text"
                      value={v.label}
                      onChange={(e) =>
                        setCompVars((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Pertanyaan untuk user..."
                      className="col-span-6 min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCompVars((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="col-span-2 flex items-center justify-center text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {compError && (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {compError}
                </p>
              )}

              <div className="flex gap-2">
                {editingCompId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCompId(null);
                      setCompTitle('');
                      setCompContent('');
                      setCompVars([]);
                    }}
                    className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Batal Edit
                  </button>
                )}
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 rounded-xl bg-indigo-600 text-xs font-bold text-white"
                >
                  {editingCompId ? 'Simpan Perubahan' : 'Simpan ke Pustaka'}
                </button>
              </div>
            </form>
          ) : (
            /* MODE B: FORM GENERATE KOMPONEN VIA AI WEB */
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <label className="mb-1.5 block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Pilih Jenis Komponen (Bisa lebih dari 1)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_KINDS.map((k) => {
                    const active = aiKinds.includes(k);
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() =>
                          setAiKinds((prev) =>
                            prev.includes(k)
                              ? prev.length > 1
                                ? prev.filter((x) => x !== k)
                                : prev
                              : [...prev, k]
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          active
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {PROMPT_KIND_META[k].shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <select
                value={aiCategory}
                onChange={(e) => setAiCategory(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                {state.categories.map((c) => (
                  <option key={c} value={c}>
                    Kategori: {c}
                  </option>
                ))}
              </select>

              <textarea
                rows={2}
                value={aiGoal}
                onChange={(e) => setAiGoal(e.target.value)}
                placeholder="Jelaskan komponen yang ingin dibuat AI (mis. Paket Skill + Rule + Pipeline untuk review jurnal ilmiah)..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />

              <input
                type="text"
                value={aiExtraFields}
                onChange={(e) => setAiExtraFields(e.target.value)}
                placeholder="Isian form yang perlu ditanyakan ke user (opsional, mis. format sitasi, target jurnal)"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
              />

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={aiAllowMultiple}
                  onChange={(e) => setAiAllowMultiple(e.target.checked)}
                />
                <span>
                  Izinkan AI membuat lebih dari 1 Skill / Rule / Framework sekaligus
                </span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={aiAskClarify}
                  onChange={(e) => setAiAskClarify(e.target.checked)}
                />
                <span>
                  Minta AI ajukan pertanyaan klarifikasi dulu jika konteks kurang
                </span>
              </label>

              <button
                type="button"
                onClick={async () => {
                  const p = buildComponentGeneratorPrompt({
                    kinds: aiKinds,
                    category: aiCategory,
                    goal: aiGoal,
                    allowMultiple: aiAllowMultiple,
                    askClarifyingFirst: aiAskClarify,
                    extraFieldsHint: aiExtraFields
                  });
                  setAiGenPrompt(p);
                  const ok = await copyTextToClipboard(p);
                  setToast(
                    ok
                      ? 'Prompt Generator tersalin! Kirim ke AI web lalu tempel hasilnya di bawah.'
                      : 'Prompt Generator dibuat di bawah.'
                  );
                }}
                className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 text-xs font-bold text-white"
              >
                <Sparkles className="h-4 w-4" />
                <span>Buat &amp; Salin Prompt Generator</span>
              </button>

              {aiGenPrompt && (
                <textarea
                  readOnly
                  rows={5}
                  value={aiGenPrompt}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800"
                />
              )}

              <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Tempel Hasil JSON dari AI Web
                </label>
                <textarea
                  rows={4}
                  value={aiPasteImport}
                  onChange={(e) => setAiPasteImport(e.target.value)}
                  placeholder="Tempel blok ===WELLBEING_PROMPT_SHARE_START=== ... dari AI di sini..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800"
                />
                {aiImportErr && (
                  <p className="text-xs text-rose-600">{aiImportErr}</p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAiImportErr(null);
                    const res = importPromptBundle(state, aiPasteImport);
                    if (!res.ok) {
                      setAiImportErr(res.error ?? 'Gagal import hasil AI.');
                      return;
                    }
                    setState(res.state);
                    setAiPasteImport('');
                    setToast(
                      `Berhasil import ${res.importedComponents} komponen ke Pustaka!`
                    );
                    setActiveTab('library');
                  }}
                  className="min-h-[42px] w-full rounded-xl bg-emerald-600 text-xs font-bold text-white"
                >
                  Simpan Hasil AI ke Pustaka
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 4: REVIEW & PERBAIKI PROMPT LINTAS-AI */}
      {/* ========================================================= */}
      {activeTab === 'review' && (() => {
        const parsedReview = extractRefinedPromptFromReview(reviewRawResult);
        return (
          <div className="space-y-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <p className="font-bold">Alur Kritik &amp; Perbaikan Lintas-AI:</p>
              <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[11px]">
                <li>Tempel Prompt Lama dan Jawaban AI Pertama di bawah.</li>
                <li>
                  Salin Prompt Penilai lalu kirim ke <strong>AI LAIN</strong> (berbeda dari AI
                  pertama, mis. jika tadi ChatGPT → kirim ke Gemini/Claude).
                </li>
                <li>
                  Tempel hasil kritik &amp; Prompt Baru dari AI Penilai di Langkah 3, lalu salin
                  Prompt Baru untuk dikirim ke AI awal atau sesi AI baru.
                </li>
              </ol>
            </div>

            {/* Langkah 1: Prompt Lama + Output AI Pertama */}
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                  1. Prompt Lama &amp; Keluaran AI Pertama
                </h2>
                {assembled.prompt && (
                  <button
                    type="button"
                    onClick={() => setReviewOldPrompt(assembled.prompt)}
                    className="rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300"
                  >
                    Ambil dari Rakit
                  </button>
                )}
              </div>
              <textarea
                rows={4}
                value={reviewOldPrompt}
                onChange={(e) => setReviewOldPrompt(e.target.value)}
                placeholder="Tempel prompt lama yang Anda kirimkan..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <textarea
                rows={5}
                value={reviewAiOutput}
                onChange={(e) => setReviewAiOutput(e.target.value)}
                placeholder="Tempel jawaban/keluaran dari AI pertama yang ingin dinilai..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <input
                type="text"
                value={reviewComplaint}
                onChange={(e) => setReviewComplaint(e.target.value)}
                placeholder="Apa yang terasa kurang/salah? (opsional, mis. terlalu normatif, rumus salah)"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
              />

              <button
                type="button"
                onClick={async () => {
                  const p = buildCrossAiReviewPrompt({
                    oldPrompt: reviewOldPrompt,
                    aiOutput: reviewAiOutput,
                    userComplaint: reviewComplaint
                  });
                  setReviewCriticPrompt(p);
                  const ok = await copyTextToClipboard(p);
                  setToast(
                    ok
                      ? 'Prompt Penilai tersalin! Kirimkan ke AI LAIN (bukan AI pertama).'
                      : 'Prompt Penilai dibuat di bawah.'
                  );
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 text-xs font-bold text-white active:bg-amber-700"
              >
                <Copy className="h-4 w-4" />
                <span>2. Salin Prompt Penilai (Kirim ke AI Lain)</span>
              </button>

              <GeminiActionButton
                label="2b. Nilai Langsung di Gemini (Session B Terpisah)"
                loadingLabel="Menilai di Session B..."
                loading={geminiSessionBusy === 'session_b'}
                disabled={
                  geminiSessionBusy !== null || !reviewOldPrompt.trim() || !reviewAiOutput.trim()
                }
                className="bg-violet-600 dark:bg-violet-600"
                onAction={async () => {
                  if (!reviewOldPrompt.trim() || !reviewAiOutput.trim()) {
                    setToast('Isi Prompt Lama dan Keluaran AI Pertama terlebih dahulu.');
                    return;
                  }
                  const p = buildCrossAiReviewPrompt({
                    oldPrompt: reviewOldPrompt,
                    aiOutput: reviewAiOutput,
                    userComplaint: reviewComplaint
                  });
                  setReviewCriticPrompt(p);
                  setGeminiSessionBusy('session_b');
                  // WAJIB stateless/session terpisah (Session B) agar bebas bias Session A
                  const res = await callGeminiStateless(p);
                  setGeminiSessionBusy(null);
                  if (!res.ok || !res.text) {
                    setToast(res.error ?? 'Gagal menilai di Session B.');
                    return;
                  }
                  setReviewRawResult(res.text);
                  setToast('Penilaian dari Session B (Terisolasi) diterima!');
                  window.setTimeout(() => {
                    reviewResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }, 80);
                }}
              />

              {reviewCriticPrompt && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Kirimkan prompt di bawah ini ke AI LAIN (berbeda dari AI yang menjawab tadi):
                  </p>
                  <textarea
                    readOnly
                    rows={5}
                    value={reviewCriticPrompt}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-[10px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              )}
            </section>

            {/* Langkah 3: Tempel Hasil AI Penilai & Salin Prompt Baru */}
            <section
              ref={reviewResultRef}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                3. Hasil Kritik AI Penilai &amp; Lanjut ke Session A
              </h2>
              <textarea
                rows={5}
                value={reviewRawResult}
                onChange={(e) => setReviewRawResult(e.target.value)}
                placeholder="Tempel seluruh balasan dari AI Penilai di sini (otomatis terisi jika memakai tombol 2b)..."
                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
              />

              {parsedReview.critique && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  <p className="mb-2 font-bold text-slate-900 dark:text-white">
                    Penilaian &amp; Kritik AI Penilai:
                  </p>
                  <SimpleMarkdown content={parsedReview.critique} />
                </div>
              )}

              {parsedReview.refinedPrompt && (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                  <p className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300">
                    Prompt Baru Siap Kirim (Salin &amp; kirim ke AI yang dulu dipakai atau AI
                    session baru):
                  </p>
                  <textarea
                    readOnly
                    rows={6}
                    value={parsedReview.refinedPrompt}
                    className="w-full rounded-xl border border-emerald-200 bg-white p-2.5 font-mono text-[11px] dark:border-emerald-800 dark:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(parsedReview.refinedPrompt);
                      setToast(
                        ok
                          ? 'Prompt Baru tersalin! Kirim ke AI awal atau buka AI session baru.'
                          : 'Gagal salin otomatis.'
                      );
                    }}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white"
                  >
                    <Copy className="h-4 w-4" />
                    <span>Salin Prompt Baru untuk AI Awal / Sesi Baru</span>
                  </button>
                </div>
              )}

              {reviewRawResult.trim() && (
                <GeminiActionButton
                  label={
                    sessionAHistory.length > 0
                      ? 'Lanjut ke Session A dengan Hasil Kritik Ini'
                      : 'Jalankan Hasil Kritik/Prompt Baru di Session A'
                  }
                  loadingLabel="Mengirim ke Session A..."
                  loading={geminiSessionBusy === 'refine_a'}
                  disabled={geminiSessionBusy !== null}
                  className="bg-indigo-600 dark:bg-indigo-600"
                  onAction={async () => {
                    const followUpPrompt = buildSessionAFollowUpFromReview({
                      oldPrompt: reviewOldPrompt,
                      rawReview: reviewRawResult,
                      hasSessionAHistory: sessionAHistory.length > 0
                    });
                    if (!followUpPrompt) {
                      setToast('Hasil kritik masih kosong.');
                      return;
                    }
                    setGeminiSessionBusy('refine_a');
                    const res =
                      sessionAHistory.length > 0
                        ? await runGeminiChatTurn(sessionAHistory, followUpPrompt)
                        : await callGeminiStateless(followUpPrompt);
                    setGeminiSessionBusy(null);
                    if (!res.ok || !res.text) {
                      setToast(res.error ?? 'Gagal mengirim ke Session A.');
                      return;
                    }
                    setSessionAHistory(res.nextHistory ?? []);
                    setSessionAOutput(res.text);
                    setState((prev) =>
                      recordPromptHistory(
                        prev,
                        draft,
                        parsedReview.refinedPrompt || followUpPrompt,
                        new Date(),
                        res.text
                      )
                    );
                    setActiveTab('builder');
                    setToast('Hasil perbaikan Session A diperbarui & disimpan ke Riwayat!');
                    window.setTimeout(() => {
                      sessionAOutputRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center'
                      });
                    }, 100);
                  }}
                />
              )}
            </section>
          </div>
        );
      })()}

      {/* SAVE / UPDATE TEMPLATE SHEET */}
      <BottomSheet
        open={saveTplOpen}
        onClose={() => setSaveTplOpen(false)}
        title={
          editingTemplateId
            ? 'Perbarui Template Prompt'
            : 'Simpan Sebagai Template Prompt'
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setTplError(null);
            if (editingTemplateId) {
              const res = updatePromptTemplate(state, editingTemplateId, {
                name: tplName,
                category: tplCategory,
                description: tplDesc,
                draft
              });
              if (!res.ok) {
                setTplError(res.error ?? 'Gagal memperbarui template.');
                return;
              }
              setState(res.state);
              setEditingTemplateId(null);
              setSaveTplOpen(false);
              setToast('Template berhasil diperbarui!');
              return;
            }
            const res = savePromptTemplate(state, {
              name: tplName,
              category: tplCategory,
              description: tplDesc,
              draft
            });
            if (!res.ok) {
              setTplError(res.error ?? 'Gagal menyimpan template.');
              return;
            }
            setState(res.state);
            setSaveTplOpen(false);
            setToast('Template tersimpan di Pustaka!');
          }}
          className="space-y-3"
        >
          <input
            type="text"
            value={tplName}
            onChange={(e) => setTplName(e.target.value)}
            placeholder="Nama Template (mis. Review Paper Penelitian)"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <select
            value={tplCategory}
            onChange={(e) => setTplCategory(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            {state.categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={tplDesc}
            onChange={(e) => setTplDesc(e.target.value)}
            placeholder="Deskripsi singkat (opsional)"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          {tplError && <p className="text-xs text-rose-600">{tplError}</p>}
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-indigo-600 text-xs font-bold text-white"
          >
            Simpan Template
          </button>
        </form>
      </BottomSheet>

      {/* IMPORT FROM FRIEND SHEET */}
      <BottomSheet
        open={importSheetOpen}
        onClose={() => setImportSheetOpen(false)}
        title="Import Preset / Template dari Teman"
      >
        <div className="space-y-3">
          <textarea
            rows={6}
            value={rawImportText}
            onChange={(e) => setRawImportText(e.target.value)}
            placeholder="Tempel teks hasil Salin Bagikan dari teman di sini..."
            className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800"
          />
          {importError && <p className="text-xs text-rose-600">{importError}</p>}
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              const res = importPromptBundle(state, rawImportText);
              if (!res.ok) {
                setImportError(res.error ?? 'Gagal import data.');
                return;
              }
              setState(res.state);
              setImportSheetOpen(false);
              setToast(
                `Berhasil import ${res.importedComponents} komponen & ${res.importedTemplates} template!`
              );
            }}
            className="min-h-[44px] w-full rounded-xl bg-indigo-600 text-xs font-bold text-white"
          >
            Import Sekarang
          </button>
        </div>
      </BottomSheet>

      {/* HISTORY SHEET */}
      <BottomSheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Riwayat 15 Prompt Terakhir"
      >
        {state.history.length === 0 ? (
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="Belum ada riwayat"
            description="Setiap prompt yang Anda salin akan tercatat otomatis di sini."
          />
        ) : (
          <div className="space-y-2.5">
            {state.history.map((item) => (
              <div
                key={item.id}
                className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => deletePromptHistoryItem(prev, item.id));
                      setToast('Riwayat dihapus.');
                    }}
                    className="shrink-0 rounded-lg p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                    aria-label="Hapus riwayat"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {item.finalOutput && (
                  <p className="line-clamp-2 rounded-lg bg-violet-50/60 p-2 text-[11px] text-slate-700 dark:bg-violet-950/20 dark:text-slate-300">
                    {item.finalOutput}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setDraft({
                        ...createEmptyDraft(),
                        ...item.draft
                      });
                      if (item.finalOutput) setSessionAOutput(item.finalOutput);
                      setHistoryOpen(false);
                      setToast('Prompt dimuat ulang ke form!');
                    }}
                    className="min-h-[34px] flex-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-bold text-white"
                  >
                    Muat ke Form
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await copyTextToClipboard(item.renderedPrompt);
                      setToast(ok ? 'Prompt riwayat tersalin!' : 'Gagal salin.');
                    }}
                    className="min-h-[34px] rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold dark:border-slate-700"
                  >
                    Salin Prompt
                  </button>
                  {item.finalOutput && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setReadingOutputModal({
                            title: item.title,
                            content: item.finalOutput!
                          })
                        }
                        className="min-h-[34px] rounded-lg bg-slate-900 px-2.5 text-[11px] font-bold text-white dark:bg-sky-600"
                      >
                        Baca Output
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextToClipboard(item.finalOutput!);
                          setToast(ok ? 'Output akhir tersalin!' : 'Gagal salin.');
                        }}
                        className="min-h-[34px] rounded-lg border border-violet-300 px-2.5 text-[11px] font-semibold text-violet-800 dark:border-violet-700 dark:text-violet-200"
                      >
                        Salin Output
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => clearPromptHistoryOutput(prev, item.id));
                          setToast('Output riwayat dihapus.');
                        }}
                        className="min-h-[34px] rounded-lg border border-rose-200 px-2.5 text-[11px] font-semibold text-rose-600 dark:border-rose-900/50"
                      >
                        Hapus Output
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </BottomSheet>

      {/* MODAL BACA OUTPUT PENUH */}
      <BottomSheet
        open={Boolean(readingOutputModal)}
        onClose={() => setReadingOutputModal(null)}
        title={readingOutputModal?.title ?? 'Baca Output Akhir'}
      >
        {readingOutputModal && (
          <div className="space-y-3 text-xs">
            <div className="max-h-[60vh] overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
              <SimpleMarkdown content={readingOutputModal.content} />
            </div>
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextToClipboard(readingOutputModal.content);
                setToast(ok ? 'Output tersalin!' : 'Gagal salin.');
              }}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 font-bold text-white"
            >
              <Copy className="h-4 w-4" />
              <span>Salin Seluruh Output</span>
            </button>
          </div>
        )}
      </BottomSheet>

      {/* CONFIRM DELETE */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Hapus ${deleteTarget?.type === 'template' ? 'Template' : 'Komponen'}?`}
        message={`Item "${deleteTarget?.title ?? ''}" akan dihapus dari pustaka Anda.`}
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'template') {
            setState((prev) => deletePromptTemplate(prev, deleteTarget.id));
          } else {
            setState((prev) => deletePromptComponent(prev, deleteTarget.id));
          }
          setDeleteTarget(null);
          setToast('Berhasil dihapus.');
        }}
      />
    </div>
  );
}
