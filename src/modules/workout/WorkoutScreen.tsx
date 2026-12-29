import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarPlus,
  Camera,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Dumbbell,
  HeartPulse,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Timer,
  Trash2,
  UserCheck,
  Utensils,
  X
} from 'lucide-react';
import { generateId } from '@shared/categories/categoryService';
import {
  formatDisplayDate,
  getTodayIsoDate,
  STANDARD_TIME_FILTERS,
  type TimeFilter
} from '@shared/date/dateUtils';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import { EmptyState } from '@shared/ui/EmptyState';
import { FilterChips } from '@shared/ui/FilterChips';
import { callGeminiStateless } from '@shared/ai/geminiClient';
import { GeminiActionButton } from '@shared/ui/GeminiActionButton';
import { getLastMealWorkoutGap } from '@modules/nutrition/nutritionService';
import {
  calculateNutritionAndRecoveryGuide,
  getDeterministicWorkoutPackages,
  INJURY_OPTIONS,
  MUSCLE_GUIDES
} from './workoutCatalog';
import { generateWorkoutAiPrompt, parseWorkoutAiJson } from './workoutPrompt';
import {
  addWorkoutComplaint,
  addWorkoutPackage,
  addWorkoutTodo,
  calculateWorkoutStats,
  deleteMonthlyProgressPhoto,
  deleteWorkoutComplaint,
  deleteWorkoutPackage,
  deleteWorkoutSession,
  deleteWorkoutTodo,
  ensureMonthlyPhotoTodo,
  getMonthKey,
  loadWorkoutState,
  logWorkoutSession,
  postponeMonthlyPhotoTodo,
  queryWorkoutSessions,
  saveHealthProfile,
  saveMonthlyProgressPhoto,
  savePreWorkoutCheckIn,
  saveWorkoutState,
  sendWorkoutTodoToPlanner,
  setWorkoutComplaintStatus,
  setWorkoutTodoStatus
} from './workoutService';
import type {
  EquipmentAccess,
  ExerciseStep,
  FitnessLevel,
  GenderOption,
  InjuryTag,
  LastMealTiming,
  LastMealType,
  MuscleGroupId,
  WorkoutGoal,
  WorkoutPackage,
  WorkoutSessionLog,
  WorkoutState
} from './types';

type WorkoutSubTab = 'session' | 'ai_checkin' | 'todo_complaint' | 'guide';

const SORE_MUSCLE_OPTIONS = ['Dada', 'Punggung', 'Bahu', 'Lengan', 'Perut', 'Kaki'];

function formatSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function nowTimeHHmm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function WorkoutScreen() {
  const [state, setState] = useState<WorkoutState>(() =>
    ensureMonthlyPhotoTodo(loadWorkoutState())
  );
  const [activeTab, setActiveTab] = useState<WorkoutSubTab>('session');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveWorkoutState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const builtinPackages = useMemo(
    () => getDeterministicWorkoutPackages(state.profile),
    [state.profile]
  );

  const allPackages = useMemo(
    () => [...state.packages, ...builtinPackages],
    [state.packages, builtinPackages]
  );

  const nutritionGuide = useMemo(
    () => calculateNutritionAndRecoveryGuide(state.profile, state.latestCheckIn),
    [state.profile, state.latestCheckIn]
  );

  // ==========================
  // TAB 1: ACTIVE SESSION TIMER
  // ==========================
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    () => allPackages[0]?.id ?? 'builtin_upper_safe'
  );
  const selectedPackage: WorkoutPackage | undefined =
    allPackages.find((p) => p.id === selectedPackageId) ?? allPackages[0];

  const [sessionRunning, setSessionRunning] = useState(false);
  const [sessionPaused, setSessionPaused] = useState(false);
  const [sessionStartTime, setSessionStartTime] = useState<string>('');
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [completedSets, setCompletedSets] = useState(0);
  const [exerciseSetsDone, setExerciseSetsDone] = useState<Record<string, number>>({});
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [restSecondsElapsed, setRestSecondsElapsed] = useState(0);
  const [restCountdown, setRestCountdown] = useState(0);
  const [inRest, setInRest] = useState(false);

  // End-session save sheet
  const [endSheetOpen, setEndSheetOpen] = useState(false);
  const [sessionComplaintNote, setSessionComplaintNote] = useState('');
  const [sessionProgressNote, setSessionProgressNote] = useState('');

  // Manual backfill sheet
  const [manualOpen, setManualOpen] = useState(false);
  const [manualDate, setManualDate] = useState(() => getTodayIsoDate());
  const [manualTitle, setManualTitle] = useState('');
  const [manualFocus, setManualFocus] = useState('Umum');
  const [manualStart, setManualStart] = useState('07:00');
  const [manualEnd, setManualEnd] = useState('07:30');
  const [manualMinutes, setManualMinutes] = useState(30);
  const [manualNote, setManualNote] = useState('');

  // Custom package sheet
  const [customPkgOpen, setCustomPkgOpen] = useState(false);
  const [customPkgTitle, setCustomPkgTitle] = useState('');
  const [customPkgGoal, setCustomPkgGoal] = useState('Kekuatan & Otot');
  const [customExName, setCustomExName] = useState('');
  const [customExMuscle, setCustomExMuscle] = useState<MuscleGroupId>('chest');
  const [customExSets, setCustomExSets] = useState(3);
  const [customExReps, setCustomExReps] = useState('10-12 rep');
  const [customExRest, setCustomExRest] = useState(60);
  const [customExList, setCustomExList] = useState<ExerciseStep[]>([]);

  // History filters & detail sheet
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('1w');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionSession, setActionSession] = useState<WorkoutSessionLog | null>(null);

  useEffect(() => {
    if (!sessionRunning || sessionPaused) return;
    const interval = window.setInterval(() => {
      if (inRest) {
        setRestSecondsElapsed((r) => r + 1);
        setRestCountdown((c) => {
          if (c <= 1) {
            setInRest(false);
            return 0;
          }
          return c - 1;
        });
      } else {
        setActiveSeconds((a) => a + 1);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [sessionRunning, sessionPaused, inRest]);

  const totalSetsInPackage = useMemo(() => {
    if (!selectedPackage) return 1;
    return selectedPackage.exercises.reduce((sum, ex) => sum + ex.sets, 0);
  }, [selectedPackage]);

  const currentExercise = selectedPackage?.exercises[exerciseIdx];

  const handleStartSession = () => {
    if (!selectedPackage) return;
    setSessionRunning(true);
    setSessionPaused(false);
    setSessionStartTime(nowTimeHHmm());
    setExerciseIdx(0);
    setCurrentSet(1);
    setCompletedSets(0);
    setExerciseSetsDone({});
    setActiveSeconds(0);
    setRestSecondsElapsed(0);
    setRestCountdown(0);
    setInRest(false);
    setToast(`Sesi "${selectedPackage.title}" dimulai.`);
  };

  const handleCompleteSet = () => {
    if (!selectedPackage || !currentExercise) return;
    setCompletedSets((c) => c + 1);
    setExerciseSetsDone((prev) => ({
      ...prev,
      [currentExercise.id]: (prev[currentExercise.id] ?? 0) + 1
    }));

    if (currentSet < currentExercise.sets) {
      setCurrentSet((s) => s + 1);
      if (currentExercise.restSeconds > 0) {
        setRestCountdown(currentExercise.restSeconds);
        setInRest(true);
      }
    } else if (exerciseIdx + 1 < selectedPackage.exercises.length) {
      setExerciseIdx((i) => i + 1);
      setCurrentSet(1);
      if (currentExercise.transitionRestSeconds > 0) {
        setRestCountdown(currentExercise.transitionRestSeconds);
        setInRest(true);
      }
    } else {
      setSessionPaused(true);
      setInRest(false);
      setEndSheetOpen(true);
      setToast('Semua gerakan selesai! Simpan sesi Anda.');
    }
  };

  const handleSaveActiveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (completedSets <= 0) {
      setSessionRunning(false);
      setEndSheetOpen(false);
      setToast('Sesi dibatalkan karena belum ada set yang diselesaikan.');
      return;
    }
    const completedExercises = (selectedPackage?.exercises ?? [])
      .map((ex) => {
        const done = exerciseSetsDone[ex.id] ?? 0;
        return done > 0 ? `${ex.name} (${done}/${ex.sets} set)` : null;
      })
      .filter((x): x is string => Boolean(x));

    const res = logWorkoutSession(state, {
      date: getTodayIsoDate(),
      packageId: selectedPackage?.id,
      title: selectedPackage?.title ?? 'Sesi Olahraga',
      muscleFocus: selectedPackage?.targetGoal ?? 'Umum',
      completedExercises,
      startTime: sessionStartTime || nowTimeHHmm(),
      endTime: nowTimeHHmm(),
      activeDurationSeconds: activeSeconds,
      restDurationSeconds: restSecondsElapsed,
      completedSets,
      totalSets: totalSetsInPackage,
      complaintNote: sessionComplaintNote,
      progressNote: sessionProgressNote
    });
    if (!res.ok) {
      setToast(res.error ?? 'Gagal menyimpan sesi.');
      return;
    }
    setState(res.state);
    setSessionRunning(false);
    setSessionPaused(false);
    setInRest(false);
    setEndSheetOpen(false);
    setSessionComplaintNote('');
    setSessionProgressNote('');
    setToast('Sesi olahraga tersimpan.');
  };

  const handleSaveManualSession = (e: React.FormEvent) => {
    e.preventDefault();
    const res = logWorkoutSession(state, {
      date: manualDate,
      title: manualTitle,
      muscleFocus: manualFocus,
      startTime: manualStart,
      endTime: manualEnd,
      activeDurationSeconds: Math.max(1, manualMinutes) * 60,
      restDurationSeconds: 0,
      completedSets: 1,
      totalSets: 1,
      progressNote: manualNote
    });
    if (!res.ok) {
      setToast(res.error ?? 'Lengkapi nama sesi.');
      return;
    }
    setState(res.state);
    setManualOpen(false);
    setManualTitle('');
    setManualNote('');
    setToast('Catatan olahraga tersimpan.');
  };

  const handleAddCustomExerciseToDraft = () => {
    if (!customExName.trim()) return;
    setCustomExList((prev) => [
      ...prev,
      {
        id: generateId('ex'),
        name: customExName.trim(),
        muscleGroup: customExMuscle,
        sets: Math.max(1, customExSets),
        repsOrDuration: customExReps.trim() || '10-12 rep',
        restSeconds: Math.max(0, customExRest),
        transitionRestSeconds: 90
      }
    ]);
    setCustomExName('');
  };

  const handleSaveCustomPackage = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addWorkoutPackage(state, {
      title: customPkgTitle,
      source: 'custom',
      targetGoal: customPkgGoal,
      estimatedMinutes: Math.max(10, customExList.length * 7),
      exercises: customExList
    });
    if (!res.ok || !res.pkg) {
      setToast(res.error ?? 'Gagal membuat paket.');
      return;
    }
    setState(res.state);
    setSelectedPackageId(res.pkg.id);
    setCustomPkgOpen(false);
    setCustomPkgTitle('');
    setCustomExList([]);
    setToast('Paket custom ditambahkan.');
  };

  const filteredSessions = useMemo(
    () => queryWorkoutSessions(state, { timeFilter, searchQuery }),
    [state, timeFilter, searchQuery]
  );

  const stats = useMemo(() => calculateWorkoutStats(state), [state]);
  const todayIso = getTodayIsoDate();
  const currentMonthKey = getMonthKey(todayIso);
  const hasSessionToday = state.sessions.some((s) => s.date === todayIso);
  const hasPhotoThisMonth = state.progressPhotos.some(
    (p) => p.monthKey === currentMonthKey
  );

  const [photoNote, setPhotoNote] = useState('');
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      const res = saveMonthlyProgressPhoto(state, {
        date: todayIso,
        imageDataUrl: compressed,
        note: photoNote
      });
      if (!res.ok) {
        setToast(res.error ?? 'Gagal menyimpan foto.');
        return;
      }
      setState(res.state);
      setPhotoNote('');
      setToast(
        res.replaced
          ? `Foto progres bulan ${currentMonthKey} diperbarui (maks 1/bulan).`
          : `Foto progres bulan ${currentMonthKey} tersimpan!`
      );
    } catch {
      setToast('Gagal memproses gambar.');
    } finally {
      e.target.value = '';
    }
  };

  // ==========================
  // TAB 2: PROFILE, PRE-WORKOUT CHECK-IN, AI PROMPT & JSON IMPORT
  // ==========================
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [profAge, setProfAge] = useState(state.profile?.age ?? 25);
  const [profGender, setProfGender] = useState<GenderOption>(state.profile?.gender ?? 'male');
  const [profHeight, setProfHeight] = useState(state.profile?.heightCm ?? 170);
  const [profWeight, setProfWeight] = useState(state.profile?.weightKg ?? 65);
  const [profLevel, setProfLevel] = useState<FitnessLevel>(
    state.profile?.fitnessLevel ?? 'beginner'
  );
  const [profGoal, setProfGoal] = useState<WorkoutGoal>(
    state.profile?.primaryGoal ?? 'hypertrophy'
  );
  const [profInjuries, setProfInjuries] = useState<InjuryTag[]>(
    state.profile?.injuries ?? []
  );
  const [profNotes, setProfNotes] = useState(state.profile?.medicalNotes ?? '');

  // Pre-workout check-in state
  const [lastMealTiming, setLastMealTiming] = useState<LastMealTiming>(
    state.latestCheckIn?.lastMealTiming ?? '1_2h'
  );
  const [lastMealType, setLastMealType] = useState<LastMealType>(
    state.latestCheckIn?.lastMealType ?? 'light'
  );
  const [sleepAdequate, setSleepAdequate] = useState<boolean>(
    state.latestCheckIn?.sleepAdequate ?? true
  );
  const [sleepHours, setSleepHours] = useState<string>(
    state.latestCheckIn?.sleepHours ? String(state.latestCheckIn.sleepHours) : ''
  );
  const [soreAreas, setSoreAreas] = useState<string[]>(
    state.latestCheckIn?.soreAreas ?? []
  );
  const [activeInjuryNote, setActiveInjuryNote] = useState(
    state.latestCheckIn?.activeInjuryNote ?? ''
  );
  const [equipmentAccess, setEquipmentAccess] = useState<EquipmentAccess>(
    state.latestCheckIn?.equipmentAccess ?? 'no_equipment'
  );
  const [spo2Input, setSpo2Input] = useState(
    state.latestCheckIn?.smartBand?.spo2 ? String(state.latestCheckIn.smartBand.spo2) : ''
  );
  const [hrInput, setHrInput] = useState(
    state.latestCheckIn?.smartBand?.restingHr
      ? String(state.latestCheckIn.smartBand.restingHr)
      : ''
  );
  const [sleepScoreInput, setSleepScoreInput] = useState(
    state.latestCheckIn?.smartBand?.sleepScore
      ? String(state.latestCheckIn.smartBand.sleepScore)
      : ''
  );
  const [stepsInput, setStepsInput] = useState(
    state.latestCheckIn?.smartBand?.steps ? String(state.latestCheckIn.smartBand.steps) : ''
  );
  const [sessionPref, setSessionPref] = useState(
    state.latestCheckIn?.sessionPreference ?? ''
  );
  const [aiJsonInput, setAiJsonInput] = useState('');
  const [aiImportError, setAiImportError] = useState<string | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = saveHealthProfile(state, {
      age: Number(profAge),
      gender: profGender,
      heightCm: Number(profHeight),
      weightKg: Number(profWeight),
      fitnessLevel: profLevel,
      primaryGoal: profGoal,
      injuries: profInjuries,
      medicalNotes: profNotes
    });
    if (!res.ok) {
      setToast(res.error ?? 'Periksa data profil.');
      return;
    }
    setState(res.state);
    setProfileSheetOpen(false);
    setToast('Profil kesehatan disimpan.');
  };

  const buildCheckInPayload = () => ({
    lastMealTiming,
    lastMealType,
    sleepAdequate,
    sleepHours: sleepHours ? Number(sleepHours) : undefined,
    soreAreas,
    activeInjuryNote,
    equipmentAccess,
    smartBand:
      spo2Input || hrInput || sleepScoreInput || stepsInput
        ? {
            spo2: spo2Input ? Number(spo2Input) : undefined,
            restingHr: hrInput ? Number(hrInput) : undefined,
            sleepScore: sleepScoreInput ? Number(sleepScoreInput) : undefined,
            steps: stepsInput ? Number(stepsInput) : undefined
          }
        : undefined,
    sessionPreference: sessionPref
  });

  const handleSaveCheckInAndCopyPrompt = async () => {
    const nextState = savePreWorkoutCheckIn(state, buildCheckInPayload());
    setState(nextState);
    const prompt = generateWorkoutAiPrompt(nextState, nextState.latestCheckIn);
    const copied = await copyTextToClipboard(prompt);
    setToast(
      copied
        ? 'Check-in disimpan & Prompt AI tersalin!'
        : 'Check-in disimpan. Salin manual jika clipboard diblokir.'
    );
  };

  const [previewAiPkg, setPreviewAiPkg] = useState<
    NonNullable<ReturnType<typeof parseWorkoutAiJson>['pkg']> | null
  >(null);
  const [previewAiSelectedIdx, setPreviewAiSelectedIdx] = useState<Record<number, boolean>>({});
  const [guideEquipmentFilter, setGuideEquipmentFilter] = useState<
    'all' | 'bodyweight' | 'equipment'
  >('all');
  const [geminiWorkoutLoading, setGeminiWorkoutLoading] = useState(false);

  const handlePreviewAiPackage = () => {
    setAiImportError(null);
    const parsed = parseWorkoutAiJson(aiJsonInput);
    if (!parsed.ok || !parsed.pkg) {
      setAiImportError(parsed.error ?? 'Gagal membaca JSON.');
      return;
    }
    setPreviewAiPkg(parsed.pkg);
    const sel: Record<number, boolean> = {};
    parsed.pkg.exercises.forEach((_, idx) => {
      sel[idx] = true;
    });
    setPreviewAiSelectedIdx(sel);
  };

  const handleConfirmImportAiPackage = () => {
    if (!previewAiPkg) return;
    const chosenExercises = previewAiPkg.exercises.filter(
      (_, idx) => previewAiSelectedIdx[idx]
    );
    if (chosenExercises.length === 0) {
      setAiImportError('Pilih minimal 1 gerakan untuk di-import.');
      return;
    }
    const res = addWorkoutPackage(state, {
      ...previewAiPkg,
      exercises: chosenExercises
    });
    if (!res.ok || !res.pkg) {
      setAiImportError(res.error ?? 'Gagal menyimpan paket.');
      return;
    }
    setState(res.state);
    setSelectedPackageId(res.pkg.id);
    setPreviewAiPkg(null);
    setAiJsonInput('');
    setActiveTab('session');
    setToast(`Paket AI "${res.pkg.title}" (${chosenExercises.length} gerakan) siap dijalankan!`);
  };

  // ==========================
  // TAB 3: TODO & KELUHAN
  // ==========================
  const [todoTitle, setTodoTitle] = useState('');
  const [todoCatId, setTodoCatId] = useState(state.categories[0]?.id ?? 'wcat_strength');
  const [todoNote, setTodoNote] = useState('');
  const [scheduleTodoId, setScheduleTodoId] = useState<string | null>(null);
  const [schDate, setSchDate] = useState(() => getTodayIsoDate());
  const [schStart, setSchStart] = useState('07:00');
  const [schEnd, setSchEnd] = useState('07:30');

  const [compDate, setCompDate] = useState(() => getTodayIsoDate());
  const [compArea, setCompArea] = useState('');
  const [compPain, setCompPain] = useState(4);
  const [compDesc, setCompDesc] = useState('');

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addWorkoutTodo(state, {
      title: todoTitle,
      categoryId: todoCatId,
      note: todoNote
    });
    if (!res.ok) {
      setToast(res.error ?? 'Gagal menambah target.');
      return;
    }
    setState(res.state);
    setTodoTitle('');
    setTodoNote('');
    setToast('Target olahraga ditambahkan.');
  };

  const handleSendTodoSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleTodoId) return;
    const res = sendWorkoutTodoToPlanner(state, scheduleTodoId, {
      mode: 'schedule',
      date: schDate,
      startTime: schStart,
      endTime: schEnd
    });
    if (!res.ok) {
      setToast(res.error ?? 'Gagal menjadwalkan.');
      return;
    }
    setState(res.workoutState);
    setScheduleTodoId(null);
    setToast('Dikirim ke Jadwal umum!');
  };

  const handleAddComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addWorkoutComplaint(state, {
      date: compDate,
      bodyArea: compArea,
      painScale: compPain,
      description: compDesc
    });
    if (!res.ok) {
      setToast(res.error ?? 'Lengkapi area tubuh & deskripsi.');
      return;
    }
    setState(res.state);
    setCompArea('');
    setCompDesc('');
    setToast('Keluhan / progres dicatat.');
  };

  // ==========================
  // TAB 4: MUSCLE GUIDE & NUTRITION
  // ==========================
  const [selectedMuscleId, setSelectedMuscleId] = useState<MuscleGroupId>('chest');
  const activeMuscleGuide =
    MUSCLE_GUIDES.find((m) => m.id === selectedMuscleId) ?? MUSCLE_GUIDES[0];

  return (
    <div className="space-y-3 pb-6">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Sub-navigation 4 tab ringkas */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-800">
        {(
          [
            { id: 'session', label: 'Sesi' },
            { id: 'ai_checkin', label: 'AI & Cek' },
            { id: 'todo_complaint', label: 'Todo & Keluhan' },
            { id: 'guide', label: 'Panduan' }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] rounded-xl px-1 text-[11px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SESI & TIMER TERSTRUKTUR */}
      {activeTab === 'session' && (
        <div className="space-y-3">
          {/* Pilihan Paket */}
          <section className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Paket Latihan
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomPkgOpen(true)}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  + Custom
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setManualDate(getTodayIsoDate());
                    setManualOpen(true);
                  }}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  + Manual
                </button>
              </div>
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              <select
                value={selectedPackage?.id ?? ''}
                onChange={(e) => setSelectedPackageId(e.target.value)}
                disabled={sessionRunning}
                className="min-h-[40px] min-w-0 w-full flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {allPackages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    [{pkg.source === 'ai_json' ? 'AI' : pkg.source === 'custom' ? 'Custom' : 'Sistem'}] {pkg.title} ({pkg.exercises.length} gerakan)
                  </option>
                ))}
              </select>
              {selectedPackage && selectedPackage.source !== 'builtin' && !sessionRunning && (
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => deleteWorkoutPackage(prev, selectedPackage.id));
                    setToast('Paket dihapus.');
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 text-rose-600 dark:border-rose-900/50"
                  aria-label="Hapus paket"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Peringatan jeda makan bila check-in baru makan berat */}
            {!nutritionGuide.canStartNow && (
              <div className="mt-2 flex items-start gap-2 rounded-xl bg-amber-50 p-2 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{nutritionGuide.mealTimingAdvice}</span>
              </div>
            )}

            {/* Catatan paket AI/sistem */}
            {selectedPackage && (selectedPackage.safetyAlternativeNote || selectedPackage.preWorkoutNutritionNote) && (
              <div className="mt-2 space-y-1 rounded-xl bg-slate-50 p-2 text-[11px] text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                {selectedPackage.safetyAlternativeNote && (
                  <p className="font-medium text-amber-700 dark:text-amber-300">
                    Catatan Aman: {selectedPackage.safetyAlternativeNote}
                  </p>
                )}
                {selectedPackage.preWorkoutNutritionNote && (
                  <p>Pra-Latihan: {selectedPackage.preWorkoutNutritionNote}</p>
                )}
              </div>
            )}
          </section>

          {/* Timer & Gerakan Aktif */}
          <section className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
                <Timer className="h-4 w-4" />
                {sessionRunning
                  ? inRest
                    ? 'WAKTU ISTIRAHAT (REST)'
                    : `SET ${currentSet} / ${currentExercise?.sets ?? 1}`
                  : 'SIAP MULAI SESI'}
              </span>
              <span>
                Aktif {formatSeconds(activeSeconds)} · Rest {formatSeconds(restSecondsElapsed)}
              </span>
            </div>

            {sessionRunning && currentExercise ? (
              <div className="mt-3 space-y-2">
                {inRest ? (
                  <div className="py-2 text-center">
                    <p className="text-3xl font-extrabold tabular-nums text-amber-300">
                      {formatSeconds(restCountdown)}
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      Berikutnya: <strong>{currentExercise.name}</strong> (Set {currentSet})
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setInRest(false);
                        setRestCountdown(0);
                      }}
                      className="mt-2 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-semibold text-amber-300"
                    >
                      Lewati Istirahat
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-slate-400">
                      Gerakan {exerciseIdx + 1} dari {selectedPackage?.exercises.length ?? 1}
                    </p>
                    <h3 className="text-lg font-bold text-white">{currentExercise.name}</h3>
                    <p className="text-xs font-semibold text-emerald-300">
                      Target: {currentExercise.repsOrDuration} · Rest {currentExercise.restSeconds}s
                    </p>
                    {currentExercise.notes && (
                      <p className="mt-1 text-[11px] text-slate-300">{currentExercise.notes}</p>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  {!inRest && (
                    <button
                      type="button"
                      onClick={handleCompleteSet}
                      className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 active:bg-emerald-400"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Selesai Set {currentSet}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSessionPaused((p) => !p)}
                    className="flex min-h-[46px] items-center justify-center gap-1 rounded-xl bg-slate-800 px-3 text-xs font-semibold text-white"
                  >
                    {sessionPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                    <span>{sessionPaused ? 'Lanjut' : 'Jeda'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSessionPaused(true);
                      setEndSheetOpen(true);
                    }}
                    className="flex min-h-[46px] items-center justify-center gap-1 rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white"
                  >
                    <Square className="h-3.5 w-3.5" />
                    <span>End</span>
                  </button>
                </div>

                {/* Daftar gerakan Sebelum / Sedang Berjalan / Sesudah */}
                {selectedPackage && (
                  <div className="mt-2 divide-y divide-slate-800 rounded-xl bg-slate-800/70">
                    {selectedPackage.exercises.map((ex, i) => {
                      const doneSets = exerciseSetsDone[ex.id] ?? 0;
                      const isDone = i < exerciseIdx || doneSets >= ex.sets;
                      const isCurrent = i === exerciseIdx && !isDone;
                      return (
                        <div
                          key={ex.id}
                          className={`flex items-center justify-between px-2.5 py-1.5 text-[11px] ${
                            isCurrent
                              ? 'bg-emerald-500/15 font-semibold text-emerald-300'
                              : isDone
                                ? 'text-slate-400 line-through'
                                : 'text-slate-300'
                          }`}
                        >
                          <span className="truncate">
                            {isDone ? '✓ ' : isCurrent ? '▶ ' : `${i + 1}. `}
                            {ex.name}
                          </span>
                          <span className="shrink-0 text-[10px]">
                            {isCurrent
                              ? `Set ${currentSet}/${ex.sets}`
                              : isDone
                                ? `Selesai (${doneSets}/${ex.sets})`
                                : `${ex.sets}×${ex.repsOrDuration}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {selectedPackage && (
                  <div className="divide-y divide-slate-800 rounded-xl bg-slate-800/60">
                    {selectedPackage.exercises.map((ex, i) => (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="truncate font-medium text-slate-100">
                          {i + 1}. {ex.name}
                        </span>
                        <span className="shrink-0 text-slate-400">
                          {ex.sets}×{ex.repsOrDuration} · {ex.restSeconds}s
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleStartSession}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-bold text-slate-950 active:bg-emerald-400"
                >
                  <Play className="h-4 w-4" />
                  <span>Start Sesi Latihan</span>
                </button>
              </div>
            )}
          </section>

          {/* Statistik & Rekap Olahraga */}
          <section className="rounded-2xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Total Sesi</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {stats.totalSessions}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">7 Hari</p>
                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                  {stats.recent7Sessions}×
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Menit Aktif</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {stats.totalActiveMinutes}m
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500 dark:text-slate-400">Total Set</p>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {stats.totalCompletedSets}
                </p>
              </div>
            </div>
            {stats.topFocus !== '-' && (
              <p className="mt-1.5 px-1 text-[10px] text-slate-500 dark:text-slate-400">
                Fokus terbanyak: <strong className="text-slate-700 dark:text-slate-200">{stats.topFocus}</strong>
              </p>
            )}
          </section>

          {/* Prompt Foto Progres Opsional (jika hari ini ada sesi & bulan ini belum ada foto) */}
          {hasSessionToday && !hasPhotoThisMonth && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 p-2.5 text-xs text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200">
              <div className="min-w-0">
                <p className="font-bold">Foto Progres Bulan {currentMonthKey} (Opsional)</p>
                <p className="text-[10px] opacity-80">
                  Maks 1 foto/bulan untuk memantau perkembangan diri sendiri.
                </p>
              </div>
              <label className="flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-indigo-600 px-3 text-[11px] font-bold text-white">
                <Camera className="h-3.5 w-3.5" />
                <span>Upload</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* Riwayat Sesi Ringkas */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((p) => !p)}
              className="flex min-h-[36px] w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Riwayat Sesi ({filteredSessions.length}) · Filter & Cari</span>
              </span>
              <span className="text-[11px] opacity-75">{filtersOpen ? 'Tutup' : 'Buka'}</span>
            </button>

            {filtersOpen && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari sesi, otot, atau keluhan..."
                    className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <FilterChips
                  options={STANDARD_TIME_FILTERS}
                  selected={timeFilter}
                  onChange={setTimeFilter}
                />
              </div>
            )}

            {filteredSessions.length === 0 ? (
              <EmptyState
                icon={<Dumbbell className="h-6 w-6" />}
                title="Belum ada riwayat olahraga"
                description="Mulai sesi dengan timer di atas atau catat manual latihan yang sudah dilakukan."
              />
            ) : (
              <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {filteredSessions.map((sess) => {
                  const mins = Math.max(1, Math.round(sess.activeDurationSeconds / 60));
                  const summaryLabel =
                    sess.completedExercises && sess.completedExercises.length > 0
                      ? sess.completedExercises.join(', ')
                      : `${sess.muscleFocus} · ${sess.completedSets}/${sess.totalSets} set`;
                  return (
                    <div
                      key={sess.id}
                      className="grid grid-cols-[64px_1fr_auto] items-center gap-2 px-2.5 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => setActionSession(sess)}
                        className="text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400"
                      >
                        {sess.date.slice(5)}
                        <br />
                        {sess.startTime}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActionSession(sess)}
                        className="min-w-0 text-left"
                      >
                        <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {sess.title}
                        </p>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {summaryLabel}
                          {sess.complaintNote ? ` · ⚠ ${sess.complaintNote}` : ''}
                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                          {mins}m
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setState((prev) => deleteWorkoutSession(prev, sess.id));
                            setToast('Riwayat sesi dihapus.');
                          }}
                          className="rounded-lg p-1 text-rose-500 active:bg-rose-50"
                          aria-label={`Hapus sesi ${sess.title}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AI & CHECK-IN */}
      {activeTab === 'ai_checkin' && (
        <div className="space-y-3">
          {/* Profil Kesehatan Ringkas */}
          <section className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <UserCheck className="h-4 w-4 text-emerald-600" />
                <span>Profil Kesehatan Awal</span>
              </div>
              {state.profile ? (
                <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-300">
                  {state.profile.age} th · {state.profile.weightKg} kg / {state.profile.heightCm} cm ·{' '}
                  {state.profile.injuries.length > 0
                    ? `${state.profile.injuries.length} catatan cedera`
                    : 'Tanpa cedera'}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px] text-amber-600 dark:text-amber-400">
                  Belum diisi — lengkapi agar panduan & AI akurat.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setProfileSheetOpen(true)}
              className="min-h-[36px] shrink-0 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white dark:bg-emerald-600"
            >
              {state.profile ? 'Ubah' : 'Isi Profil'}
            </button>
          </section>

          {/* Tujuan Tab AI Olahraga */}
          <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3 text-[11px] leading-relaxed text-violet-950 dark:border-violet-900/60 dark:bg-violet-950/30 dark:text-violet-200">
            <p className="font-bold">Tujuan Tab Cek &amp; Generator AI Olahraga:</p>
            <p className="mt-0.5">
              Membantu merancang <strong>paket latihan personal yang aman</strong> sesuai kondisi
              tubuh, jam makan terakhir, kualitas tidur, cedera, &amp; data Smart Band Anda. Hasil
              JSON dari AI dapat dipratinjau sebagai <strong>daftar checklist</strong> sebelum
              dimasukkan ke Timer Sesi.
            </p>
          </div>

          {/* Form Pre-Workout Check-in */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              <HeartPulse className="h-4 w-4 text-rose-500" />
              <span>Cek Kondisi Sebelum Mulai</span>
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Makan Terakhir
                </label>
                <select
                  value={lastMealTiming}
                  onChange={(e) => setLastMealTiming(e.target.value as LastMealTiming)}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="lt_30m">&lt; 30 menit lalu</option>
                  <option value="30_60m">30–60 menit lalu</option>
                  <option value="1_2h">1–2 jam lalu</option>
                  <option value="gt_2h">&gt; 2 jam lalu</option>
                  <option value="fasted">Belum makan</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Porsi Makan
                </label>
                <select
                  value={lastMealType}
                  onChange={(e) => setLastMealType(e.target.value as LastMealType)}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="light">Ringan / Camilan</option>
                  <option value="heavy">Makanan Berat</option>
                  <option value="none">Tidak makan</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Kualitas Tidur
                </label>
                <select
                  value={sleepAdequate ? 'yes' : 'no'}
                  onChange={(e) => setSleepAdequate(e.target.value === 'yes')}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="yes">Cukup Tidur</option>
                  <option value="no">Kurang Tidur</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Durasi Tidur (jam, opsional)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={sleepHours}
                  onChange={(e) => setSleepHours(e.target.value)}
                  placeholder="Mis. 7"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Masih Pegal (DOMS) di Bagian:
              </label>
              <div className="flex flex-wrap gap-1.5">
                {SORE_MUSCLE_OPTIONS.map((area) => {
                  const active = soreAreas.includes(area);
                  return (
                    <button
                      key={area}
                      type="button"
                      onClick={() =>
                        setSoreAreas((prev) =>
                          active ? prev.filter((a) => a !== area) : [...prev, area]
                        )
                      }
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                        active
                          ? 'bg-amber-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {area}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Keluhan / Cedera Hari Ini (Opsional)
              </label>
              <input
                type="text"
                value={activeInjuryNote}
                onChange={(e) => setActiveInjuryNote(e.target.value)}
                placeholder="Mis. Lutut kiri agak nyeri saat menekuk"
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* Data Opsional Smart Band */}
            <div className="rounded-xl border border-dashed border-slate-300 p-2.5 dark:border-slate-700">
              <p className="mb-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Data Smart Band (Semua Opsional)
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                <input
                  type="number"
                  value={spo2Input}
                  onChange={(e) => setSpo2Input(e.target.value)}
                  placeholder="SpO2 %"
                  className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="number"
                  value={hrInput}
                  onChange={(e) => setHrInput(e.target.value)}
                  placeholder="HR bpm"
                  className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="number"
                  value={sleepScoreInput}
                  onChange={(e) => setSleepScoreInput(e.target.value)}
                  placeholder="Skor Tdr"
                  className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="number"
                  value={stepsInput}
                  onChange={(e) => setStepsInput(e.target.value)}
                  placeholder="Langkah"
                  className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Ketersediaan Alat Olahraga
              </label>
              <select
                value={equipmentAccess}
                onChange={(e) => setEquipmentAccess(e.target.value as EquipmentAccess)}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="no_equipment">Di Rumah (Tanpa Alat / Bodyweight)</option>
                <option value="home_dumbbell">Di Rumah (Dumbbell / Resistance Band)</option>
                <option value="full_gym">Di Tempat Gym (Alat Lengkap)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Preferensi / Target Sesi yang Diinginkan
              </label>
              <input
                type="text"
                value={sessionPref}
                onChange={(e) => setSessionPref(e.target.value)}
                placeholder="Mis. Membesarkan dada & lengan 25 menit di rumah"
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={handleSaveCheckInAndCopyPrompt}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 text-xs font-bold text-white active:bg-violet-700"
            >
              <ClipboardCopy className="h-4 w-4" />
              <span>Simpan Cek & Salin Prompt AI (JSON)</span>
            </button>

            <GeminiActionButton
              label="Buat Paket Langsung via Gemini (Session Baru)"
              loadingLabel="Membuat Paket via Gemini..."
              loading={geminiWorkoutLoading}
              onAction={async () => {
                setAiImportError(null);
                setGeminiWorkoutLoading(true);
                const nextState = savePreWorkoutCheckIn(state, buildCheckInPayload());
                setState(nextState);
                const prompt = generateWorkoutAiPrompt(nextState, nextState.latestCheckIn);
                const res = await callGeminiStateless(prompt);
                setGeminiWorkoutLoading(false);
                if (!res.ok || !res.text) {
                  setAiImportError(res.error ?? 'Gagal menghubungi Gemini.');
                  return;
                }
                const parsed = parseWorkoutAiJson(res.text);
                if (!parsed.ok || !parsed.pkg) {
                  setAiJsonInput(res.text);
                  setAiImportError(parsed.error ?? 'JSON dari Gemini tidak sesuai skema.');
                  return;
                }
                setPreviewAiPkg(parsed.pkg);
                const sel: Record<number, boolean> = {};
                parsed.pkg.exercises.forEach((_, idx) => {
                  sel[idx] = true;
                });
                setPreviewAiSelectedIdx(sel);
                setToast('Daftar gerakan dari Gemini siap dipilih di bawah!');
              }}
            />
          </section>

          {/* Import JSON Hasil AI */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-violet-600" />
              <span>Tempel JSON Paket Latihan dari AI</span>
            </h3>
            <textarea
              rows={4}
              value={aiJsonInput}
              onChange={(e) => setAiJsonInput(e.target.value)}
              placeholder='Tempelkan hasil JSON dari ChatGPT / Gemini di sini...'
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {aiImportError && (
              <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {aiImportError}
              </p>
            )}
            <button
              type="button"
              onClick={handlePreviewAiPackage}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-slate-700"
            >
              <Plus className="h-4 w-4" />
              <span>Pratinjau Daftar Gerakan AI</span>
            </button>

            {previewAiPkg && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/20">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {previewAiPkg.title}
                  </p>
                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    {Object.values(previewAiSelectedIdx).filter(Boolean).length}/
                    {previewAiPkg.exercises.length} dipilih
                  </span>
                </div>
                {previewAiPkg.safetyAlternativeNote && (
                  <p className="rounded-lg bg-amber-50 p-2 text-[10px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                    {previewAiPkg.safetyAlternativeNote}
                  </p>
                )}
                <div className="space-y-1.5">
                  {previewAiPkg.exercises.map((ex, idx) => (
                    <label
                      key={idx}
                      className="flex items-start gap-2 rounded-lg bg-white p-2 text-[11px] dark:bg-slate-900"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(previewAiSelectedIdx[idx])}
                        onChange={(e) =>
                          setPreviewAiSelectedIdx((prev) => ({
                            ...prev,
                            [idx]: e.target.checked
                          }))
                        }
                        className="mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 dark:text-white">{ex.name}</p>
                        <p className="text-[10px] text-slate-500">
                          {ex.sets} set · {ex.repsOrDuration} · {ex.restSeconds} dtk istirahat
                        </p>
                      </div>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleConfirmImportAiPackage}
                  className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Import Paket Terpilih ke Timer Sesi</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: TODO OLAHRAGA & KELUHAN */}
      {activeTab === 'todo_complaint' && (
        <div className="space-y-4">
          {/* Todo Olahraga */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Todo Khusus Olahraga
            </h3>
            <form onSubmit={handleAddTodo} className="space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={todoTitle}
                  onChange={(e) => setTodoTitle(e.target.value)}
                  placeholder="Mis. Lari pagi 20 menit"
                  className="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <select
                  value={todoCatId}
                  onChange={(e) => setTodoCatId(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={todoNote}
                  onChange={(e) => setTodoNote(e.target.value)}
                  placeholder="Catatan singkat (opsional)"
                  className="min-h-[36px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white"
                >
                  Tambah
                </button>
              </div>
            </form>

            {state.todos.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {state.todos.map((todo) => (
                  <div
                    key={todo.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2"
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-xs font-semibold ${
                          todo.status === 'completed'
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {todo.title}
                      </p>
                      {todo.dueDate && todo.status === 'active' && (
                        <span className="mr-2 text-[10px] text-amber-600 dark:text-amber-400">
                          Target: {todo.dueDate}
                        </span>
                      )}
                      {todo.linkedToPlanner && (
                        <span className="text-[10px] text-sky-600 dark:text-sky-400">
                          Terhubung ke {todo.linkedToPlanner === 'schedule' ? 'Jadwal' : 'Todo Umum'}
                        </span>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {todo.monthlyPhotoKey && todo.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            setState((prev) => postponeMonthlyPhotoTodo(prev, todo.id));
                            setToast('Ditunda ke hari berikutnya.');
                          }}
                          className="flex items-center gap-0.5 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200"
                          title="Tunda Besok (+1 hari)"
                        >
                          <Clock className="h-3 w-3" />
                          <span>Besok</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setScheduleTodoId(todo.id);
                          setSchDate(getTodayIsoDate());
                        }}
                        className="rounded-lg bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white"
                        title="Kirim ke Jadwal"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = sendWorkoutTodoToPlanner(state, todo.id, { mode: 'todo' });
                          if (res.ok) {
                            setState(res.workoutState);
                            setToast('Dikirim ke Todo Umum.');
                          }
                        }}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                      >
                        Ke Todo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) =>
                            setWorkoutTodoStatus(
                              prev,
                              todo.id,
                              todo.status === 'completed' ? 'active' : 'completed'
                            )
                          )
                        }
                        className="rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => deleteWorkoutTodo(prev, todo.id))
                        }
                        className="rounded-lg p-1 text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Galeri Foto Progres Bulanan (Maks 1 Foto / Bulan) */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  <Camera className="h-4 w-4 text-indigo-600" />
                  <span>Foto Progres Bulanan</span>
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Dibatasi maks 1 foto per bulan ({currentMonthKey}) agar penyimpanan tetap ringan.
                </p>
              </div>
              <label className="flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-indigo-600 px-3 text-[11px] font-bold text-white">
                <Camera className="h-3.5 w-3.5" />
                <span>{hasPhotoThisMonth ? 'Ganti' : 'Upload'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>
            <input
              type="text"
              value={photoNote}
              onChange={(e) => setPhotoNote(e.target.value)}
              placeholder="Catatan progres foto bulan ini (opsional)..."
              className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {state.progressPhotos.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {state.progressPhotos.map((ph) => (
                  <div
                    key={ph.id}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <img
                      src={ph.imageDataUrl}
                      alt={`Progres ${ph.monthKey}`}
                      className="h-32 w-full object-cover"
                    />
                    <div className="flex items-center justify-between p-1.5 text-[10px]">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 dark:text-white">{ph.monthKey}</p>
                        {ph.note && (
                          <p className="truncate text-slate-500 dark:text-slate-400">{ph.note}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setState((prev) => deleteMonthlyProgressPhoto(prev, ph.id));
                          setToast('Foto progres dihapus.');
                        }}
                        className="p-1 text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Log Keluhan / Cedera & Progres */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
              Log Keluhan, Cedera & Progres
            </h3>
            <form onSubmit={handleAddComplaint} className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <input
                  type="date"
                  value={compDate}
                  onChange={(e) => setCompDate(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  value={compArea}
                  onChange={(e) => setCompArea(e.target.value)}
                  placeholder="Area (mis. Lutut)"
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <select
                  value={compPain}
                  onChange={(e) => setCompPain(Number(e.target.value))}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n}>
                      Nyeri {n}/10
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={compDesc}
                  onChange={(e) => setCompDesc(e.target.value)}
                  placeholder="Deskripsi keluhan atau progres pemulihan..."
                  className="min-h-[36px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl bg-amber-600 px-3 text-xs font-bold text-white"
                >
                  Catat
                </button>
              </div>
            </form>

            {state.complaints.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {state.complaints.map((c) => (
                  <div
                    key={c.id}
                    className="grid grid-cols-[64px_1fr_auto] items-center gap-2 px-2.5 py-2"
                  >
                    <span className="text-[10px] font-semibold text-slate-500">
                      {c.date.slice(5)}
                      <br />
                      {c.painScale}/10
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {c.bodyArea}
                      </p>
                      <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                        {c.description}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <select
                        value={c.status}
                        onChange={(e) =>
                          setState((prev) =>
                            setWorkoutComplaintStatus(
                              prev,
                              c.id,
                              e.target.value as 'active' | 'improving' | 'resolved'
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-[10px] font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      >
                        <option value="active">Aktif</option>
                        <option value="improving">Membaik</option>
                        <option value="resolved">Selesai</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => deleteWorkoutComplaint(prev, c.id))
                        }
                        className="p-1 text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: PANDUAN OTOT & NUTRISI DETERMINISTIK */}
      {activeTab === 'guide' && (
        <div className="space-y-3">
          {!state.profile && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <span>Isi Profil Kesehatan dulu agar panduan keamanan & nutrisi sesuai tubuh Anda.</span>
              <button
                type="button"
                onClick={() => setProfileSheetOpen(true)}
                className="shrink-0 rounded-xl bg-amber-600 px-3 py-1.5 text-[11px] font-bold text-white"
              >
                Isi Profil
              </button>
            </div>
          )}

          {/* Panduan Nutrisi & Jeda Makan Deterministik */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Utensils className="h-4 w-4 text-emerald-600" />
              <span>Panduan Jeda Makan, Nutrisi & Tidur (Deterministik)</span>
            </h3>
            <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 text-[11px] text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-sky-200">
              <p className="font-bold">Data Makan Terakhir (Modul Makanan):</p>
              <p className="mt-0.5">{getLastMealWorkoutGap(getTodayIsoDate()).summaryMessage}</p>
            </div>
            <div className="space-y-1.5 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
              <p>
                <strong>Status Jeda Makan:</strong> {nutritionGuide.mealTimingAdvice}
              </p>
              <p>
                <strong>Sebelum Mulai:</strong> {nutritionGuide.preWorkoutFood}
              </p>
              <p>
                <strong>Sesudah Latihan:</strong> {nutritionGuide.postWorkoutFood}
              </p>
              <p>
                <strong>Kebutuhan Protein Harian:</strong> {nutritionGuide.dailyProteinGrams}
              </p>
              <p>
                <strong>Hidrasi Harian:</strong> {nutritionGuide.dailyWaterLiters}
              </p>
              <p>
                <strong>Pemulihan & Tidur:</strong> {nutritionGuide.sleepRecommendation}
              </p>
            </div>
          </section>

          {/* Panduan Target Otot */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Activity className="h-4 w-4 text-indigo-600" />
              <span>Panduan Membesarkan & Melatih Otot</span>
            </h3>

            <div className="flex flex-wrap gap-1.5">
              {MUSCLE_GUIDES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMuscleId(m.id)}
                  className={`min-h-[34px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
                    selectedMuscleId === m.id
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {m.name}
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
              <p className="font-semibold text-slate-900 dark:text-white">
                {activeMuscleGuide.focusSummary}
              </p>
              <p className="mt-1">
                <strong>Hipertrofi (Membesarkan):</strong> {activeMuscleGuide.hypertrophyRepRange}
              </p>
              <p>
                <strong>Stamina:</strong> {activeMuscleGuide.staminaRepRange} ·{' '}
                <strong>Pemulihan:</strong> ±{activeMuscleGuide.recoveryHours} jam
              </p>
            </div>

            {/* Filter Pakai Alat vs Tanpa Alat */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'all', label: 'Semua' },
                  { id: 'bodyweight', label: 'Tanpa Alat' },
                  { id: 'equipment', label: 'Pakai Alat' }
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGuideEquipmentFilter(f.id)}
                  className={`min-h-[34px] rounded-xl text-[11px] font-bold ${
                    guideEquipmentFilter === f.id
                      ? 'bg-slate-900 text-white dark:bg-indigo-600'
                      : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {activeMuscleGuide.exercises
                .filter((ex) => {
                  if (guideEquipmentFilter === 'bodyweight') return ex.equipment === 'Tanpa Alat';
                  if (guideEquipmentFilter === 'equipment') return ex.equipment !== 'Tanpa Alat';
                  return true;
                })
                .map((ex) => {
                const matchedInjuries = (ex.cautionFor ?? []).filter((inj) =>
                  state.profile?.injuries.includes(inj)
                );
                return (
                  <div key={ex.name} className="space-y-1 p-2.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {ex.name}
                      </span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {ex.equipment}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{ex.hypertrophyCue}</p>
                    {matchedInjuries.length > 0 && (
                      <p className="rounded-lg bg-rose-50 px-2 py-1 font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                        ⚠ Perhatian cedera ({matchedInjuries.join(', ')}):{' '}
                        {ex.saferAlternative ?? 'Kurangi intensitas / konsultasikan dahulu.'}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SHEET PROFIL KESEHATAN */}
      <BottomSheet
        open={profileSheetOpen}
        onClose={() => setProfileSheetOpen(false)}
        title="Profil Kesehatan & Kebugaran"
      >
        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Usia (tahun)
              </label>
              <input
                type="number"
                value={profAge}
                onChange={(e) => setProfAge(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Jenis Kelamin
              </label>
              <select
                value={profGender}
                onChange={(e) => setProfGender(e.target.value as GenderOption)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="male">Laki-laki</option>
                <option value="female">Perempuan</option>
                <option value="other">Lainnya</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tinggi (cm)
              </label>
              <input
                type="number"
                value={profHeight}
                onChange={(e) => setProfHeight(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Berat (kg)
              </label>
              <input
                type="number"
                value={profWeight}
                onChange={(e) => setProfWeight(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Tingkat Kebugaran
              </label>
              <select
                value={profLevel}
                onChange={(e) => setProfLevel(e.target.value as FitnessLevel)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="beginner">Pemula</option>
                <option value="intermediate">Menengah</option>
                <option value="advanced">Lanjut</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Target Utama
              </label>
              <select
                value={profGoal}
                onChange={(e) => setProfGoal(e.target.value as WorkoutGoal)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="hypertrophy">Membesarkan Otot</option>
                <option value="fat_loss">Turun Lemak</option>
                <option value="stamina">Stamina / Kardio</option>
                <option value="recovery">Pemulihan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Riwayat Cedera / Kondisi Khusus
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INJURY_OPTIONS.map((opt) => {
                const active = profInjuries.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setProfInjuries((prev) =>
                        active ? prev.filter((i) => i !== opt.id) : [...prev, opt.id]
                      )
                    }
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                      active
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Catatan Medis Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={profNotes}
              onChange={(e) => setProfNotes(e.target.value)}
              placeholder="Mis. Pernah cedera ankle kanan"
              className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-emerald-600 text-sm font-bold text-white"
          >
            Simpan Profil
          </button>
        </form>
      </BottomSheet>

      {/* SHEET SIMPAN AKHIR SESI */}
      <BottomSheet
        open={endSheetOpen}
        onClose={() => setEndSheetOpen(false)}
        title="Selesaikan & Simpan Sesi"
      >
        <form onSubmit={handleSaveActiveSession} className="space-y-3">
          <div className="rounded-xl bg-slate-100 p-3 text-xs dark:bg-slate-800">
            <p className="font-bold text-slate-900 dark:text-white">
              {selectedPackage?.title}
            </p>
            <p className="text-slate-600 dark:text-slate-300">
              Aktif: {formatSeconds(activeSeconds)} · Istirahat: {formatSeconds(restSecondsElapsed)} ·{' '}
              {completedSets}/{totalSetsInPackage} set
            </p>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Ada Keluhan / Nyeri? (Opsional)
            </label>
            <input
              type="text"
              value={sessionComplaintNote}
              onChange={(e) => setSessionComplaintNote(e.target.value)}
              placeholder="Mis. Bahu kiri agak kaku di set terakhir"
              className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Catatan Progres (Opsional)
            </label>
            <input
              type="text"
              value={sessionProgressNote}
              onChange={(e) => setSessionProgressNote(e.target.value)}
              placeholder="Mis. Push-up naik jadi 12 rep lancar"
              className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setSessionRunning(false);
                setEndSheetOpen(false);
              }}
              className="flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Buang</span>
            </button>
            <button
              type="submit"
              className="min-h-[44px] flex-1 rounded-xl bg-emerald-600 text-sm font-bold text-white"
            >
              Simpan Sesi
            </button>
          </div>
        </form>
      </BottomSheet>

      {/* SHEET CATAT MANUAL (BACKFILL) */}
      <BottomSheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Catat Olahraga Manual"
      >
        <form onSubmit={handleSaveManualSession} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
              Tanggal
            </label>
            <input
              type="date"
              value={manualDate}
              onChange={(e) => setManualDate(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <input
            type="text"
            value={manualTitle}
            onChange={(e) => setManualTitle(e.target.value)}
            placeholder="Nama aktivitas (mis. Jogging Sore)"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="time"
              value={manualStart}
              onChange={(e) => setManualStart(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="time"
              value={manualEnd}
              onChange={(e) => setManualEnd(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              value={manualMinutes}
              onChange={(e) => setManualMinutes(Number(e.target.value))}
              placeholder="Menit"
              className="min-h-[40px] rounded-xl border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <input
            type="text"
            value={manualFocus}
            onChange={(e) => setManualFocus(e.target.value)}
            placeholder="Fokus otot (mis. Kaki & Kardio)"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            type="text"
            value={manualNote}
            onChange={(e) => setManualNote(e.target.value)}
            placeholder="Catatan progres / keluhan (opsional)"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-emerald-600 text-sm font-bold text-white"
          >
            Simpan Catatan
          </button>
        </form>
      </BottomSheet>

      {/* SHEET BUAT PAKET CUSTOM */}
      <BottomSheet
        open={customPkgOpen}
        onClose={() => setCustomPkgOpen(false)}
        title="Buat Paket Latihan Custom"
      >
        <form onSubmit={handleSaveCustomPackage} className="space-y-3">
          <input
            type="text"
            value={customPkgTitle}
            onChange={(e) => setCustomPkgTitle(e.target.value)}
            placeholder="Nama paket (mis. Push Day Rumah)"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <input
            type="text"
            value={customPkgGoal}
            onChange={(e) => setCustomPkgGoal(e.target.value)}
            placeholder="Fokus (mis. Dada & Bahu)"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <div className="space-y-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
            <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
              Tambah Gerakan ke Paket ({customExList.length})
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="text"
                value={customExName}
                onChange={(e) => setCustomExName(e.target.value)}
                placeholder="Nama gerakan"
                className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <select
                value={customExMuscle}
                onChange={(e) => setCustomExMuscle(e.target.value as MuscleGroupId)}
                className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {MUSCLE_GUIDES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="number"
                value={customExSets}
                onChange={(e) => setCustomExSets(Number(e.target.value))}
                placeholder="Set"
                className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={customExReps}
                onChange={(e) => setCustomExReps(e.target.value)}
                placeholder="10-12 rep"
                className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="number"
                value={customExRest}
                onChange={(e) => setCustomExRest(Number(e.target.value))}
                placeholder="Rest (dtk)"
                className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={handleAddCustomExerciseToDraft}
              className="w-full rounded-lg bg-slate-200 py-1.5 text-xs font-semibold text-slate-800 dark:bg-slate-700 dark:text-white"
            >
              + Tambah Gerakan
            </button>
            {customExList.length > 0 && (
              <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                {customExList.map((ex, idx) => (
                  <li key={ex.id}>
                    {idx + 1}. {ex.name} ({ex.sets}×{ex.repsOrDuration}, rest {ex.restSeconds}s)
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-emerald-600 text-sm font-bold text-white"
          >
            Simpan Paket Custom
          </button>
        </form>
      </BottomSheet>

      {/* SHEET DETAIL SESI */}
      <BottomSheet
        open={Boolean(actionSession)}
        onClose={() => setActionSession(null)}
        title={actionSession?.title ?? 'Detail Sesi'}
      >
        {actionSession && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-500 dark:text-slate-400">
              {formatDisplayDate(actionSession.date)} · {actionSession.startTime}–{actionSession.endTime}
            </p>
            <p>
              <strong>Fokus:</strong> {actionSession.muscleFocus} ·{' '}
              <strong>Set:</strong> {actionSession.completedSets}/{actionSession.totalSets}
            </p>
            <p>
              <strong>Durasi Aktif:</strong> {formatSeconds(actionSession.activeDurationSeconds)} ·{' '}
              <strong>Rest:</strong> {formatSeconds(actionSession.restDurationSeconds)}
            </p>
            {actionSession.completedExercises && actionSession.completedExercises.length > 0 && (
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <p className="font-bold text-slate-800 dark:text-slate-200">Gerakan Selesai:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-600 dark:text-slate-300">
                  {actionSession.completedExercises.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}
            {actionSession.progressNote && (
              <p>
                <strong>Progres:</strong> {actionSession.progressNote}
              </p>
            )}
            {actionSession.complaintNote && (
              <p className="text-rose-600 dark:text-rose-400">
                <strong>Keluhan:</strong> {actionSession.complaintNote}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setState((prev) => deleteWorkoutSession(prev, actionSession.id));
                setActionSession(null);
                setToast('Riwayat sesi dihapus.');
              }}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-50 font-semibold text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus Riwayat Sesi</span>
            </button>
          </div>
        )}
      </BottomSheet>

      {/* SHEET KIRIM TODO KE JADWAL */}
      <BottomSheet
        open={Boolean(scheduleTodoId)}
        onClose={() => setScheduleTodoId(null)}
        title="Jadwalkan Todo Olahraga"
      >
        <form onSubmit={handleSendTodoSchedule} className="space-y-3">
          <input
            type="date"
            value={schDate}
            onChange={(e) => setSchDate(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="time"
              value={schStart}
              onChange={(e) => setSchStart(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="time"
              value={schEnd}
              onChange={(e) => setSchEnd(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-sky-600 text-sm font-bold text-white"
          >
            Kirim ke Jadwal Umum
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
