import { UserCheck } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { ProfileScreen } from './ProfileScreen';

export const profileModule: FeatureModule = {
  id: 'profile',
  title: 'Data Diri',
  shortTitle: 'Data Diri',
  description: 'Data diri terpusat, log harian/bulanan, & preferensi jadwal wajib isi aplikasi.',
  accentColor: 'bg-sky-50 text-sky-600',
  icon: UserCheck,
  Component: ProfileScreen,
  status: 'active'
};
