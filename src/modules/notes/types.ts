import type { Category } from '@shared/categories/categoryService';

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  categoryId: string;
  tags: string[];
  pinned: boolean;
  source?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotesState {
  categories: Category[];
  items: NoteItem[];
}
