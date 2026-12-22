import { Wallet } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { FinanceScreen } from './FinanceScreen';

export const financeModule: FeatureModule = {
  id: 'finance',
  title: 'Pengeluaran & Pemasukan',
  shortTitle: 'Keuangan',
  description: 'Dashboard arus kas (Operasi/Investasi/Pendanaan), opportunity cost, & hutang-piutang.',
  accentColor: 'bg-emerald-50 text-emerald-600',
  icon: Wallet,
  Component: FinanceScreen,
  status: 'active'
};
