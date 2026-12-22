import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  renameCategory,
  type Category,
  type CategoryMutationResult
} from '@shared/categories/categoryService';
import {
  getTodayIsoDate,
  isIsoDateWithinFilter,
  type TimeFilter
} from '@shared/date/dateUtils';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import type {
  LessonLearntDateGroup,
  LessonLearntItem,
  LessonLearntState
} from './types';

export const LESSON_LEARNT_STORAGE_KEY = 'lesson_learnt_v1';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_life', name: 'Kehidupan', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'cat_work', name: 'Pekerjaan & Skill', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'cat_health', name: 'Kesehatan', createdAt: '2026-12-17T00:00:00.000Z' }
];

export function loadLessonLearntState(
  storage: StorageAdapter = defaultStorage
): LessonLearntState {
  const saved = storage.getItem<LessonLearntState | null>(
    LESSON_LEARNT_STORAGE_KEY,
    null
  );
  if (!saved || !Array.isArray(saved.categories) || !Array.isArray(saved.items)) {
    return { categories: [...DEFAULT_CATEGORIES], items: [] };
  }
  return saved;
}

export function saveLessonLearntState(
  state: LessonLearntState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(LESSON_LEARNT_STORAGE_KEY, state);
}

export interface AddLessonLearntResult {
  ok: boolean;
  state: LessonLearntState;
  item?: LessonLearntItem;
  error?: string;
}

/**
 * Menambahkan poin lesson learnt baru (default tanggal hari ini, bisa diubah ke tanggal lampau).
 * Dapat sekaligus membuat kategori baru jika `newCategoryName` diisi.
 */
export function addLessonLearntItem(
  state: LessonLearntState,
  params: {
    content: string;
    categoryId?: string;
    newCategoryName?: string;
    date?: string;
  },
  now: Date = new Date()
): AddLessonLearntResult {
  const trimmedContent = params.content.trim();
  if (!trimmedContent) {
    return { ok: false, state, error: 'Isi lesson learnt tidak boleh kosong.' };
  }

  let nextCategories = state.categories;
  let targetCategoryId = params.categoryId ?? '';

  if (params.newCategoryName !== undefined) {
    const catResult = addCategory(state.categories, params.newCategoryName, now);
    if (!catResult.ok && catResult.category) {
      // Jika kategori dengan nama yang sama sudah ada, gunakan kategori tersebut
      targetCategoryId = catResult.category.id;
    } else if (!catResult.ok || !catResult.category) {
      return {
        ok: false,
        state,
        error: catResult.error ?? 'Gagal membuat kategori baru.'
      };
    } else {
      nextCategories = catResult.categories;
      targetCategoryId = catResult.category.id;
    }
  }

  const categoryExists = nextCategories.some((c) => c.id === targetCategoryId);
  if (!categoryExists) {
    return { ok: false, state, error: 'Silakan pilih kategori terlebih dahulu.' };
  }

  const isoNow = now.toISOString();
  const entryDate = params.date?.trim() || getTodayIsoDate(now);
  const newItem: LessonLearntItem = {
    id: generateId('ll'),
    content: trimmedContent,
    categoryId: targetCategoryId,
    date: entryDate,
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    item: newItem,
    state: {
      categories: nextCategories,
      items: [newItem, ...state.items]
    }
  };
}

/**
 * Mengubah isi teks atau kategori poin lesson learnt.
 */
export function updateLessonLearntItem(
  state: LessonLearntState,
  itemId: string,
  updates: { content?: string; categoryId?: string; date?: string },
  now: Date = new Date()
): AddLessonLearntResult {
  const target = state.items.find((i) => i.id === itemId);
  if (!target) {
    return { ok: false, state, error: 'Lesson learnt tidak ditemukan.' };
  }

  const nextContent =
    updates.content !== undefined ? updates.content.trim() : target.content;
  if (!nextContent) {
    return { ok: false, state, error: 'Isi lesson learnt tidak boleh kosong.' };
  }

  const nextCategoryId = updates.categoryId ?? target.categoryId;
  if (!state.categories.some((c) => c.id === nextCategoryId)) {
    return { ok: false, state, error: 'Kategori tujuan tidak ditemukan.' };
  }

  const nextDate = updates.date?.trim() || target.date;
  const updatedItem: LessonLearntItem = {
    ...target,
    content: nextContent,
    categoryId: nextCategoryId,
    date: nextDate,
    updatedAt: now.toISOString()
  };

  return {
    ok: true,
    item: updatedItem,
    state: {
      ...state,
      items: state.items.map((i) => (i.id === itemId ? updatedItem : i))
    }
  };
}

/**
 * Menghapus poin lesson learnt.
 */
export function deleteLessonLearntItem(
  state: LessonLearntState,
  itemId: string
): LessonLearntState {
  return {
    ...state,
    items: state.items.filter((i) => i.id !== itemId)
  };
}

/**
 * Memindahkan poin lesson learnt ke kategori lain (tanggal tetap sama).
 */
export function moveLessonLearntToCategory(
  state: LessonLearntState,
  itemId: string,
  targetCategoryId: string,
  now: Date = new Date()
): AddLessonLearntResult {
  return updateLessonLearntItem(state, itemId, { categoryId: targetCategoryId }, now);
}

/**
 * Menduplikasi poin lesson learnt dengan tanggal otomatis hari ini.
 */
export function duplicateLessonLearntToday(
  state: LessonLearntState,
  itemId: string,
  now: Date = new Date()
): AddLessonLearntResult {
  const source = state.items.find((i) => i.id === itemId);
  if (!source) {
    return { ok: false, state, error: 'Lesson learnt tidak ditemukan.' };
  }

  const isoNow = now.toISOString();
  const duplicated: LessonLearntItem = {
    id: generateId('ll'),
    content: source.content,
    categoryId: source.categoryId,
    date: getTodayIsoDate(now),
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    item: duplicated,
    state: {
      ...state,
      items: [duplicated, ...state.items]
    }
  };
}

/**
 * Menghapus kategori hanya jika tidak ada lesson learnt di dalamnya.
 */
export function deleteLessonLearntCategory(
  state: LessonLearntState,
  categoryId: string
): { ok: boolean; state: LessonLearntState; error?: string } {
  const itemCount = state.items.filter((i) => i.categoryId === categoryId).length;
  const result: CategoryMutationResult = deleteCategoryIfEmpty(
    state.categories,
    categoryId,
    itemCount
  );

  if (!result.ok) {
    return { ok: false, state, error: result.error };
  }

  return {
    ok: true,
    state: {
      ...state,
      categories: result.categories
    }
  };
}

export function renameLessonLearntCategory(
  state: LessonLearntState,
  categoryId: string,
  newName: string
): { ok: boolean; state: LessonLearntState; error?: string } {
  const result = renameCategory(state.categories, categoryId, newName);
  if (!result.ok) {
    return { ok: false, state, error: result.error };
  }
  return {
    ok: true,
    state: { ...state, categories: result.categories }
  };
}

/**
 * Memfilter item berdasarkan kata kunci (jika ada, mencari di seluruh tanggal)
 * atau berdasarkan filter waktu standar (`1d`, `1w`, `1m`), lalu mengelompokkan per tanggal.
 */
export function queryLessonLearntGroups(
  state: LessonLearntState,
  options: {
    timeFilter: TimeFilter;
    searchQuery?: string;
    categoryFilterId?: string | 'all';
    now?: Date;
  }
): LessonLearntDateGroup[] {
  const now = options.now ?? new Date();
  const trimmedSearch = (options.searchQuery ?? '').trim().toLowerCase();
  const categoryFilter = options.categoryFilterId ?? 'all';

  const filtered = state.items.filter((item) => {
    if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) {
      return false;
    }
    if (trimmedSearch) {
      return item.content.toLowerCase().includes(trimmedSearch);
    }
    return isIsoDateWithinFilter(item.date, options.timeFilter, now);
  });

  const groupedMap = new Map<string, LessonLearntItem[]>();
  for (const item of filtered) {
    const existing = groupedMap.get(item.date);
    if (existing) {
      existing.push(item);
    } else {
      groupedMap.set(item.date, [item]);
    }
  }

  // Urutkan grup tanggal terbaru ke terlama
  return Array.from(groupedMap.entries())
    .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
    .map(([date, items]) => ({
      date,
      items: items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }));
}
