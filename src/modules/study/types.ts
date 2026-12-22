import type { Category } from '@shared/categories/categoryService';

export interface PomodoroSession {
  id: string;
  topic: string;
  focusMinutes: number;
  breakMinutes: number;
  /** Tanggal lokal YYYY-MM-DD */
  date: string;
  completedAt: string;
}

export type StudyTodoStatus = 'active' | 'completed' | 'cancelled';
export type StudyTodoPlannerSyncStatus = 'scheduled' | 'general_todo';

export interface StudyTodoItem {
  id: string;
  title: string;
  categoryId: string;
  note: string;
  linkedMaterialId?: string;
  linkedTrackId?: string;
  plannerSyncStatus?: StudyTodoPlannerSyncStatus;
  status: StudyTodoStatus;
  createdAt: string;
  updatedAt: string;
}

export type MaterialStatus = 'wishlist' | 'in_progress' | 'done';

export interface InterestingMaterial {
  id: string;
  title: string;
  categoryId: string;
  url: string;
  reason: string;
  linkedTrackId?: string;
  status: MaterialStatus;
  createdAt: string;
}

export interface ModuleRoadmapItem {
  sesiKe: number;
  judul: string;
  ringkasan: string;
  prasyarat?: string[];
}

export interface ModuleSection {
  judul: string;
  isiMarkdown: string;
}

export interface ModuleQuizItem {
  id: string;
  pertanyaan: string;
  jawaban: string;
}

export interface SavedStudyModule {
  sessionNumber: number;
  title: string;
  durationMinutes: number;
  prerequisites: string[];
  sections: ModuleSection[];
  searchKeywords: string[];
  quiz: ModuleQuizItem[];
  completed: boolean;
  importedAt: string;
}

export interface SavedCurriculumTrack {
  id: string;
  title: string;
  depthLevel: string;
  categoryId?: string;
  linkedTodoId?: string;
  linkedMaterialId?: string;
  roadmap: ModuleRoadmapItem[];
  modules: SavedStudyModule[];
  createdAt: string;
  updatedAt: string;
}

export interface StudyState {
  categories: Category[];
  sessions: PomodoroSession[];
  todos: StudyTodoItem[];
  materials: InterestingMaterial[];
  tracks?: SavedCurriculumTrack[];
}

export type StudyDepthLevel =
  | 'Umum / Hobi'
  | 'Setara SMP'
  | 'Setara SMA'
  | 'Kuliah S1'
  | 'Kuliah S2 / Riset'
  | 'Praktisi / Pekerja Bidang Spesifik';

export interface CustomQAField {
  id: string;
  question: string;
  answer: string;
}

export type DynamicFieldType = 'text' | 'textarea' | 'select' | 'multiselect' | 'number';

export interface ImportedOverview {
  definisiSederhana: string;
  meluasPetaDanPrasyarat: string;
  mendalamInti: string;
}

export interface ImportedDiagnosticQuestion {
  id: string;
  question: string;
  type: DynamicFieldType;
  options: string[];
  required: boolean;
  placeholder: string;
  answer: string;
  selectedOptions?: string[];
}

export interface Stage1DiagnosticInput {
  topic: string;
  depthLevel: StudyDepthLevel;
  specificField?: string;
  learningGoal?: string;
  currentKnowledge?: string;
  customFields?: CustomQAField[];
  language?: string;
}

export interface Stage2StudyModuleInput {
  topic: string;
  depthLevel: StudyDepthLevel;
  specificField?: string;
  learningGoal?: string;
  pomodoroMinutes?: number;
  prerequisitesKnown?: string;
  focusAreas: string[];
  diagnosticAnswers: ImportedDiagnosticQuestion[];
  customFields?: CustomQAField[];
  avoidOrConstraints?: string;
  language?: string;
}
