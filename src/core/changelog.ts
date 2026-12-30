export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.30';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.30',
    date: '2026-12-30',
    title: 'Rilis Wellbeing Hub v1.10.30',
    changes: [
      'Menyederhanakan Inbox & Notifikasi Update agar hanya menampilkan riwayat rilis mulai versi terbaru.',
      'Dukungan QR akses 1 jam, kotak saran dengan balasan in-app, serta tombol dukungan Trakteer sudah aktif.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
