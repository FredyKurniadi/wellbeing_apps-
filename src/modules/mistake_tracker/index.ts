import { ShieldAlert } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { MistakeTrackerScreen } from './MistakeTrackerScreen';

export const mistakeTrackerModule: FeatureModule = {
  id: 'mistake_tracker',
  title: 'Tracker Kesalahan',
  shortTitle: 'Kesalahan',
  description: 'Hitung pengulangan kesalahan/dosa harian + pengingat evaluasi malam hari.',
  accentColor: 'bg-rose-50 text-rose-600',
  icon: ShieldAlert,
  Component: MistakeTrackerScreen,
  status: 'active'
};
