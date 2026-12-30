export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.31';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.31',
    date: '2026-12-30',
    title: 'Perbaikan Zoom & Geser Gambar di Perpustakaan Buku',
    changes: [
      'Penampil gambar fullscreen kini mendukung cubit 2 jari (pinch-to-zoom), geser bebas ke segala arah, serta ketuk 2x untuk reset.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
