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
  createScheduleItems,
  loadPlannerState,
  savePlannerState
} from '@modules/planner/plannerService';
import { BIBLE_BOOKS, getBibleBookById } from './bibleCatalog';
import { BUILTIN_CHURCHES } from './churchDirectory';
import type {
  BibleEntryDateGroup,
  BibleProgressSummary,
  BibleReadingPlanSettings,
  BibleReadUnitLog,
  BibleStudyEntry,
  BibleStudyState,
  ChurchInfoItem,
  ChurchScheduleItem,
  DevotionReadRecord,
  ExternalLinkItem
} from './types';

export const BIBLE_STUDY_STORAGE_KEY = 'bible_study_v1';

export const DEFAULT_BIBLE_CATEGORIES: Category[] = [
  { id: 'bcat_iman', name: 'Iman & Pengharapan', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'bcat_hikmat', name: 'Hikmat Harian', createdAt: '2026-12-17T00:00:00.000Z' },
  { id: 'bcat_doa', name: 'Doa & Syukur', createdAt: '2026-12-17T00:00:00.000Z' }
];

export function loadBibleState(
  storage: StorageAdapter = defaultStorage
): BibleStudyState {
  const saved = storage.getItem<BibleStudyState | null>(
    BIBLE_STUDY_STORAGE_KEY,
    null
  );
  if (!saved || !Array.isArray(saved.categories) || !Array.isArray(saved.entries)) {
    return {
      categories: [...DEFAULT_BIBLE_CATEGORIES],
      entries: [],
      churches: [...BUILTIN_CHURCHES]
    };
  }
  const builtInIds = new Set(BUILTIN_CHURCHES.map((c) => c.id));
  const customChurches = Array.isArray(saved.churches)
    ? saved.churches.filter((c) => !builtInIds.has(c.id))
    : [];
  return {
    ...saved,
    churches: [...BUILTIN_CHURCHES, ...customChurches]
  };
}

export function saveBibleState(
  state: BibleStudyState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(BIBLE_STUDY_STORAGE_KEY, state);
}

export interface BibleEntryInput {
  bookId: string;
  chapterStart: number;
  chapterEnd?: number;
  verseRange?: string;
  pericopeTitle?: string;
  verseText?: string;
  summary: string;
  translation?: string;
  categoryId?: string;
  newCategoryName?: string;
  externalLinks?: Array<{ label?: string; url: string }>;
  date?: string;
}

export interface BibleEntryMutationResult {
  ok: boolean;
  state: BibleStudyState;
  entry?: BibleStudyEntry;
  error?: string;
}

function normalizeLinks(
  rawLinks: Array<{ label?: string; url: string }> | undefined
): ExternalLinkItem[] {
  if (!rawLinks) return [];
  return rawLinks
    .map((item) => ({
      id: generateId('lnk'),
      label: (item.label ?? '').trim() || 'Sumber Terkait',
      url: item.url.trim()
    }))
    .filter((item) => item.url.length > 0);
}

/**
 * Menambahkan catatan baca Alkitab baru dengan tanggal otomatis hari ini.
 */
export function addBibleEntry(
  state: BibleStudyState,
  input: BibleEntryInput,
  now: Date = new Date()
): BibleEntryMutationResult {
  const book = getBibleBookById(input.bookId);
  if (!book) {
    return { ok: false, state, error: 'Kitab tidak ditemukan.' };
  }

  const chapterStart = Math.floor(input.chapterStart);
  const chapterEnd = Math.floor(input.chapterEnd ?? chapterStart);

  if (chapterStart < 1 || chapterStart > book.chapters) {
    return {
      ok: false,
      state,
      error: `Pasal awal harus antara 1 dan ${book.chapters} untuk kitab ${book.name}.`
    };
  }
  if (chapterEnd < chapterStart || chapterEnd > book.chapters) {
    return {
      ok: false,
      state,
      error: `Pasal akhir harus antara ${chapterStart} dan ${book.chapters}.`
    };
  }

  const trimmedSummary = input.summary.trim();
  const trimmedVerseText = (input.verseText ?? '').trim();
  const trimmedPericope = (input.pericopeTitle ?? '').trim();

  if (!trimmedSummary && !trimmedVerseText && !trimmedPericope) {
    return {
      ok: false,
      state,
      error: 'Isi minimal judul perikop, ayat, atau ringkasan renungan.'
    };
  }

  let nextCategories = state.categories;
  let targetCategoryId = input.categoryId ?? '';

  if (input.newCategoryName !== undefined) {
    const catResult = addCategory(state.categories, input.newCategoryName, now);
    if (!catResult.ok && catResult.category) {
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

  if (!nextCategories.some((c) => c.id === targetCategoryId)) {
    return { ok: false, state, error: 'Silakan pilih kategori topik terlebih dahulu.' };
  }

  const isoNow = now.toISOString();
  const newEntry: BibleStudyEntry = {
    id: generateId('bs'),
    bookId: book.id,
    chapterStart,
    chapterEnd,
    verseRange: (input.verseRange ?? '').trim(),
    pericopeTitle: trimmedPericope,
    verseText: trimmedVerseText,
    summary: trimmedSummary,
    translation: (input.translation ?? '').trim(),
    categoryId: targetCategoryId,
    externalLinks: normalizeLinks(input.externalLinks),
    date: input.date?.trim() || getTodayIsoDate(now),
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    entry: newEntry,
    state: {
      categories: nextCategories,
      entries: [newEntry, ...state.entries]
    }
  };
}

export function updateBibleEntry(
  state: BibleStudyState,
  entryId: string,
  updates: {
    bookId?: string;
    chapterStart?: number;
    chapterEnd?: number;
    verseRange?: string;
    pericopeTitle?: string;
    verseText?: string;
    summary?: string;
    translation?: string;
    categoryId?: string;
    date?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: BibleStudyState; error?: string } {
  const target = state.entries.find((e) => e.id === entryId);
  if (!target) return { ok: false, state, error: 'Catatan tidak ditemukan.' };
  const nextSummary =
    updates.summary !== undefined ? updates.summary.trim() : target.summary;
  if (!nextSummary) return { ok: false, state, error: 'Ringkasan tidak boleh kosong.' };

  return {
    ok: true,
    state: {
      ...state,
      entries: state.entries.map((e) =>
        e.id === entryId
          ? {
              ...e,
              bookId: updates.bookId ?? e.bookId,
              chapterStart: updates.chapterStart ?? e.chapterStart,
              chapterEnd: updates.chapterEnd ?? e.chapterEnd,
              verseRange:
                updates.verseRange !== undefined ? updates.verseRange.trim() : e.verseRange,
              pericopeTitle:
                updates.pericopeTitle !== undefined
                  ? updates.pericopeTitle.trim()
                  : e.pericopeTitle,
              verseText:
                updates.verseText !== undefined ? updates.verseText.trim() : e.verseText,
              summary: nextSummary,
              translation:
                updates.translation !== undefined
                  ? updates.translation.trim()
                  : e.translation,
              categoryId: updates.categoryId ?? e.categoryId,
              date: updates.date?.trim() || e.date,
              updatedAt: now.toISOString()
            }
          : e
      )
    }
  };
}

export function deleteBibleEntry(
  state: BibleStudyState,
  entryId: string
): BibleStudyState {
  return {
    ...state,
    entries: state.entries.filter((e) => e.id !== entryId)
  };
}

export function deleteBibleCategory(
  state: BibleStudyState,
  categoryId: string
): { ok: boolean; state: BibleStudyState; error?: string } {
  const count = state.entries.filter((e) => e.categoryId === categoryId).length;
  const res = deleteCategoryIfEmpty(state.categories, categoryId, count);
  if (!res.ok) {
    return { ok: false, state, error: res.error };
  }
  return {
    ok: true,
    state: { ...state, categories: res.categories }
  };
}

export function queryBibleEntryGroups(
  state: BibleStudyState,
  options: {
    timeFilter: TimeFilter;
    searchQuery?: string;
    categoryFilterId?: string | 'all';
    now?: Date;
  }
): BibleEntryDateGroup[] {
  const now = options.now ?? new Date();
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  const catFilter = options.categoryFilterId ?? 'all';

  const filtered = state.entries.filter((entry) => {
    if (catFilter !== 'all' && entry.categoryId !== catFilter) return false;

    if (q) {
      const bookName = getBibleBookById(entry.bookId)?.name.toLowerCase() ?? '';
      return (
        bookName.includes(q) ||
        entry.pericopeTitle.toLowerCase().includes(q) ||
        entry.verseText.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.translation.toLowerCase().includes(q)
      );
    }

    return isIsoDateWithinFilter(entry.date, options.timeFilter, now);
  });

  const grouped = new Map<string, BibleStudyEntry[]>();
  for (const entry of filtered) {
    const list = grouped.get(entry.date);
    if (list) list.push(entry);
    else grouped.set(entry.date, [entry]);
  }

  return Array.from(grouped.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, entries]) => ({
      date,
      entries: entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    }));
}

/**
 * Menghitung progres baca 66 kitab (pasal unik terbaca) dan streak harian.
 */
export function calculateBibleProgress(
  entries: readonly BibleStudyEntry[],
  now: Date = new Date(),
  readUnitLogs: readonly BibleReadUnitLog[] = [],
  readVersesByChapter: Record<string, number[]> = {}
): BibleProgressSummary {
  const bookSets = new Map<string, Set<number>>();
  const addChapter = (bId: string, ch: number) => {
    const book = getBibleBookById(bId);
    if (!book || ch < 1 || ch > book.chapters) return;
    let set = bookSets.get(book.id);
    if (!set) {
      set = new Set<number>();
      bookSets.set(book.id, set);
    }
    set.add(ch);
  };

  for (const entry of entries) {
    for (let ch = entry.chapterStart; ch <= entry.chapterEnd; ch++) {
      addChapter(entry.bookId, ch);
    }
  }
  for (const log of readUnitLogs) {
    addChapter(log.bookId, log.chapter);
  }
  for (const [key, verses] of Object.entries(readVersesByChapter)) {
    if (Array.isArray(verses) && verses.length > 0) {
      const [bId, chStr] = key.split(':');
      const ch = Number(chStr);
      if (bId && !Number.isNaN(ch)) addChapter(bId, ch);
    }
  }

  let totalChapters = 0;
  let readChapters = 0;
  let otTotal = 0;
  let otRead = 0;
  let ntTotal = 0;
  let ntRead = 0;
  const readChaptersByBook: Record<string, number[]> = {};

  for (const book of BIBLE_BOOKS) {
    const readSet = bookSets.get(book.id);
    const count = readSet ? readSet.size : 0;
    totalChapters += book.chapters;
    readChapters += count;

    if (book.testament === 'PL') {
      otTotal += book.chapters;
      otRead += count;
    } else {
      ntTotal += book.chapters;
      ntRead += count;
    }

    if (readSet && readSet.size > 0) {
      readChaptersByBook[book.id] = Array.from(readSet).sort((a, b) => a - b);
    }
  }

  // Hitung streak harian berturut-turut hingga hari ini (atau kemarin jika hari ini belum baca)
  const uniqueDates = new Set(entries.map((e) => e.date));
  let streakDays = 0;
  const todayIso = getTodayIsoDate(now);
  const cursor = parseIsoDateLocal(todayIso);

  if (!uniqueDates.has(todayIso)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (uniqueDates.has(getTodayIsoDate(cursor))) {
    streakDays++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const pct = (part: number, whole: number) =>
    whole === 0 ? 0 : Math.round((part / whole) * 1000) / 10;

  return {
    totalChapters,
    readChapters,
    totalPercent: pct(readChapters, totalChapters),
    otPercent: pct(otRead, otTotal),
    ntPercent: pct(ntRead, ntTotal),
    streakDays,
    readChaptersByBook
  };
}

export function getVerseChapterKey(bookId: string, chapter: number): string {
  return `${bookId}:${chapter}`;
}

export function toggleVerseRead(
  state: BibleStudyState,
  bookId: string,
  chapter: number,
  verse: number
): BibleStudyState {
  const key = getVerseChapterKey(bookId, chapter);
  const map = state.readVersesByChapter ?? {};
  const existing = map[key] ?? [];
  const nextList = existing.includes(verse)
    ? existing.filter((v) => v !== verse)
    : [...existing, verse].sort((a, b) => a - b);

  return {
    ...state,
    readVersesByChapter: {
      ...map,
      [key]: nextList
    }
  };
}

export function setChapterAllVersesRead(
  state: BibleStudyState,
  bookId: string,
  chapter: number,
  verseNumbers: number[],
  checked: boolean
): BibleStudyState {
  const key = getVerseChapterKey(bookId, chapter);
  const map = state.readVersesByChapter ?? {};
  return {
    ...state,
    readVersesByChapter: {
      ...map,
      [key]: checked ? [...verseNumbers].sort((a, b) => a - b) : []
    }
  };
}

export function toggleDevotionParagraphRead(
  state: BibleStudyState,
  date: string,
  paragraphIndex: number,
  totalParagraphs: number,
  meta: { passageRef: string; title: string },
  now: Date = new Date()
): BibleStudyState {
  const logs = state.devotionLogs ?? [];
  const existing = logs.find((l) => l.date === date);
  const currentRead = existing?.readParagraphs ?? [];
  const nextRead = currentRead.includes(paragraphIndex)
    ? currentRead.filter((i) => i !== paragraphIndex)
    : [...currentRead, paragraphIndex].sort((a, b) => a - b);
  const completed = totalParagraphs > 0 && nextRead.length >= totalParagraphs;

  const updated: DevotionReadRecord = {
    date,
    passageRef: meta.passageRef,
    title: meta.title,
    readParagraphs: nextRead,
    completed,
    personalReflection: existing?.personalReflection,
    updatedAt: now.toISOString()
  };

  return {
    ...state,
    devotionLogs: existing
      ? logs.map((l) => (l.date === date ? updated : l))
      : [updated, ...logs]
  };
}


export function saveDevotionReflection(
  state: BibleStudyState,
  date: string,
  reflection: string,
  meta: { passageRef: string; title: string },
  now: Date = new Date()
): BibleStudyState {
  const logs = state.devotionLogs ?? [];
  const existing = logs.find((l) => l.date === date);
  const updated: DevotionReadRecord = {
    date,
    passageRef: meta.passageRef || existing?.passageRef || '',
    title: meta.title || existing?.title || 'Renungan Harian',
    readParagraphs: existing?.readParagraphs ?? [],
    completed: existing?.completed ?? false,
    personalReflection: reflection,
    updatedAt: now.toISOString()
  };
  return {
    ...state,
    devotionLogs: existing
      ? logs.map((l) => (l.date === date ? updated : l))
      : [updated, ...logs]
  };
}

export function saveDevotionOffline(
  state: BibleStudyState,
  date: string,
  input: {
    passageRef: string;
    title: string;
    paragraphs: string[];
    reflection?: string;
  },
  now: Date = new Date()
): BibleStudyState {
  const logs = state.devotionLogs ?? [];
  const existing = logs.find((l) => l.date === date);
  const updated: DevotionReadRecord = {
    date,
    passageRef: input.passageRef,
    title: input.title,
    readParagraphs: existing?.readParagraphs ?? [],
    completed: existing?.completed ?? false,
    personalReflection:
      input.reflection !== undefined ? input.reflection : existing?.personalReflection,
    savedParagraphs: [...input.paragraphs],
    updatedAt: now.toISOString()
  };
  return {
    ...state,
    devotionLogs: existing
      ? logs.map((l) => (l.date === date ? updated : l))
      : [updated, ...logs]
  };
}

export function deleteSavedDevotion(
  state: BibleStudyState,
  date: string
): BibleStudyState {
  return {
    ...state,
    devotionLogs: (state.devotionLogs ?? []).filter((l) => l.date !== date)
  };
}

export function markChapterOrPericopeRead(
  state: BibleStudyState,
  input: {
    bookId: string;
    chapter: number;
    verses?: number[];
    pericopeLabel?: string;
    checked: boolean;
    date?: string;
  },
  now: Date = new Date()
): BibleStudyState {
  const date = input.date || getTodayIsoDate(now);
  const key = getVerseChapterKey(input.bookId, input.chapter);
  const map = state.readVersesByChapter ?? {};
  const existingVerses = new Set(map[key] ?? []);

  if (input.verses && input.verses.length > 0) {
    for (const v of input.verses) {
      if (input.checked) existingVerses.add(v);
      else existingVerses.delete(v);
    }
  }

  const nextLogs = [...(state.readUnitLogs ?? [])];
  if (input.checked) {
    const alreadyLogged = nextLogs.some(
      (l) =>
        l.bookId === input.bookId &&
        l.chapter === input.chapter &&
        (l.pericopeLabel ?? '') === (input.pericopeLabel ?? '') &&
        l.date === date
    );
    if (!alreadyLogged) {
      nextLogs.unshift({
        id: generateId('bread'),
        bookId: input.bookId,
        chapter: input.chapter,
        pericopeLabel: input.pericopeLabel,
        date
      });
    }
  } else {
    const filtered = nextLogs.filter(
      (l) =>
        !(
          l.bookId === input.bookId &&
          l.chapter === input.chapter &&
          (l.pericopeLabel ?? '') === (input.pericopeLabel ?? '')
        )
    );
    nextLogs.length = 0;
    nextLogs.push(...filtered);
  }

  return {
    ...state,
    readVersesByChapter: {
      ...map,
      [key]: Array.from(existingVerses).sort((a, b) => a - b)
    },
    readUnitLogs: nextLogs
  };
}

export function getDefaultReadingPlan(now: Date = new Date()): BibleReadingPlanSettings {
  return {
    enabled: false,
    dailyTime: '07:00',
    unit: 'chapter',
    dailyTargetCount: 1,
    startDate: getTodayIsoDate(now)
  };
}

export function updateBibleReadingPlan(
  state: BibleStudyState,
  updates: Partial<BibleReadingPlanSettings>,
  now: Date = new Date()
): BibleStudyState {
  const current = state.readingPlan ?? getDefaultReadingPlan(now);
  return {
    ...state,
    readingPlan: {
      ...current,
      ...updates,
      dailyTargetCount: Math.max(
        1,
        Math.round(updates.dailyTargetCount ?? current.dailyTargetCount) || 1
      )
    }
  };
}

export function computeBibleDebtAndPoints(
  state: BibleStudyState,
  now: Date = new Date()
): {
  plan: BibleReadingPlanSettings;
  todayReadCount: number;
  debt: number;
  points: number;
  rawExcess: number;
  reminderDueToday: boolean;
} {
  const plan = state.readingPlan ?? getDefaultReadingPlan(now);
  const todayIso = getTodayIsoDate(now);
  const logs = state.readUnitLogs ?? [];
  const entries = state.entries;

  const countUnitsForDate = (isoDate: string): number => {
    if (plan.unit === 'pericope') {
      const logCount = logs.filter((l) => l.date === isoDate).length;
      const entryCount = entries.filter((e) => e.date === isoDate).length;
      return logCount + entryCount;
    }
    const chaptersSet = new Set<string>();
    for (const l of logs) {
      if (l.date === isoDate) chaptersSet.add(`${l.bookId}:${l.chapter}`);
    }
    for (const e of entries) {
      if (e.date === isoDate) {
        for (let ch = e.chapterStart; ch <= e.chapterEnd; ch++) {
          chaptersSet.add(`${e.bookId}:${ch}`);
        }
      }
    }
    return chaptersSet.size;
  };

  const todayReadCount = countUnitsForDate(todayIso);
  let debt = 0;
  let rawExcess = 0;

  if (plan.enabled && plan.startDate <= todayIso) {
    const cursor = parseIsoDateLocal(plan.startDate);
    const end = parseIsoDateLocal(todayIso);
    let safety = 0;
    while (cursor <= end && safety < 3660) {
      safety++;
      const dIso = getTodayIsoDate(cursor);
      const count = countUnitsForDate(dIso);
      if (count < plan.dailyTargetCount) {
        debt += plan.dailyTargetCount - count;
      } else if (count > plan.dailyTargetCount) {
        rawExcess += count - plan.dailyTargetCount;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  // Point dihitung dari kelebihan target setelah melunasi semua hutang (debt === 0)
  const points = debt === 0 ? rawExcess : 0;

  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentHm = `${hh}:${mm}`;
  const reminderDueToday =
    plan.enabled &&
    currentHm >= plan.dailyTime &&
    todayReadCount < plan.dailyTargetCount;

  return {
    plan,
    todayReadCount,
    debt,
    points,
    rawExcess,
    reminderDueToday
  };
}

export function syncBibleReadingPlanToPlanner(
  state: BibleStudyState,
  storage: StorageAdapter = defaultStorage,
  now: Date = new Date()
): { ok: boolean; error?: string } {
  const plan = state.readingPlan ?? getDefaultReadingPlan(now);
  const startTime = plan.dailyTime || '07:00';
  const [h, m] = startTime.split(':').map(Number);
  const endMinutes = (Number.isNaN(h) ? 7 : h) * 60 + (Number.isNaN(m) ? 0 : m) + 20;
  const endH = String(Math.floor(endMinutes / 60) % 24).padStart(2, '0');
  const endM = String(endMinutes % 60).padStart(2, '0');

  const today = getTodayIsoDate(now);
  const endRange = new Date(now);
  endRange.setDate(endRange.getDate() + 30);
  const endDate = getTodayIsoDate(endRange);

  const unitLabel = plan.unit === 'chapter' ? 'Pasal' : 'Perikop';
  const planner = loadPlannerState(storage);
  const res = createScheduleItems(
    planner,
    {
      title: `[Baca Alkitab] Target ${plan.dailyTargetCount} ${unitLabel}`,
      newCategoryName: 'Rohani',
      startDate: today,
      endDate,
      startTime,
      endTime: `${endH}:${endM}`,
      recurrence: 'daily',
      note: 'Bacaan bebas tidak harus berurutan (rekomen urutan ada di Tab Panduan).'
    },
    now
  );
  if (!res.ok) return { ok: false, error: res.error };
  savePlannerState(res.state, storage);
  return { ok: true };
}

/**
 * Menormalkan input username atau URL Instagram menjadi tautan https://instagram.com/... yang valid.
 */
export function normalizeInstagramUrl(raw?: string): string | undefined {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const handle = trimmed.replace(/^@+/, '').replace(/^instagram\.com\//i, '').replace(/\/+$/, '');
  if (!handle) return undefined;
  return `https://instagram.com/${handle}`;
}

export interface ChurchInfoInput {
  name: string;
  denomination?: string;
  instagramUrl?: string;
  websiteUrl?: string;
  location?: string;
  schedules: Array<Omit<ChurchScheduleItem, 'id'> & { id?: string }>;
  notes?: string;
}

export function addChurchInfo(
  state: BibleStudyState,
  input: ChurchInfoInput,
  now: Date = new Date()
): { ok: boolean; state: BibleStudyState; church?: ChurchInfoItem; error?: string } {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, state, error: 'Nama gereja wajib diisi.' };
  }

  const schedules: ChurchScheduleItem[] = input.schedules
    .map((s) => ({
      id: s.id ?? generateId('sch'),
      label: s.label.trim() || 'Kebaktian Umum',
      day: s.day.trim() || 'Minggu',
      time: s.time.trim(),
      note: s.note?.trim() || undefined
    }))
    .filter((s) => Boolean(s.time || s.label));

  const isoNow = now.toISOString();
  const church: ChurchInfoItem = {
    id: generateId('church'),
    name,
    denomination: input.denomination?.trim() || undefined,
    instagramUrl: normalizeInstagramUrl(input.instagramUrl),
    websiteUrl: input.websiteUrl?.trim()
      ? /^https?:\/\//i.test(input.websiteUrl.trim())
        ? input.websiteUrl.trim()
        : `https://${input.websiteUrl.trim()}`
      : undefined,
    location: input.location?.trim() || undefined,
    schedules,
    notes: input.notes?.trim() || undefined,
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    church,
    state: {
      ...state,
      churches: [church, ...(state.churches ?? [])]
    }
  };
}

export function updateChurchInfo(
  state: BibleStudyState,
  churchId: string,
  input: ChurchInfoInput,
  now: Date = new Date()
): { ok: boolean; state: BibleStudyState; error?: string } {
  const name = input.name.trim();
  if (!name) {
    return { ok: false, state, error: 'Nama gereja wajib diisi.' };
  }
  const existing = (state.churches ?? []).find((c) => c.id === churchId);
  if (!existing) {
    return { ok: false, state, error: 'Data gereja tidak ditemukan.' };
  }

  const schedules: ChurchScheduleItem[] = input.schedules
    .map((s) => ({
      id: s.id ?? generateId('sch'),
      label: s.label.trim() || 'Kebaktian Umum',
      day: s.day.trim() || 'Minggu',
      time: s.time.trim(),
      note: s.note?.trim() || undefined
    }))
    .filter((s) => Boolean(s.time || s.label));

  const updated: ChurchInfoItem = {
    ...existing,
    name,
    denomination: input.denomination?.trim() || undefined,
    instagramUrl: normalizeInstagramUrl(input.instagramUrl),
    websiteUrl: input.websiteUrl?.trim()
      ? /^https?:\/\//i.test(input.websiteUrl.trim())
        ? input.websiteUrl.trim()
        : `https://${input.websiteUrl.trim()}`
      : undefined,
    location: input.location?.trim() || undefined,
    schedules,
    notes: input.notes?.trim() || undefined,
    updatedAt: now.toISOString()
  };

  return {
    ok: true,
    state: {
      ...state,
      churches: (state.churches ?? []).map((c) => (c.id === churchId ? updated : c))
    }
  };
}

export function deleteChurchInfo(
  state: BibleStudyState,
  churchId: string
): BibleStudyState {
  return {
    ...state,
    churches: (state.churches ?? []).filter((c) => c.id !== churchId)
  };
}
