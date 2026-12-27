import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import { getTodayIsoDate, parseIsoDateLocal } from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import type { AppDataSchedulePref } from '@shared/profile/profileService';
import type {
  PlannerPrinciplePref,
  PlannerState,
  RecurrenceType,
  ScheduleItem,
  ScheduleRangePreset,
  ScheduleStatus,
  TodoDuration,
  TodoItem,
  TodoPriority,
  TodoStatus
} from './types';

export const PLANNER_STORAGE_KEY = 'planner_v1';
const MAX_RECURRENCE_OCCURRENCES = 366;

export const DEFAULT_PLANNER_CATEGORIES: Category[] = [
  { id: 'pcat_work', name: 'Pekerjaan', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'pcat_personal', name: 'Pribadi', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'pcat_health', name: 'Kesehatan', createdAt: '2026-12-17T00:00:00.000Z' }
];

export const DEFAULT_PLANNER_PRINCIPLES: PlannerPrinciplePref[] = [
  {
    id: 'pr_capture',
    title: '1. Tangkap semua, putuskan nanti',
    summary: 'Otak untuk berpikir, bukan menyimpan. Catat langsung semua tugas/ide agar tidak membebani pikiran.',
    enabled: true,
    order: 0
  },
  {
    id: 'pr_one_system',
    title: '2. Satu sistem terpercaya',
    summary: 'Simpan seluruh komitmen di satu tempat ini agar tidak tercecer di catatan tempel atau ingatan.',
    enabled: true,
    order: 1
  },
  {
    id: 'pr_next_action',
    title: '3. Tentukan tindakan fisik berikutnya',
    summary: 'Ubah tugas kabur menjadi aksi nyata pertama (mis. bukan "Rencanakan liburan", tapi "Bandingkan 3 tiket").',
    enabled: true,
    order: 2
  },
  {
    id: 'pr_consequence',
    title: '4. Prioritaskan konsekuensi, bukan sekadar mendesak',
    summary: 'Dampak besar + tenggat → kerjakan dulu; dampak besar tanpa tenggat → jadwalkan; dampak kecil → delegasikan/hapus.',
    enabled: true,
    order: 3
  },
  {
    id: 'pr_timebox',
    title: '5. Timebox, jangan hanya daftar',
    summary: 'Todo hanya bilang "apa", jadwal bilang "kapan". Masukkan 1–3 prioritas utama ke blok waktu.',
    enabled: true,
    order: 4
  },
  {
    id: 'pr_wip_limit',
    title: '6. Batasi pekerjaan aktif (maks ~3)',
    summary: 'Terlalu banyak tugas berjalan berarti tidak ada yang selesai. Tuntaskan dulu sebelum mulai yang baru.',
    enabled: true,
    order: 5
  },
  {
    id: 'pr_deep_work',
    title: '7. Lindungi waktu fokus mendalam',
    summary: 'Sisihkan 1–2 blok tanpa gangguan per hari untuk hal terpenting; kumpulkan tugas ringan di slot terpisah.',
    enabled: true,
    order: 6
  },
  {
    id: 'pr_review',
    title: '8. Evaluasi rutin (Harian & Mingguan)',
    summary: 'Harian 5 menit: pilih top 3 besok. Mingguan 30 menit: bersihkan inbox & cek progres.',
    enabled: true,
    order: 7
  },
  {
    id: 'pr_buffer',
    title: '9. Estimasi jujur, lalu beri jeda',
    summary: 'Waktu sering meleset. Sisakan ruang jeda (buffer) antar jadwal agar rencana tidak mudah runtuh.',
    enabled: true,
    order: 8
  },
  {
    id: 'pr_say_no',
    title: '10. Berani berkata tidak / hapus tanpa ragu',
    summary: 'Kapasitas Anda terbatas. Tanyakan: "Jika ini dihentikan, apa yang rusak?"',
    enabled: true,
    order: 9
  }
];

export function loadPlannerState(
  storage: StorageAdapter = defaultStorage
): PlannerState {
  const saved = storage.getItem<PlannerState | null>(PLANNER_STORAGE_KEY, null);
  if (
    !saved ||
    !Array.isArray(saved.categories) ||
    !Array.isArray(saved.schedules) ||
    !Array.isArray(saved.todos)
  ) {
    return {
      categories: [...DEFAULT_PLANNER_CATEGORIES],
      schedules: [],
      todos: [],
      principlePrefs: DEFAULT_PLANNER_PRINCIPLES.map((p) => ({ ...p }))
    };
  }
  return {
    ...saved,
    principlePrefs:
      Array.isArray(saved.principlePrefs) && saved.principlePrefs.length > 0
        ? saved.principlePrefs
        : DEFAULT_PLANNER_PRINCIPLES.map((p) => ({ ...p }))
  };
}

export function savePlannerState(
  state: PlannerState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(PLANNER_STORAGE_KEY, state);
}

function getCurrentHHMM(now: Date): string {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Mengecek apakah jadwal aktif sudah melewati batas waktu selesai.
 */
export function isScheduleOverdue(
  item: ScheduleItem,
  now: Date = new Date()
): boolean {
  if (item.status !== 'scheduled') return false;
  const today = getTodayIsoDate(now);
  if (item.date < today) return true;
  if (item.date > today) return false;
  return item.endTime < getCurrentHHMM(now);
}

/**
 * Mencari jadwal aktif yang jamnya bertabrakan di tanggal yang sama.
 */
export function findOverlappingSchedules(
  schedules: readonly ScheduleItem[],
  date: string,
  startTime: string,
  endTime: string,
  excludeId?: string
): ScheduleItem[] {
  return schedules.filter((s) => {
    if (s.status !== 'scheduled') return false;
    if (excludeId && s.id === excludeId) return false;
    if (s.date !== date) return false;
    return startTime < s.endTime && endTime > s.startTime;
  });
}

function resolveCategoryForMutation(
  categories: readonly Category[],
  categoryId?: string,
  newCategoryName?: string,
  now: Date = new Date()
): { ok: boolean; categories: Category[]; categoryId: string; error?: string } {
  let nextCategories = [...categories];
  let targetCatId = categoryId ?? '';

  if (newCategoryName !== undefined) {
    const res = addCategory(categories, newCategoryName, now);
    if (!res.ok && res.category) {
      targetCatId = res.category.id;
    } else if (!res.ok || !res.category) {
      return {
        ok: false,
        categories: nextCategories,
        categoryId: '',
        error: res.error ?? 'Gagal membuat kategori.'
      };
    } else {
      nextCategories = res.categories;
      targetCatId = res.category.id;
    }
  }

  if (!nextCategories.some((c) => c.id === targetCatId)) {
    return {
      ok: false,
      categories: nextCategories,
      categoryId: '',
      error: 'Silakan pilih kategori terlebih dahulu.'
    };
  }

  return { ok: true, categories: nextCategories, categoryId: targetCatId };
}

export interface CreateScheduleInput {
  title: string;
  categoryId?: string;
  newCategoryName?: string;
  startDate: string;
  endDate?: string;
  startTime: string;
  endTime: string;
  note?: string;
  recurrence: RecurrenceType;
  mandatoryType?: 'daily_checkin' | 'monthly_checkin';
  mandatoryPrefId?: string;
}

export interface ScheduleMutationResult {
  ok: boolean;
  state: PlannerState;
  created: ScheduleItem[];
  overlaps: ScheduleItem[];
  error?: string;
}

/**
 * Membuat jadwal baru (sekali, harian, atau mingguan) dan langsung men-generate
 * item jadwal konkret dari `startDate` hingga `endDate`.
 */
export function createScheduleItems(
  state: PlannerState,
  input: CreateScheduleInput,
  now: Date = new Date()
): ScheduleMutationResult {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, created: [], overlaps: [], error: 'Judul jadwal wajib diisi.' };
  }

  if (!input.startDate || !input.startTime || !input.endTime) {
    return {
      ok: false,
      state,
      created: [],
      overlaps: [],
      error: 'Tanggal dan jam mulai/selesai wajib diisi.'
    };
  }

  if (input.endTime <= input.startTime) {
    return {
      ok: false,
      state,
      created: [],
      overlaps: [],
      error: 'Jam selesai harus lebih akhir dari jam mulai.'
    };
  }

  const endDate =
    input.recurrence === 'once' ? input.startDate : (input.endDate ?? input.startDate);

  if (endDate < input.startDate) {
    return {
      ok: false,
      state,
      created: [],
      overlaps: [],
      error: 'Tanggal berakhir tidak boleh sebelum tanggal mulai.'
    };
  }

  const catRes = resolveCategoryForMutation(
    state.categories,
    input.categoryId,
    input.newCategoryName,
    now
  );
  if (!catRes.ok) {
    return { ok: false, state, created: [], overlaps: [], error: catRes.error };
  }

  const datesToGenerate: string[] = [];
  const cursor = parseIsoDateLocal(input.startDate);
  const stepDays = input.recurrence === 'weekly' ? 7 : 1;

  while (datesToGenerate.length < MAX_RECURRENCE_OCCURRENCES) {
    const iso = getTodayIsoDate(cursor);
    if (iso > endDate) break;
    datesToGenerate.push(iso);
    if (input.recurrence === 'once') break;
    cursor.setDate(cursor.getDate() + stepDays);
  }

  if (datesToGenerate.length === 0) {
    return {
      ok: false,
      state,
      created: [],
      overlaps: [],
      error: 'Rentang tanggal tidak menghasilkan jadwal.'
    };
  }

  const isoNow = now.toISOString();
  const groupId = input.recurrence !== 'once' ? generateId('rec') : undefined;
  const overlaps: ScheduleItem[] = [];

  const created: ScheduleItem[] = datesToGenerate.map((d) => {
    const dayOverlaps = findOverlappingSchedules(
      state.schedules,
      d,
      input.startTime,
      input.endTime
    );
    overlaps.push(...dayOverlaps);

    return {
      id: generateId('sch'),
      title,
      categoryId: catRes.categoryId,
      date: d,
      startTime: input.startTime,
      endTime: input.endTime,
      note: (input.note ?? '').trim(),
      status: 'scheduled',
      recurrenceGroupId: groupId,
      mandatoryType: input.mandatoryType,
      mandatoryPrefId: input.mandatoryPrefId,
      createdAt: isoNow,
      updatedAt: isoNow
    };
  });

  return {
    ok: true,
    created,
    overlaps,
    state: {
      ...state,
      categories: catRes.categories,
      schedules: [...created, ...state.schedules]
    }
  };
}

export function setScheduleStatus(
  state: PlannerState,
  scheduleId: string,
  status: ScheduleStatus,
  now: Date = new Date()
): PlannerState {
  const isoNow = now.toISOString();
  return {
    ...state,
    schedules: state.schedules.map((s) =>
      s.id === scheduleId ? { ...s, status, updatedAt: isoNow } : s
    )
  };
}

export function rescheduleItem(
  state: PlannerState,
  scheduleId: string,
  updates: { date: string; startTime: string; endTime: string },
  now: Date = new Date()
): { ok: boolean; state: PlannerState; error?: string } {
  if (updates.endTime <= updates.startTime) {
    return { ok: false, state, error: 'Jam selesai harus lebih akhir dari jam mulai.' };
  }
  const isoNow = now.toISOString();
  return {
    ok: true,
    state: {
      ...state,
      schedules: state.schedules.map((s) =>
        s.id === scheduleId
          ? {
              ...s,
              date: updates.date,
              startTime: updates.startTime,
              endTime: updates.endTime,
              status: 'scheduled',
              updatedAt: isoNow
            }
          : s
      )
    }
  };
}

export function deleteScheduleItem(
  state: PlannerState,
  scheduleId: string
): PlannerState {
  return {
    ...state,
    schedules: state.schedules.filter((s) => s.id !== scheduleId)
  };
}

/**
 * Memfilter jadwal berdasarkan preset (`today`, `7d`, `30d`, `custom`),
 * serta memisahkan Kegiatan Selanjutnya (`scheduled`) dan Selesai/Dibatalkan.
 */
export function querySchedules(
  state: PlannerState,
  options: {
    preset: ScheduleRangePreset;
    customStartDate?: string;
    customEndDate?: string;
    categoryFilterId?: string | 'all';
    searchQuery?: string;
    now?: Date;
  }
): { upcoming: ScheduleItem[]; history: ScheduleItem[] } {
  const now = options.now ?? new Date();
  const today = getTodayIsoDate(now);
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  const catFilter = options.categoryFilterId ?? 'all';

  let rangeStart = today;
  let rangeEnd = today;

  if (options.preset === '7d') {
    const end = parseIsoDateLocal(today);
    end.setDate(end.getDate() + 6);
    rangeEnd = getTodayIsoDate(end);
  } else if (options.preset === '30d') {
    const end = parseIsoDateLocal(today);
    end.setDate(end.getDate() + 29);
    rangeEnd = getTodayIsoDate(end);
  } else if (options.preset === 'custom') {
    rangeStart = options.customStartDate || '0000-01-01';
    rangeEnd = options.customEndDate || '9999-12-31';
  }

  const upcoming: ScheduleItem[] = [];
  const history: ScheduleItem[] = [];

  for (const item of state.schedules) {
    if (catFilter !== 'all' && item.categoryId !== catFilter) continue;
    if (
      q &&
      !item.title.toLowerCase().includes(q) &&
      !item.note.toLowerCase().includes(q)
    ) {
      continue;
    }

    // Jadwal overdue tetap muncul di Kegiatan Selanjutnya pada mode today/7d/30d agar pengguna memvalidasinya
    const overdue = isScheduleOverdue(item, now);
    const inRange = item.date >= rangeStart && item.date <= rangeEnd;

    if (item.status === 'scheduled') {
      if (options.preset === 'custom' ? inRange : inRange || overdue) {
        upcoming.push(item);
      }
    } else if (inRange) {
      history.push(item);
    }
  }

  const sortAsc = (a: ScheduleItem, b: ScheduleItem) =>
    a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime);
  const sortDesc = (a: ScheduleItem, b: ScheduleItem) =>
    b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime);

  return {
    upcoming: upcoming.sort(sortAsc),
    history: history.sort(sortDesc)
  };
}

// ==========================================
// TODO TIDAK TERJADWALKAN (BACKLOG)
// ==========================================

export interface AddTodoInput {
  title: string;
  categoryId?: string;
  newCategoryName?: string;
  note?: string;
  priority?: TodoPriority;
  duration?: TodoDuration;
  subTaskTitles?: string[];
}

export function addTodoItem(
  state: PlannerState,
  input: AddTodoInput,
  now: Date = new Date()
): { ok: boolean; state: PlannerState; todo?: TodoItem; error?: string } {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, error: 'Judul todo tidak boleh kosong.' };
  }

  const catRes = resolveCategoryForMutation(
    state.categories,
    input.categoryId,
    input.newCategoryName,
    now
  );
  if (!catRes.ok) {
    return { ok: false, state, error: catRes.error };
  }

  const isoNow = now.toISOString();
  const subTasks = (input.subTaskTitles ?? [])
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => ({ id: generateId('sub'), title: t, done: false }));

  const todo: TodoItem = {
    id: generateId('todo'),
    title,
    categoryId: catRes.categoryId,
    note: (input.note ?? '').trim(),
    priority: input.priority ?? 'medium',
    duration: input.duration ?? '30m',
    subTasks,
    status: 'active',
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    todo,
    state: {
      ...state,
      categories: catRes.categories,
      todos: [todo, ...state.todos]
    }
  };
}

export function toggleTodoSubTask(
  state: PlannerState,
  todoId: string,
  subTaskId: string,
  now: Date = new Date()
): PlannerState {
  const isoNow = now.toISOString();
  return {
    ...state,
    todos: state.todos.map((t) =>
      t.id === todoId
        ? {
            ...t,
            updatedAt: isoNow,
            subTasks: t.subTasks.map((s) =>
              s.id === subTaskId ? { ...s, done: !s.done } : s
            )
          }
        : t
    )
  };
}

export function setTodoStatus(
  state: PlannerState,
  todoId: string,
  status: TodoStatus,
  now: Date = new Date()
): PlannerState {
  const isoNow = now.toISOString();
  return {
    ...state,
    todos: state.todos.map((t) =>
      t.id === todoId ? { ...t, status, updatedAt: isoNow } : t
    )
  };
}

export function deleteTodoItem(state: PlannerState, todoId: string): PlannerState {
  return {
    ...state,
    todos: state.todos.filter((t) => t.id !== todoId)
  };
}

/**
 * Memindahkan Todo Tidak Terjadwalkan menjadi item Penjadwalan konkret.
 */
export function promoteTodoToSchedule(
  state: PlannerState,
  todoId: string,
  scheduleParams: { date: string; startTime: string; endTime: string },
  now: Date = new Date()
): ScheduleMutationResult {
  const todo = state.todos.find((t) => t.id === todoId);
  if (!todo) {
    return { ok: false, state, created: [], overlaps: [], error: 'Todo tidak ditemukan.' };
  }

  const res = createScheduleItems(
    state,
    {
      title: todo.title,
      categoryId: todo.categoryId,
      startDate: scheduleParams.date,
      startTime: scheduleParams.startTime,
      endTime: scheduleParams.endTime,
      note: todo.note,
      recurrence: 'once'
    },
    now
  );

  if (!res.ok) return res;

  return {
    ...res,
    state: {
      ...res.state,
      todos: res.state.todos.filter((t) => t.id !== todoId)
    }
  };
}

/**
 * Mengembalikan jadwal ke Todo Backlog (tidak terjadwalkan) dan menghapusnya dari agenda.
 */
export function demoteScheduleToTodo(
  state: PlannerState,
  scheduleId: string,
  now: Date = new Date()
): { ok: boolean; state: PlannerState; error?: string } {
  const sch = state.schedules.find((s) => s.id === scheduleId);
  if (!sch) {
    return { ok: false, state, error: 'Jadwal tidak ditemukan.' };
  }

  const added = addTodoItem(
    state,
    {
      title: sch.title,
      categoryId: sch.categoryId,
      note: sch.note
    },
    now
  );

  if (!added.ok) return { ok: false, state, error: added.error };

  return {
    ok: true,
    state: deleteScheduleItem(added.state, scheduleId)
  };
}

export function queryTodos(
  state: PlannerState,
  options: {
    categoryFilterId?: string | 'all';
    priorityFilter?: TodoPriority | 'all';
    searchQuery?: string;
  }
): { active: TodoItem[]; history: TodoItem[] } {
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  const catFilter = options.categoryFilterId ?? 'all';
  const prioFilter = options.priorityFilter ?? 'all';

  const priorityRank: Record<TodoPriority, number> = {
    high: 0,
    medium: 1,
    low: 2
  };

  const active: TodoItem[] = [];
  const history: TodoItem[] = [];

  for (const todo of state.todos) {
    if (catFilter !== 'all' && todo.categoryId !== catFilter) continue;
    if (prioFilter !== 'all' && todo.priority !== prioFilter) continue;
    if (
      q &&
      !todo.title.toLowerCase().includes(q) &&
      !todo.note.toLowerCase().includes(q)
    ) {
      continue;
    }

    if (todo.status === 'active') active.push(todo);
    else history.push(todo);
  }

  active.sort(
    (a, b) =>
      priorityRank[a.priority] - priorityRank[b.priority] ||
      b.createdAt.localeCompare(a.createdAt)
  );
  history.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return { active, history };
}

export function deletePlannerCategory(
  state: PlannerState,
  categoryId: string
): { ok: boolean; state: PlannerState; error?: string } {
  const usedCount =
    state.schedules.filter((s) => s.categoryId === categoryId).length +
    state.todos.filter((t) => t.categoryId === categoryId).length;

  const res = deleteCategoryIfEmpty(state.categories, categoryId, usedCount);
  if (!res.ok) return { ok: false, state, error: res.error };

  return {
    ok: true,
    state: { ...state, categories: res.categories }
  };
}

export function addMinutesToHHmm(hhmm: string, minutesToAdd: number): string {
  const [hStr, mStr] = hhmm.split(':');
  const baseMins = (Number(hStr) || 0) * 60 + (Number(mStr) || 0);
  const total = Math.min(23 * 60 + 59, Math.max(0, baseMins + minutesToAdd));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function shiftScheduleItem(
  state: PlannerState,
  scheduleId: string,
  newDate: string,
  newStartTime: string,
  newEndTime: string,
  now: Date = new Date()
): PlannerState {
  const isoNow = now.toISOString();
  return {
    ...state,
    schedules: state.schedules.map((s) =>
      s.id === scheduleId
        ? {
            ...s,
            date: newDate,
            startTime: newStartTime,
            endTime: newEndTime,
            updatedAt: isoNow
          }
        : s
    )
  };
}

/**
 * Menyinkronkan jadwal wajib pengisian data aplikasi (Harian & Bulanan):
 * - Jika jadwal wajib Harian sudah lewat waktu (overdue), geser ke jam berikutnya (+1 jam).
 * - Jika jadwal wajib Bulanan sudah lewat waktu (overdue), geser ke hari berikutnya (+1 hari).
 * - Memastikan jadwal wajib untuk hari/bulan berjalan tersedia jika preferensi aktif.
 */
export function syncMandatoryProfileSchedules(
  state: PlannerState,
  preferences: AppDataSchedulePref[],
  now: Date = new Date()
): PlannerState {
  const today = getTodayIsoDate(now);
  const currentMonth = today.slice(0, 7);
  const nowHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
  const isoNow = now.toISOString();

  let nextState = state;

  // 1. Geser jadwal wajib yang overdue
  nextState = {
    ...nextState,
    schedules: nextState.schedules.map((s) => {
      if (s.status !== 'scheduled' || !s.mandatoryType) return s;
      const isOverdue = s.date < today || (s.date === today && s.endTime < nowHHmm);
      if (!isOverdue) return s;

      if (s.mandatoryType === 'monthly_checkin') {
        const d = parseIsoDateLocal(s.date < today ? today : s.date);
        d.setDate(d.getDate() + 1);
        return {
          ...s,
          date: getTodayIsoDate(d),
          updatedAt: isoNow
        };
      }

      // daily_checkin: geser ke jam berikutnya (+1 jam)
      const [hStr, mStr] = s.startTime.split(':');
      const [ehStr, emStr] = s.endTime.split(':');
      const durMins = Math.max(
        15,
        ((Number(ehStr) || 0) * 60 + (Number(emStr) || 0)) -
          ((Number(hStr) || 0) * 60 + (Number(mStr) || 0))
      );
      const nextHour = now.getHours() + 1;
      if (nextHour >= 24) {
        const tomorrow = parseIsoDateLocal(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return {
          ...s,
          date: getTodayIsoDate(tomorrow),
          updatedAt: isoNow
        };
      }
      const nextStart = `${String(nextHour).padStart(2, '0')}:${mStr || '00'}`;
      const nextEnd = addMinutesToHHmm(nextStart, durMins);
      return {
        ...s,
        date: today,
        startTime: nextStart,
        endTime: nextEnd,
        updatedAt: isoNow
      };
    })
  };

  // 2. Pastikan jadwal wajib untuk preferensi aktif tersedia
  for (const pref of preferences) {
    if (!pref.enabled) continue;
    const mandatoryType =
      pref.frequency === 'monthly' ? 'monthly_checkin' : 'daily_checkin';

    if (pref.frequency === 'daily') {
      const existsToday = nextState.schedules.some(
        (s) =>
          s.mandatoryPrefId === pref.id &&
          s.date === today &&
          s.status !== 'cancelled'
      );
      if (!existsToday) {
        const res = createScheduleItems(
          nextState,
          {
            title: `[Wajib] ${pref.label}`,
            newCategoryName: 'Isi Data Aplikasi',
            startDate: today,
            startTime: pref.preferredTime,
            endTime: addMinutesToHHmm(pref.preferredTime, pref.durationMinutes),
            note: 'Jadwal wajib pengisian data harian aplikasi.',
            recurrence: 'once',
            mandatoryType,
            mandatoryPrefId: pref.id
          },
          now
        );
        if (res.ok) nextState = res.state;
      }
    } else {
      const existsThisMonth = nextState.schedules.some(
        (s) =>
          s.mandatoryPrefId === pref.id &&
          s.date.startsWith(currentMonth) &&
          s.status !== 'cancelled'
      );
      if (!existsThisMonth) {
        const day = String(Math.min(28, Math.max(1, pref.dayOfMonth ?? 1))).padStart(
          2,
          '0'
        );
        const targetDate = `${currentMonth}-${day}`;
        const safeDate = targetDate < today ? today : targetDate;
        const res = createScheduleItems(
          nextState,
          {
            title: `[Wajib] ${pref.label}`,
            newCategoryName: 'Isi Data Aplikasi',
            startDate: safeDate,
            startTime: pref.preferredTime,
            endTime: addMinutesToHHmm(pref.preferredTime, pref.durationMinutes),
            note: 'Jadwal wajib evaluasi & foto progres bulanan.',
            recurrence: 'once',
            mandatoryType,
            mandatoryPrefId: pref.id
          },
          now
        );
        if (res.ok) nextState = res.state;
      }
    }
  }

  return nextState;
}

export function getOrderedPrinciples(state: PlannerState): PlannerPrinciplePref[] {
  const list =
    state.principlePrefs && state.principlePrefs.length > 0
      ? state.principlePrefs
      : DEFAULT_PLANNER_PRINCIPLES;
  return [...list].sort((a, b) => a.order - b.order);
}

export function movePrincipleOrder(
  state: PlannerState,
  id: string,
  direction: 'up' | 'down'
): PlannerState {
  const ordered = getOrderedPrinciples(state).map((p) => ({ ...p }));
  const idx = ordered.findIndex((p) => p.id === id);
  if (idx === -1) return state;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= ordered.length) return state;

  const temp = ordered[idx];
  ordered[idx] = ordered[targetIdx];
  ordered[targetIdx] = temp;

  return {
    ...state,
    principlePrefs: ordered.map((p, i) => ({ ...p, order: i }))
  };
}

export function togglePrincipleEnabled(
  state: PlannerState,
  id: string
): PlannerState {
  const ordered = getOrderedPrinciples(state).map((p) =>
    p.id === id ? { ...p, enabled: !p.enabled } : p
  );
  return {
    ...state,
    principlePrefs: ordered
  };
}

export function resetPrinciplePrefs(state: PlannerState): PlannerState {
  return {
    ...state,
    principlePrefs: DEFAULT_PLANNER_PRINCIPLES.map((p) => ({ ...p }))
  };
}
