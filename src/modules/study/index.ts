import { GraduationCap } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { StudyScreen } from './StudyScreen';

export const studyModule: FeatureModule = {
  id: 'study',
  title: 'Belajar',
  shortTitle: 'Belajar',
  description: 'Pomodoro timer, todo belajar, list materi menarik, & generator prompt AI.',
  accentColor: 'bg-violet-50 text-violet-600',
  icon: GraduationCap,
  Component: StudyScreen,
  status: 'active',
  badge: 'RECOMMENDED'
};
