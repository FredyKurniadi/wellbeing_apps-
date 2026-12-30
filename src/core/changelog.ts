export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.34';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.34',
    date: '2026-12-30',
    title: 'Tautan Drive Pribadi & Tampilan Responsif Laptop',
    changes: [
      'Menambahkan kolom Link Folder Google Drive Pribadi di Data Diri dan pintasannya di menu Backup agar mudah memindahkan data antar-perangkat secara lokal tanpa server.',
      'Menambahkan dukungan tampilan responsif yang lebih lega saat aplikasi dibuka di layar laptop/desktop.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
