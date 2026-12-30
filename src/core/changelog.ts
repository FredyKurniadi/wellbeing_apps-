export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.37';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.37',
    date: '2026-12-30',
    title: 'Perbaikan Sinkronisasi Otomatis Google Drive',
    changes: [
      'Memperbaiki sinkronisasi otomatis Google Drive agar perangkat baru langsung menarik data dari Drive tanpa konflik palsu, dan menyimpan sesi Drive secara aman di perangkat.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
