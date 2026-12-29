import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import type { NoteItem, NotesState } from './types';

export const NOTES_STORAGE_KEY = 'notes_v1';

export const DEFAULT_NOTES_CATEGORIES: Category[] = [
  { id: 'notecat_general', name: 'Catatan Umum', createdAt: '2026-12-29T00:00:00.000Z' },
  { id: 'notecat_idea', name: 'Ide & Gagasan', createdAt: '2026-12-29T00:00:00.000Z' },
  { id: 'notecat_work', name: 'Kerja / Kuliah', createdAt: '2026-12-29T00:00:00.000Z' }
];

export function createEmptyNotesState(): NotesState {
  return {
    categories: [...DEFAULT_NOTES_CATEGORIES],
    items: []
  };
}

export function loadNotesState(storage: StorageAdapter = defaultStorage): NotesState {
  const saved = storage.getItem<NotesState | null>(NOTES_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.categories)) {
    return createEmptyNotesState();
  }
  return {
    categories:
      saved.categories.length > 0 ? saved.categories : [...DEFAULT_NOTES_CATEGORIES],
    items: Array.isArray(saved.items) ? saved.items : []
  };
}

export function saveNotesState(
  state: NotesState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(NOTES_STORAGE_KEY, state);
}

export function countNoteWords(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function addNote(
  state: NotesState,
  input: {
    title: string;
    content: string;
    categoryId?: string;
    newCategoryName?: string;
    tags?: string[];
    pinned?: boolean;
    source?: string;
  },
  now: Date = new Date()
): { ok: boolean; state: NotesState; item?: NoteItem; error?: string } {
  const title = input.title.trim();
  const content = input.content.trim();
  if (!title && !content) {
    return { ok: false, state, error: 'Judul atau isi catatan wajib diisi.' };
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
    targetCategoryId = nextCategories[0]?.id ?? DEFAULT_NOTES_CATEGORIES[0].id;
  }

  const isoNow = now.toISOString();
  const cleanTags = (input.tags ?? [])
    .map((t) => t.trim())
    .filter(Boolean);

  const item: NoteItem = {
    id: generateId('note'),
    title: title || content.slice(0, 40),
    content,
    categoryId: targetCategoryId,
    tags: Array.from(new Set(cleanTags)),
    pinned: Boolean(input.pinned),
    source: input.source?.trim() || undefined,
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    item,
    state: {
      ...state,
      categories: nextCategories,
      items: [item, ...state.items]
    }
  };
}

export function updateNote(
  state: NotesState,
  noteId: string,
  patch: Partial<Pick<NoteItem, 'title' | 'content' | 'categoryId' | 'tags' | 'pinned' | 'source'>>,
  now: Date = new Date()
): { ok: boolean; state: NotesState; error?: string } {
  const existing = state.items.find((n) => n.id === noteId);
  if (!existing) return { ok: false, state, error: 'Catatan tidak ditemukan.' };

  const nextTitle = patch.title !== undefined ? patch.title.trim() : existing.title;
  const nextContent = patch.content !== undefined ? patch.content.trim() : existing.content;
  if (!nextTitle && !nextContent) {
    return { ok: false, state, error: 'Judul atau isi catatan tidak boleh kosong.' };
  }

  const nextTags =
    patch.tags !== undefined
      ? Array.from(new Set(patch.tags.map((t) => t.trim()).filter(Boolean)))
      : existing.tags;

  return {
    ok: true,
    state: {
      ...state,
      items: state.items.map((n) =>
        n.id === noteId
          ? {
              ...n,
              title: nextTitle || nextContent.slice(0, 40),
              content: nextContent,
              categoryId: patch.categoryId ?? n.categoryId,
              tags: nextTags,
              pinned: patch.pinned !== undefined ? patch.pinned : n.pinned,
              source: patch.source !== undefined ? patch.source.trim() || undefined : n.source,
              updatedAt: now.toISOString()
            }
          : n
      )
    }
  };
}

export function togglePinNote(
  state: NotesState,
  noteId: string,
  now: Date = new Date()
): NotesState {
  return {
    ...state,
    items: state.items.map((n) =>
      n.id === noteId ? { ...n, pinned: !n.pinned, updatedAt: now.toISOString() } : n
    )
  };
}

export function deleteNote(state: NotesState, noteId: string): NotesState {
  return {
    ...state,
    items: state.items.filter((n) => n.id !== noteId)
  };
}

export function deleteNotesCategory(
  state: NotesState,
  categoryId: string
): { ok: boolean; state: NotesState; error?: string } {
  const count = state.items.filter((n) => n.categoryId === categoryId).length;
  const res = deleteCategoryIfEmpty(state.categories, categoryId, count);
  if (!res.ok) return { ok: false, state, error: res.error };
  return { ok: true, state: { ...state, categories: res.categories } };
}

export function queryNotes(
  state: NotesState,
  options: { categoryId?: string; searchQuery?: string }
): NoteItem[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  return state.items
    .filter((n) => {
      if (options.categoryId && options.categoryId !== 'all' && n.categoryId !== options.categoryId) {
        return false;
      }
      if (q) {
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q)) ||
          (n.source ?? '').toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}
