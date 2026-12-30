export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.36';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.36',
    date: '2026-12-30',
    title: 'Tautan File Sync Google Drive Langsung',
    changes: [
      'Menyederhanakan Data Diri & menu Backup: tidak perlu mengisi link folder Drive manual lagi; sistem langsung menampilkan tautan ke file sinkronisasi di Google Drive pribadi Anda.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
