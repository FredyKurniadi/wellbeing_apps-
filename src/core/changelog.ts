export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.53';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.53',
    date: '2027-01-02',
    title: 'Ubah Username Pemain & Undang Admin di Game Dito',
    changes: [
      'Pemain maupun Admin kini dapat mengubah username mereka sendiri langsung di halaman Kumpulan Game, dan Admin juga dapat mengubah username pemain terdaftar.',
      'Admin kini otomatis muncul di daftar undangan pemain sehingga pemain lain dapat langsung mengajak Admin bermain.'
    ]
  },
  {
    version: '1.10.52',
    date: '2027-01-02',
    title: 'Form Request, Login Cepat, & Panel Admin Langsung di Kumpulan Game',
    changes: [
      'Saat membuka Kumpulan Game sebelum login, pemain langsung disambut tombol Login Google (bila sudah di-ACC) dan form isi Username & Email untuk mengajukan akses.',
      'Admin kini dapat langsung meninjau request pemain dan mengaktifkan akses Main Game langsung dari dalam modul Kumpulan Game.'
    ]
  },
  {
    version: '1.10.51',
    date: '2027-01-02',
    title: 'Tampilan Kartu yang Baru Dicangkul di Game Dito',
    changes: [
      'Menampilkan kotak khusus "Kartu yang Baru Anda Cangkul" bagi pemain yang baru mengambil kartu cangkul, selain sudah otomatis tersusun di daftar kartu.'
    ]
  },
  {
    version: '1.10.50',
    date: '2027-01-02',
    title: 'Hapus Lobby Game Dito oleh Pemain Mana Pun',
    changes: [
      'Menambahkan tombol Hapus Lobby di Game Dito yang dapat digunakan oleh pemain mana pun di dalam lobby.'
    ]
  },
  {
    version: '1.10.49',
    date: '2027-01-02',
    title: 'Privasi Username, Log 30 Detik, & Hentikan Game Dito',
    changes: [
      'Menampilkan nama akun sebagai username pemain dan menyembunyikan email pemain lain (hanya dapat dilihat oleh Admin).',
      'Menambahkan penanda kotak warna berbeda per pemain pada log langkah yang otomatis hilang setelah 30 detik, serta menghapus log saat game selesai.',
      'Menambahkan tombol Hentikan Game di tengah permainan bagi siapa saja (semua keluar dan tidak masuk Leaderboard) serta rekap paket 4-sama di akhir permainan.'
    ]
  },
  {
    version: '1.10.48',
    date: '2027-01-02',
    title: 'Aturan 1 Lobby Aktif & Mode Spectator di Game Dito',
    changes: [
      'Membatasi agar tidak dapat membuat lobby baru selama masih ada lobby atau permainan yang sedang berlangsung.',
      'Teman yang sudah diundang namun belum bergabung saat game dimulai otomatis masuk sebagai Spectator untuk melihat kartu seluruh pemain dan log permintaan.'
    ]
  },
  {
    version: '1.10.47',
    date: '2027-01-02',
    title: 'Perbaikan Login Google di Browser Terbatas',
    changes: [
      'Menambahkan mode redirect otomatis saat login Google apabila browser membatasi popup sehingga tidak muncul error saat masuk.'
    ]
  },
  {
    version: '1.10.46',
    date: '2027-01-02',
    title: 'Request & Izin Akses Main Game',
    changes: [
      'Menambahkan pilihan "Request Akses Main Game" pada form pengajuan akun agar teman dapat langsung meminta izin bermain Game Dito.',
      'Admin kini dapat langsung memberikan atau mencabut izin akses Main Game untuk setiap email pengguna.'
    ]
  },
  {
    version: '1.10.45',
    date: '2027-01-02',
    title: 'Perapihan Nama Jenis Kartu di Game Dito',
    changes: [
      'Menyeragamkan nama jenis kartu di Game Dito menjadi Diamond (♦), Club (♣), Heart (♥), dan Spade (♠) agar konsisten dan mudah dibaca.'
    ]
  },
  {
    version: '1.10.44',
    date: '2027-01-02',
    title: 'Modul Baru: Kumpulan Game (Game Dito)',
    changes: [
      'Menambahkan modul Kumpulan Game dengan permainan kartu remi Game Dito (2–7 pemain, aturan paket 4-sama, urutan giliran periodik, dan kartu privat per pemain).',
      'Menambahkan fitur undangan bermain ke teman terdaftar lengkap dengan notifikasi di HP & di dalam aplikasi, tampilan daftar pemain yang sudah Accept di Lobby, tombol salin pesan undangan, serta Leaderboard server.'
    ]
  },
  {
    version: '1.10.43',
    date: '2027-01-01',
    title: 'Update Versi Tanpa Menambah Tab Baru',
    changes: [
      'Pembaruan otomatis maupun tombol update manual kini langsung memuat ulang di tab yang sama sehingga tidak lagi menambah atau menduplikasi tab di browser HP maupun laptop.'
    ]
  },
  {
    version: '1.10.42',
    date: '2027-01-01',
    title: 'Perbaikan Bug Tab Terbuka Berulang Saat Cek Update',
    changes: [
      'Memperbaiki bug pengecekan pembaruan otomatis yang sebelumnya dapat membuka banyak tab aplikasi berulang kali secara terus-menerus.'
    ]
  },
  {
    version: '1.10.41',
    date: '2026-12-30',
    title: 'Perbaikan Tampilan Output & Alur Review Prompt Studio',
    changes: [
      'Hasil jawaban Session A dan kritik Session B di Prompt Studio kini langsung tampil rapi (format teks dan rumus matematika otomatis terformat) lengkap dengan tombol Salin Output.',
      'Setelah menilai di Session B, tombol untuk melanjutkan ke Session A kini selalu tersedia agar hasil kritik bisa langsung dipakai menyempurnakan jawaban.'
    ]
  },
  {
    version: '1.10.40',
    date: '2026-12-30',
    title: 'Perbaikan Baca Alkitab & Renungan Online di Browser',
    changes: [
      'Menambahkan jembatan server agar pembacaan pasal dan renungan harian di modul Baca Alkitab dapat dimuat langsung di browser laptop maupun HP tanpa kendala CORS.'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  const bullets = latest.changes.map((c) => `- ${c}`).join('\n');
  return `Wellbeing Hub v${latest.version} (${latest.date}) - ${latest.title}\n${bullets}`;
}
