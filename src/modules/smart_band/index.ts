import { Watch } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { SmartBandScreen } from './SmartBandScreen';

export const smartBandModule: FeatureModule = {
  id: 'smart_band',
  title: 'Smart Band',
  shortTitle: 'Smart Band',
  description: 'Catat manual/CSV langkah, tidur, RHR, SpO2 (opsional) & skor pemulihan.',
  accentColor: 'bg-cyan-50 text-cyan-600',
  icon: Watch,
  Component: SmartBandScreen,
  status: 'active',
  badge: 'BETA'
};
