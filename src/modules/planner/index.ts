import { CalendarClock } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { PlannerScreen } from './PlannerScreen';

export const plannerModule: FeatureModule = {
  id: 'planner',
  title: 'Jadwal & Todo',
  shortTitle: 'Planner',
  description: 'Agenda terjadwal (sekali/berulang) & list todo tidak terjadwalkan.',
  accentColor: 'bg-sky-50 text-sky-600',
  icon: CalendarClock,
  Component: PlannerScreen,
  status: 'active'
};
