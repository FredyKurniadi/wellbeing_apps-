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
  { id: 'cat_friends', name: 'Relasi Teman', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'cat_family', name: 'Keluarga', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'cat_workplace', name: 'Tempat Kerja', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'cat_sin', name: 'Dosa', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'cat_health', name: 'Kesehatan', createdAt: '2026-12-17T00:00:00.000Z' }
];

export const DEFAULT_LESSON_EMOTIONS: string[] = [
  'Tenang',
  'Senang / Bersyukur',
  'Marah / Kesal',
  'Cemas / Tertekan',
  'Lelah',
  'Sedih',
  'Tersentuh / Tertegur'
];

export const DEFAULT_LESSON_SOURCES: string[] = [
  'Kesadaran Sendiri',
  'Kritik dari Orang Lain'
];

export function loadLessonLearntState(
  storage: StorageAdapter = defaultStorage
): LessonLearntState {
  const saved = storage.getItem<LessonLearntState | null>(
    LESSON_LEARNT_STORAGE_KEY,
    null
  );
  if (!saved || !Array.isArray(saved.categories) || !Array.isArray(saved.items)) {
    return {
      categories: [...DEFAULT_CATEGORIES],
      items: [],
      sources: [...DEFAULT_LESSON_SOURCES]
    };
  }
  return {
    ...saved,
    sources:
      Array.isArray(saved.sources) && saved.sources.length > 0
        ? saved.sources
        : [...DEFAULT_LESSON_SOURCES]
  };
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
function resolveLessonSource(
  existingSources: string[] | undefined,
  source?: string,
  newSourceName?: string
): { sources: string[]; selectedSource: string } {
  const base =
    Array.isArray(existingSources) && existingSources.length > 0
      ? [...existingSources]
      : [...DEFAULT_LESSON_SOURCES];
  const candidate = (newSourceName ?? '').trim() || (source ?? '').trim() || DEFAULT_LESSON_SOURCES[0];
  const matched = base.find((s) => s.toLowerCase() === candidate.toLowerCase());
  if (matched) {
    return { sources: base, selectedSource: matched };
  }
  return { sources: [...base, candidate], selectedSource: candidate };
}

export function addLessonLearntItem(
  state: LessonLearntState,
  params: {
    content: string;
    categoryId?: string;
    newCategoryName?: string;
    source?: string;
    newSourceName?: string;
    sourcePerson?: string;
    location?: string;
    situation?: string;
    emotion?: string;
    actionPlan?: string;
    notes?: string;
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
  const srcRes = resolveLessonSource(state.sources, params.source, params.newSourceName);
  const cleanPerson =
    srcRes.selectedSource === DEFAULT_LESSON_SOURCES[0]
      ? undefined
      : params.sourcePerson?.trim() || undefined;
  const newItem: LessonLearntItem = {
    id: generateId('ll'),
    content: trimmedContent,
    categoryId: targetCategoryId,
    source: srcRes.selectedSource,
    sourcePerson: cleanPerson,
    location: params.location?.trim() || undefined,
    situation: params.situation?.trim() || undefined,
    emotion: params.emotion?.trim() || undefined,
    actionPlan: params.actionPlan?.trim() || undefined,
    notes: params.notes?.trim() || undefined,
    date: entryDate,
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    item: newItem,
    state: {
      categories: nextCategories,
      sources: srcRes.sources,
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
  updates: {
    content?: string;
    categoryId?: string;
    source?: string;
    newSourceName?: string;
    sourcePerson?: string;
    location?: string;
    situation?: string;
    emotion?: string;
    actionPlan?: string;
    notes?: string;
    date?: string;
  },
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
  const srcRes =
    updates.source !== undefined || updates.newSourceName !== undefined
      ? resolveLessonSource(state.sources, updates.source, updates.newSourceName)
      : {
          sources: state.sources ?? [...DEFAULT_LESSON_SOURCES],
          selectedSource: target.source ?? DEFAULT_LESSON_SOURCES[0]
        };

  const nextPerson =
    srcRes.selectedSource === DEFAULT_LESSON_SOURCES[0]
      ? undefined
      : updates.sourcePerson !== undefined
        ? updates.sourcePerson.trim() || undefined
        : target.sourcePerson;

  const updatedItem: LessonLearntItem = {
    ...target,
    content: nextContent,
    categoryId: nextCategoryId,
    source: srcRes.selectedSource,
    sourcePerson: nextPerson,
    location:
      updates.location !== undefined ? updates.location.trim() || undefined : target.location,
    situation:
      updates.situation !== undefined ? updates.situation.trim() || undefined : target.situation,
    emotion:
      updates.emotion !== undefined ? updates.emotion.trim() || undefined : target.emotion,
    actionPlan:
      updates.actionPlan !== undefined ? updates.actionPlan.trim() || undefined : target.actionPlan,
    notes:
      updates.notes !== undefined ? updates.notes.trim() || undefined : target.notes,
    date: nextDate,
    updatedAt: now.toISOString()
  };

  return {
    ok: true,
    item: updatedItem,
    state: {
      ...state,
      sources: srcRes.sources,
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
    source: source.source,
    sourcePerson: source.sourcePerson,
    location: source.location,
    situation: source.situation,
    emotion: source.emotion,
    actionPlan: source.actionPlan,
    notes: source.notes,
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
    sourceFilter?: string | 'all';
    now?: Date;
  }
): LessonLearntDateGroup[] {
  const now = options.now ?? new Date();
  const trimmedSearch = (options.searchQuery ?? '').trim().toLowerCase();
  const categoryFilter = options.categoryFilterId ?? 'all';
  const sourceFilter = options.sourceFilter ?? 'all';

  const filtered = state.items.filter((item) => {
    if (categoryFilter !== 'all' && item.categoryId !== categoryFilter) {
      return false;
    }
    if (
      sourceFilter !== 'all' &&
      (item.source ?? DEFAULT_LESSON_SOURCES[0]) !== sourceFilter
    ) {
      return false;
    }
    if (trimmedSearch) {
      return (
        item.content.toLowerCase().includes(trimmedSearch) ||
        (item.sourcePerson?.toLowerCase().includes(trimmedSearch) ?? false) ||
        (item.location?.toLowerCase().includes(trimmedSearch) ?? false) ||
        (item.situation?.toLowerCase().includes(trimmedSearch) ?? false) ||
        (item.emotion?.toLowerCase().includes(trimmedSearch) ?? false) ||
        (item.actionPlan?.toLowerCase().includes(trimmedSearch) ?? false) ||
        (item.notes?.toLowerCase().includes(trimmedSearch) ?? false)
      );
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
