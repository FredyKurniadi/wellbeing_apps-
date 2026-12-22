import type { Category } from '@shared/categories/categoryService';

export interface LessonLearntItem {
  id: string;
  content: string;
  categoryId: string;
  /** Tanggal lokal format YYYY-MM-DD */
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface LessonLearntState {
  categories: Category[];
  items: LessonLearntItem[];
}

export interface LessonLearntDateGroup {
  date: string;
  items: LessonLearntItem[];
}
