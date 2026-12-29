import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import {
  getTodayIsoDate,
  isIsoDateWithinFilter,
  type TimeFilter
} from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import {
  addTodoItem,
  createScheduleItems,
  loadPlannerState,
  savePlannerState
} from '@modules/planner/plannerService';
import { loadWorkoutState } from '@modules/workout/workoutService';
import type {
  FoodCatalogItem,
  FoodLogEntry,
  MealSlot,
  NutritionAdviceItem,
  NutritionState,
  NutritionTodo,
  WaterLogEntry
} from './types';

export const NUTRITION_STORAGE_KEY = 'nutrition_v1';

export const DEFAULT_NUTRITION_CATEGORIES: Category[] = [
  { id: 'ncat_mealprep', name: 'Meal Prep & Masak', createdAt: '2026-12-19T00:00:00.000Z' },
  { id: 'ncat_grocery', name: 'Belanja Bahan Sehat', createdAt: '2026-12-19T00:00:00.000Z' }
];

export function createEmptyNutritionState(): NutritionState {
  return {
    customFoods: [],
    foodLogs: [],
    waterLogs: [],
    aiAdviceItems: [],
    todos: [],
    categories: [...DEFAULT_NUTRITION_CATEGORIES]
  };
}

export function loadNutritionState(
  storage: StorageAdapter = defaultStorage
): NutritionState {
  const saved = storage.getItem<NutritionState | null>(NUTRITION_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.categories)) {
    return createEmptyNutritionState();
  }
  return {
    customFoods: Array.isArray(saved.customFoods) ? saved.customFoods : [],
    foodLogs: Array.isArray(saved.foodLogs) ? saved.foodLogs : [],
    waterLogs: Array.isArray(saved.waterLogs) ? saved.waterLogs : [],
    aiAdviceItems: Array.isArray(saved.aiAdviceItems) ? saved.aiAdviceItems : [],
    todos: Array.isArray(saved.todos) ? saved.todos : [],
    categories:
      saved.categories.length > 0 ? saved.categories : [...DEFAULT_NUTRITION_CATEGORIES]
  };
}

export function saveNutritionState(
  state: NutritionState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(NUTRITION_STORAGE_KEY, state);
}

export function getTodayWorkoutMinutesFromStorage(
  date: string,
  storage: StorageAdapter = defaultStorage
): number {
  const workoutState = loadWorkoutState(storage);
  const totalSec = workoutState.sessions
    .filter((s) => s.date === date)
    .reduce((acc, s) => acc + s.activeDurationSeconds, 0);
  return Math.round(totalSec / 60);
}

/**
 * Mengambil ringkasan sesi olahraga beberapa hari ke belakang (hari ini + N hari lalu)
 * agar AI gizi memahami akumulasi beban latihan pengguna.
 */
export function getRecentWorkoutDaysSummary(
  todayIso: string,
  days: number = 4,
  storage: StorageAdapter = defaultStorage
): string[] {
  const workoutState = loadWorkoutState(storage);
  const byDate = new Map<string, { minutes: number; titles: Set<string> }>();

  const cutoff = new Date(`${todayIso}T00:00:00`);
  cutoff.setDate(cutoff.getDate() - Math.max(1, days - 1));
  const cutoffIso = getTodayIsoDate(cutoff);

  for (const s of workoutState.sessions) {
    if (s.date < cutoffIso || s.date > todayIso) continue;
    const entry = byDate.get(s.date) ?? { minutes: 0, titles: new Set<string>() };
    entry.minutes += Math.round(s.activeDurationSeconds / 60);
    entry.titles.add(s.title);
    byDate.set(s.date, entry);
  }

  return Array.from(byDate.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(
      ([date, info]) =>
        `  • ${date}: ${info.minutes} menit (${Array.from(info.titles).join(', ')})`
    );
}

export function logFoodFromCatalog(
  state: NutritionState,
  input: {
    date?: string;
    time: string;
    slot: MealSlot;
    item: FoodCatalogItem;
    portionMultiplier: number;
    note?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: NutritionState; entry?: FoodLogEntry; error?: string } {
  const mult = input.portionMultiplier > 0 ? input.portionMultiplier : 1;
  const entry: FoodLogEntry = {
    id: generateId('flog'),
    date: input.date?.trim() || getTodayIsoDate(now),
    time: input.time || '12:00',
    slot: input.slot,
    name: input.item.name,
    portionMultiplier: mult,
    calories: Math.round(input.item.calories * mult),
    proteinGrams: Math.round(input.item.proteinGrams * mult * 10) / 10,
    carbsGrams: Math.round(input.item.carbsGrams * mult * 10) / 10,
    fatGrams: Math.round(input.item.fatGrams * mult * 10) / 10,
    fiberGrams: Math.round(input.item.fiberGrams * mult * 10) / 10,
    sugarGrams: Math.round(input.item.sugarGrams * mult * 10) / 10,
    sodiumMg: Math.round(input.item.sodiumMg * mult),
    caffeineMg: Math.round(input.item.caffeineMg * mult),
    saturatedFatGrams:
      input.item.saturatedFatGrams !== undefined
        ? Math.round(input.item.saturatedFatGrams * mult * 10) / 10
        : undefined,
    cholesterolMg:
      input.item.cholesterolMg !== undefined
        ? Math.round(input.item.cholesterolMg * mult * 10) / 10
        : undefined,
    potassiumMg:
      input.item.potassiumMg !== undefined
        ? Math.round(input.item.potassiumMg * mult)
        : undefined,
    calciumMg:
      input.item.calciumMg !== undefined
        ? Math.round(input.item.calciumMg * mult)
        : undefined,
    ironMg:
      input.item.ironMg !== undefined
        ? Math.round(input.item.ironMg * mult * 10) / 10
        : undefined,
    vitaminCMg:
      input.item.vitaminCMg !== undefined
        ? Math.round(input.item.vitaminCMg * mult * 10) / 10
        : undefined,
    isFriedOrHighSatFat: input.item.isFriedOrHighSatFat,
    quality: input.item.quality,
    cautionImpact: input.item.cautionImpact,
    note: input.note?.trim() || undefined,
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    entry,
    state: {
      ...state,
      foodLogs: [entry, ...state.foodLogs]
    }
  };
}

export function logMultipleFoodsFromCatalog(
  state: NutritionState,
  input: {
    date?: string;
    time: string;
    slot: MealSlot;
    selections: Array<{ item: FoodCatalogItem; portionMultiplier: number }>;
    note?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: NutritionState; count: number; error?: string } {
  if (input.selections.length === 0) {
    return { ok: false, state, count: 0, error: 'Pilih minimal 1 makanan terlebih dahulu.' };
  }
  let nextState = state;
  for (const sel of input.selections) {
    const res = logFoodFromCatalog(
      nextState,
      {
        date: input.date,
        time: input.time,
        slot: input.slot,
        item: sel.item,
        portionMultiplier: sel.portionMultiplier,
        note: input.note
      },
      now
    );
    if (res.ok) nextState = res.state;
  }
  return { ok: true, state: nextState, count: input.selections.length };
}

export interface LastMealWorkoutGapInfo {
  hasMealToday: boolean;
  lastMealName?: string;
  lastMealTime?: string;
  lastMealCalories?: number;
  isHeavyMeal: boolean;
  minutesSinceMeal: number;
  recommendedCardioWaitMin: number;
  recommendedStrengthWaitMin: number;
  recommendedLightWaitMin: number;
  summaryMessage: string;
}

/**
 * Mengambil data makan terakhir hari ini dari modul Makanan & Minuman
 * agar modul Olahraga dapat menghitung jeda waktu aman sebelum latihan.
 */
export function getLastMealWorkoutGap(
  date?: string,
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): LastMealWorkoutGapInfo {
  const targetDate = date || getTodayIsoDate(now);
  const nutritionState = loadNutritionState(storage);
  const todayMeals = nutritionState.foodLogs
    .filter((l) => l.date === targetDate && l.slot !== 'drink')
    .sort((a, b) => b.time.localeCompare(a.time) || b.createdAt.localeCompare(a.createdAt));

  if (todayMeals.length === 0) {
    return {
      hasMealToday: false,
      isHeavyMeal: false,
      minutesSinceMeal: 0,
      recommendedCardioWaitMin: 0,
      recommendedStrengthWaitMin: 0,
      recommendedLightWaitMin: 0,
      summaryMessage:
        'Belum ada catatan makan hari ini di modul Makanan. Jika perut kosong, cukup camilan ringan (pisang/roti) 30 menit sebelum latihan intens.'
    };
  }

  const latest = todayMeals[0];
  const sameTimeMeals = todayMeals.filter((m) => m.time === latest.time);
  const mealCalories = sameTimeMeals.reduce((sum, m) => sum + m.calories, 0);
  const mealDisplayName =
    sameTimeMeals.length > 1
      ? `${sameTimeMeals.map((m) => m.name.split(' (')[0]).join(' + ')}`
      : latest.name;

  const [mh, mm] = latest.time.split(':').map(Number);
  const mealMinutes = (mh || 0) * 60 + (mm || 0);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const minutesSinceMeal = Math.max(0, nowMinutes - mealMinutes);
  const isHeavyMeal = mealCalories >= 300;

  const recommendedCardioWaitMin = isHeavyMeal ? 90 : 40;
  const recommendedStrengthWaitMin = isHeavyMeal ? 60 : 30;
  const recommendedLightWaitMin = isHeavyMeal ? 25 : 15;

  const remainCardio = Math.max(0, recommendedCardioWaitMin - minutesSinceMeal);
  const remainStrength = Math.max(0, recommendedStrengthWaitMin - minutesSinceMeal);

  const summaryMessage =
    remainCardio === 0
      ? `Makan terakhir (${mealDisplayName} pukul ${latest.time}, ${mealCalories} kcal) sudah ${minutesSinceMeal} menit lalu — aman untuk semua jenis olahraga.`
      : `Makan terakhir (${mealDisplayName} pukul ${latest.time}, ${mealCalories} kcal · ${
          isHeavyMeal ? 'Berat' : 'Ringan'
        }) baru ${minutesSinceMeal} menit lalu. Jeda aman: tunggu ~${remainStrength} mnt untuk Beban atau ~${remainCardio} mnt untuk Kardio/HIIT.`;

  return {
    hasMealToday: true,
    lastMealName: mealDisplayName,
    lastMealTime: latest.time,
    lastMealCalories: mealCalories,
    isHeavyMeal,
    minutesSinceMeal,
    recommendedCardioWaitMin,
    recommendedStrengthWaitMin,
    recommendedLightWaitMin,
    summaryMessage
  };
}

export function addCustomFoodPreset(
  state: NutritionState,
  input: Omit<FoodCatalogItem, 'id'>
): { ok: boolean; state: NutritionState; item?: FoodCatalogItem; error?: string } {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, state, error: 'Nama makanan/minuman wajib diisi.' };
  }
  const item: FoodCatalogItem = {
    ...input,
    id: generateId('cfood'),
    name
  };
  return {
    ok: true,
    item,
    state: {
      ...state,
      customFoods: [item, ...state.customFoods]
    }
  };
}

export function deleteFoodLog(state: NutritionState, logId: string): NutritionState {
  return {
    ...state,
    foodLogs: state.foodLogs.filter((l) => l.id !== logId)
  };
}

export function addWaterIntake(
  state: NutritionState,
  ml: number,
  date?: string,
  now: Date = new Date(),
  time?: string
): NutritionState {
  if (ml <= 0) return state;
  const hhmm =
    time?.trim() ||
    `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const entry: WaterLogEntry = {
    id: generateId('wtr'),
    date: date?.trim() || getTodayIsoDate(now),
    time: hhmm,
    ml: Math.round(ml),
    createdAt: now.toISOString()
  };
  return {
    ...state,
    waterLogs: [entry, ...state.waterLogs]
  };
}

export function deleteWaterIntake(state: NutritionState, waterId: string): NutritionState {
  return {
    ...state,
    waterLogs: state.waterLogs.filter((w) => w.id !== waterId)
  };
}

/**
 * Mengubah akumulasi air minum hari berjalan secara langsung (+delta atau -delta ml).
 * Jika negatif, otomatis memotong/menghapus catatan air minum terbaru di tanggal tersebut.
 */
export function adjustWaterIntake(
  state: NutritionState,
  deltaMl: number,
  date?: string,
  now: Date = new Date(),
  time?: string
): NutritionState {
  if (deltaMl === 0) return state;
  const targetDate = date?.trim() || getTodayIsoDate(now);
  if (deltaMl > 0) {
    return addWaterIntake(state, deltaMl, targetDate, now, time);
  }

  let remainingToDeduct = Math.abs(Math.round(deltaMl));
  const nextWaterLogs: WaterLogEntry[] = [];
  for (const entry of state.waterLogs) {
    if (entry.date === targetDate && remainingToDeduct > 0) {
      if (entry.ml <= remainingToDeduct) {
        remainingToDeduct -= entry.ml;
        continue; // Hapus catatan ini dari histori asupan
      }
      nextWaterLogs.push({ ...entry, ml: entry.ml - remainingToDeduct });
      remainingToDeduct = 0;
    } else {
      nextWaterLogs.push(entry);
    }
  }
  return {
    ...state,
    waterLogs: nextWaterLogs
  };
}

export function queryWaterLogs(
  state: NutritionState,
  options: { timeFilter: TimeFilter; now?: Date }
): WaterLogEntry[] {
  return state.waterLogs
    .filter((w) => isIsoDateWithinFilter(w.date, options.timeFilter, options.now))
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

export interface NutritionPeriodMetrics {
  calories: number;
  proteinGrams: number;
  sugarGrams: number;
  waterMl: number;
}

export function calculateNutritionPeriodSummary(
  state: NutritionState,
  now: Date = new Date()
): { daily: NutritionPeriodMetrics; weekly: NutritionPeriodMetrics; monthly: NutritionPeriodMetrics } {
  const summarize = (tf: TimeFilter): NutritionPeriodMetrics => {
    const foods = state.foodLogs.filter((f) => isIsoDateWithinFilter(f.date, tf, now));
    const waters = state.waterLogs.filter((w) => isIsoDateWithinFilter(w.date, tf, now));
    return {
      calories: foods.reduce((s, f) => s + f.calories, 0),
      proteinGrams: Math.round(foods.reduce((s, f) => s + f.proteinGrams, 0)),
      sugarGrams: Math.round(foods.reduce((s, f) => s + f.sugarGrams, 0)),
      waterMl: waters.reduce((s, w) => s + w.ml, 0)
    };
  };

  return {
    daily: summarize('1d'),
    weekly: summarize('1w'),
    monthly: summarize('1m')
  };
}

export function getWaterIntakeForDate(state: NutritionState, date: string): number {
  return state.waterLogs
    .filter((w) => w.date === date)
    .reduce((acc, w) => acc + w.ml, 0);
}

export function queryFoodLogs(
  state: NutritionState,
  options: { timeFilter: TimeFilter; searchQuery?: string; now?: Date }
): FoodLogEntry[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  return state.foodLogs
    .filter((l) => {
      if (q) {
        return (
          l.name.toLowerCase().includes(q) ||
          (l.note ?? '').toLowerCase().includes(q)
        );
      }
      return isIsoDateWithinFilter(l.date, options.timeFilter, options.now);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));
}

export function addAiNutritionAdvices(
  state: NutritionState,
  items: Array<{
    title: string;
    reason: string;
    estimatedCalories?: number;
    estimatedProteinGrams?: number;
    estimatedSugarGrams?: number;
    estimatedSodiumMg?: number;
  }>,
  date: string
): NutritionState {
  const created: NutritionAdviceItem[] = items.map((it) => ({
    id: generateId('nadv'),
    title: it.title,
    reason: it.reason,
    source: 'ai_json',
    completedManually: false,
    estimatedCalories: it.estimatedCalories,
    estimatedProteinGrams: it.estimatedProteinGrams,
    estimatedSugarGrams: it.estimatedSugarGrams,
    estimatedSodiumMg: it.estimatedSodiumMg,
    date
  }));
  return {
    ...state,
    aiAdviceItems: [...created, ...state.aiAdviceItems]
  };
}

export function toggleAiNutritionAdvice(
  state: NutritionState,
  adviceId: string,
  now: Date = new Date()
): NutritionState {
  const target = state.aiAdviceItems.find((a) => a.id === adviceId);
  if (!target) return state;

  const willMarkDone = !target.completedManually;
  let nextFoodLogs = state.foodLogs;

  if (willMarkDone) {
    // Otomatis catat ke foodLogs agar Batas Konsumsi & Dampak Hari Ini langsung terupdate!
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const entry: FoodLogEntry = {
      id: generateId('flog'),
      date: target.date || getTodayIsoDate(now),
      time: hhmm,
      slot: 'snack',
      name: `[Saran AI] ${target.title}`,
      portionMultiplier: 1,
      calories: target.estimatedCalories ?? 250,
      proteinGrams: target.estimatedProteinGrams ?? 15,
      carbsGrams: 25,
      fatGrams: 8,
      fiberGrams: 3,
      sugarGrams: target.estimatedSugarGrams ?? 3,
      sodiumMg: target.estimatedSodiumMg ?? 250,
      caffeineMg: 0,
      quality: 'healthy',
      note: `Dicatat otomatis dari saran: ${adviceId}`,
      createdAt: now.toISOString()
    };
    nextFoodLogs = [entry, ...nextFoodLogs];
  } else {
    nextFoodLogs = nextFoodLogs.filter(
      (f) => f.note !== `Dicatat otomatis dari saran: ${adviceId}`
    );
  }

  return {
    ...state,
    foodLogs: nextFoodLogs,
    aiAdviceItems: state.aiAdviceItems.map((a) =>
      a.id === adviceId ? { ...a, completedManually: willMarkDone } : a
    )
  };
}

export function addNutritionTodo(
  state: NutritionState,
  input: { title: string; categoryId?: string; newCategoryName?: string; note?: string },
  now: Date = new Date()
): { ok: boolean; state: NutritionState; todo?: NutritionTodo; error?: string } {
  const title = input.title.trim();
  if (!title) {
    return { ok: false, state, error: 'Judul target nutrisi/belanja wajib diisi.' };
  }
  let nextCategories = state.categories;
  let targetCategoryId = input.categoryId ?? '';
  if (input.newCategoryName !== undefined) {
    const catRes = addCategory(state.categories, input.newCategoryName, now);
    if (!catRes.ok && catRes.category) targetCategoryId = catRes.category.id;
    else if (!catRes.ok || !catRes.category) {
      return { ok: false, state, error: catRes.error ?? 'Gagal membuat kategori.' };
    } else {
      nextCategories = catRes.categories;
      targetCategoryId = catRes.category.id;
    }
  }
  if (!nextCategories.some((c) => c.id === targetCategoryId)) {
    return { ok: false, state, error: 'Pilih kategori terlebih dahulu.' };
  }

  const todo: NutritionTodo = {
    id: generateId('ntodo'),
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

export function setNutritionTodoStatus(
  state: NutritionState,
  todoId: string,
  status: NutritionTodo['status']
): NutritionState {
  return {
    ...state,
    todos: state.todos.map((t) => (t.id === todoId ? { ...t, status } : t))
  };
}

export function deleteNutritionTodo(state: NutritionState, todoId: string): NutritionState {
  return {
    ...state,
    todos: state.todos.filter((t) => t.id !== todoId)
  };
}

export function deleteNutritionCategory(
  state: NutritionState,
  categoryId: string
): { ok: boolean; state: NutritionState; error?: string } {
  const count = state.todos.filter((t) => t.categoryId === categoryId).length;
  const res = deleteCategoryIfEmpty(state.categories, categoryId, count);
  if (!res.ok) return { ok: false, state, error: res.error };
  return { ok: true, state: { ...state, categories: res.categories } };
}

export function sendNutritionTodoToPlanner(
  nutritionState: NutritionState,
  todoId: string,
  target:
    | { mode: 'todo' }
    | { mode: 'schedule'; date: string; startTime: string; endTime: string },
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): { ok: boolean; nutritionState: NutritionState; error?: string } {
  const todo = nutritionState.todos.find((t) => t.id === todoId);
  if (!todo) return { ok: false, nutritionState, error: 'Todo tidak ditemukan.' };

  const plannerState = loadPlannerState(storage);
  const categoryName =
    nutritionState.categories.find((c) => c.id === todo.categoryId)?.name ?? 'Makanan';

  if (target.mode === 'todo') {
    const res = addTodoItem(
      plannerState,
      { title: `[Makan] ${todo.title}`, newCategoryName: categoryName, note: todo.note },
      now
    );
    if (!res.ok) return { ok: false, nutritionState, error: res.error };
    savePlannerState(res.state, storage);
  } else {
    const res = createScheduleItems(
      plannerState,
      {
        title: `[Makan] ${todo.title}`,
        newCategoryName: categoryName,
        startDate: target.date,
        startTime: target.startTime,
        endTime: target.endTime,
        note: todo.note,
        recurrence: 'once'
      },
      now
    );
    if (!res.ok) return { ok: false, nutritionState, error: res.error };
    savePlannerState(res.state, storage);
  }

  return {
    ok: true,
    nutritionState: {
      ...nutritionState,
      todos: nutritionState.todos.map((t) =>
        t.id === todoId ? { ...t, linkedToPlanner: target.mode } : t
      )
    }
  };
}
