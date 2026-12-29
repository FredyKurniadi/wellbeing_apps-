import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FolderPlus,
  ListTodo,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Tags,
  Timer,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import {
  addCategory,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import { formatDisplayDate, getTodayIsoDate } from '@shared/date/dateUtils';
import { callGeminiStateless } from '@shared/ai/geminiClient';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { EmptyState } from '@shared/ui/EmptyState';
import { GeminiActionButton } from '@shared/ui/GeminiActionButton';
import { SimpleMarkdown } from '@shared/ui/SimpleMarkdown';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import {
  buildDiagnosticQuestionsPrompt,
  buildNextSessionPrompt,
  buildPersonalizedStudyPrompt,
  parseImportedModuleJson,
  parseImportedQuestionsJson
} from './promptGenerator';
import {
  addInterestingMaterial,
  addStudyTodo,
  deleteInterestingMaterial,
  deleteStudyCategory,
  deleteStudyTodo,
  deleteStudyTrack,
  importStudyAiOutput,
  loadStudyState,
  promoteMaterialToStudyTodo,
  recordPomodoroSession,
  replaceModuleSessionVersion,
  resolveTrackForTodo,
  saveStudyState,
  sendStudyTodoToPlanner,
  setMaterialStatus,
  setStudyTodoStatus,
  toggleModuleSessionCompleted,
  updateInterestingMaterial,
  updateStudyTodo,
  updateTrackBindings
} from './studyService';
import type { SavedStudyModule } from './types';
import type {
  CustomQAField,
  ImportedDiagnosticQuestion,
  ImportedOverview,
  MaterialStatus,
  StudyDepthLevel,
  StudyState
} from './types';

type StudyTab = 'pomodoro' | 'todo_materials' | 'prompt_ai' | 'library';
type PromptStage = 'stage1' | 'stage2';
const NEW_CAT = '__new__';

const DEPTH_LEVELS: readonly StudyDepthLevel[] = [
  'Umum / Hobi',
  'Setara SMP',
  'Setara SMA',
  'Kuliah S1',
  'Kuliah S2 / Riset',
  'Praktisi / Pekerja Bidang Spesifik'
];

const GENERAL_FOCUS_OPTIONS = [
  'Analogi Awam',
  'Penjelasan Langkah demi Langkah',
  'Diagram / Peta Konsep',
  'Contoh Penerapan Nyata',
  'Kesalahan & Miskonsepsi Umum',
  'Soal Latihan & Kunci Jawaban'
];

export function StudyScreen() {
  const [state, setState] = useState<StudyState>(() => loadStudyState());
  const [activeTab, setActiveTab] = useState<StudyTab>('pomodoro');

  // Pomodoro state
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [breakMinutes, setBreakMinutes] = useState(5);
  const [phase, setPhase] = useState<'focus' | 'break'>('focus');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [pomTopic, setPomTopic] = useState('');

  // Todo & Materials forms
  const [todoSheetOpen, setTodoSheetOpen] = useState(false);
  const [editingTodoId, setEditingTodoId] = useState<string | null>(null);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoCatId, setTodoCatId] = useState(state.categories[0]?.id ?? NEW_CAT);
  const [todoNewCat, setTodoNewCat] = useState('');
  const [todoNote, setTodoNote] = useState('');
  const [todoLinkedMaterialId, setTodoLinkedMaterialId] = useState('');
  const [todoError, setTodoError] = useState<string | null>(null);

  const [matSheetOpen, setMatSheetOpen] = useState(false);
  const [editingMatId, setEditingMatId] = useState<string | null>(null);
  const [matTitle, setMatTitle] = useState('');
  const [matCatId, setMatCatId] = useState(state.categories[0]?.id ?? NEW_CAT);
  const [matNewCat, setMatNewCat] = useState('');
  const [matUrl, setMatUrl] = useState('');
  const [matReason, setMatReason] = useState('');
  const [matLinkedTrackId, setMatLinkedTrackId] = useState('');
  const [matError, setMatError] = useState<string | null>(null);

  // Category filter in Todo & Materials tab + Track import bindings
  const [todoMatCatFilter, setTodoMatCatFilter] = useState<string>('all');
  const [importCatId, setImportCatId] = useState<string>(state.categories[0]?.id ?? '');
  const [importLinkedMaterialId, setImportLinkedMaterialId] = useState<string>('');

  // Send Study Todo to Planner Schedule Sheet
  const [scheduleTodoId, setScheduleTodoId] = useState<string | null>(null);
  const [schDate, setSchDate] = useState(() => getTodayIsoDate());
  const [schStart, setSchStart] = useState('19:00');
  const [schEnd, setSchEnd] = useState('19:25');

  // Category Manager
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [catInputName, setCatInputName] = useState('');
  const [catError, setCatError] = useState<string | null>(null);

  // =====================================
  // Prompt AI (General 2-Stage Flow)
  // =====================================
  const [promptStage, setPromptStage] = useState<PromptStage>('stage1');
  const [geminiStudyLoading, setGeminiStudyLoading] = useState(false);
  const [loadingSessionNum, setLoadingSessionNum] = useState<number | null>(null);
  const [pendingVersionCompare, setPendingVersionCompare] = useState<{
    trackId: string;
    sessionNumber: number;
    candidate: SavedStudyModule;
  } | null>(null);
  const [compareTab, setCompareTab] = useState<'new' | 'old'>('new');
  const [topic, setTopic] = useState('');
  const [depthLevel, setDepthLevel] = useState<StudyDepthLevel>('Umum / Hobi');
  const [specificField, setSpecificField] = useState('');
  const [learningGoal, setLearningGoal] = useState('');
  const [currentKnowledge, setCurrentKnowledge] = useState('');
  const [language, setLanguage] = useState('Bahasa Indonesia');
  const [customFields, setCustomFields] = useState<CustomQAField[]>([]);

  // Stage 2: Import JSON Questions from AI & Answer in Web
  const [rawJsonImport, setRawJsonImport] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importedOverview, setImportedOverview] = useState<ImportedOverview | null>(null);
  const [importedQuestions, setImportedQuestions] = useState<ImportedDiagnosticQuestion[]>([]);
  const [pomodoroTarget, setPomodoroTarget] = useState(25);
  const [prerequisitesKnown, setPrerequisitesKnown] = useState('');
  const [focusAreas, setFocusAreas] = useState<string[]>([
    'Analogi Awam',
    'Contoh Penerapan Nyata',
    'Kesalahan & Miskonsepsi Umum',
    'Soal Latihan & Kunci Jawaban'
  ]);
  const [avoidConstraints, setAvoidConstraints] = useState('');

  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [promptError, setPromptError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Sub-views & Navigation History
  const [todosSubView, setTodosSubView] = useState<'todos' | 'materials' | 'modules'>('todos');
  const [librarySubView, setLibrarySubView] = useState<'list' | 'create'>('list');
  const [libraryCatFilter, setLibraryCatFilter] = useState<string>('all');
  const [returnTarget, setReturnTarget] = useState<{
    tab: 'todo_materials';
    subView: 'todos' | 'materials' | 'modules';
  } | null>(null);

  // Saved Modules Library & Reader
  const [rawModuleImport, setRawModuleImport] = useState('');
  const [moduleImportError, setModuleImportError] = useState<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [readingSessionNum, setReadingSessionNum] = useState<number | null>(null);
  const [revealedQuizIds, setRevealedQuizIds] = useState<Record<string, boolean>>({});
  const [optionDrafts, setOptionDrafts] = useState<Record<string, string>>({});

  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'todo' | 'material' | 'track';
    id: string;
    title: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const openTrackFromTodos = (
    trackId: string,
    fromSubView: 'todos' | 'materials' | 'modules'
  ) => {
    setReturnTarget({ tab: 'todo_materials', subView: fromSubView });
    setSelectedTrackId(trackId);
    setReadingSessionNum(null);
    setActiveTab('library');
  };

  const handleBackFromTrack = () => {
    setSelectedTrackId(null);
    setReadingSessionNum(null);
    if (returnTarget) {
      setActiveTab(returnTarget.tab);
      setTodosSubView(returnTarget.subView);
      setReturnTarget(null);
    }
  };

  const backNavRef = useRef({
    activeTab,
    todosSubView,
    librarySubView,
    selectedTrackId,
    readingSessionNum,
    returnTarget,
    todoSheetOpen,
    matSheetOpen,
    scheduleTodoId,
    catManagerOpen,
    deleteTarget
  });
  backNavRef.current = {
    activeTab,
    todosSubView,
    librarySubView,
    selectedTrackId,
    readingSessionNum,
    returnTarget,
    todoSheetOpen,
    matSheetOpen,
    scheduleTodoId,
    catManagerOpen,
    deleteTarget
  };

  useEffect(() => {
    const handleHardwareBack = (ev: Event) => {
      const cur = backNavRef.current;
      if (cur.todoSheetOpen) {
        ev.preventDefault();
        setTodoSheetOpen(false);
        return;
      }
      if (cur.matSheetOpen) {
        ev.preventDefault();
        setMatSheetOpen(false);
        return;
      }
      if (cur.scheduleTodoId) {
        ev.preventDefault();
        setScheduleTodoId(null);
        return;
      }
      if (cur.catManagerOpen) {
        ev.preventDefault();
        setCatManagerOpen(false);
        return;
      }
      if (cur.deleteTarget) {
        ev.preventDefault();
        setDeleteTarget(null);
        return;
      }
      if (cur.activeTab === 'library') {
        if (cur.readingSessionNum !== null) {
          ev.preventDefault();
          setReadingSessionNum(null);
          return;
        }
        if (cur.selectedTrackId !== null) {
          ev.preventDefault();
          setSelectedTrackId(null);
          setReadingSessionNum(null);
          if (cur.returnTarget) {
            setActiveTab(cur.returnTarget.tab);
            setTodosSubView(cur.returnTarget.subView);
            setReturnTarget(null);
          }
          return;
        }
        if (cur.librarySubView === 'create') {
          ev.preventDefault();
          setLibrarySubView('list');
          return;
        }
      }
      if (cur.activeTab === 'todo_materials' && cur.todosSubView !== 'todos') {
        ev.preventDefault();
        setTodosSubView('todos');
      }
    };
    window.addEventListener('wellbeing:back', handleHardwareBack);
    return () => window.removeEventListener('wellbeing:back', handleHardwareBack);
  }, []);

  useEffect(() => {
    saveStudyState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Pomodoro tick
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;
        setRunning(false);
        if (phase === 'focus') {
          setState((s) =>
            recordPomodoroSession(s, {
              topic: pomTopic,
              focusMinutes,
              breakMinutes
            })
          );
          setToast('Sesi fokus selesai! Waktunya istirahat.');
          setPhase('break');
          return breakMinutes * 60;
        }
        setToast('Istirahat selesai! Siap fokus lagi.');
        setPhase('focus');
        return focusMinutes * 60;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, phase, pomTopic, focusMinutes, breakMinutes]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of state.categories) map.set(c.id, c);
    return map;
  }, [state.categories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of state.todos) {
      counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1);
    }
    for (const m of state.materials) {
      counts.set(m.categoryId, (counts.get(m.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [state.todos, state.materials]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleResetTimer = (nextPhase: 'focus' | 'break' = 'focus') => {
    setRunning(false);
    setPhase(nextPhase);
    setSecondsLeft((nextPhase === 'focus' ? focusMinutes : breakMinutes) * 60);
  };

  const addCustomField = () => {
    setCustomFields((prev) => [
      ...prev,
      { id: generateId('cf'), question: '', answer: '' }
    ]);
  };

  const updateCustomField = (id: string, key: 'question' | 'answer', value: string) => {
    setCustomFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: value } : f))
    );
  };

  const removeCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
  };

  const handleGenerateStage1 = (e: React.FormEvent) => {
    e.preventDefault();
    setPromptError(null);
    setCopied(false);

    const res = buildDiagnosticQuestionsPrompt({
      topic,
      depthLevel,
      specificField,
      learningGoal,
      currentKnowledge,
      customFields,
      language
    });

    if (!res.ok) {
      setPromptError(res.error ?? 'Gagal membuat Starter Prompt 1.');
      return;
    }
    setGeneratedPrompt(res.prompt);
  };

  const handleImportQuestions = () => {
    setImportError(null);
    const res = parseImportedQuestionsJson(rawJsonImport);
    if (!res.ok) {
      setImportError(res.error ?? 'Gagal mengurai JSON.');
      return;
    }
    setImportedOverview(res.overview ?? null);
    setImportedQuestions(res.questions);
    setToast(`${res.questions.length} pertanyaan berhasil di-import!`);
  };

  const handleGenerateStage2 = (e: React.FormEvent) => {
    e.preventDefault();
    setPromptError(null);
    setCopied(false);

    const res = buildPersonalizedStudyPrompt({
      topic,
      depthLevel,
      specificField,
      learningGoal,
      pomodoroMinutes: pomodoroTarget,
      prerequisitesKnown,
      focusAreas,
      diagnosticAnswers: importedQuestions,
      customFields,
      avoidOrConstraints: avoidConstraints,
      language
    });

    if (!res.ok) {
      setPromptError(res.error ?? 'Gagal membuat Starter Prompt 2.');
      return;
    }
    setGeneratedPrompt(res.prompt);
  };

  const handleCopyPrompt = async () => {
    if (!generatedPrompt) return;
    const ok = await copyTextToClipboard(generatedPrompt);
    if (ok) {
      setCopied(true);
      setToast('Prompt disalin! Tempel ke AI web pilihan Anda.');
    } else {
      setToast('Gagal menyalin otomatis. Silakan tahan teks di kotak lalu pilih Salin.');
    }
  };

  const toggleFocusArea = (area: string) => {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const todaySessions = state.sessions.filter((s) => s.date === getTodayIsoDate());
  const activeTodos = state.todos.filter((t) => t.status === 'active');
  const historyTodos = state.todos.filter((t) => t.status !== 'active');
  const savedTracks = state.tracks ?? [];
  const activeTrack = savedTracks.find((t) => t.id === selectedTrackId) ?? null;
  const activeModule =
    readingSessionNum !== null
      ? (activeTrack?.modules.find((m) => m.sessionNumber === readingSessionNum) ?? null)
      : null;

  const handleCopySessionPrompt = async (
    track: NonNullable<typeof activeTrack>,
    sessionNum: number
  ) => {
    const prompt = buildNextSessionPrompt({
      track,
      targetSessionNumber: sessionNum
    });
    const ok = await copyTextToClipboard(prompt);
    if (ok) {
      setToast(`Prompt Sesi ${sessionNum} tersalin! Silakan kirim ke AI web.`);
    } else {
      setToast(`Gagal menyalin otomatis Prompt Sesi ${sessionNum}.`);
    }
  };

  const handleGenerateSessionViaGemini = async (
    track: NonNullable<typeof activeTrack>,
    sessionNum: number
  ) => {
    setModuleImportError(null);
    setLoadingSessionNum(sessionNum);
    const prompt = buildNextSessionPrompt({
      track,
      targetSessionNumber: sessionNum
    });
    const res = await callGeminiStateless(prompt);
    setLoadingSessionNum(null);
    if (!res.ok || !res.text) {
      setModuleImportError(res.error ?? `Gagal membuat materi Sesi ${sessionNum} via Gemini.`);
      setToast(res.error ?? 'Gagal menghubungi Gemini.');
      return;
    }
    const imported = importStudyAiOutput(state, res.text, new Date(), {
      targetTrackId: track.id,
      categoryId: track.categoryId || undefined,
      linkedMaterialId: track.linkedMaterialId || undefined
    });
    if (!imported.ok || !imported.track) {
      const errMsg =
        imported.error ?? 'Output Gemini belum sesuai format modul; cek di kotak Paste di bawah.';
      setRawModuleImport(res.text);
      setModuleImportError(errMsg);
      setToast(errMsg);
      return;
    }
    setState(imported.state);
    setSelectedTrackId(imported.track.id);
    setReadingSessionNum(imported.sessionNumber ?? sessionNum);
    setToast(`Materi Sesi ${sessionNum} selesai dibuat Gemini & siap dibaca!`);
  };

  const handleRegenerateSessionCompare = async (
    track: NonNullable<typeof activeTrack>,
    sessionNum: number
  ) => {
    setModuleImportError(null);
    setLoadingSessionNum(sessionNum);
    const prompt = buildNextSessionPrompt({
      track,
      targetSessionNumber: sessionNum
    });
    const res = await callGeminiStateless(prompt);
    setLoadingSessionNum(null);
    if (!res.ok || !res.text) {
      const errMsg = res.error ?? `Gagal membuat ulang Sesi ${sessionNum} via Gemini.`;
      setModuleImportError(errMsg);
      setToast(errMsg);
      return;
    }
    const parsed = parseImportedModuleJson(res.text, new Date());
    if (!parsed.ok || !parsed.module) {
      const errMsg =
        parsed.error ?? 'Output generate ulang belum sesuai format modul; versi lama tetap aman.';
      setModuleImportError(errMsg);
      setToast(errMsg);
      return;
    }
    const candidate: SavedStudyModule = {
      ...parsed.module,
      sessionNumber: sessionNum
    };
    // Hanya simpan sementara di memori (maksimal 2 versi: Lama vs Baru; belum menimpa state)
    setPendingVersionCompare({
      trackId: track.id,
      sessionNumber: sessionNum,
      candidate
    });
    setCompareTab('new');
    setReadingSessionNum(sessionNum);
    setToast(`Versi baru Sesi ${sessionNum} siap dibandingkan dengan versi lama!`);
  };

  const handleImportModule = () => {
    setModuleImportError(null);
    const meta = {
      categoryId: importCatId || undefined,
      linkedMaterialId: importLinkedMaterialId || undefined
    };

    const res = importStudyAiOutput(state, rawModuleImport, new Date(), meta);
    if (!res.ok || !res.track) {
      setModuleImportError(res.error ?? 'Gagal mengimpor output AI.');
      return;
    }
    setState(res.state);
    setRawModuleImport('');
    setLibrarySubView('list');
    setSelectedTrackId(res.track.id);

    if (res.kind === 'roadmap') {
      const firstNum = res.track.roadmap[0]?.sesiKe ?? 1;
      setReadingSessionNum(null);
      setToast(
        `Daftar ${res.track.roadmap.length} modul tersimpan! Ketuk Prompt Sesi ${firstNum} untuk menyalin.`
      );
    } else {
      const importedNum = res.sessionNumber ?? 1;
      setReadingSessionNum(importedNum);
      setToast(`Modul ${importedNum} tersimpan di Reader!`);
    }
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
          onClick={() => setActiveTab('pomodoro')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'pomodoro'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Timer className="h-3.5 w-3.5 text-violet-600" />
          <span>Pomodoro</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('todo_materials')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'todo_materials'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <ListTodo className="h-3.5 w-3.5 text-emerald-600" />
          <span>Todo</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('prompt_ai')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'prompt_ai'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>Prompt AI</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('library')}
          className={`flex min-h-[40px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-bold transition-colors ${
            activeTab === 'library'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5 text-sky-600" />
          <span>Modul ({savedTracks.length})</span>
        </button>
      </div>

      {/* ======================================================= */}
      {/* TAB 1: POMODORO */}
      {/* ======================================================= */}
      {activeTab === 'pomodoro' && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-slate-900 p-6 text-center text-white shadow-sm">
            <span
              className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                phase === 'focus'
                  ? 'bg-violet-500/20 text-violet-300'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              {phase === 'focus' ? 'Sesi Fokus' : 'Waktu Istirahat'}
            </span>

            <p className="mt-4 font-mono text-5xl font-extrabold tracking-tight">
              {formatTimer(secondsLeft)}
            </p>

            <input
              type="text"
              value={pomTopic}
              onChange={(e) => setPomTopic(e.target.value)}
              placeholder="Sedang belajar apa? (opsional)"
              className="mt-4 min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-800 px-3.5 text-center text-sm text-white placeholder:text-slate-400"
            />

            <div className="mt-4 flex justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-bold text-white active:bg-violet-700"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span>{running ? 'Jeda' : 'Mulai'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleResetTimer(phase)}
                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 text-sm font-semibold text-slate-200 active:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reset</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs">
              <div>
                <label className="mb-1 block text-slate-400">Fokus (menit)</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  disabled={running}
                  value={focusMinutes}
                  onChange={(e) => {
                    const v = Math.max(1, Number(e.target.value) || 25);
                    setFocusMinutes(v);
                    if (phase === 'focus') setSecondsLeft(v * 60);
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-800 px-3 text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-400">Istirahat (menit)</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  disabled={running}
                  value={breakMinutes}
                  onChange={(e) => {
                    const v = Math.max(1, Number(e.target.value) || 5);
                    setBreakMinutes(v);
                    if (phase === 'break') setSecondsLeft(v * 60);
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-800 px-3 text-white"
                />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Sesi Fokus Hari Ini ({todaySessions.length})
              </h3>
              <span className="text-xs text-slate-500">
                {todaySessions.reduce((acc, s) => acc + s.focusMinutes, 0)} menit
              </span>
            </div>
            {todaySessions.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                Selesaikan 1 sesi Pomodoro untuk mencatat progres belajar hari ini.
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {todaySessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-slate-800">{s.topic}</span>
                    <span className="font-bold text-violet-600">
                      {s.focusMinutes} mnt
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 2: TODO BELAJAR, MATERI MENARIK & CARI MODUL */}
      {/* ======================================================= */}
      {activeTab === 'todo_materials' && (
        <div className="space-y-4">
          {/* Sub-halaman terpisah agar tidak penuh */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setTodosSubView('todos')}
              className={`min-h-[36px] rounded-lg text-[11px] font-bold transition-colors ${
                todosSubView === 'todos'
                  ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Todo ({activeTodos.length})
            </button>
            <button
              type="button"
              onClick={() => setTodosSubView('materials')}
              className={`min-h-[36px] rounded-lg text-[11px] font-bold transition-colors ${
                todosSubView === 'materials'
                  ? 'bg-white text-violet-700 shadow-sm dark:bg-slate-900 dark:text-violet-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Materi ({state.materials.length})
            </button>
            <button
              type="button"
              onClick={() => setTodosSubView('modules')}
              className={`min-h-[36px] rounded-lg text-[11px] font-bold transition-colors ${
                todosSubView === 'modules'
                  ? 'bg-white text-sky-700 shadow-sm dark:bg-slate-900 dark:text-sky-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Cari Modul ({savedTracks.length})
            </button>
          </div>

          {/* Filter Kategori (Jurusan / Topik) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setTodoMatCatFilter('all')}
              className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                todoMatCatFilter === 'all'
                  ? 'bg-slate-900 text-white dark:bg-indigo-600'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              Semua Kategori
            </button>
            {state.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setTodoMatCatFilter(cat.id)}
                className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                  todoMatCatFilter === cat.id
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setCatError(null);
                setCatManagerOpen(true);
              }}
              className="flex min-h-[32px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              aria-label="Kelola Kategori"
            >
              <Tags className="h-3.5 w-3.5" />
            </button>
          </div>

          {todosSubView === 'todos' && (
            <section className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setEditingTodoId(null);
                  setTodoTitle('');
                  setTodoCatId(
                    todoMatCatFilter !== 'all'
                      ? todoMatCatFilter
                      : (state.categories[0]?.id ?? NEW_CAT)
                  );
                  setTodoNewCat('');
                  setTodoNote('');
                  setTodoLinkedMaterialId('');
                  setTodoError(null);
                  setTodoSheetOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah Todo Belajar</span>
              </button>

              {activeTodos.filter(
                (t) => todoMatCatFilter === 'all' || t.categoryId === todoMatCatFilter
              ).length === 0 ? (
                <EmptyState
                  icon={<ListTodo className="h-5 w-5" />}
                  title="Belum ada todo belajar"
                  description="Catat tugas belajar Anda atau kirimkan langsung ke Jadwal / Todo umum."
                />
              ) : (
                <div className="space-y-2">
                  {activeTodos
                    .filter(
                      (t) => todoMatCatFilter === 'all' || t.categoryId === todoMatCatFilter
                    )
                    .map((todo) => {
                      const linkedMaterial = todo.linkedMaterialId
                        ? state.materials.find((m) => m.id === todo.linkedMaterialId)
                        : undefined;
                      const linkedTrack = resolveTrackForTodo(todo, state);
                      return (
                        <article
                          key={todo.id}
                          className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {categoryMap.get(todo.categoryId)?.name ?? 'Belajar'}
                            </span>
                            {todo.plannerSyncStatus === 'scheduled' && (
                              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                Sudah Terjadwal
                              </span>
                            )}
                            {todo.plannerSyncStatus === 'general_todo' && (
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                Sudah di Todo Umum
                              </span>
                            )}
                            {linkedMaterial && (
                              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                                Materi: {linkedMaterial.title}
                              </span>
                            )}
                            {linkedTrack && (
                              <button
                                type="button"
                                onClick={() => openTrackFromTodos(linkedTrack.id, 'todos')}
                                className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                              >
                                Modul: {linkedTrack.title}
                              </button>
                            )}
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                            {todo.title}
                          </h3>
                          {todo.note && (
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                              {todo.note}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap justify-end gap-1.5 border-t border-slate-100 pt-2 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTodoId(todo.id);
                                setTodoTitle(todo.title);
                                setTodoCatId(todo.categoryId);
                                setTodoNewCat('');
                                setTodoNote(todo.note);
                                setTodoLinkedMaterialId(todo.linkedMaterialId ?? '');
                                setTodoError(null);
                                setTodoSheetOpen(true);
                              }}
                              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setScheduleTodoId(todo.id);
                                setSchDate(getTodayIsoDate());
                              }}
                              className="flex min-h-[36px] items-center gap-1 rounded-lg bg-sky-600 px-2.5 text-xs font-semibold text-white"
                            >
                              <CalendarPlus className="h-3.5 w-3.5" />
                              <span>Ke Jadwal</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = sendStudyTodoToPlanner(state, todo.id, {
                                  mode: 'todo'
                                });
                                if (res.ok) {
                                  setState(res.studyState);
                                  setToast('Dikirim ke Todo Umum (status diperbarui).');
                                }
                              }}
                              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                            >
                              <span>Ke Todo Umum</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) =>
                                  setStudyTodoStatus(prev, todo.id, 'completed')
                                )
                              }
                              className="flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Selesai</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'todo',
                                  id: todo.id,
                                  title: todo.title
                                })
                              }
                              className="flex min-h-[36px] items-center px-2 text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                </div>
              )}

              {historyTodos.length > 0 && (
                <details className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <summary className="cursor-pointer font-semibold text-slate-600 dark:text-slate-300">
                    Todo Belajar Selesai / Batal ({historyTodos.length})
                  </summary>
                  <div className="mt-2 space-y-1.5">
                    {historyTodos.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between border-t border-slate-100 pt-1.5 dark:border-slate-800"
                      >
                        <span className="line-through text-slate-500">{t.title}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) => deleteStudyTodo(prev, t.id))
                          }
                          className="text-rose-600"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </section>
          )}

          {todosSubView === 'materials' && (
            <section className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setEditingMatId(null);
                  setMatTitle('');
                  setMatCatId(
                    todoMatCatFilter !== 'all'
                      ? todoMatCatFilter
                      : (state.categories[0]?.id ?? NEW_CAT)
                  );
                  setMatNewCat('');
                  setMatUrl('');
                  setMatReason('');
                  setMatLinkedTrackId('');
                  setMatError(null);
                  setMatSheetOpen(true);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 text-xs font-semibold text-white"
              >
                <Bookmark className="h-4 w-4" />
                <span>Tambah Materi Menarik</span>
              </button>

              {state.materials.filter(
                (m) => todoMatCatFilter === 'all' || m.categoryId === todoMatCatFilter
              ).length === 0 ? (
                <EmptyState
                  icon={<Bookmark className="h-5 w-5" />}
                  title="Belum ada materi menarik"
                  description="Simpan topik, video YouTube, atau artikel menarik untuk dipelajari nanti."
                />
              ) : (
                <div className="space-y-2">
                  {state.materials
                    .filter(
                      (m) => todoMatCatFilter === 'all' || m.categoryId === todoMatCatFilter
                    )
                    .map((mat) => {
                      const linkedTrack = mat.linkedTrackId
                        ? savedTracks.find((tr) => tr.id === mat.linkedTrackId)
                        : undefined;
                      return (
                        <article
                          key={mat.id}
                          className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                                {categoryMap.get(mat.categoryId)?.name ?? 'Umum'}
                              </span>
                              {linkedTrack && (
                                <button
                                  type="button"
                                  onClick={() => openTrackFromTodos(linkedTrack.id, 'materials')}
                                  className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                                >
                                  Modul: {linkedTrack.title}
                                </button>
                              )}
                            </div>
                            <select
                              value={mat.status}
                              onChange={(e) =>
                                setState((prev) =>
                                  setMaterialStatus(
                                    prev,
                                    mat.id,
                                    e.target.value as MaterialStatus
                                  )
                                )
                              }
                              className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800"
                            >
                              <option value="wishlist">Ingin Dipelajari</option>
                              <option value="in_progress">Sedang Dipelajari</option>
                              <option value="done">Selesai</option>
                            </select>
                          </div>
                          <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                            {mat.title}
                          </h3>
                          {mat.reason && (
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                              {mat.reason}
                            </p>
                          )}
                          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                            {mat.url ? (
                              <a
                                href={mat.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 dark:text-sky-400"
                              >
                                <span>Buka Sumber</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-400">
                                {formatDisplayDate(mat.createdAt.slice(0, 10))}
                              </span>
                            )}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const res = promoteMaterialToStudyTodo(state, mat.id);
                                  if (res.ok) {
                                    setState(res.state);
                                    setToast('Dimasukkan ke Todo Belajar!');
                                  }
                                }}
                                className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                              >
                                + Ke Todo
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMatId(mat.id);
                                  setMatTitle(mat.title);
                                  setMatCatId(mat.categoryId);
                                  setMatNewCat('');
                                  setMatUrl(mat.url);
                                  setMatReason(mat.reason);
                                  setMatLinkedTrackId(mat.linkedTrackId ?? '');
                                  setMatError(null);
                                  setMatSheetOpen(true);
                                }}
                                className="text-xs font-medium text-slate-600 dark:text-slate-300"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteTarget({
                                    type: 'material',
                                    id: mat.id,
                                    title: mat.title
                                  })
                                }
                                className="text-xs font-medium text-rose-600"
                              >
                                Hapus
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                </div>
              )}
            </section>
          )}

          {todosSubView === 'modules' && (
            <section className="space-y-2.5">
              {(() => {
                const catTracks = savedTracks.filter(
                  (tr) => todoMatCatFilter === 'all' || tr.categoryId === todoMatCatFilter
                );
                if (catTracks.length === 0) {
                  return (
                    <EmptyState
                      icon={<BookOpen className="h-5 w-5" />}
                      title="Belum ada modul di kategori ini"
                      description="Buat atau import modul di Tab Modul, lalu sambungkan ke kategori terkait."
                    />
                  );
                }
                return (
                  <div className="space-y-2">
                    {catTracks.map((tr) => {
                      const doneCount = tr.modules.filter((m) => m.completed).length;
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() => openTrackFromTodos(tr.id, 'modules')}
                          className="flex w-full items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50/50 p-3.5 text-left dark:border-sky-800 dark:bg-sky-950/30"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {tr.categoryId && (
                                <span className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                  {categoryMap.get(tr.categoryId)?.name ?? 'Kategori'}
                                </span>
                              )}
                              <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800 dark:bg-sky-900/60 dark:text-sky-200">
                                {tr.depthLevel}
                              </span>
                            </div>
                            <p className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                              {tr.title}
                            </p>
                            <p className="text-[11px] text-slate-600 dark:text-slate-400">
                              {tr.modules.length}/{tr.roadmap.length} sesi di-import • {doneCount}{' '}
                              selesai
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-bold text-sky-600 dark:text-sky-400">
                            Buka →
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </section>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 3: PROMPT AI (GENERAL 2-STAGE FLOW + CUSTOM FIELDS) */}
      {/* ======================================================= */}
      {activeTab === 'prompt_ai' && (
        <div className="space-y-4">
          <details className="rounded-2xl border border-violet-200 bg-violet-50/50 p-3 text-xs text-slate-700 dark:border-violet-900/60 dark:bg-violet-950/30 dark:text-slate-200">
            <summary className="cursor-pointer font-bold text-violet-900 dark:text-violet-300">
              Cara Pakai Alur Belajar Mandiri (3 Langkah Cepat)
            </summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 leading-relaxed">
              <li>
                <strong>Tahap 1:</strong> Isi topik &amp; kedalaman →{' '}
                <strong>Salin Prompt 1</strong> → kirim ke AI web (ChatGPT / Gemini /
                Claude).
              </li>
              <li>
                <strong>Tahap 2:</strong> <em>Copy</em> balasan JSON dari AI →{' '}
                <em>Paste</em> ke kotak Import di <strong>Tahap 2</strong> → jawab
                formnya → <strong>Salin Prompt 2</strong> untuk meminta{' '}
                <strong>Daftar Modul (25 mnt/modul)</strong>.
              </li>
              <li>
                <strong>Tab Modul:</strong> <em>Paste</em> daftar modul dari AI → web
                otomatis membuatkan <strong>Prompt Modul 1</strong>. Setelah hasil
                Modul 1 di-paste, klik <strong>Next</strong> untuk prompt modul
                berikutnya!
              </li>
            </ol>
          </details>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setPromptStage('stage1');
                setPromptError(null);
              }}
              className={`min-h-[42px] rounded-lg px-2 text-xs font-bold ${
                promptStage === 'stage1'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Tahap 1: Minta Pertanyaan
            </button>
            <button
              type="button"
              onClick={() => {
                setPromptStage('stage2');
                setPromptError(null);
              }}
              className={`min-h-[42px] rounded-lg px-2 text-xs font-bold ${
                promptStage === 'stage2'
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Tahap 2: Import & Modul
            </button>
          </div>

          {/* FORM TAHAP 1 */}
          {promptStage === 'stage1' && (
            <form
              onSubmit={handleGenerateStage1}
              className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <p className="text-xs leading-relaxed text-slate-600">
                <strong>Tahap 1 (Starter Prompt 1):</strong> Isi topik apa saja yang
                ingin dipelajari. Prompt ini meminta AI menjelaskan gambaran awal
                (<strong>T-Shaped</strong>) dan membuatkan{' '}
                <strong>daftar pertanyaan diagnostik (JSON)</strong> untuk Anda jawab
                di Tahap 2.
              </p>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  1. Topik / Pelajaran Apa yang Ingin Dipelajari? *
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Mis. Biologi Sel, Teori Musik, Python, Sejarah..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  2. Seberapa Dalam Ingin Belajar? *
                </label>
                <select
                  value={depthLevel}
                  onChange={(e) => setDepthLevel(e.target.value as StudyDepthLevel)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  {DEPTH_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  3. Bidang / Konteks Spesifik (Opsional)
                </label>
                <input
                  type="text"
                  value={specificField}
                  onChange={(e) => setSpecificField(e.target.value)}
                  placeholder="Mis. Kedokteran Gigi, Backend Engineer, Guru SD..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  4. Tujuan Belajar (Opsional)
                </label>
                <input
                  type="text"
                  value={learningGoal}
                  onChange={(e) => setLearningGoal(e.target.value)}
                  placeholder="Mis. Paham konsep dasar sebelum ikut kelas / kerja"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  5. Apa yang Sudah Diketahui Sejauh Ini? (Opsional)
                </label>
                <input
                  type="text"
                  value={currentKnowledge}
                  onChange={(e) => setCurrentKnowledge(e.target.value)}
                  placeholder="Mis. Sama sekali belum tahu / baru dengar istilahnya"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  6. Bahasa (Opsional)
                </label>
                <input
                  type="text"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              {/* Custom Q&A Fields */}
              <CustomFieldsEditor
                fields={customFields}
                onAdd={addCustomField}
                onUpdate={updateCustomField}
                onRemove={removeCustomField}
              />

              {promptError && (
                <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {promptError}
                </p>
              )}

              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white active:bg-slate-800 dark:bg-violet-600"
              >
                <Sparkles className="h-4 w-4" />
                <span>Buat Starter Prompt 1 (Pre + JSON + Post)</span>
              </button>
            </form>
          )}

          {/* FORM TAHAP 2 */}
          {promptStage === 'stage2' && (
            <form
              onSubmit={handleGenerateStage2}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <p className="text-xs leading-relaxed text-slate-600">
                <strong>Tahap 2 (Starter Prompt 2):</strong> Tempelkan JSON pertanyaan
                dari AI (hasil Tahap 1) untuk dijawab langsung di sini, lalu web akan
                merakit prompt belajar mandiri lengkap untuk Anda.
              </p>

              {/* Import Box (===WELLBEING_FORM_START=== / JSON) */}
              <div className="space-y-2 rounded-xl border border-dashed border-violet-300 bg-violet-50/50 p-3 dark:border-violet-800 dark:bg-violet-950/30">
                <label className="block text-xs font-bold text-violet-900 dark:text-violet-300">
                  Import Form dari AI Tahap 1 (JSON)
                </label>
                <textarea
                  rows={4}
                  value={rawJsonImport}
                  onChange={(e) => setRawJsonImport(e.target.value)}
                  placeholder="Tempel hasil JSON dari AI Tahap 1 di sini..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-[11px]"
                />
                {importError && (
                  <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    {importError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={handleImportQuestions}
                  className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 text-xs font-semibold text-white active:bg-violet-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Bentuk Form dari Output AI</span>
                </button>
              </div>

              {/* Gambaran Awal T-Shaped hasil parse dari AI */}
              {importedOverview && (
                <div className="space-y-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-xs text-slate-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-slate-200">
                  <p className="font-bold text-indigo-900 dark:text-indigo-300">
                    Gambaran Awal Topik (T-Shaped)
                  </p>
                  {importedOverview.definisiSederhana && (
                    <p>
                      <span className="font-semibold">Definisi:</span>{' '}
                      {importedOverview.definisiSederhana}
                    </p>
                  )}
                  {importedOverview.meluasPetaDanPrasyarat && (
                    <p>
                      <span className="font-semibold">Meluas & Prasyarat:</span>{' '}
                      {importedOverview.meluasPetaDanPrasyarat}
                    </p>
                  )}
                  {importedOverview.mendalamInti && (
                    <p>
                      <span className="font-semibold">Inti Mendalam:</span>{' '}
                      {importedOverview.mendalamInti}
                    </p>
                  )}
                </div>
              )}

              {/* Render Dynamic Form Controls from AI (Semua Opsional + Bisa Tambah Opsi) */}
              {importedQuestions.length > 0 && (
                <div className="space-y-3.5 rounded-xl border border-slate-200 p-3.5">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Form Diagnostik dari AI ({importedQuestions.length} Pertanyaan • Opsional)
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      Semua kolom bersifat opsional. Kosongkan banyak kolom jika ingin
                      mengincar <strong>novelty</strong> (sudut pandang baru); isi semua
                      jika ingin lebih <strong>terfokus</strong> (namun lebih mungkin ada
                      hal di luar fokus yang terlewat).
                    </p>
                  </div>
                  {importedQuestions.map((q, idx) => (
                    <div key={q.id} className="space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-800">
                        {idx + 1}. {q.question}
                      </label>

                      {q.type === 'select' && (
                        <select
                          value={q.answer}
                          onChange={(e) =>
                            setImportedQuestions((prev) =>
                              prev.map((item) =>
                                item.id === q.id
                                  ? { ...item, answer: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                        >
                          <option value="">— Opsional / Lewati —</option>
                          {q.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      )}

                      {q.type === 'multiselect' && (
                        <div className="flex flex-wrap gap-1.5">
                          {q.options.map((opt) => {
                            const selected = (q.selectedOptions ?? []).includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() =>
                                  setImportedQuestions((prev) =>
                                    prev.map((item) => {
                                      if (item.id !== q.id) return item;
                                      const curr = item.selectedOptions ?? [];
                                      const next = curr.includes(opt)
                                        ? curr.filter((x) => x !== opt)
                                        : [...curr, opt];
                                      return { ...item, selectedOptions: next };
                                    })
                                  )
                                }
                                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                                  selected
                                    ? 'bg-violet-600 text-white'
                                    : 'border border-slate-200 bg-slate-50 text-slate-700'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {(q.type === 'select' || q.type === 'multiselect') && (
                        <div className="flex gap-1.5 pt-0.5">
                          <input
                            type="text"
                            value={optionDrafts[q.id] ?? ''}
                            onChange={(e) =>
                              setOptionDrafts((prev) => ({
                                ...prev,
                                [q.id]: e.target.value
                              }))
                            }
                            placeholder="Tambah opsi baru..."
                            className="min-h-[36px] flex-1 rounded-lg border border-slate-200 px-2.5 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const newOpt = (optionDrafts[q.id] ?? '').trim();
                              if (!newOpt) return;
                              setImportedQuestions((prev) =>
                                prev.map((item) => {
                                  if (item.id !== q.id) return item;
                                  const nextOpts = item.options.includes(newOpt)
                                    ? item.options
                                    : [...item.options, newOpt];
                                  if (item.type === 'select') {
                                    return { ...item, options: nextOpts, answer: newOpt };
                                  }
                                  const currSel = item.selectedOptions ?? [];
                                  const nextSel = currSel.includes(newOpt)
                                    ? currSel
                                    : [...currSel, newOpt];
                                  return {
                                    ...item,
                                    options: nextOpts,
                                    selectedOptions: nextSel
                                  };
                                })
                              );
                              setOptionDrafts((prev) => ({ ...prev, [q.id]: '' }));
                            }}
                            className="min-h-[36px] shrink-0 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700"
                          >
                            + Opsi
                          </button>
                        </div>
                      )}

                      {q.type === 'textarea' && (
                        <textarea
                          rows={2}
                          value={q.answer}
                          onChange={(e) =>
                            setImportedQuestions((prev) =>
                              prev.map((item) =>
                                item.id === q.id
                                  ? { ...item, answer: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder={q.placeholder}
                          className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
                        />
                      )}

                      {(q.type === 'text' || q.type === 'number') && (
                        <input
                          type={q.type}
                          value={q.answer}
                          onChange={(e) =>
                            setImportedQuestions((prev) =>
                              prev.map((item) =>
                                item.id === q.id
                                  ? { ...item, answer: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder={q.placeholder}
                          className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Konteks Dasar (jika langsung ke Tahap 2) */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Topik Utama *
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Mis. Termodinamika Dasar, Bahasa Jepang N5..."
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Target Kedalaman
                  </label>
                  <select
                    value={depthLevel}
                    onChange={(e) => setDepthLevel(e.target.value as StudyDepthLevel)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  >
                    {DEPTH_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Durasi Sesi (Menit)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={90}
                    value={pomodoroTarget}
                    onChange={(e) => setPomodoroTarget(Number(e.target.value) || 25)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Prasyarat yang Sudah Dikuasai (Opsional)
                </label>
                <input
                  type="text"
                  value={prerequisitesKnown}
                  onChange={(e) => setPrerequisitesKnown(e.target.value)}
                  placeholder="Mis. Sudah paham konsep dasar aljabar"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Fokus Gaya Materi (Opsional)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {GENERAL_FOCUS_OPTIONS.map((area) => {
                    const active = focusAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() => toggleFocusArea(area)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                          active
                            ? 'bg-violet-600 text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Hal yang Perlu Dihindari / Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={avoidConstraints}
                  onChange={(e) => setAvoidConstraints(e.target.value)}
                  placeholder="Mis. Jangan terlalu teoritis, beri contoh sehari-hari"
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
                />
              </div>

              <CustomFieldsEditor
                fields={customFields}
                onAdd={addCustomField}
                onUpdate={updateCustomField}
                onRemove={removeCustomField}
              />

              {promptError && (
                <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {promptError}
                </p>
              )}

              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white active:bg-slate-800 dark:bg-violet-600"
              >
                <Sparkles className="h-4 w-4" />
                <span>Buat Starter Prompt 2 (Pre + JSON + Post)</span>
              </button>
            </form>
          )}

          {generatedPrompt && (
            <div className="space-y-2.5 rounded-2xl border border-violet-200 bg-white p-4 dark:border-violet-900">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-violet-700 dark:text-violet-400">
                  Hasil Prompt Siap Salin
                </h3>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-semibold text-white active:bg-violet-700"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? 'Tersalin!' : 'Salin Prompt'}</span>
                </button>
              </div>
              <textarea
                readOnly
                rows={12}
                value={generatedPrompt}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] leading-relaxed"
              />

              <GeminiActionButton
                label={
                  promptStage === 'stage1'
                    ? 'Tanya Gemini & Isi Form Tahap 2 Otomatis'
                    : 'Jalankan Prompt Tahap 2 di Gemini (Buat Modul)'
                }
                loadingLabel={
                  promptStage === 'stage1'
                    ? 'Membuat Pertanyaan Tahap 2...'
                    : 'Menghasilkan Modul Belajar...'
                }
                loading={geminiStudyLoading}
                onAction={async () => {
                  setPromptError(null);
                  setGeminiStudyLoading(true);
                  const res = await callGeminiStateless(generatedPrompt);
                  setGeminiStudyLoading(false);
                  if (!res.ok || !res.text) {
                    setPromptError(res.error ?? 'Gagal menghubungi Gemini.');
                    return;
                  }

                  if (promptStage === 'stage1') {
                    const parsed = parseImportedQuestionsJson(res.text);
                    if (!parsed.ok) {
                      setRawJsonImport(res.text);
                      setImportError(parsed.error ?? 'JSON Tahap 1 belum sesuai.');
                      setPromptStage('stage2');
                      return;
                    }
                    setImportedOverview(parsed.overview ?? null);
                    setImportedQuestions(parsed.questions);
                    setPromptStage('stage2');
                    setGeneratedPrompt('');
                    setToast(
                      `${parsed.questions.length} pertanyaan otomatis mengisi Form Tahap 2! Silakan lengkapi jawaban manual.`
                    );
                    return;
                  }

                  const imported = importStudyAiOutput(state, res.text, new Date(), {
                    categoryId: importCatId || undefined,
                    linkedMaterialId: importLinkedMaterialId || undefined
                  });
                  if (!imported.ok || !imported.track) {
                    setRawModuleImport(res.text);
                    setModuleImportError(
                      imported.error ?? 'Silakan periksa/import manual di Tab Modul.'
                    );
                    setLibrarySubView('create');
                    setActiveTab('library');
                    return;
                  }
                  setState(imported.state);
                  setLibrarySubView('list');
                  setSelectedTrackId(imported.track.id);
                  setActiveTab('library');
                  setToast(`Modul dari Gemini berhasil dibuat & disimpan!`);
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 4: PERPUSTAKAAN MODUL & READER INTERAKTIF */}
      {/* ======================================================= */}
      {activeTab === 'library' && (
        <div className="space-y-4">
          {!activeTrack ? (
            librarySubView === 'create' ? (
              /* HALAMAN PEMBUATAN / IMPORT MODUL TERPISAH */
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setLibrarySubView('list')}
                  className="flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Kembali ke Daftar Modul</span>
                </button>

                <div className="space-y-3 rounded-2xl border border-dashed border-sky-300 bg-sky-50/50 p-4 dark:border-sky-800 dark:bg-sky-950/30">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-sky-900 dark:text-sky-300">
                      Buat / Import Modul Belajar dari AI
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveTab('prompt_ai')}
                      className="text-[11px] font-semibold text-violet-700 underline dark:text-violet-300"
                    >
                      Buka Prompt AI →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={importCatId}
                      onChange={(e) => setImportCatId(e.target.value)}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="">Kategori (Opsional)</option>
                      {state.categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={importLinkedMaterialId}
                      onChange={(e) => setImportLinkedMaterialId(e.target.value)}
                      className="min-h-[38px] rounded-xl border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="">Sambung Materi (Opsional)</option>
                      {state.materials.map((mt) => (
                        <option key={mt.id} value={mt.id}>
                          Materi: {mt.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={6}
                    value={rawModuleImport}
                    onChange={(e) => setRawModuleImport(e.target.value)}
                    placeholder="Tempel hasil JSON Daftar Modul atau Isi Modul dari AI di sini..."
                    className="w-full rounded-xl border border-slate-200 p-2.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                  />
                  {moduleImportError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {moduleImportError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleImportModule}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 text-xs font-bold text-white active:bg-sky-700"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Import ke Perpustakaan</span>
                  </button>
                </div>
              </div>
            ) : (
              /* HALAMAN DAFTAR MODUL TERSIMPAN */
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModuleImportError(null);
                      setLibrarySubView('create');
                    }}
                    className="flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 text-xs font-bold text-white active:bg-sky-700"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Buat / Import Modul Baru</span>
                  </button>
                </div>

                {/* Filter Kategori Modul */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setLibraryCatFilter('all')}
                    className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                      libraryCatFilter === 'all'
                        ? 'bg-slate-900 text-white dark:bg-indigo-600'
                        : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    Semua ({savedTracks.length})
                  </button>
                  {state.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setLibraryCatFilter(cat.id)}
                      className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                        libraryCatFilter === cat.id
                          ? 'bg-slate-900 text-white dark:bg-indigo-600'
                          : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>

                {savedTracks.filter(
                  (trk) => libraryCatFilter === 'all' || trk.categoryId === libraryCatFilter
                ).length === 0 ? (
                  <EmptyState
                    icon={<BookOpen className="h-6 w-6" />}
                    title="Belum ada modul tersimpan"
                    description="Ketuk 'Buat / Import Modul Baru' untuk menempelkan hasil JSON Daftar Modul dari AI."
                  />
                ) : (
                  <div className="space-y-2.5">
                    {savedTracks
                      .filter(
                        (trk) => libraryCatFilter === 'all' || trk.categoryId === libraryCatFilter
                      )
                      .map((trk) => {
                        const doneCount = trk.modules.filter((m) => m.completed).length;
                        return (
                          <div
                            key={trk.id}
                            className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setReturnTarget(null);
                                setSelectedTrackId(trk.id);
                                setReadingSessionNum(null);
                              }}
                              className="min-w-0 flex-1 text-left"
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                {trk.categoryId && (
                                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                                    {categoryMap.get(trk.categoryId)?.name ?? 'Kategori'}
                                  </span>
                                )}
                                <span className="rounded bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                                  {trk.depthLevel}
                                </span>
                              </div>
                              <h3 className="mt-1 truncate text-sm font-bold text-slate-900 dark:text-white">
                                {trk.title}
                              </h3>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {trk.modules.length} dari {trk.roadmap.length} sesi di-import •{' '}
                                {doneCount} selesai
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'track',
                                  id: trk.id,
                                  title: trk.title
                                })
                              }
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-rose-600"
                              aria-label="Hapus kurikulum"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )
          ) : activeModule ? (
            /* HALAMAN BARU: READER SESI MODUL */
            (() => {
              const isComparingThis =
                pendingVersionCompare?.trackId === activeTrack.id &&
                pendingVersionCompare.sessionNumber === activeModule.sessionNumber;
              const displayedModule =
                isComparingThis && compareTab === 'new'
                  ? pendingVersionCompare.candidate
                  : activeModule;
              const nextRoadmapItem = activeTrack.roadmap.find(
                (r) => r.sesiKe === activeModule.sessionNumber + 1
              );
              const nextAlreadyImported = nextRoadmapItem
                ? activeTrack.modules.some((m) => m.sessionNumber === nextRoadmapItem.sesiKe)
                : false;
              return (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingVersionCompare(null);
                      setReadingSessionNum(null);
                    }}
                    className="flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Kembali ke Peta Jalan Sesi</span>
                  </button>

                  {isComparingThis && pendingVersionCompare && (
                    <div className="space-y-2.5 rounded-2xl border border-amber-300 bg-amber-50/80 p-3.5 text-xs dark:border-amber-800 dark:bg-amber-950/30">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-extrabold text-amber-950 dark:text-amber-200">
                          Bandingkan 2 Versi Sesi {activeModule.sessionNumber}
                        </p>
                        <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-950 dark:bg-amber-900 dark:text-amber-100">
                          Maks 2 versi • Pilih 1
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                        Tinjau versi baru dan versi lama di bawah, lalu pilih satu yang ingin disimpan agar memori tetap ringan.
                      </p>
                      <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/70 p-1 dark:bg-slate-900/60">
                        <button
                          type="button"
                          onClick={() => setCompareTab('new')}
                          className={`min-h-[34px] rounded-lg text-[11px] font-bold ${
                            compareTab === 'new'
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          Versi Baru (Generate)
                        </button>
                        <button
                          type="button"
                          onClick={() => setCompareTab('old')}
                          className={`min-h-[34px] rounded-lg text-[11px] font-bold ${
                            compareTab === 'old'
                              ? 'bg-slate-800 text-white dark:bg-sky-600'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          Versi Lama (Tersimpan)
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setState((prev) =>
                              replaceModuleSessionVersion(
                                prev,
                                activeTrack.id,
                                pendingVersionCompare.candidate
                              )
                            );
                            setPendingVersionCompare(null);
                            setToast('Versi baru disimpan! Hanya 1 versi tersimpan.');
                          }}
                          className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-[11px] font-bold text-white"
                        >
                          Simpan Versi Baru
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingVersionCompare(null);
                            setToast('Versi lama dipertahankan (versi baru dibuang).');
                          }}
                          className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-3 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          Pakai Versi Lama
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="min-w-0 space-y-4 overflow-x-hidden rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <div>
                        <span className="text-xs font-bold text-sky-600 dark:text-sky-400">
                          Sesi {displayedModule.sessionNumber} • {displayedModule.durationMinutes} Menit
                        </span>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                          {displayedModule.title}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={loadingSessionNum !== null}
                          onClick={() =>
                            void handleRegenerateSessionCompare(
                              activeTrack,
                              activeModule.sessionNumber
                            )
                          }
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-violet-200 bg-violet-50 px-2.5 text-[11px] font-bold text-violet-700 disabled:opacity-50 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>
                            {loadingSessionNum === activeModule.sessionNumber
                              ? 'Membuat ulang...'
                              : isComparingThis
                                ? 'Generate Ulang Lagi'
                                : 'Buat Ulang (2 Versi)'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) =>
                              toggleModuleSessionCompleted(
                                prev,
                                activeTrack.id,
                                activeModule.sessionNumber
                              )
                            )
                          }
                          className={`min-h-[38px] rounded-xl px-3 text-xs font-bold ${
                            activeModule.completed
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {activeModule.completed ? 'Selesai ✓' : 'Tandai Selesai'}
                        </button>
                      </div>
                    </div>

                    {moduleImportError && (
                      <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                        {moduleImportError}
                      </p>
                    )}

                    {displayedModule.prerequisites.length > 0 && (
                      <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                        <span className="font-bold text-slate-800 dark:text-white">Prasyarat:</span>{' '}
                        {displayedModule.prerequisites.join(' • ')}
                      </div>
                    )}

                    {displayedModule.sections.map((sec, idx) => (
                      <section
                        key={idx}
                        className="min-w-0 space-y-2 border-b border-slate-100 pb-4 last:border-b-0 dark:border-slate-800"
                      >
                        <h4 className="break-words text-sm font-bold text-violet-700 dark:text-violet-400">
                          {sec.judul}
                        </h4>
                        <SimpleMarkdown content={sec.isiMarkdown} />
                      </section>
                    ))}

                    {displayedModule.searchKeywords.length > 0 && (
                      <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                        <p className="font-bold text-slate-800 dark:text-white">
                          Kata Kunci Referensi Lanjutan:
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                          {displayedModule.searchKeywords.map((kw, i) => (
                            <li key={i}>{kw}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {displayedModule.quiz.length > 0 && (
                      <div className="space-y-2.5 pt-2">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          Cek Pemahaman ({displayedModule.quiz.length} Soal)
                        </h4>
                        {displayedModule.quiz.map((q, idx) => {
                          const revealed = Boolean(revealedQuizIds[q.id]);
                          return (
                            <div
                              key={q.id}
                              className="space-y-2 rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700"
                            >
                              <p className="font-semibold text-slate-800 dark:text-slate-100">
                                {idx + 1}. {q.pertanyaan}
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  setRevealedQuizIds((prev) => ({
                                    ...prev,
                                    [q.id]: !prev[q.id]
                                  }))
                                }
                                className="inline-flex items-center gap-1 font-semibold text-sky-600 dark:text-sky-400"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>{revealed ? 'Sembunyikan Jawaban' : 'Lihat Jawaban'}</span>
                              </button>
                              {revealed && (
                                <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                                  {q.jawaban}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Aksi Selesai + Next Modul Berikutnya */}
                    <div className="space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) =>
                            toggleModuleSessionCompleted(
                              prev,
                              activeTrack.id,
                              activeModule.sessionNumber
                            )
                          )
                        }
                        className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold ${
                          activeModule.completed
                            ? 'bg-emerald-600 text-white'
                            : 'border border-emerald-600 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>
                          {activeModule.completed ? 'Sesi Ini Selesai ✓' : 'Tandai Sesi Selesai'}
                        </span>
                      </button>

                      {nextRoadmapItem && (
                        <div className="space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (nextAlreadyImported) {
                                setReadingSessionNum(nextRoadmapItem.sesiKe);
                              } else {
                                handleCopySessionPrompt(activeTrack, nextRoadmapItem.sesiKe);
                              }
                            }}
                            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-2 text-center text-xs font-bold text-white active:bg-violet-700"
                          >
                            {nextAlreadyImported ? (
                              <BookOpen className="h-4 w-4" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                            <span>
                              {nextAlreadyImported
                                ? `Baca Sesi ${nextRoadmapItem.sesiKe}: ${nextRoadmapItem.judul}`
                                : `Next: Salin Prompt Sesi ${nextRoadmapItem.sesiKe} (${nextRoadmapItem.judul})`}
                            </span>
                          </button>

                          {!nextAlreadyImported && (
                            <>
                              <GeminiActionButton
                                label={`Buat Materi Sesi ${nextRoadmapItem.sesiKe} via Gemini`}
                                loadingLabel={`Membuat Sesi ${nextRoadmapItem.sesiKe}...`}
                                loading={loadingSessionNum === nextRoadmapItem.sesiKe}
                                disabled={loadingSessionNum !== null}
                                onAction={() =>
                                  handleGenerateSessionViaGemini(activeTrack, nextRoadmapItem.sesiKe)
                                }
                              />
                              {moduleImportError && (
                                <p className="rounded-lg bg-rose-50 p-2.5 text-xs font-medium text-rose-600 dark:bg-rose-950/40 dark:text-rose-400">
                                  {moduleImportError}
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            /* HALAMAN PETA JALAN SESI (ROADMAP) — TANPA KONTEN MODUL DI BAWAH */
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleBackFromTrack}
                className="flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>
                  {returnTarget
                    ? returnTarget.subView === 'todos'
                      ? 'Kembali ke Todo Belajar'
                      : returnTarget.subView === 'materials'
                        ? 'Kembali ke Materi Menarik'
                        : 'Kembali ke Cari Modul'
                    : 'Kembali ke Daftar Modul'}
                </span>
              </button>

              <div className="min-w-0 space-y-2.5 overflow-x-hidden rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeTrack.title}
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={activeTrack.categoryId ?? ''}
                    onChange={(e) =>
                      setState((prev) =>
                        updateTrackBindings(prev, activeTrack.id, { categoryId: e.target.value })
                      )
                    }
                    className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="">Tanpa Kategori</option>
                    {state.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        Kategori: {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={activeTrack.linkedMaterialId ?? ''}
                    onChange={(e) => {
                      const v = e.target.value;
                      setState((prev) =>
                        updateTrackBindings(prev, activeTrack.id, {
                          linkedMaterialId: v
                        })
                      );
                    }}
                    className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="">Tidak terhubung materi</option>
                    {state.materials.map((mt) => (
                      <option key={mt.id} value={mt.id}>
                        Materi: {mt.title}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Peta Jalan Sesi
                </p>
                <div className="space-y-2">
                  {activeTrack.roadmap.map((r) => {
                    const imported = activeTrack.modules.find(
                      (m) => m.sessionNumber === r.sesiKe
                    );
                    return (
                      <div
                        key={r.sesiKe}
                        className="space-y-2 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 dark:text-white">
                              Sesi {r.sesiKe}: {r.judul} {imported?.completed ? '✓' : ''}
                            </p>
                            {r.ringkasan && (
                              <p className="text-[11px] text-slate-500">{r.ringkasan}</p>
                            )}
                          </div>
                          {imported && (
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                disabled={loadingSessionNum !== null}
                                onClick={() =>
                                  void handleRegenerateSessionCompare(activeTrack, r.sesiKe)
                                }
                                className="min-h-[36px] rounded-lg border border-violet-200 bg-violet-50 px-2.5 text-[11px] font-semibold text-violet-700 disabled:opacity-50 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-300"
                              >
                                {loadingSessionNum === r.sesiKe ? '...' : 'Buat Ulang'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setReadingSessionNum(r.sesiKe)}
                                className="min-h-[36px] rounded-lg bg-slate-900 px-3.5 text-[11px] font-semibold text-white dark:bg-sky-600"
                              >
                                Baca
                              </button>
                            </div>
                          )}
                        </div>
                        {!imported && (
                          <div className="space-y-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleCopySessionPrompt(activeTrack, r.sesiKe)
                              }
                              className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-3 text-[11px] font-bold text-white active:bg-violet-700"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>Salin Prompt Sesi {r.sesiKe}</span>
                            </button>
                            <GeminiActionButton
                              label={`Buat Materi Sesi ${r.sesiKe} via Gemini`}
                              loadingLabel={`Membuat Sesi ${r.sesiKe}...`}
                              loading={loadingSessionNum === r.sesiKe}
                              disabled={loadingSessionNum !== null}
                              onAction={() =>
                                handleGenerateSessionViaGemini(activeTrack, r.sesiKe)
                              }
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Upload / Paste Hasil Materi Sesi dari AI */}
                <div className="space-y-2 rounded-xl border border-dashed border-sky-300 bg-sky-50/40 p-3 dark:border-sky-800 dark:bg-sky-950/20">
                  <label className="block text-[11px] font-bold text-sky-900 dark:text-sky-300">
                    Upload / Paste Hasil Materi Sesi dari AI
                  </label>
                  <textarea
                    rows={3}
                    value={rawModuleImport}
                    onChange={(e) => setRawModuleImport(e.target.value)}
                    placeholder="Setelah salin Prompt Sesi di atas & kirim ke AI, tempel JSON hasilnya di sini..."
                    className="w-full rounded-lg border border-slate-200 p-2 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-900"
                  />
                  {moduleImportError && (
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {moduleImportError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleImportModule}
                    className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-sky-600 text-xs font-bold text-white active:bg-sky-700"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Simpan Materi Sesi</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT STUDY TODO SHEET */}
      <BottomSheet
        open={todoSheetOpen}
        onClose={() => setTodoSheetOpen(false)}
        title={editingTodoId ? 'Edit Todo Belajar' : 'Tambah Todo Belajar'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setTodoError(null);
            if (editingTodoId) {
              const res = updateStudyTodo(state, editingTodoId, {
                title: todoTitle,
                categoryId: todoCatId === NEW_CAT ? undefined : todoCatId,
                note: todoNote,
                linkedMaterialId: todoLinkedMaterialId
              });
              if (!res.ok) {
                setTodoError(res.error ?? 'Gagal memperbarui todo.');
                return;
              }
              setState(res.state);
              setTodoSheetOpen(false);
              setToast('Todo belajar diperbarui.');
              return;
            }
            const res = addStudyTodo(state, {
              title: todoTitle,
              categoryId: todoCatId === NEW_CAT ? undefined : todoCatId,
              newCategoryName: todoCatId === NEW_CAT ? todoNewCat : undefined,
              note: todoNote,
              linkedMaterialId: todoLinkedMaterialId || undefined
            });
            if (!res.ok) {
              setTodoError(res.error ?? 'Gagal menambah todo belajar.');
              return;
            }
            setState(res.state);
            setTodoSheetOpen(false);
            setToast('Todo belajar ditambahkan.');
          }}
          className="space-y-4"
        >
          <input
            type="text"
            value={todoTitle}
            onChange={(e) => setTodoTitle(e.target.value)}
            placeholder="Apa yang ingin dipelajari?"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />
          <select
            value={todoCatId}
            onChange={(e) => setTodoCatId(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            {!editingTodoId && <option value={NEW_CAT}>+ Kategori Baru...</option>}
          </select>
          {todoCatId === NEW_CAT && !editingTodoId && (
            <input
              type="text"
              value={todoNewCat}
              onChange={(e) => setTodoNewCat(e.target.value)}
              placeholder="Nama kategori baru..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          )}
          <select
            value={todoLinkedMaterialId}
            onChange={(e) => setTodoLinkedMaterialId(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Sambungkan ke Materi Menarik (Opsional)</option>
            {state.materials.map((mt) => (
              <option key={mt.id} value={mt.id}>
                {mt.title}
              </option>
            ))}
          </select>
          <textarea
            rows={2}
            value={todoNote}
            onChange={(e) => setTodoNote(e.target.value)}
            placeholder="Catatan (opsional)"
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          {todoError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {todoError}
            </p>
          )}
          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-emerald-600 text-sm font-semibold text-white"
          >
            {editingTodoId ? 'Simpan Perubahan' : 'Simpan Todo Belajar'}
          </button>
        </form>
      </BottomSheet>

      {/* ADD / EDIT INTERESTING MATERIAL SHEET */}
      <BottomSheet
        open={matSheetOpen}
        onClose={() => setMatSheetOpen(false)}
        title={editingMatId ? 'Edit Materi Menarik' : 'Tambah Materi Menarik'}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMatError(null);
            if (editingMatId) {
              const res = updateInterestingMaterial(state, editingMatId, {
                title: matTitle,
                categoryId: matCatId === NEW_CAT ? undefined : matCatId,
                url: matUrl,
                reason: matReason,
                linkedTrackId: matLinkedTrackId
              });
              if (!res.ok) {
                setMatError(res.error ?? 'Gagal memperbarui materi.');
                return;
              }
              setState(res.state);
              setMatSheetOpen(false);
              setToast('Materi menarik diperbarui.');
              return;
            }
            const res = addInterestingMaterial(state, {
              title: matTitle,
              categoryId: matCatId === NEW_CAT ? undefined : matCatId,
              newCategoryName: matCatId === NEW_CAT ? matNewCat : undefined,
              url: matUrl,
              reason: matReason,
              linkedTrackId: matLinkedTrackId || undefined
            });
            if (!res.ok) {
              setMatError(res.error ?? 'Gagal menambah materi.');
              return;
            }
            setState(res.state);
            setMatSheetOpen(false);
            setToast('Materi menarik tersimpan.');
          }}
          className="space-y-4"
        >
          <input
            type="text"
            value={matTitle}
            onChange={(e) => setMatTitle(e.target.value)}
            placeholder="Judul topik / buku / video..."
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />
          <select
            value={matCatId}
            onChange={(e) => setMatCatId(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            {state.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            {!editingMatId && <option value={NEW_CAT}>+ Kategori Baru...</option>}
          </select>
          {matCatId === NEW_CAT && !editingMatId && (
            <input
              type="text"
              value={matNewCat}
              onChange={(e) => setMatNewCat(e.target.value)}
              placeholder="Nama kategori baru..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          )}
          <select
            value={matLinkedTrackId}
            onChange={(e) => setMatLinkedTrackId(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Sambungkan ke Modul Belajar (Opsional)</option>
            {savedTracks.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.title}
              </option>
            ))}
          </select>
          <input
            type="url"
            value={matUrl}
            onChange={(e) => setMatUrl(e.target.value)}
            placeholder="Link YouTube / Artikel (opsional)"
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
          />
          <textarea
            rows={2}
            value={matReason}
            onChange={(e) => setMatReason(e.target.value)}
            placeholder="Kenapa menarik? (opsional)"
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          {matError && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {matError}
            </p>
          )}
          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-violet-600 text-sm font-semibold text-white"
          >
            Simpan Materi
          </button>
        </form>
      </BottomSheet>

      {/* SEND STUDY TODO TO SCHEDULE SHEET */}
      <BottomSheet
        open={Boolean(scheduleTodoId)}
        onClose={() => setScheduleTodoId(null)}
        title="Jadwalkan Sesi Belajar"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!scheduleTodoId) return;
            const res = sendStudyTodoToPlanner(state, scheduleTodoId, {
              mode: 'schedule',
              date: schDate,
              startTime: schStart,
              endTime: schEnd
            });
            if (res.ok) {
              setState(res.studyState);
              setScheduleTodoId(null);
              setToast('Berhasil dijadwalkan di modul Jadwal & Todo!');
            }
          }}
          className="space-y-4"
        >
          <input
            type="date"
            value={schDate}
            onChange={(e) => setSchDate(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="time"
              value={schStart}
              onChange={(e) => setSchStart(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="time"
              value={schEnd}
              onChange={(e) => setSchEnd(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-sky-600 text-sm font-semibold text-white"
          >
            Kirim ke Jadwal
          </button>
        </form>
      </BottomSheet>

      {/* CATEGORY MANAGER */}
      <BottomSheet
        open={catManagerOpen}
        onClose={() => setCatManagerOpen(false)}
        title="Kelola Kategori Belajar"
      >
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setCatError(null);
              const res = addCategory(state.categories, catInputName);
              if (!res.ok) {
                setCatError(res.error ?? 'Gagal menambah kategori.');
                return;
              }
              setState((prev) => ({ ...prev, categories: res.categories }));
              setCatInputName('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={catInputName}
              onChange={(e) => setCatInputName(e.target.value)}
              placeholder="Tambah kategori baru..."
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-3.5 text-sm"
            />
            <button
              type="submit"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white dark:bg-violet-600"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </form>

          {catError && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {catError}
            </div>
          )}

          <div className="space-y-2">
            {state.categories.map((cat) => (
              <div
                key={cat.id}
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{cat.name}</p>
                  <p className="text-xs text-slate-500">
                    {categoryCounts.get(cat.id) ?? 0} item
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCatError(null);
                    const res = deleteStudyCategory(state, cat.id);
                    if (!res.ok) setCatError(res.error ?? 'Gagal menghapus.');
                    else setState(res.state);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Item?"
        message={`"${deleteTarget?.title ?? ''}" akan dihapus permanen.`}
        confirmLabel="Hapus"
        destructive
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === 'todo') {
            setState((prev) => deleteStudyTodo(prev, deleteTarget.id));
          } else if (deleteTarget.type === 'material') {
            setState((prev) => deleteInterestingMaterial(prev, deleteTarget.id));
          } else {
            setState((prev) => deleteStudyTrack(prev, deleteTarget.id));
            if (selectedTrackId === deleteTarget.id) setSelectedTrackId(null);
          }
          setDeleteTarget(null);
          setToast('Item dihapus.');
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

interface CustomFieldsEditorProps {
  fields: readonly CustomQAField[];
  onAdd: () => void;
  onUpdate: (id: string, key: 'question' | 'answer', value: string) => void;
  onRemove: (id: string) => void;
}

function CustomFieldsEditor({
  fields,
  onAdd,
  onUpdate,
  onRemove
}: CustomFieldsEditorProps) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-700">
          Pertanyaan Tambahan Sendiri (Opsional)
        </span>
        <button
          type="button"
          onClick={onAdd}
          className="flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah</span>
        </button>
      </div>

      {fields.map((f, idx) => (
        <div key={f.id} className="space-y-1.5 rounded-lg bg-slate-50 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-500">
              Pertanyaan #{idx + 1}
            </span>
            <button
              type="button"
              onClick={() => onRemove(f.id)}
              className="text-rose-600"
              aria-label="Hapus pertanyaan tambahan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <input
            type="text"
            value={f.question}
            onChange={(e) => onUpdate(f.id, 'question', e.target.value)}
            placeholder="Tulis pertanyaan Anda sendiri..."
            className="min-h-[38px] w-full rounded-lg border border-slate-200 px-2.5 text-xs"
          />
          <input
            type="text"
            value={f.answer}
            onChange={(e) => onUpdate(f.id, 'answer', e.target.value)}
            placeholder="Jawaban Anda..."
            className="min-h-[38px] w-full rounded-lg border border-slate-200 px-2.5 text-xs"
          />
        </div>
      ))}
    </div>
  );
}
