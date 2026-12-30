export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.33';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.33',
    date: '2026-12-30',
    title: 'Pemutar Video RAM & Fullscreen Sesuai Orientasi',
    changes: [
      'Pemutar video buku kini memuat video ke RAM sementara saat ditonton dan otomatis menghapusnya saat ditutup.',
      'Mode layar penuh (fullscreen) otomatis menyesuaikan orientasi video (portrait untuk video vertikal, landscape untuk video horizontal).'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
