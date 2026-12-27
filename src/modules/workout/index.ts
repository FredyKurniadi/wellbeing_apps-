import { Dumbbell } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { WorkoutScreen } from './WorkoutScreen';

export const workoutModule: FeatureModule = {
  id: 'workout',
  title: 'Olahraga',
  shortTitle: 'Olahraga',
  description: 'Timer sesi & rest, paket deterministik/AI JSON, cek kesiapan, todo & panduan otot.',
  accentColor: 'bg-emerald-50 text-emerald-600',
  icon: Dumbbell,
  Component: WorkoutScreen,
  status: 'active',
  badge: 'BETA'
};
