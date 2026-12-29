import type { Category } from '@shared/categories/categoryService';

export type GenderOption = 'male' | 'female' | 'other';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type WorkoutGoal = 'hypertrophy' | 'fat_loss' | 'stamina' | 'recovery';

export type InjuryTag =
  | 'lutut'
  | 'punggung_bawah'
  | 'bahu'
  | 'pergelangan'
  | 'hipertensi'
  | 'asma';

export interface HealthProfile {
  age: number;
  gender: GenderOption;
  heightCm: number;
  weightKg: number;
  fitnessLevel: FitnessLevel;
  primaryGoal: WorkoutGoal;
  injuries: InjuryTag[];
  medicalNotes: string;
  updatedAt: string;
}

export type LastMealTiming = 'lt_30m' | '30_60m' | '1_2h' | 'gt_2h' | 'fasted';
export type LastMealType = 'none' | 'light' | 'heavy';

export interface SmartBandMetrics {
  spo2?: number;
  restingHr?: number;
  sleepScore?: number;
  steps?: number;
}

export type EquipmentAccess = 'no_equipment' | 'home_dumbbell' | 'full_gym';

export interface PreWorkoutCheckIn {
  id: string;
  date: string;
  lastMealTiming: LastMealTiming;
  lastMealType: LastMealType;
  sleepAdequate: boolean;
  sleepHours?: number;
  soreAreas: string[];
  activeInjuryNote: string;
  equipmentAccess?: EquipmentAccess;
  smartBand?: SmartBandMetrics;
  sessionPreference: string;
  createdAt: string;
}

export type MuscleGroupId =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'legs'
  | 'cardio';

export interface ExerciseStep {
  id: string;
  name: string;
  muscleGroup: MuscleGroupId;
  sets: number;
  repsOrDuration: string;
  restSeconds: number;
  transitionRestSeconds: number;
  notes?: string;
}

export interface WorkoutPackage {
  id: string;
  title: string;
  source: 'builtin' | 'custom' | 'ai_json';
  targetGoal: string;
  estimatedMinutes: number;
  exercises: ExerciseStep[];
  preWorkoutNutritionNote?: string;
  postWorkoutNutritionNote?: string;
  safetyAlternativeNote?: string;
  coachNotes?: string;
  createdAt: string;
}

export interface WorkoutSessionLog {
  id: string;
  date: string;
  packageId?: string;
  title: string;
  muscleFocus: string;
  completedExercises?: string[];
  startTime: string;
  endTime: string;
  activeDurationSeconds: number;
  restDurationSeconds: number;
  completedSets: number;
  totalSets: number;
  complaintNote: string;
  progressNote: string;
  createdAt: string;
}

export interface ProgressPhotoEntry {
  id: string;
  monthKey: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  imageDataUrl: string;
  note?: string;
  createdAt: string;
}

export type ComplaintStatus = 'active' | 'improving' | 'resolved';

export interface WorkoutComplaint {
  id: string;
  date: string;
  bodyArea: string;
  painScale: number;
  description: string;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
}

export type WorkoutTodoStatus = 'active' | 'completed' | 'cancelled';

export interface WorkoutTodo {
  id: string;
  title: string;
  categoryId: string;
  note?: string;
  dueDate?: string;
  monthlyPhotoKey?: string;
  status: WorkoutTodoStatus;
  linkedToPlanner?: 'todo' | 'schedule';
  createdAt: string;
}

export interface WorkoutState {
  profile: HealthProfile | null;
  latestCheckIn: PreWorkoutCheckIn | null;
  packages: WorkoutPackage[];
  sessions: WorkoutSessionLog[];
  complaints: WorkoutComplaint[];
  todos: WorkoutTodo[];
  progressPhotos: ProgressPhotoEntry[];
  categories: Category[];
}
