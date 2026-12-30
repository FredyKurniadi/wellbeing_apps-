export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.32';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.32',
    date: '2026-12-30',
    title: 'Dukungan Video Penjelasan di Perpustakaan Buku',
    changes: [
      'Perpustakaan Buku kini mendukung pemutar video penjelasan online di setiap buku yang memilikinya, dimulai dari buku From Start to Target.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
