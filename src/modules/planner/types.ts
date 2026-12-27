import type { Category } from '@shared/categories/categoryService';

export type ScheduleStatus = 'scheduled' | 'completed' | 'cancelled';
export type RecurrenceType = 'once' | 'daily' | 'weekly';
export type ScheduleRangePreset = 'today' | '7d' | '30d' | 'custom';

export interface ScheduleItem {
  id: string;
  title: string;
  categoryId: string;
  /** Tanggal lokal YYYY-MM-DD */
  date: string;
  /** Jam mulai HH:mm */
  startTime: string;
  /** Jam selesai HH:mm */
  endTime: string;
  note: string;
  status: ScheduleStatus;
  recurrenceGroupId?: string;
  mandatoryType?: 'daily_checkin' | 'monthly_checkin';
  mandatoryPrefId?: string;
  createdAt: string;
  updatedAt: string;
}

export type TodoPriority = 'high' | 'medium' | 'low';
export type TodoDuration = '<15m' | '30m' | '1h+';
export type TodoStatus = 'active' | 'completed' | 'cancelled';

export interface SubTask {
  id: string;
  title: string;
  done: boolean;
}

export interface TodoItem {
  id: string;
  title: string;
  categoryId: string;
  note: string;
  priority: TodoPriority;
  duration: TodoDuration;
  subTasks: SubTask[];
  status: TodoStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PlannerPrinciplePref {
  id: string;
  title: string;
  summary: string;
  enabled: boolean;
  order: number;
}

export interface PlannerState {
  categories: Category[];
  schedules: ScheduleItem[];
  todos: TodoItem[];
  principlePrefs?: PlannerPrinciplePref[];
}
