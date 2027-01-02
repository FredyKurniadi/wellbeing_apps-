import type { ModuleRegistry } from '@core/moduleRegistry';
import { registerInitialModules as registerLessonLearnt } from '@modules/lesson_learnt';
import { financeModule } from '@modules/finance';
import { bibleStudyModule } from '@modules/bible_study';
import { plannerModule } from '@modules/planner';
import { studyModule } from '@modules/study';
import { workoutModule } from '@modules/workout';
import { nutritionModule } from '@modules/nutrition';
import { profileModule } from '@modules/profile';
import { smartBandModule } from '@modules/smart_band';
import { promptBuilderModule } from '@modules/prompt_builder';
import { mistakeTrackerModule } from '@modules/mistake_tracker';
import { notesModule } from '@modules/notes';
import { booksModule } from '@modules/books';
import { gamesModule } from '@modules/games';

export function registerAllModules(registry: ModuleRegistry): void {
  registry.register(profileModule);
  registerLessonLearnt(registry);
  registry.register(notesModule);
  registry.register(booksModule);
  registry.register(mistakeTrackerModule);
  registry.register(financeModule);
  registry.register(bibleStudyModule);
  registry.register(plannerModule);
  registry.register(studyModule);
  registry.register(workoutModule);
  registry.register(nutritionModule);
  registry.register(smartBandModule);
  registry.register(promptBuilderModule);
  registry.register(gamesModule);
}
