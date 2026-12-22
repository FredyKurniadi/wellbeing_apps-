export type TimeFilter = '1d' | '1w' | '1m';

export interface TimeFilterOption {
  value: TimeFilter;
  label: string;
}

export const STANDARD_TIME_FILTERS: readonly TimeFilterOption[] = [
  { value: '1d', label: '1 Hari Terakhir' },
  { value: '1w', label: '1 Minggu Terakhir' },
  { value: '1m', label: '1 Bulan Terakhir' }
];

/**
 * Mengembalikan tanggal lokal saat ini dalam format YYYY-MM-DD.
 */
export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Mengurai string YYYY-MM-DD menjadi Date lokal pada pukul 00:00:00.
 */
export function parseIsoDateLocal(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1, 0, 0, 0, 0);
}

/**
 * Menghitung batas tanggal awal (YYYY-MM-DD, inklusif) untuk filter waktu standar.
 * - '1d': hari ini saja (0 hari ke belakang)
 * - '1w': 6 hari ke belakang + hari ini = 7 hari terakhir
 * - '1m': 29 hari ke belakang + hari ini = 30 hari terakhir
 */
export function getFilterStartIsoDate(filter: TimeFilter, now: Date = new Date()): string {
  const anchor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const daysBack = filter === '1d' ? 0 : filter === '1w' ? 6 : 29;
  anchor.setDate(anchor.getDate() - daysBack);
  return getTodayIsoDate(anchor);
}

/**
 * Mengecek apakah tanggal ISO (YYYY-MM-DD) berada dalam rentang filter waktu terhadap `now`.
 */
export function isIsoDateWithinFilter(
  isoDate: string,
  filter: TimeFilter,
  now: Date = new Date()
): boolean {
  const start = getFilterStartIsoDate(filter, now);
  const end = getTodayIsoDate(now);
  return isoDate >= start && isoDate <= end;
}

const MONTH_NAMES_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

/**
 * Memformat YYYY-MM-DD menjadi label ramah pengguna (mis. "Hari Ini - 17 Des 2026", "Kemarin - 16 Des 2026").
 */
export function formatDisplayDate(isoDate: string, now: Date = new Date()): string {
  const today = getTodayIsoDate(now);
  const yesterdayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterday = getTodayIsoDate(yesterdayDate);

  const dateObj = parseIsoDateLocal(isoDate);
  const formatted = `${dateObj.getDate()} ${MONTH_NAMES_ID[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

  if (isoDate === today) return `Hari Ini • ${formatted}`;
  if (isoDate === yesterday) return `Kemarin • ${formatted}`;
  return formatted;
}
