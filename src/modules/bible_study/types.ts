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
  /** Diisi hanya jika pengguna menekan tombol Simpan Renungan */
  savedParagraphs?: string[];
  updatedAt: string;
}

export interface BibleReadUnitLog {
  id: string;
  bookId: string;
  chapter: number;
  pericopeLabel?: string;
  /** Tanggal lokal YYYY-MM-DD */
  date: string;
}

export interface BibleReadingPlanSettings {
  enabled: boolean;
  /** Format HH:mm, default 07:00 */
  dailyTime: string;
  unit: 'chapter' | 'pericope';
  dailyTargetCount: number;
  /** Tanggal mulai perhitungan target & hutang (YYYY-MM-DD) */
  startDate: string;
}

export interface ChurchScheduleItem {
  id: string;
  label: string;
  day: string;
  time: string;
  note?: string;
}

export interface ChurchInfoItem {
  id: string;
  name: string;
  denomination?: string;
  city?: string;
  instagramUrl?: string;
  websiteUrl?: string;
  location?: string;
  schedules: ChurchScheduleItem[];
  notes?: string;
  isBuiltIn?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BibleStudyState {
  categories: Category[];
  entries: BibleStudyEntry[];
  /** Daftar nomor ayat yang sudah dicentang per "<bookId>:<chapter>" (tanpa menyimpan teks ayat) */
  readVersesByChapter?: Record<string, number[]>;
  /** Log baca per pasal/perikop dari checklist untuk progres & hutang/point */
  readUnitLogs?: BibleReadUnitLog[];
  /** Pengaturan jadwal & target baca Alkitab harian */
  readingPlan?: BibleReadingPlanSettings;
  /** Riwayat & checkbox baca renungan harian (teks hanya disimpan jika user klik Simpan) */
  devotionLogs?: DevotionReadRecord[];
  /** Daftar akun Instagram & jadwal ibadah berbagai gereja yang dicatat pengguna */
  churches?: ChurchInfoItem[];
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
