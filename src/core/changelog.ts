export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.40';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.40',
    date: '2026-12-30',
    title: 'Perbaikan Baca Alkitab & Renungan Online di Browser',
    changes: [
      'Menambahkan jembatan server agar pembacaan pasal dan renungan harian di modul Baca Alkitab dapat dimuat langsung di browser laptop maupun HP tanpa kendala CORS.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
