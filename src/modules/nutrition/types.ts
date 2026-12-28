import type { Category } from '@shared/categories/categoryService';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'drink';
export type FoodQualityTag = 'healthy' | 'moderate' | 'limit';

export interface FoodCatalogItem {
  id: string;
  name: string;
  defaultUnit: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  sugarGrams: number;
  sodiumMg: number;
  caffeineMg: number;
  saturatedFatGrams?: number;
  cholesterolMg?: number;
  potassiumMg?: number;
  calciumMg?: number;
  ironMg?: number;
  vitaminCMg?: number;
  isFriedOrHighSatFat?: boolean;
  quality: FoodQualityTag;
  cautionImpact?: string;
}

export interface FoodLogEntry {
  id: string;
  date: string;
  time: string;
  slot: MealSlot;
  name: string;
  portionMultiplier: number;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  sugarGrams: number;
  sodiumMg: number;
  caffeineMg: number;
  saturatedFatGrams?: number;
  cholesterolMg?: number;
  potassiumMg?: number;
  calciumMg?: number;
  ironMg?: number;
  vitaminCMg?: number;
  isFriedOrHighSatFat?: boolean;
  quality: FoodQualityTag;
  cautionImpact?: string;
  note?: string;
  createdAt: string;
}

export interface WaterLogEntry {
  id: string;
  date: string;
  time?: string;
  ml: number;
  createdAt: string;
}

export interface NutritionAdviceItem {
  id: string;
  title: string;
  reason: string;
  source: 'deterministic' | 'ai_json';
  checkRule?: 'protein_ok' | 'water_ok' | 'fiber_ok' | 'sugar_ok' | 'no_fried_limit';
  completedManually?: boolean;
  estimatedCalories?: number;
  estimatedProteinGrams?: number;
  estimatedSugarGrams?: number;
  estimatedSodiumMg?: number;
  date: string;
}

export interface NutritionTodo {
  id: string;
  title: string;
  categoryId: string;
  note?: string;
  status: 'active' | 'completed' | 'cancelled';
  linkedToPlanner?: 'todo' | 'schedule';
  createdAt: string;
}

export interface NutritionState {
  customFoods: FoodCatalogItem[];
  foodLogs: FoodLogEntry[];
  waterLogs: WaterLogEntry[];
  aiAdviceItems: NutritionAdviceItem[];
  todos: NutritionTodo[];
  categories: Category[];
}
