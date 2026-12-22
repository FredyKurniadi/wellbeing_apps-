import { Sparkles } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { PromptBuilderScreen } from './PromptBuilderScreen';

export const promptBuilderModule: FeatureModule = {
  id: 'prompt_builder',
  title: 'Prompt Studio',
  shortTitle: 'Prompt',
  description: 'Rakit prompt terstruktur (Rules, Pipeline, Framework, Skills) & berbagi preset.',
  accentColor: 'bg-indigo-50 text-indigo-600',
  icon: Sparkles,
  Component: PromptBuilderScreen,
  status: 'active'
};
