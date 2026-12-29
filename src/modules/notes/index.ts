import { StickyNote } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { NotesScreen } from './NotesScreen';

export const notesModule: FeatureModule = {
  id: 'notes',
  title: 'Notes Biasa',
  shortTitle: 'Notes',
  description: 'Catatan bebas cepat lengkap dengan metadata Last Update, tag, & kategori.',
  icon: StickyNote,
  accentColor: 'bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  status: 'active',
  Component: NotesScreen
};
