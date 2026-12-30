export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.28';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.28',
    date: '2026-12-30',
    title: 'Penyempurnaan Privasi & Balasan In-App',
    changes: [
      'Menyederhanakan balasan saran/request Admin menjadi khusus Balasan In-App agar lebih privat dan rapi.',
      'Menyempurnakan perlindungan privasi pada penerbitan QR akses 1 jam serta contoh teks formulir.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
