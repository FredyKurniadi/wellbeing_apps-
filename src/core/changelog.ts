export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.35';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.35',
    date: '2026-12-30',
    title: 'Sinkronisasi Otomatis Google Drive Pribadi (SSO)',
    changes: [
      'Menambahkan fitur Sinkronisasi Otomatis ke Google Drive pribadi melalui login Google (SSO) di menu Backup agar data saat ini maupun data lampau langsung sama di HP dan laptop tanpa disimpan di server kami.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
