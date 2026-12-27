import type { Category } from '@shared/categories/categoryService';

export interface LessonLearntItem {
  id: string;
  content: string;
  categoryId: string;
  /** Sumber lesson learnt / kritik (mis. Kesadaran Sendiri, Kritik dari Orang Lain) */
  source?: string;
  /** Nama pemberi kritik jika sumber berasal dari orang lain */
  sourcePerson?: string;
  /** Tanggal lokal format YYYY-MM-DD */
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface LessonLearntState {
  categories: Category[];
  items: LessonLearntItem[];
  sources?: string[];
}

export interface LessonLearntDateGroup {
  date: string;
  items: LessonLearntItem[];
}
