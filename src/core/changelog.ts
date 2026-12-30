export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  changes: string[];
}

export const APP_VERSION = '1.10.24';

export const APP_CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.10.24',
    date: '2026-12-30',
    title: 'Render Markdown Rapi di Argumen & Bukti + Penomoran List Bertingkat',
    changes: [
      'Mengganti tampilan teks mentah di tab Argumen & Bukti (BibleScreen) dengan komponen SimpleMarkdown agar tidak ada tanda ** atau * yang tampil mentah.',
      'Memperbaiki SimpleMarkdown agar nomor urutan (<ol start="...">) tidak kembali ke 1 saat diselingi bullet •, serta mendukung sub-bullet berindentasi.'
    ]
  },
  {
    version: '1.10.23',
    date: '2026-12-30',
    title: 'Pengujian Tulisan Post-Event, Pergeseran Makna Mesias, & Tautan ke 1. Bukti Injil',
    changes: [
      'Menambahkan bagian 7 pada topik Kanonisasi mengenai masalah penulisan post-event (vaticinium ex eventu), kontras antar-Injil, pergeseran radikal konsep Mesias di Lukas/Injil lain, alasan Yesus melarang pengumuman diri-Nya sebagai Mesias sebelum waktu-Nya, serta tombol pindah langsung ke bagian 1. Bukti Injil.'
    ]
  },
  {
    version: '1.10.22',
    date: '2026-12-30',
    title: 'Nubuatan Jarak Jauh, Gaya Bahasa Kuno, & Focusing Illusion di Bagian 4',
    changes: [
      'Menambahkan pembahasan kesulitan menguji nubuatan berjarak ratusan tahun, gaya bahasa sastra Timur Dekat Kuno (multi-tafsir & double fulfillment), peringatan bias psikologis Focusing Illusion (Kahneman & Schkade, 1998), serta contoh nubuatan yang sering diperdebatkan (Yesaya 7:14, Mazmur 22:16, Yesaya 53, Daniel 9) di bagian akhir topik 4. Kanonisasi & buku terkait.'
    ]
  },
  {
    version: '1.10.21',
    date: '2026-12-30',
    title: 'Bagian ke-4 Argumen & Bukti: Kanonisasi, Batasan Pembuktian, & Nilai Keyakinan',
    changes: [
      'Menambahkan sub-tab ke-4 "4. Kanonisasi" di tab Argumen & Bukti (Baca Alkitab) dan sebagai buku di Perpustakaan Buku + books-feed.json.',
      'Membahas keterbatasan ruang lingkup bukti (hanya Injil tentang Yesus di Perjanjian Baru), kebangkitan (1 Kor. 15:14, 17), konteks asli ayat menguji (1 Tes. 5:21; 1 Yoh. 4:1), perikop Tomas (Yoh. 20:24–29), analogi kepercayaan sehari-hari, serta nilai kebenaran dua klaim.'
    ]
  },
  {
    version: '1.10.20',
    date: '2026-12-30',
    title: 'Server Feed Bacaan Umum (/books-feed.json) Tanpa Update Versi Aplikasi',
    changes: [
      'Menambahkan public/books-feed.json serta fetchRemoteBooksFeed() dan mergeRemoteBooksIntoState() di Perpustakaan Buku.',
      'Penambahan atau pembaruan bacaan umum di server feed kini otomatis tersinkron ke perangkat pengguna saat online dan tersimpan untuk offline tanpa perlu menaikkan versi aplikasi.'
    ]
  },
  {
    version: '1.10.19',
    date: '2026-12-30',
    title: 'Analogi Sederhana & Kutipan Kenneth O. Stanley di From Start to Target',
    changes: [
      'Menambahkan analogi sederhana (Ahli Matematika, Ahli Ekonomi, & Setengah-Setengah) mengenai urutan belajar, konteks global tim, konteks khas individu, serta masalah konteks di riset/proyek.',
      'Menambahkan kutipan dari Kenneth Owen Stanley (Why Greatness Cannot Be Planned, 2015) beserta riwayat karier & kredibilitasnya (UCF, Geometric Intelligence / Uber AI Labs, OpenAI, Maven, Lila Sciences).'
    ]
  },
  {
    version: '1.10.18',
    date: '2026-12-30',
    title: 'Perbaikan Render Bullet Unicode (•) & Jarak Antar Poin di Semua Bacaan',
    changes: [
      'Mengupgrade SimpleMarkdown agar baris berawalan bullet Unicode (•, ●, ◦, ▪) otomatis dirender sebagai daftar poin terpisah (<ul><li>) dengan jarak antar poin yang lega di seluruh buku dan modul belajar.'
    ]
  },
  {
    version: '1.10.17',
    date: '2026-12-30',
    title: 'Buku Baru: From Start to Target (Model Eksplorasi, Konteks, & Efisiensi Jalur)',
    changes: [
      'Menambahkan buku bawaan "From Start to Target: Model Umum Eksplorasi, Konteks, & Efisiensi Jalur" di Perpustakaan Buku (kategori Umum & Refleksi), lengkap dengan penjelasan sifat non-formal, orisinalitas, penerapan lintas bidang (Prompting, Penelitian, RL, Debugging, Pengambilan Keputusan), dan referensi literatur pembanding.'
    ]
  },
  {
    version: '1.10.16',
    date: '2026-12-30',
    title: 'Kontras Gereja di Awal Bacaan & Regenerate Modul Belajar 2 Versi',
    changes: [
      'Memindahkan bagian Kontras Ajaran & Perbandingan Gereja Direktori Bandung ke halaman awal buku Bukti Injil, Perbandingan Al-Quran & Injil, Aliran Doktrin, serta bagian atas tab Argumen & Bukti agar langsung terbaca.',
      'Menambahkan fitur "Buat Ulang (2 Versi)" di modul Belajar: hasil generate ulang via Gemini tidak langsung menimpa versi lama sehingga pengguna dapat membandingkan Versi Baru vs Versi Lama dan memilih 1 versi saja untuk disimpan.'
    ]
  },
  {
    version: '1.10.15',
    date: '2026-12-30',
    title: 'Perjelas Kontras & Hal yang Tidak Diajarkan Gereja Direktori di Buku Perpustakaan',
    changes: [
      'Memperjelas di halaman akhir buku Bukti Injil dan Perbandingan Al-Quran & Injil (serta tab Argumen & Bukti) bagian mana yang bertentangan atau tidak diajarkan oleh 5 gereja spesifik di direktori Bandung (GRII, GKI Maulana Yusuf, GII Hok Im Tong, HKBP Bandung, GBI Sukawarna).'
    ]
  },
  {
    version: '1.10.14',
    date: '2026-12-30',
    title: 'Perbandingan Spesifik dengan Gereja di Direktori Aplikasi',
    changes: [
      'Menambahkan perbandingan eksplisit antara tulisan di aplikasi dengan 5 gereja spesifik di direktori Bandung (GRII Bandung, GKI Maulana Yusuf, GII Hok Im Tong, HKBP Bandung, GBI Sukawarna) beserta alamat, website, dan Instagram-nya agar pembaca tahu aplikasi ini tidak mewakili/berasal dari gereja tertentu di daftar.'
    ]
  },
  {
    version: '1.10.13',
    date: '2026-12-30',
    title: 'Kategori Kolaborasi / Request Aplikasi dengan Verifikasi Medsos Publik',
    changes: [
      'Menambahkan opsi "Kolaborasi / Request Buat Aplikasi atau Website" di Kotak Saran.',
      'Mewajibkan pengisian username LinkedIn atau Instagram yang bersifat publik (tidak private) agar Admin dapat memverifikasi keaslian ajakan/request.'
    ]
  },
  {
    version: '1.10.12',
    date: '2026-12-30',
    title: 'Notifikasi Pengingat Jadwal & Todo (Web / PWA)',
    changes: [
      'Menambahkan layanan notifikasi lokal bersama di src/shared/notifications/localNotificationService.ts (deduplikasi per hari & jendela pengingat 0–30 menit sebelum jadwal).',
      'Menambahkan pengaturan Notifikasi Jadwal & Todo (Aktifkan/Matikan, waktu pengingat, & pengingat Todo harian) di modul Jadwal & Todo serta penjadwal otomatis di AppShell.'
    ]
  },
  {
    version: '1.10.11',
    date: '2026-12-30',
    title: 'Form Konfirmasi Donasi Opsional & Katalog Publik Judul Buku Terkunci',
    changes: [
      'Menambahkan form opsional konfirmasi donasi (email & catatan) di modal Video & Donasi agar Admin tahu siapa yang berdonasi dan dapat memberi akses buku terkunci.',
      'Menambahkan koleksi katalog publik metadata-only (locked_books_catalog) sehingga pengguna yang belum memiliki akses tetap dapat melihat daftar judul buku terkunci tanpa bisa membuka isinya.'
    ]
  },
  {
    version: '1.10.10',
    date: '2026-12-30',
    title: 'Zoom Gambar Fullscreen & Hak Akses Buku Terkunci Per Bab + Masa Berlaku',
    changes: [
      'Menambahkan mode Fullscreen + Zoom (+ / - / Reset / double-tap) dan tombol Tutup pada gambar materi di SimpleMarkdown.',
      'Menambahkan pengaturan hak akses per bab/modul dengan pilihan Pilih Semua, akses selamanya, atau tanggal kedaluwarsa berbeda per bab di panel Admin.',
      'Menyaring daftar buku terkunci di Perpustakaan Buku sesuai hak akses & masa berlaku email pengguna.'
    ]
  },
  {
    version: '1.10.9',
    date: '2026-12-30',
    title: 'Perbaikan Scrollbar Rumus LaTeX & Math di Dalam Teks Tebal',
    changes: [
      'Menghilangkan mini-scrollbar vertikal/horizontal pada rumus LaTeX inline di SimpleMarkdown.',
      'Mendukung render rumus LaTeX di dalam teks tebal (**...**) dan miring (*...*), misalnya **Domain ($D_f$)**.'
    ]
  },
  {
    version: '1.10.8',
    date: '2026-12-30',
    title: 'Buku Terkunci Online-Only & Dukungan Penuh Markdown Matematika',
    changes: [
      'Menambahkan layanan buku terkunci online-only via Firebase Firestore (tidak pernah tertanam di bundle aplikasi dan tidak disimpan ke localStorage).',
      'Mengupgrade SimpleMarkdown untuk merender <details>/<summary>, anchor <a id>, tautan lompat (#id), rumus LaTeX bertingkat, dan gambar ilustrasi.',
      'Menambahkan tombol Upload Folder Modul Terkunci khusus Admin di Perpustakaan Buku.'
    ]
  },
  {
    version: '1.10.7',
    date: '2026-12-30',
    title: 'Perbaikan Parser JSON, Markdown/LaTeX, & Layout Modul Belajar',
    changes: [
      'Memperbaiki ekstraksi JSON modul agar tidak terpotong oleh blok kode (```python) di dalam isi_markdown dan menjaga perintah LaTeX (\\frac, \\theta, \\beta) tetap utuh.',
      'Memperbaiki render SimpleMarkdown agar literal \\n menjadi baris baru, mendukung *italic* dan $$...$$ inline, serta mencegah teks/rumus memanjang keluar layar HP.',
      'Menampilkan pesan error & toast secara jelas di halaman Reader jika generate materi sesi berikutnya via Gemini gagal.'
    ]
  },
  {
    version: '1.10.6',
    date: '2026-12-30',
    title: 'Video Tutorial Install PWA Langsung dari Vercel',
    changes: [
      'Menambahkan file video tutorial install-pwa-android.mp4 ke public/tutorials/ dan mengaktifkannya di tutorials.json agar diputar langsung lewat HTML5 <video> di Vercel tanpa YouTube.'
    ]
  },
  {
    version: '1.10.5',
    date: '2026-12-30',
    title: 'Hapus Embed YouTube & Beralih ke Video Vercel',
    changes: [
      'Menghapus seluruh tautan dan embed YouTube dari daftar video tutorial.',
      'Mengganti pemutar video ke HTML5 <video> langsung (file .mp4 di-host di Vercel) tanpa judul YouTube, nama channel, ikon Shorts, atau menu salin link.'
    ]
  },
  {
    version: '1.10.4',
    date: '2026-12-30',
    title: 'Tombol Salin Link Ajak Bergabung',
    changes: [
      'Menambahkan tombol "Salin Link Ajak Bergabung" di Pengaturan Aplikasi (Beranda) dan modal Video & Donasi untuk membagikan tautan resmi aplikasi dengan cepat.',
      'Mendukung salin 1-klik ke clipboard serta tombol Share bawaan HP (jika didukung browser/perangkat) tanpa mengekspos tautan video unlisted.'
    ]
  },
  {
    version: '1.10.3',
    date: '2026-12-30',
    title: 'Pemutar Video Tutorial In-App (Embed Unlisted, Online-Only)',
    changes: [
      'Menambahkan pemutar video embed langsung di dalam modal Video Tutorial & Donasi (SupportAndTutorialsModal.tsx) untuk video Cara Install PWA di HP Android tanpa menampilkan link eksternal YouTube ke pengguna (tetap membutuhkan koneksi internet saat diputar).'
    ]
  },
  {
    version: '1.10.2',
    date: '2026-12-29',
    title: 'Retensi Waktu Pakai 3 Hari Terakhir',
    changes: [
      'Membatasi penyimpanan data dan perhitungan estimasi jadwal waktu pakai aplikasi (usageTrackerService.ts) hanya pada 3 hari terakhir agar penyimpanan lokal di perangkat pengguna tetap ringan.'
    ]
  },
  {
    version: '1.10.1',
    date: '2026-12-29',
    title: 'Pembersihan Modal Video & Donasi + Video Tutorial Install PWA',
    changes: [
      'Membersihkan teks panduan lama pada modal Video Tutorial & Donasi (SupportAndTutorialsModal.tsx) sehingga tampil ringkas berisi daftar Video Tutorial (YouTube) dan tombol Donasi Trakteer.',
      'Memperbarui metadata public/tutorials.json untuk video singkat 36 detik Cara Install PWA di HP Android.'
    ]
  },
  {
    version: '1.10.0',
    date: '2026-12-29',
    title: 'Request Akun lewat Saran, Balasan Admin (In-App & Email), & Hapus Histori Balasan',
    changes: [
      'Kotak Saran (AccountFeedbackModal.tsx + authAndFeedbackService.ts): Menambahkan kategori "Request Daftar Akun (Akses Buku)" dengan kolom Email agar pengguna bisa meminta akses buku terkunci.',
      'Admin dapat mendaftarkan email pemohon dalam 1 klik, membalas langsung di aplikasi, membalas manual ke email via tombol mailto:, serta menghapus pesan/saran.',
      'Pengguna dapat mengecek balasan Admin berdasarkan email yang dikirim dan menghapus histori balasan Admin tersebut kapan saja.'
    ]
  },
  {
    version: '1.9.1',
    date: '2026-12-29',
    title: 'Tombol & Link Buka/Update Vercel di Modal Versi',
    changes: [
      'Menambahkan tautan & tombol "Buka & Update Sekarang" (https://wellbeing-apps.vercel.app/) di dalam modal Versi Aplikasi (ChangelogModal.tsx) untuk memicu pembaruan Service Worker dan membuka versi web terbaru secara langsung.'
    ]
  },
  {
    version: '1.9.0',
    date: '2026-12-29',
    title: 'Kotak Saran Tanpa Login, Whitelist Pengguna Admin, & Buku Terkunci',
    changes: [
      'Kotak Saran & Akun (AccountFeedbackModal.tsx + authAndFeedbackService.ts): Menghapus mode demo. Siapa pun kini dapat mengirim saran ke Admin tanpa login dan tanpa email (nama bersifat opsional / Anonim).',
      'Login Google OAuth hanya menyimpan sesi untuk Admin dan email yang didaftarkan Admin; email lain yang mencoba login ditolak dan tidak disimpan.',
      'Admin memiliki panel Kelola Pengguna (tambah/hapus email whitelist) yang membuka akses buku terkunci (isLocked) di Perpustakaan Buku, beserta migrasi backup v15 → v16.'
    ]
  },
  {
    version: '1.8.0',
    date: '2026-12-29',
    title: 'Akun Admin/Pengguna (OAuth), Kotak Saran ke Admin, & Link Google Maps Info Gereja',
    changes: [
      'Menambahkan fitur Akun & Kotak Saran ke Admin (AccountFeedbackModal.tsx + authAndFeedbackService.ts) dengan dukungan Google OAuth via Firebase Auth serta mode demo lokal. Admin dikenali melalui environment variable Vercel tanpa mengekspos email pribadi di GitHub.',
      'Baca Alkitab (Tab Info Gereja): Menambahkan tautan Google Maps pada setiap alamat gereja serta merapikan bar sub-tab agar Info Gereja & Argumen langsung terlihat di layar HP.'
    ]
  },
  {
    version: '1.7.2',
    date: '2026-12-29',
    title: 'Direktori Info Gereja Bandung (GRII, GKI, GII, HKBP, GBI) & Filter Kota',
    changes: [
      'Baca Alkitab (Tab Info Gereja): Mengisi daftar gereja bawaan untuk kota Bandung (GRII Bandung, GKI Maulana Yusuf, GII Hok Im Tong Dago & Gardujati, HKBP Bandung Riau Martadinata, dan GBI Sukawarna) lengkap dengan alamat, website resmi, akun Instagram, dan jadwal ibadah, serta filter berdasarkan kota.'
    ]
  },
  {
    version: '1.7.1',
    date: '2026-12-29',
    title: 'Penyederhanaan Info Update Otomatis di Modal Video & Donasi',
    changes: [
      'Menyederhanakan bagian Cara Install di HP pada modal Video Tutorial & Donasi (cukup menampilkan panduan install PWA dan keterangan bahwa update dilakukan otomatis).'
    ]
  },
  {
    version: '1.7.0',
    date: '2026-12-29',
    title: 'Inbox Notifikasi Update, Portal Video Tutorial per Versi, & Donasi Sukarela',
    changes: [
      'Menambahkan Inbox & Notifikasi Update (InboxModal.tsx + inboxService.ts) di header & Beranda yang otomatis mendeteksi pembaruan versi serta mengambil feed rilis dari Vercel (/releases.json) atau Firebase (VITE_RELEASES_FEED_URL).',
      'Menambahkan modal Video Tutorial per Versi & Donasi Sukarela (SupportAndTutorialsModal.tsx) yang menampilkan daftar video YouTube per versi (/tutorials.json), panduan install PWA di HP, dan tombol donasi publik (VITE_DONATION_URL).',
      'Menambahkan migrasi skema backup v13 → v14 serta proteksi .gitignore untuk .env dan file video lokal.'
    ]
  },
  {
    version: '1.6.22',
    date: '2026-12-29',
    title: 'Bacaan Aliran Doktrin Gereja dalam Alkitab (Esensial vs. Non-Esensial)',
    changes: [
      'Baca Alkitab (Tab Argumen & Bukti → 3. Aliran Doktrin) & Perpustakaan Buku: Menambahkan bacaan "Aliran Doktrin Gereja dalam Alkitab: Mana yang Boleh Berbeda & Mana yang Harus Sama?" disertai rujukan Alkitab (1 Kor. 1:10–13; Kis. 15; Ef. 4:4–6; 1 Kor. 15:3–4; Gal. 1:6–9; Rm. 14:1–13) dan pengakuan iman gereja mula-mula.'
    ]
  },
  {
    version: '1.6.21',
    date: '2026-12-29',
    title: 'Catatan Penginjil (Penabur, Kedaulatan Tuhan, & Klarifikasi Aliran Doktrin)',
    changes: [
      'Menambahkan kartu lipat (expand/collapse) "Catatan untuk Penginjil" pada seluruh bacaan penginjilan (Bagaimanakan Nasibku?, Apa Itu Waktu?, & Siapa Bilang Saya Orang Berdosa?) berisi ayat penginjil sebagai penabur (Mat. 13:1–23; 1 Kor. 3:6–7), doa & keteguhan saat ditolak (Luk. 10:16; Ef. 6:19–20), larangan bermegah diri (Ef. 2:8–9; Yoh. 6:44), serta klarifikasi netral perbedaan aliran Reformed vs. Arminian mengenai pilihan, usaha manusia, dan kedaulatan Tuhan.'
    ]
  },
  {
    version: '1.6.20',
    date: '2026-12-29',
    title: 'UX Ramah Audiens: Ringkasan Inti (TL;DR), Bagian Lipat, & Pemberitahuan Konten Opt-In',
    changes: [
      'Baca Alkitab (Tab Argumen & Bukti) & Perpustakaan Buku: Menambahkan pemberitahuan konten sensitif yang ramah dan non-konfrontatif (menegaskan hak penuh pembaca untuk setuju, tidak setuju, atau berhenti membaca kapan saja).',
      'Menambahkan Ringkasan Inti (4 poin cepat) di bagian atas dan mengubah rincian sejarah/manuskrip menjadi kartu lipat (collapsible) agar tidak melelahkan atau membebani pembaca di layar HP.'
    ]
  },
  {
    version: '1.6.19',
    date: '2026-12-29',
    title: 'Tab Info Gereja (Instagram & Jadwal Ibadah) di Baca Alkitab + Rancangan Update Vercel/Inbox',
    changes: [
      'Baca Alkitab: Menambahkan tab "Info Gereja" untuk mencatat akun Instagram (link otomatis dapat diklik), website, lokasi, dan multi-jadwal ibadah berbagai gereja.',
      'Menambahkan migrasi backup v12 → v13 (churches pada bible_study_v1) dan merapikan rancangan [PENDING] di DESIGN.md & TODO.md untuk distribusi Vercel, notifikasi & Inbox update, video tutorial per versi (YouTube playlist), Firebase, dan donasi sukarela.'
    ]
  },
  {
    version: '1.6.18',
    date: '2026-12-29',
    title: 'Klarifikasi Katalog GRII (Per 29 Des 2026) & Kontras Ajaran Beberapa Gereja',
    changes: [
      'Tab Argumen & Bukti (Baca Alkitab) & Perpustakaan Buku: Menambahkan keterangan eksplisit bahwa per tanggal 29 Desember 2026 (sepengetahuan pembuat aplikasi), GRII belum pernah menerbitkan buku yang membahas perbandingan Al-Quran seperti tulisan ini.',
      'Menambahkan bagian "Kontras Ajaran: Mengapa Beberapa Gereja Tidak Mengajarkan Hal yang Sama?" yang memperlihatkan kontras antara otoritas Alkitab vs. tradisi mutlak/otoriter, kebangkitan historis vs. simbolik, serta kesiapan menanggung salib vs. teologi kemakmuran.'
    ]
  },
  {
    version: '1.6.17',
    date: '2026-12-29',
    title: 'Penafian Kepenulisan AI, Ayat Menguji & Ketekunan Mencari Kebenaran, serta Refleksi Gembala di Bacaan Waktu',
    changes: [
      'Tab Argumen & Bukti (Baca Alkitab) & Perpustakaan Buku: Menambahkan penafian bahwa teks disusun dengan bantuan AI (bukan dibuat oleh GRII/gereja lain), serta bagian baru tentang perintah menguji segala sesuatu (1 Tes. 5:21; Kis. 17:11; 1 Yoh. 4:1), janji bagi pencari kebenaran yang tekun (Yer. 29:13; Mat. 7:7–8; Yoh. 7:17; 16:13), saran doa memohon Roh Kudus, dan keteguhan pemberitaan Injil walau menghadapi penganiayaan (2 Tim. 2:9; Mat. 24:14).',
      'Bacaan "APA ITU WAKTU?" (Jadwal & Todo serta Perpustakaan Buku): Menambahkan catatan tambahan pembuat aplikasi (ditandai terpisah dari buku sumber STEMI) mengenai teladan para gembala yang segera bergerak dan bersemangat memberitakan kelahiran Kristus (Lukas 2:15–17, 20).'
    ]
  },
  {
    version: '1.6.16',
    date: '2026-12-29',
    title: 'Peringatan Kredibilitas Sumber, Standar Bertanya, & Keterbatasan Manusia',
    changes: [
      'Menambahkan kotak peringatan "Standar Menilai Sumber Kredibel & Cara Bertanya yang Benar" pada tab Argumen & Bukti (Baca Alkitab) dan buku terkait di Perpustakaan Buku—menegaskan bahwa pendeta, ulama, dan sejarawan tetaplah manusia yang tidak sempurna, berpotensi memiliki bias/kepentingan pribadi atau politik, sehingga pembaca harus selalu memverifikasi sumber primer secara mandiri.'
    ]
  },
  {
    version: '1.6.15',
    date: '2026-12-29',
    title: 'Standar Ilmu Sejarah (Historiografi) pada Bacaan Perbandingan Injil vs. Al-Quran',
    changes: [
      'Menambahkan bagian pembuka "Standar Ilmu Sejarah untuk Menilai Kebenaran Masa Lampau (dan Mengapa Logis)" — mencakup Proximity (kedekatan waktu & tempat), Sumber Primer vs. Sekunder, Multiple Attestation, Criterion of Embarrassment, dan Konsistensi Arkeologi — pada bacaan Perbandingan Injil vs. Al-Quran di Baca Alkitab dan Perpustakaan Buku.'
    ]
  },
  {
    version: '1.6.14',
    date: '2026-12-29',
    title: 'Perbandingan Sejarah Terreferensi: Keempat Injil vs. Al-Quran',
    changes: [
      'Baca Alkitab (Tab Argumen & Bukti) & Perpustakaan Buku: Menambahkan bacaan "Perbandingan Sejarah: Keempat Injil (Matius, Markus, Lukas, Yohanes) vs. Al-Quran" mengenai penanggalan naskah (P52, P66, P75, P46 vs. Mushaf Utsmani & Manuskrip Birmingham), konteks saksi mata abad ke-1 vs. abad ke-7, serta catatan sejarawan abad ke-1–2 (Tacitus & Flavius Yosefus).'
    ]
  },
  {
    version: '1.6.13',
    date: '2026-12-29',
    title: 'Konten Terreferensi: Argumen & Bukti Sejarah Kebenaran Injil Keselamatan',
    changes: [
      'Baca Alkitab (Tab Argumen & Bukti) & Perpustakaan Buku: Mengisi bacaan lengkap "Argumen & Bukti Sejarah Kebenaran Injil Keselamatan" beserta sumber-sumber sejarah, manuskrip (P46, P75, 1QIsaᵃ), arkeologi (Sir William Ramsay & Politarchs Tesalonika), serta sumber klasik (1 Korintus 15, Lukas 1:1–4, Flavius Yosefus Antiquities 20.9.1, 1 Klemens 5).'
    ]
  },
  {
    version: '1.6.12',
    date: '2026-12-29',
    title: 'Bacaan Tracker Dosa, Penafian Sumber GRII & Standar Alkitab, Tab Argumen & Bukti, & Tag Buku',
    changes: [
      'Tracker Kesalahan / Dosa: Menambahkan tab pertama "Bacaan Dosa" berisi "Siapa Bilang Saya Orang Berdosa?" (Khotbah Pdt. Dr. Stephen Tong / STEMI), sekaligus menyimpannya ke Perpustakaan Buku.',
      'Menambahkan komponen pengantar bacaan rohani (ChristianReadingDisclaimer) pada bacaan GRII/STEMI: ajakan berdoa meminta pimpinan Roh Kudus, link website grii.org & stemi.id yang dapat diklik, catatan netralitas gereja & standar kebenaran ALKITAB, serta tombol menuju tab Argumen & Bukti Alkitab.',
      'Baca Alkitab: Menambahkan tab "Argumen & Bukti" setelah tab Panduan (berstatus Belum Selesai / Draft dengan pengingat sumber kredibel).',
      'Perpustakaan Buku: Menambahkan sistem Tag otomatis & filter pencarian berdasarkan kategori, judul, tag, atau isi, serta migrasi backup v11 → v12.'
    ]
  },
  {
    version: '1.6.11',
    date: '2026-12-29',
    title: 'Buku "Apa Itu Waktu?" (STEMI) di Jadwal/Todo & Refleksi Renungan -> Lesson Learnt + Share',
    changes: [
      'Menambahkan buku/traktat "APA ITU WAKTU?" (STEMI — Stephen Tong Evangelistic Ministries International) sebagai tab pertama di modul Jadwal & Todo (tepat sebelum tab Jadwal) serta di Perpustakaan Buku.',
      'Menambahkan kolom Yang Didapat & Komitmen di Tab Renungan (Baca Alkitab) yang otomatis masuk ke modul Lesson Learnt (kategori Renungan) saat disimpan, serta tombol Share Renungan berisi ajakan singkat & link sumber.'
    ]
  },
  {
    version: '1.6.10',
    date: '2026-12-29',
    title: 'Perbaikan Parser JSON Belajar, Output Prompt Studio, & Modul Perpustakaan Buku',
    changes: [
      'Belajar: Memperbaiki parser JSON modul (menangani newline/LaTeX backslash/koma berlebih dari keluaran AI) agar modul sesi berhasil di-import.',
      'Prompt Studio: Menyimpan output akhir ke Riwayat sehingga dapat dibaca penuh, disalin, dihapus outputnya, maupun dihapus item riwayatnya.',
      'Aplikasi Baru — Perpustakaan Buku: Menyimpan buku-buku per kategori (tambah/hapus kategori & buku baru), menampilkan judul lalu isi per halaman saat diklik, beserta buku bawaan "BAGAIMANAKAN NASIBKU?" (10 halaman penginjilan).',
      'Menambahkan migrasi skema backup v10 → v11.'
    ]
  },
  {
    version: '1.6.9',
    date: '2026-12-29',
    title: 'Alkitab Per Perikop, Air ±100ml Langsung, Konteks Multi-Hari & Belajar Gemini Auto-Fill',
    changes: [
      'Baca Alkitab: Menambahkan dropdown Pilih Perikop di Tab Baca Pasal sehingga prompt & Tanya Gemini Langsung berfokus per perikop.',
      'Makanan & Minuman: Mengganti input air minum menjadi tombol − / + 100ml langsung pada akumulasi (otomatis memotong histori asupan jika dikurangi), menampilkan seluruh 14 nutrisi langsung di ringkasan harian, menyertakan riwayat olahraga 4 hari terakhir & asupan kemarin ke AI, serta notifikasi saran AI persisten dengan tombol tutup X.',
      'Olahraga & Tata Letak: Menambahkan pilihan ketersediaan alat (Tanpa Alat / Dumbbell / Gym Lengkap) di form AI Olahraga dan merapikan dropdown/daftar tombol agar membungkus ke baris berikutnya (wrap) di layar HP.',
      'Belajar: Mengintegrasikan Gemini 1-klik yang otomatis mengisi form pertanyaan Tahap 2 (jawaban pengguna tetap manual) serta mengimpor hasil modul Tahap 2.'
    ]
  },
  {
    version: '1.6.8',
    date: '2026-12-29',
    title: 'Fix Model Gemini 3.5 Flash-Lite, Modul Notes Biasa, & Pelacak Waktu 12 Jam',
    changes: [
      'Memperbarui model Gemini ke gemini-3.5-flash-lite (mengatasi error model gemini-2.5-flash untuk pengguna baru) serta menyederhanakan panduan Create Project langsung di AI Studio.',
      'Menambahkan aplikasi baru Notes Biasa (catatan bebas dengan metadata Last Update, waktu dibuat, kategori, tag, sumber, & jumlah kata).',
      'Menambahkan Pelacak Waktu Buka Aplikasi & Estimasi Jadwal di Beranda dengan 2 mode (Flip: Garis Jam Buka–Tutup 12 Jam Pagi/Malam & Akumulasi Lama Penggunaan per aplikasi maupun keseluruhan).',
      'Menambahkan migrasi skema backup v9 → v10.'
    ]
  },
  {
    version: '1.6.7',
    date: '2026-12-29',
    title: 'Tombol Gemini Terkunci (Klik untuk Aktifkan) & Pemilihan Model Deterministik',
    changes: [
      'Menjadikan pemilihan model Gemini (gemini-2.5-flash vs gemini-2.5-flash-lite + auto-fallback saat rate limit 429) sepenuhnya deterministik tanpa dropdown manual.',
      'Menampilkan tombol Gemini dengan status Terkunci (ikon gembok + keterangan "Klik untuk aktifkan") bila API Key belum diisi, yang membuka form aktivasi & panduan (i) langsung dari modul mana pun.'
    ]
  },
  {
    version: '1.6.6',
    date: '2026-12-29',
    title: 'API Key Gemini Pribadi (Opsional) + Aturan Session Terisolasi & Dual-Session Prompt Studio',
    changes: [
      'Menambahkan input API Key Gemini Pribadi (Opsional) dan panduan cara mendapatkannya di aistudio.google.com pada modul Data Diri.',
      'Membangun geminiClient terisolasi (non-personalisasi) dengan aturan session per modul: session baru setiap kali untuk Alkitab, Makanan, & Olahraga, serta 2 session terpisah (Session A Generator & Session B Reviewer → kirim perbaikan kembali ke Session A) di Prompt Studio.',
      'Tanpa API Key, seluruh aplikasi tetap berjalan 100% normal menggunakan alur Salin Prompt & Paste Manual.',
      'Menambahkan migrasi skema backup v8 → v9.'
    ]
  },
  {
    version: '1.6.5',
    date: '2026-12-29',
    title: 'Split View Baca Alkitab SABDA & Tafsir Konteks Asli AI (< / >)',
    changes: [
      'Menambahkan tombol Salin Prompt Tafsir AI dan Paste Hasil AI di Tab Baca Pasal (Alkitab) dengan prompt yang membahas konteks asli, perikop sebelum & sesudah, paralel PL/PB, dan studi kata bahasa asli (Ibrani/Aram/Yunani).',
      'Menambahkan tata letak dinamis: tampil penuh jika hanya SABDA atau hanya AI, dan terbagi kiri-kanan (split view) jika keduanya aktif, lengkap dengan tombol < dan > untuk menutup/membuka masing-masing panel.'
    ]
  },
  {
    version: '1.6.4',
    date: '2026-12-29',
    title: 'Rutinitas Beranda Lipat, 14 Nutrisi + Estimasi AI Makanan, Stepper Air 100ml & Filter Alat Olahraga',
    changes: [
      'Menjadikan kartu Rutinitas Hari Ini di Beranda dapat dibuka/tutup (default diperkecil) agar daftar aplikasi langsung terjangkau tanpa scroll panjang.',
      'Menyimpan & menampilkan 14 kandungan nutrisi lengkap dari Open Food Facts API (lemak jenuh, kalium, kalsium, zat besi, vit C, kolesterol, dll.), menambahkan form Estimasi Nutrisi via AI (opsional) untuk makanan tidak bermerek, mengganti tombol air minum menjadi stepper kelipatan 100ml + tombol Catat Air, serta menambahkan penjelasan tujuan di Tab AI & Rumus.',
      'Menambahkan penjelasan tujuan di Tab AI Olahraga, pratinjau checklist gerakan sebelum meng-import paket AI ke Timer Sesi, serta filter Semua / Tanpa Alat / Pakai Alat di Panduan Otot.'
    ]
  },
  {
    version: '1.6.3',
    date: '2026-12-29',
    title: 'Open Food Facts API (Tanpa Akun), Checklist Makanan, Dampak Kurang/Lebih & Jeda Olahraga',
    changes: [
      'Menambahkan pencarian Open Food Facts API (scan barcode, kode barcode, & nama produk) gratis tanpa akun/API key di bagian atas modul Makanan & Minuman, lengkap dengan checklist multi-pilih & jam makan.',
      'Memperluas Katalog Lokal Tanpa Merk (Sate Ayam, Soto, Gado-gado, Bakso, Nasi Goreng, Pecel Lele, Bubur Ayam, Es Teh Manis) di bawah pencarian API + form Input Manual.',
      'Menambahkan tracker selisih target & sisa kuota batas aman, dampak kekurangan nutrisi, rekomendasi makan (ditambah vs dihindari), saran olahraga dari status nutrisi, serta auto-log saat menekan "Sudah" pada saran.',
      'Menghubungkan jam & kalori makan terakhir ke modul Olahraga untuk menghitung jeda waktu aman sebelum latihan, mengubah input AI menjadi form terstruktur, dan menandai Todo Makan sebagai Coming Soon.'
    ]
  },
  {
    version: '1.6.2',
    date: '2026-12-28',
    title: 'Todo Pagi & Malam Terpusat di Beranda + Bersihkan Parser Alkitab SABDA',
    changes: [
      'Menambahkan kartu Rutinitas & Pengisian Aplikasi Hari Ini (Todo Pagi, Baca Alkitab Harian, & Todo Malam) tepat di atas Daftar Aplikasi pada Beranda dengan tombol pintasan langsung ke Renungan, Lesson Learnt, Tracker Kesalahan, & Baca Alkitab.',
      'Menambahkan tombol Atur Jam terpusat di Beranda yang otomatis menyinkronkan jadwal ke Todo & Jadwal, Tracker Kesalahan, dan Baca Alkitab (centang di Beranda otomatis menandai jadwal di Planner selesai).',
      'Membersihkan sisa HTML/navigasi/tautan .php dan script di akhir ayat pada pembaca Alkitab SABDA.',
      'Menambahkan migrasi skema backup v7 → v8.'
    ]
  },
  {
    version: '1.6.1',
    date: '2026-12-28',
    title: 'Hold-to-Note Ayat, Target/Hutang/Point Baca Alkitab, & Badge Notifikasi Hub',
    changes: [
      'Menambahkan alert internet offline, tombol manual Simpan Renungan (teks Alkitab & renungan tidak disimpan otomatis), serta Edit pada daftar catatan Alkitab.',
      'Menambahkan tekan-lama (hold) pada ayat untuk membuat catatan cepat otomatis, serta checklist per ayat, per perikop, & per pasal yang langsung terhitung di Progres.',
      'Menambahkan Target Baca Harian (Pasal/Perikop), Jadwal Harian, Hutang Baca, & Point (+ info (i)) di modul Baca Alkitab.',
      'Menambahkan penanda jumlah notifikasi di pojok kanan atas kartu aplikasi di Beranda tanpa bertabrakan dengan label BETA/RECOMMENDED.'
    ]
  },
  {
    version: '1.6.0',
    date: '2026-12-28',
    title: 'Baca Alkitab & Renungan Harian Langsung dari SABDA (+ Checkbox Ayat)',
    changes: [
      'Menambahkan Tab Baca Pasal di modul Baca Alkitab yang memuat teks pasal langsung dari Alkitab SABDA (via CapacitorHttp di APK Android) lengkap dengan checkbox di setiap ayat.',
      'Menambahkan Tab Renungan yang memuat e-Santapan Harian SABDA per tanggal dengan checkbox per paragraf serta kolom Refleksi & Doa Pribadi.',
      'Menambahkan migrasi skema backup v6 → v7.'
    ]
  },
  {
    version: '1.5.4',
    date: '2026-12-28',
    title: 'Metadata Retrieval Cues & Notes di Lesson Learnt',
    changes: [
      'Memisahkan form Lesson Learnt menjadi Isi Utama, Metadata Terstruktur (Tempat, Emosi, Situasi/Pemicu, Langkah Perbaikan, Sumber & Nama Pengkritik) dengan ikon info (i) penjelasan Retrieval Cues, serta Notes teks bebas.',
      'Pencarian kata kunci kini juga menelusuri seluruh kolom metadata Retrieval Cues dan Notes.'
    ]
  },
  {
    version: '1.5.3',
    date: '2026-12-28',
    title: 'Nama Pemberi Kritik di Lesson Learnt',
    changes: [
      'Menambahkan kolom opsional "Dari Siapa? (Pemberi Kritik)" pada Lesson Learnt saat sumber berasal dari orang lain, tampil di daftar serta ikut tercari di pencarian kata kunci.'
    ]
  },
  {
    version: '1.5.2',
    date: '2026-12-28',
    title: 'Doa Pengakuan Dosa, Jadwal Renungan Pagi/Malam, & Rasio Keuangan',
    changes: [
      'Menambahkan catatan tujuan evaluasi diri di bagian bawah Tracker Kesalahan dan Lesson Learnt.',
      'Menambahkan generator Doa Pengakuan Dosa & Ucapan Syukur (struktur Doa Bapa Kami) serta sinkronisasi jadwal Doa & Renungan Pagi/Malam ke Jadwal & Todo dengan pilihan sumber renungan.',
      'Menampilkan Selisih Pemasukan–Pengeluaran, Persentase Pengeluaran terhadap Pemasukan, dan indikator Perpuluhan (Coming Soon) di Dashboard Keuangan.'
    ]
  },
  {
    version: '1.5.1',
    date: '2026-12-28',
    title: 'Prinsip Manajemen Waktu & Todo yang Bisa Diurutkan',
    changes: [
      'Menambahkan 10 Prinsip Manajemen Waktu & Todo berbahasa Indonesia di bawah bagian Todo (warna abu-abu miring adaptif light/dark mode).',
      'Menambahkan pengatur prioritas urutan (▲/▼) dan toggle sembunyikan per prinsip agar hanya kriteria penting yang tampil.',
      'Menambahkan migrasi skema backup v5 → v6.'
    ]
  },
  {
    version: '1.5.0',
    date: '2026-12-28',
    title: 'Tracker Kesalahan/Dosa, Sumber Lesson Learnt, & Label BETA/RECOMMENDED',
    changes: [
      'Menambahkan aplikasi baru Tracker Kesalahan/Dosa harian dengan counter +1/-1, pilihan custom, rekap pengulangan, & pengingat evaluasi malam (custom jam + sinkron ke Jadwal).',
      'Memperbarui kategori default Lesson Learnt (Relasi Teman, Keluarga, Tempat Kerja, Dosa) serta menambahkan Sumber (Kesadaran Sendiri, Kritik dari Orang Lain, + sumber baru) dan filternya.',
      'Menambahkan badge BETA pada Smart Band, Makanan & Minuman, dan Olahraga, serta badge RECOMMENDED pada aplikasi Belajar.',
      'Menambahkan migrasi skema backup berantai v4 → v5.'
    ]
  },
  {
    version: '1.4.2',
    date: '2026-12-22',
    title: 'Fix Back Button & Diskusi Opsi Keuangan via WhatsApp',
    changes: [
      'Memperbaiki bug tombol Back yang kadang masuk ke aplikasi lain dengan menjaga history stack tetap datar.',
      'Menambahkan kolom Nama di Data Diri untuk identitas penulis opsi & diskusi.',
      'Menambahkan Diskusi Terstruktur (Setuju/Pertanyaan/Alternatif/Catatan) serta Salin & Import Opsi aman untuk WhatsApp (Base64 + merge otomatis) pada modul Keuangan.'
    ]
  },
  {
    version: '1.4.1',
    date: '2026-12-22',
    title: 'Prompt Studio: Edit Template, Multi-Komponen AI, & Review Lintas-AI',
    changes: [
      'Menambahkan tombol Edit pada Template Utuh untuk mengubah kombinasi Skill, Rule, Framework, & komponen lainnya.',
      'Memperbarui Generator Komponen AI agar bisa memilih banyak jenis dan menghasilkan lebih dari 1 komponen sekaligus.',
      'Menambahkan Tab Review AI untuk menilai/mengkritik jawaban AI pertama menggunakan AI lain yang berbeda dan mengekstrak Prompt Baru siap salin.'
    ]
  },
  {
    version: '1.4.0',
    date: '2026-12-22',
    title: 'Modul Baru Prompt Studio & Pemisahan Halaman Modul Belajar',
    changes: [
      'Menambahkan modul Prompt Studio untuk merakit prompt terstruktur (Framework, Skills, Rules, Pipelines, Format Output, Contoh Baik/Buruk) dengan multi-pilih & kategori kasus.',
      'Menyertakan preset bawaan (Laporan & Sitasi, Matematika LaTeX, Ibadah/CG Teks Asli, Ask-First Klarifikasi Konteks), isian form dinamis, catatan file lampiran, serta Salin/Import preset antar pengguna.',
      'Menambahkan Form Terstruktur & Generator AI untuk membuat komponen prompt baru, serta migrasi skema backup v3 → v4.',
      'Memperbarui modul Belajar dengan halaman Reader sesi khusus, tombol Baca & Tandai Selesai, pemisahan sub-halaman Todo/Materi/Cari Modul, status Todo terjadwal, dan tombol Back bertingkat.'
    ]
  },
  {
    version: '1.3.0',
    date: '2026-12-22',
    title: 'Relasi Kategori-Modul-Todo Belajar & Fix Reader Markdown',
    changes: [
      'Menambahkan Edit pada Todo Belajar dan List Materi Menarik, serta tombol + Ke Todo di Materi Menarik.',
      'Menghubungkan Modul Belajar ke Kategori (mis. Nama Jurusan) dan ke judul spesifik di Todo/Materi Menarik (sinkron 2 arah + filter kategori di Tab Todo).',
      'Memperbaiki bug freeze/crash pada SimpleMarkdown saat menyimpan hasil Sesi 1 dengan baris tepi Markdown.',
      'Menambahkan rantai migrasi skema backup v1 → v2 → v3 agar backup lama tetap kompatibel.'
    ]
  },
  {
    version: '1.2.0',
    date: '2026-12-22',
    title: 'Tutorial Per Aplikasi, Preview Foto Tubuh, & Riwayat Update',
    changes: [
      'Menambahkan preview & tombol Simpan Foto Progres di Data Diri serta tampilan detail galeri foto tubuh bulanan.',
      'Menampilkan ringkasan isian pada Jadwal Wajib yang sudah selesai + tombol langsung Lihat & Edit Isian di Data Diri.',
      'Memperbaiki akurasi sorotan visual Tutorial (4 panel presisi) dan menghadirkan Tutorial khusus untuk tiap aplikasi lengkap dengan Catatan/Tips.',
      'Menambahkan halaman Cek Versi & Riwayat Update (beserta tombol salin catatan update untuk dibagikan ke teman).'
    ]
  },
  {
    version: '1.1.0',
    date: '2026-12-22',
    title: 'Packaging Android APK, Safe Area, Back Button, & Reset Data',
    changes: [
      'Membungkus aplikasi menjadi Android APK mandiri (100% offline tanpa server) via Capacitor.',
      'Memperbaiki batas atas (safe area) agar tombol atas tidak tertutup status bar dan mendukung tombol Back Android.',
      'Menambahkan tombol Reset Semua Data (dengan konfirmasi) serta Mode Coba Tutorial terisolasi.'
    ]
  },
  {
    version: '1.0.0',
    date: '2026-12-19',
    title: 'Rilis Awal Wellbeing Hub (9 Modul Terpadu)',
    changes: [
      'Data Diri Terpusat (Tanggal Lahir, Harian & Bulanan, Jadwal Wajib Auto-Geser).',
      'Lesson Learnt, Keuangan & Arus Kas, Baca Alkitab 66 Kitab, Jadwal & Todo (Deteksi Bentrok), Belajar (Pomodoro + Prompt AI), Olahraga (Timer Sesi & Rest), Makanan & Minuman (Dampak & Skor Kepatuhan), dan Smart Band (Manual/CSV Opsional).'
    ]
  }
];

export function formatChangelogShareText(): string {
  const latest = APP_CHANGELOG[0];
  if (!latest) return `Wellbeing Hub v${APP_VERSION}`;
  return [
    `Update Wellbeing Hub v${latest.version} (${latest.date}) — ${latest.title}:`,
    ...latest.changes.map((c) => `- ${c}`)
  ].join('\n');
}
