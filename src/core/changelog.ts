export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.26';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.26',
    date: '2026-12-30',
    title: 'Update Otomatis per Jam & Penyempurnaan Versi',
    changes: [
      'Aplikasi otomatis membuka tautan pembaruan setiap 1 jam agar pengguna tidak ketinggalan versi terbaru, sambil tetap mempertahankan tombol update manual.',
      'Menyajikan buku non-Penginjilan & Iman secara online-only agar penyimpanan perangkat tetap ringan.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
