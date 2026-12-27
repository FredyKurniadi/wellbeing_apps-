import { Utensils } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { NutritionScreen } from './NutritionScreen';

export const nutritionModule: FeatureModule = {
  id: 'nutrition',
  title: 'Makanan & Minuman',
  shortTitle: 'Makanan',
  description: 'Catat asupan, dampak makanan kurang sehat, skor kepatuhan saran, & prompt gizi AI.',
  accentColor: 'bg-amber-50 text-amber-600',
  icon: Utensils,
  Component: NutritionScreen,
  status: 'active',
  badge: 'BETA'
};
