export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.39';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.39',
    date: '2026-12-30',
    title: 'Percepatan Auto-Sync di HP (1,5 Detik & Flush Saat Keluar)',
    changes: [
      'Mempercepat sinkronisasi otomatis Google Drive di HP menjadi 1,5 detik setelah perubahan data dan langsung mengirim data saat berpindah aplikasi agar perubahan di HP tidak tertahan.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
