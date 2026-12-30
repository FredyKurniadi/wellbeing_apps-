export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.25';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.25',
    date: '2026-12-30',
    title: 'Rilis Terbaru Wellbeing Hub',
    changes: [
      'Menyajikan buku non-Penginjilan & Iman secara online-only agar penyimpanan perangkat tetap ringan.',
      'Perbaikan tampilan bacaan, penomoran poin, dan penyempurnaan fitur aplikasi.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
