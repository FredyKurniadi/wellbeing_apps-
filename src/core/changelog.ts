export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.29';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.29',
    date: '2026-12-30',
    title: 'Aktivasi Tautan Dukungan Trakteer',
    changes: [
      'Mengaktifkan tautan resmi dukungan sukarela via Trakteer di menu Video & Donasi untuk seluruh platform (Web PWA & Android).'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
