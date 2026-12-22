import { BookOpen } from 'lucide-react';
import type { ModuleRegistry } from '@core/moduleRegistry';
import { LessonLearntScreen } from './LessonLearntScreen';

export function registerInitialModules(registry: ModuleRegistry): void {
  registry.register({
    id: 'lesson_learnt',
    title: 'Lesson Learnt',
    shortTitle: 'Lesson',
    description: 'Catat poin pembelajaran harian dengan kategori dinamis & filter waktu.',
    accentColor: 'bg-indigo-50 text-indigo-600',
    icon: BookOpen,
    Component: LessonLearntScreen,
    status: 'active'
  });
}
