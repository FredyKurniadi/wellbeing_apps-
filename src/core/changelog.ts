export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.38';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.38',
    date: '2026-12-30',
    title: 'Sinkronisasi 2 Arah Google Drive Lebih Andal',
    changes: [
      'Menambahkan sinkronisasi otomatis berkala setiap 30 detik, mencegah konflik palsu setelah menarik data dari Drive, serta menampilkan pengingat 1-ketuk jika sesi Drive perlu diperbarui atau ada perbedaan data antar-perangkat.',
      'Menambahkan tombol Kirim Perangkat Ini ke Drive dan Ambil Drive ke Perangkat Ini di menu Backup.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
