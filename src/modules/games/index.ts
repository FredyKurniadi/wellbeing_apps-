import { Gamepad2 } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { GamesScreen } from './GamesScreen';

export const gamesModule: FeatureModule = {
  id: 'games',
  title: 'Kumpulan Game',
  shortTitle: 'Games',
  description: 'Game Dito (kartu remi tanpa joker), undangan teman & leaderboard server.',
  accentColor: 'bg-fuchsia-600',
  icon: Gamepad2,
  Component: GamesScreen,
  status: 'active'
};
