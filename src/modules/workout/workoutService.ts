import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import {
  getTodayIsoDate,
  isIsoDateWithinFilter,
  parseIsoDateLocal,
  type TimeFilter
} from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import {
  addTodoItem,
  createScheduleItems,
  loadPlannerState,
  savePlannerState
} from '@modules/planner/plannerService';
import type {
  ComplaintStatus,
  HealthProfile,
  PreWorkoutCheckIn,
  ProgressPhotoEntry,
  WorkoutComplaint,
  WorkoutPackage,
  WorkoutSessionLog,
  WorkoutState,
  WorkoutTodo,
  WorkoutTodoStatus
} from './types';

export const WORKOUT_STORAGE_KEY = 'workout_v1';

export const DEFAULT_WORKOUT_CATEGORIES: Category[] = [
  { id: 'wcat_strength', name: 'Kekuatan & Otot', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'wcat_cardio', name: 'Kardio & Stamina', createdAt: '2026-12-18T00:00:00.000Z' },
  { id: 'wcat_mobility', name: 'Mobilitas & Pemulihan', createdAt: '2026-12-18T00:00:00.000Z' }
];

export function createEmptyWorkoutState(): WorkoutState {
  return {
    profile: null,
    latestCheckIn: null,
    packages: [],
    sessions: [],
    complaints: [],
    todos: [],
    progressPhotos: [],
    categories: [...DEFAULT_WORKOUT_CATEGORIES]
  };
}

export function loadWorkoutState(
  storage: StorageAdapter = defaultStorage
): WorkoutState {
  const saved = storage.getItem<WorkoutState | null>(WORKOUT_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.categories)) {
    return createEmptyWorkoutState();
  }
  return {
    profile: saved.profile ?? null,
    latestCheckIn: saved.latestCheckIn ?? null,
    packages: Array.isArray(saved.packages) ? saved.packages : [],
    sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
    complaints: Array.isArray(saved.complaints) ? saved.complaints : [],
    todos: Array.isArray(saved.todos) ? saved.todos : [],
    progressPhotos: Array.isArray(saved.progressPhotos) ? saved.progressPhotos : [],
    categories:
      saved.categories.length > 0 ? saved.categories : [...DEFAULT_WORKOUT_CATEGORIES]
  };
}

export function saveWorkoutState(
  state: WorkoutState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(WORKOUT_STORAGE_KEY, state);
}

export function saveHealthProfile(
  state: WorkoutState,
  input: Omit<HealthProfile, 'updatedAt'>,
  now: Date = new Date()
): { ok: boolean; state: WorkoutState; error?: string } {
  if (input.age < 10 || input.age > 100) {
    return { ok: false, state, error: 'Usia harus antara 10 hingga 100 tahun.' };
  }
  if (input.heightCm < 100 || input.heightCm > 250) {
    return { ok: false, state, error: 'Tinggi badan harus antara 100–250 cm.' };
  }
  if (input.weightKg < 25 || input.weightKg > 300) {
    return { ok: false, state, error: 'Berat badan harus antara 25–300 kg.' };
  }

  return {
    ok: true,
    state: {
      ...state,
      profile: {
        ...input,
        medicalNotes: input.medicalNotes.trim(),
        updatedAt: now.toISOString()
      }
    }
  };
}

export function savePreWorkoutCheckIn(
  state: WorkoutState,
  input: Omit<PreWorkoutCheckIn, 'id' | 'date' | 'createdAt'> & { date?: string },
  now: Date = new Date()
): WorkoutState {
  const checkIn: PreWorkoutCheckIn = {
    ...input,
    id: generateId('chk'),
    date: input.date?.trim() || getTodayIsoDate(now),
    activeInjuryNote: input.activeInjuryNote.trim(),
    sessionPreference: input.sessionPreference.trim(),
    createdAt: now.toISOString()
  };

  return {
    ...state,
    latestCheckIn: checkIn
  };
}

export function addWorkoutPackage(
  state: WorkoutState,
  input: Omit<WorkoutPackage, 'id' | 'createdAt'>,
  now: Date = new Date()
): { ok: boolean; state: WorkoutState; pkg?: WorkoutPackage; error?: string } {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, error: 'Nama paket latihan wajib diisi.' };
  }
  if (!input.exercises || input.exercises.length === 0) {
    return { ok: false, state, error: 'Minimal harus ada 1 gerakan dalam paket.' };
  }

  const pkg: WorkoutPackage = {
    ...input,
    id: generateId('wpkg'),
    title,
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    pkg,
    state: {
      ...state,
      packages: [pkg, ...state.packages]
    }
  };
}

export function deleteWorkoutPackage(
  state: WorkoutState,
  packageId: string
): WorkoutState {
  return {
    ...state,
    packages: state.packages.filter((p) => p.id !== packageId)
  };
}

export function logWorkoutSession(
  state: WorkoutState,
  input: {
    date?: string;
    packageId?: string;
    title: string;
    muscleFocus: string;
    completedExercises?: string[];
    startTime: string;
    endTime: string;
    activeDurationSeconds: number;
    restDurationSeconds: number;
    completedSets: number;
    totalSets: number;
    complaintNote?: string;
    progressNote?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: WorkoutState; session?: WorkoutSessionLog; error?: string } {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, error: 'Nama sesi olahraga wajib diisi.' };
  }

  const session: WorkoutSessionLog = {
    id: generateId('wsess'),
    date: input.date?.trim() || getTodayIsoDate(now),
    packageId: input.packageId,
    title,
    muscleFocus: input.muscleFocus.trim() || 'Umum',
    completedExercises: input.completedExercises?.filter((e) => e.trim().length > 0),
    startTime: input.startTime,
    endTime: input.endTime,
    activeDurationSeconds: Math.max(0, Math.round(input.activeDurationSeconds)),
    restDurationSeconds: Math.max(0, Math.round(input.restDurationSeconds)),
    completedSets: Math.max(0, input.completedSets),
    totalSets: Math.max(1, input.totalSets),
    complaintNote: (input.complaintNote ?? '').trim(),
    progressNote: (input.progressNote ?? '').trim(),
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    session,
    state: {
      ...state,
      sessions: [session, ...state.sessions]
    }
  };
}

export function deleteWorkoutSession(
  state: WorkoutState,
  sessionId: string
): WorkoutState {
  return {
    ...state,
    sessions: state.sessions.filter((s) => s.id !== sessionId)
  };
}

export function queryWorkoutSessions(
  state: WorkoutState,
  options: {
    timeFilter: TimeFilter;
    searchQuery?: string;
    now?: Date;
  }
): WorkoutSessionLog[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  return state.sessions
    .filter((s) => {
      if (q) {
        return (
          s.title.toLowerCase().includes(q) ||
          s.muscleFocus.toLowerCase().includes(q) ||
          s.complaintNote.toLowerCase().includes(q) ||
          s.progressNote.toLowerCase().includes(q)
        );
      }
      return isIsoDateWithinFilter(s.date, options.timeFilter, options.now);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export function addWorkoutComplaint(
  state: WorkoutState,
  input: {
    date?: string;
    bodyArea: string;
    painScale: number;
    description: string;
  },
  now: Date = new Date()
): { ok: boolean; state: WorkoutState; complaint?: WorkoutComplaint; error?: string } {
  const bodyArea = input.bodyArea.trim();
  const description = input.description.trim();
  if (!bodyArea || !description) {
    return {
      ok: false,
      state,
      error: 'Area tubuh dan deskripsi keluhan/progres wajib diisi.'
    };
  }

  const isoNow = now.toISOString();
  const complaint: WorkoutComplaint = {
    id: generateId('wcmp'),
    date: input.date?.trim() || getTodayIsoDate(now),
    bodyArea,
    painScale: Math.min(10, Math.max(1, Math.round(input.painScale))),
    description,
    status: 'active',
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    complaint,
    state: {
      ...state,
      complaints: [complaint, ...state.complaints]
    }
  };
}

export function setWorkoutComplaintStatus(
  state: WorkoutState,
  complaintId: string,
  status: ComplaintStatus,
  now: Date = new Date()
): WorkoutState {
  return {
    ...state,
    complaints: state.complaints.map((c) =>
      c.id === complaintId ? { ...c, status, updatedAt: now.toISOString() } : c
    )
  };
}

export function deleteWorkoutComplaint(
  state: WorkoutState,
  complaintId: string
): WorkoutState {
  return {
    ...state,
    complaints: state.complaints.filter((c) => c.id !== complaintId)
  };
}

export function addWorkoutTodo(
  state: WorkoutState,
  input: {
    title: string;
    categoryId?: string;
    newCategoryName?: string;
    note?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: WorkoutState; todo?: WorkoutTodo; error?: string } {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, error: 'Judul target olahraga wajib diisi.' };
  }

  let nextCategories = state.categories;
  let targetCategoryId = input.categoryId ?? '';
  if (input.newCategoryName !== undefined) {
    const catRes = addCategory(state.categories, input.newCategoryName, now);
    if (!catRes.ok && catRes.category) {
      targetCategoryId = catRes.category.id;
    } else if (!catRes.ok || !catRes.category) {
      return { ok: false, state, error: catRes.error ?? 'Gagal membuat kategori.' };
    } else {
      nextCategories = catRes.categories;
      targetCategoryId = catRes.category.id;
    }
  }

  if (!nextCategories.some((c) => c.id === targetCategoryId)) {
    return { ok: false, state, error: 'Silakan pilih kategori olahraga.' };
  }

  const todo: WorkoutTodo = {
    id: generateId('wtodo'),
    title,
    categoryId: targetCategoryId,
    note: input.note?.trim() || undefined,
    status: 'active',
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    todo,
    state: {
      ...state,
      categories: nextCategories,
      todos: [todo, ...state.todos]
    }
  };
}

export function setWorkoutTodoStatus(
  state: WorkoutState,
  todoId: string,
  status: WorkoutTodoStatus
): WorkoutState {
  return {
    ...state,
    todos: state.todos.map((t) => (t.id === todoId ? { ...t, status } : t))
  };
}

export function deleteWorkoutTodo(state: WorkoutState, todoId: string): WorkoutState {
  return {
    ...state,
    todos: state.todos.filter((t) => t.id !== todoId)
  };
}

export function deleteWorkoutCategory(
  state: WorkoutState,
  categoryId: string
): { ok: boolean; state: WorkoutState; error?: string } {
  const count = state.todos.filter((t) => t.categoryId === categoryId).length;
  const res = deleteCategoryIfEmpty(state.categories, categoryId, count);
  if (!res.ok) {
    return { ok: false, state, error: res.error };
  }
  return {
    ok: true,
    state: {
      ...state,
      categories: res.categories
    }
  };
}

export function sendWorkoutTodoToPlanner(
  workoutState: WorkoutState,
  todoId: string,
  target:
    | { mode: 'todo' }
    | { mode: 'schedule'; date: string; startTime: string; endTime: string },
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): { ok: boolean; workoutState: WorkoutState; error?: string } {
  const todo = workoutState.todos.find((t) => t.id === todoId);
  if (!todo) {
    return { ok: false, workoutState, error: 'Todo olahraga tidak ditemukan.' };
  }

  const plannerState = loadPlannerState(storage);
  const categoryName =
    workoutState.categories.find((c) => c.id === todo.categoryId)?.name ?? 'Olahraga';

  if (target.mode === 'todo') {
    const res = addTodoItem(
      plannerState,
      {
        title: `[Olahraga] ${todo.title}`,
        newCategoryName: categoryName,
        note: todo.note
      },
      now
    );
    if (!res.ok) return { ok: false, workoutState, error: res.error };
    savePlannerState(res.state, storage);
  } else {
    const res = createScheduleItems(
      plannerState,
      {
        title: `[Olahraga] ${todo.title}`,
        newCategoryName: categoryName,
        startDate: target.date,
        startTime: target.startTime,
        endTime: target.endTime,
        note: todo.note,
        recurrence: 'once'
      },
      now
    );
    if (!res.ok) return { ok: false, workoutState, error: res.error };
    savePlannerState(res.state, storage);
  }

  return {
    ok: true,
    workoutState: {
      ...workoutState,
      todos: workoutState.todos.map((t) =>
        t.id === todoId ? { ...t, linkedToPlanner: target.mode } : t
      )
    }
  };
}

export function summarizeWorkoutHistory(
  state: WorkoutState,
  now: Date = new Date()
): string {
  const recent14 = queryWorkoutSessions(state, { timeFilter: '1m', now }).slice(0, 10);
  const activeComplaints = state.complaints.filter((c) => c.status !== 'resolved');

  const lines: string[] = [];
  if (recent14.length === 0) {
    lines.push('- Belum ada riwayat sesi olahraga yang tercatat sebelumnya.');
  } else {
    const totalMinutes = Math.round(
      recent14.reduce((acc, s) => acc + s.activeDurationSeconds, 0) / 60
    );
    lines.push(
      `- Total ${recent14.length} sesi terakhir (${totalMinutes} menit aktif):`
    );
    for (const s of recent14.slice(0, 5)) {
      const mins = Math.max(1, Math.round(s.activeDurationSeconds / 60));
      lines.push(
        `  • ${s.date}: ${s.title} (${s.muscleFocus}, ${mins} mnt, ${s.completedSets}/${s.totalSets} set)${
          s.complaintNote ? ` — Keluhan: ${s.complaintNote}` : ''
        }`
      );
    }
  }

  if (activeComplaints.length > 0) {
    lines.push('- Keluhan/Cedera Aktif & Pemulihan:');
    for (const c of activeComplaints.slice(0, 5)) {
      lines.push(
        `  • [${c.date}] ${c.bodyArea} (Skala nyeri ${c.painScale}/10, status: ${c.status}): ${c.description}`
      );
    }
  } else {
    lines.push('- Tidak ada catatan keluhan aktif.');
  }

  return lines.join('\n');
}

export interface WorkoutStatsSummary {
  totalSessions: number;
  recent7Sessions: number;
  totalActiveMinutes: number;
  totalCompletedSets: number;
  topFocus: string;
}

export function calculateWorkoutStats(
  state: WorkoutState,
  now: Date = new Date()
): WorkoutStatsSummary {
  const recent7 = state.sessions.filter((s) =>
    isIsoDateWithinFilter(s.date, '1w', now)
  );
  const totalActiveMinutes = Math.round(
    state.sessions.reduce((acc, s) => acc + s.activeDurationSeconds, 0) / 60
  );
  const totalCompletedSets = state.sessions.reduce(
    (acc, s) => acc + s.completedSets,
    0
  );

  const focusCounts = new Map<string, number>();
  for (const s of state.sessions) {
    const key = s.muscleFocus || 'Umum';
    focusCounts.set(key, (focusCounts.get(key) ?? 0) + 1);
  }
  let topFocus = '-';
  let bestCount = 0;
  for (const [k, count] of focusCounts.entries()) {
    if (count > bestCount) {
      bestCount = count;
      topFocus = k;
    }
  }

  return {
    totalSessions: state.sessions.length,
    recent7Sessions: recent7.length,
    totalActiveMinutes,
    totalCompletedSets,
    topFocus
  };
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7);
}

/**
 * Menyimpan foto progres bulanan dengan batas maksimal 1 foto per bulan (`YYYY-MM`).
 * Jika bulan tersebut sudah memiliki foto, foto lama diganti agar penyimpanan tetap ringan.
 */
export function saveMonthlyProgressPhoto(
  state: WorkoutState,
  input: { date?: string; imageDataUrl: string; note?: string },
  now: Date = new Date()
): { ok: boolean; state: WorkoutState; photo?: ProgressPhotoEntry; replaced?: boolean; error?: string } {
  if (!input.imageDataUrl.trim()) {
    return { ok: false, state, error: 'Pilih foto terlebih dahulu.' };
  }
  const date = input.date?.trim() || getTodayIsoDate(now);
  const monthKey = getMonthKey(date);
  const existing = state.progressPhotos.find((p) => p.monthKey === monthKey);

  const photo: ProgressPhotoEntry = {
    id: existing?.id ?? generateId('wphoto'),
    monthKey,
    date,
    imageDataUrl: input.imageDataUrl,
    note: input.note?.trim() || undefined,
    createdAt: now.toISOString()
  };

  const nextPhotos = [
    photo,
    ...state.progressPhotos.filter((p) => p.monthKey !== monthKey)
  ].sort((a, b) => b.monthKey.localeCompare(a.monthKey));

  // Tandai todo foto progres bulan tersebut sebagai selesai otomatis
  const nextTodos = state.todos.map((t) =>
    t.monthlyPhotoKey === monthKey ? { ...t, status: 'completed' as const } : t
  );

  return {
    ok: true,
    photo,
    replaced: Boolean(existing),
    state: {
      ...state,
      progressPhotos: nextPhotos,
      todos: nextTodos
    }
  };
}

export function deleteMonthlyProgressPhoto(
  state: WorkoutState,
  photoId: string
): WorkoutState {
  return {
    ...state,
    progressPhotos: state.progressPhotos.filter((p) => p.id !== photoId)
  };
}

/**
 * Memastikan ada 1 todo pengingat Foto Progres di awal bulan jika bulan ini belum ada foto.
 */
export function ensureMonthlyPhotoTodo(
  state: WorkoutState,
  now: Date = new Date()
): WorkoutState {
  const today = getTodayIsoDate(now);
  const monthKey = getMonthKey(today);

  const alreadyHasPhoto = state.progressPhotos.some((p) => p.monthKey === monthKey);
  if (alreadyHasPhoto) return state;

  const alreadyHasTodo = state.todos.some((t) => t.monthlyPhotoKey === monthKey);
  if (alreadyHasTodo) return state;

  const todo: WorkoutTodo = {
    id: generateId('wtodo'),
    title: `Foto Progres Fisik (${monthKey})`,
    categoryId: state.categories[0]?.id ?? 'wcat_strength',
    note: 'Opsional (maks 1 foto/bulan) untuk memantau progres tubuh sendiri.',
    dueDate: today,
    monthlyPhotoKey: monthKey,
    status: 'active',
    createdAt: now.toISOString()
  };

  return {
    ...state,
    todos: [todo, ...state.todos]
  };
}

/**
 * Mengundur tanggal todo foto progres ke hari berikutnya (+1 hari) jika belum sempat dikerjakan.
 */
export function postponeMonthlyPhotoTodo(
  state: WorkoutState,
  todoId: string,
  now: Date = new Date()
): WorkoutState {
  return {
    ...state,
    todos: state.todos.map((t) => {
      if (t.id !== todoId) return t;
      const baseDate = t.dueDate ? parseIsoDateLocal(t.dueDate) : new Date(now);
      const nextDate = new Date(
        baseDate.getFullYear(),
        baseDate.getMonth(),
        baseDate.getDate() + 1
      );
      return {
        ...t,
        dueDate: getTodayIsoDate(nextDate)
      };
    })
  };
}
