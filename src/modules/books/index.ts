import { Library } from 'lucide-react';
import type { FeatureModule } from '@core/moduleRegistry';
import { BooksScreen } from './BooksScreen';

export const booksModule: FeatureModule = {
  id: 'books',
  title: 'Perpustakaan Buku',
  shortTitle: 'Buku',
  description: 'Simpan buku bacaan & bahan penginjilan per kategori (termasuk Bagaimanakan Nasibku?).',
  icon: Library,
  accentColor: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
  status: 'active',
  Component: BooksScreen
};
