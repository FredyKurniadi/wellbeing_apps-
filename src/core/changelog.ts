export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.27';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.27',
    date: '2026-12-30',
    title: 'Request 2 Tipe & Akses QR 1 Jam (Injil vs Al-Quran)',
    changes: [
      'Menambahkan 2 tipe request akses: Request Buku Terkunci dan Request Akses Generate QR/Kode Perbandingan Injil & Al-Quran (dengan email diri sendiri + email referral opsional).',
      'Akun pemegang akses Generate QR dapat membagikan QR atau kode yang berlaku 1 jam dan otomatis diperbarui acak setiap jam; akses pembaca otomatis terkunci kembali saat waktu habis.',
      'Menambahkan verifikasi referral otomatis serta tombol Accept/Reject di panel Admin.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
