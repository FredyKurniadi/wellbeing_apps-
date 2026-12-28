import type { Category } from '@shared/categories/categoryService';

export type Testament = 'PL' | 'PB';

export interface BibleBookMeta {
  id: string;
  order: number;
  name: string;
  testament: Testament;
  chapters: number;
  author: string;
  writtenYear: string;
  historicalContext: string;
  geographicalContext: string;
}

export interface ExternalLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface BibleStudyEntry {
  id: string;
  bookId: string;
  chapterStart: number;
  chapterEnd: number;
  verseRange: string;
  pericopeTitle: string;
  verseText: string;
  summary: string;
  translation: string;
  categoryId: string;
  externalLinks: ExternalLinkItem[];
  /** Tanggal lokal format YYYY-MM-DD */
  date: string;
  createdAt: string;
  updatedAt: string;
}

export interface DevotionReadRecord {
  /** Tanggal lokal YYYY-MM-DD */
  date: string;
  passageRef: string;
  title: string;
  readParagraphs: number[];
  completed: boolean;
  personalReflection?: string;
  updatedAt: string;
}

export interface BibleStudyState {
  categories: Category[];
  entries: BibleStudyEntry[];
  /** Daftar nomor ayat yang sudah dicentang per "<bookId>:<chapter>" */
  readVersesByChapter?: Record<string, number[]>;
  /** Riwayat & checkbox baca renungan harian */
  devotionLogs?: DevotionReadRecord[];
}

export interface BibleEntryDateGroup {
  date: string;
  entries: BibleStudyEntry[];
}

export interface BibleProgressSummary {
  totalChapters: number;
  readChapters: number;
  totalPercent: number;
  otPercent: number;
  ntPercent: number;
  streakDays: number;
  readChaptersByBook: Record<string, number[]>;
}
