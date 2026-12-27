import type { Category } from '@shared/categories/categoryService';

export interface LessonLearntItem {
  id: string;
  /** Isi utama pelajaran yang dipetik */
  content: string;
  categoryId: string;
  /** Sumber lesson learnt / kritik (mis. Kesadaran Sendiri, Kritik dari Orang Lain) */
  source?: string;
  /** Nama pemberi kritik jika sumber berasal dari orang lain */
  sourcePerson?: string;
  /** Metadata Retrieval Cues opsional */
  location?: string;
  situation?: string;
  emotion?: string;
  actionPlan?: string;
  /** Notes bebas tidak terstruktur */
  notes?: string;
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
