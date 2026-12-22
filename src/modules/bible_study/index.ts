import { BookHeart } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { BibleScreen } from './BibleScreen';

export const bibleStudyModule: FeatureModule = {
  id: 'bible_study',
  title: 'Baca Alkitab',
  shortTitle: 'Alkitab',
  description: 'Catat bacaan, perikop, konteks sejarah 66 kitab, progres, & panduan baca.',
  accentColor: 'bg-amber-50 text-amber-600',
  icon: BookHeart,
  Component: BibleScreen,
  status: 'active'
};
