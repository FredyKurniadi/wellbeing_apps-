# TODO List Proyek `wellbeing_apps/`

Daftar tugas terstruktur untuk pengembangan bertahap **satu per satu**.
Selalu baca file ini dan [DESIGN.md](./DESIGN.md) di awal sesi sebelum memulai pekerjaan baru.

---

## Fase 0: Validasi Rancangan & Keputusan Arsitektur (Aktif Sekarang)
- [x] Membaca dan merapikan rancangan awal dari [readme.md](./readme.md) ke [DESIGN.md](./DESIGN.md).
- [x] Membuat aturan proyek ([GEMINI.md](./GEMINI.md)) dan skill proyek ([modular-wellbeing-architect](./.agents/skills/modular-wellbeing-architect/SKILL.md)).
- [x] Menyusun pertanyaan klarifikasi di [QUESTIONS.md](./QUESTIONS.md).
- [x] **Menunggu Pengguna:** Mengisi jawaban di [QUESTIONS.md](./QUESTIONS.md) (tech stack HP, storage, dan validasi poin `[PENDING]`).
- [x] Memperbarui status `[PENDING]` → `[ACCEPTED]` / `[REJECTED]` di [DESIGN.md](./DESIGN.md) berdasarkan jawaban pengguna.

---

## Fase 1: Setup Proyek & Fondasi *Shared Core*
- [x] Inisialisasi proyek sesuai *tech stack* HP yang dipilih.
- [x] Membangun *App Shell* mobile-first & *Module Registry* (halaman Hub daftar modul + navigasi).
- [x] Membangun `shared/date`: helper tanggal hari ini otomatis & filter rentang waktu (`1D`, `1W`, `1M`).
- [x] Membangun `shared/categories`: *Generic Category Manager* (tambah *on-the-fly*, edit, hapus dengan proteksi jika kategori masih terisi).
- [x] Membangun `shared/storage`: abstraksi penyimpanan lokal + fitur export/import backup (jika offline-first).
- [x] Membangun `shared/ui`: komponen mobile dasar (Quick-Add sheet, filter chips, dialog konfirmasi, empty state).
- [x] Menulis & menjalankan unit test untuk *Shared Core* (`date`, `categories`, `storage`).

---

## Fase 2: Modul 1 — Lesson Learnt Harian
- [x] Mendaftarkan modul `lesson_learnt` ke *Module Registry*.
- [x] Implementasi model data & repository *Lesson Learnt* (menggunakan `shared/storage` & `shared/categories`).
- [x] Implementasi UI *Quick Add* poin *lesson learnt* (tanggal otomatis hari ini + pilih/buat kategori baru).
- [x] Implementasi filter `1 Hari Terakhir`, `1 Minggu Terakhir`, `1 Bulan Terakhir`.
- [x] Implementasi aksi pindah kategori/item, duplikasi, edit/hapus (sesuai validasi), dan proteksi hapus kategori berisi.
- [x] Menulis & menjalankan unit test penuh untuk Modul 1.

---

## Fase 3: Modul 2 — Pengeluaran & Pemasukan (Selesai & Terverifikasi)
- [x] Mendaftarkan modul `finance` ke *Module Registry*.
- [x] Implementasi model data transaksi terealisasi, opsi keputusan (*opportunity cost* log), dan hutang-piutang.
- [x] Implementasi UI & logika Transaksi Terealisasi + Opsi Keputusan & Argumen (klasifikasi arus kas Operasi/Investasi/Pendanaan).
- [x] Implementasi UI & logika Hutang-Piutang (tenggat & bunga opsional default kosong/0%, cicilan, rekap 2 sisi, sort berdasarkan nominal).
- [x] Implementasi Dashboard & Charts (Trend waktu, Arus Kas Manajemen, Alokasi Kategori) dengan filter global + Editor Kategori + rumus di `GuideModal.tsx`.
- [x] Menulis & menjalankan unit test penuh untuk kalkulasi & validasi Modul 2.

---

## Fase 4: Deploy PWA Publik & Halaman Donasi (Target Menjelang Tahun Baru)
- [x] Menambahkan bagian/halaman **Dukung / Sumbangan (Donasi)** dan **Video Tutorial per Versi** di *App Shell* (`SupportAndTutorialsModal.tsx`, link publik via `VITE_DONATION_URL` & `VITE_YOUTUBE_PLAYLIST_URL`).
- [x] **Sistem Update & Inbox Notifikasi (`v1.7.0`):** Membangun `inboxService.ts`, `InboxModal.tsx`, `public/releases.json`, dan `public/tutorials.json` (mendukung override feed Firebase via `VITE_RELEASES_FEED_URL` & `VITE_TUTORIALS_FEED_URL`).
- [x] **Konfigurasi Link Donasi Trakteer (`VITE_DONATION_URL`):** Terisi `https://trakteer.id/wellbeinghub` di Vercel Environment Variables (`https://vercel.com/fredykurniadi/wellbeing-apps`) dan terhubung dengan tombol *Dukung via Trakteer* serta form konfirmasi donasi opsional.
- [x] **Video Tutorial per Versi Aplikasi:** Video singkat Cara Install PWA di HP Android telah dibuat, diunggah sebagai unlisted YouTube, dan diputar langsung di dalam aplikasi (`SupportAndTutorialsModal.tsx`) tanpa menampilkan link YouTube keluar.
- [ ] Export backup JSON dari mode dev lokal (ikon hard drive di pojok kanan atas) jika sudah ada data yang ingin dipertahankan.
- [x] Deploy hasil build (`npm run build` → folder `dist/`) ke Vercel ber-HTTPS (`https://wellbeing-apps.vercel.app/`, auto-deploy dari `main`).
- [ ] Buka URL HTTPS sekali di Chrome HP Android → ketuk `⋮` → **Tambahkan ke layar utama / Install app** agar berjalan 100% offline tanpa laptop menyala.
- [ ] Import kembali file backup JSON ke aplikasi PWA yang sudah ter-install (karena `localStorage` terpisah per alamat/origin).

---

## Fase 3B: Modul — Baca Alkitab (Selesai & Terverifikasi)
- [x] Membangun katalog 66 kitab (`bibleCatalog.ts`) lengkap dengan penulis, tahun penulisan, konteks sejarah, posisi geografis, dan generator hyperlink ayat.
- [x] Membangun form Panduan Baca Alkitab deterministik (`bibleGuide.ts`).
- [x] Membangun `bibleService.ts` (CRUD form catatan, multiple links eksternal, terjemahan opsional, progres 66 kitab, streak, filter 1D/1W/1M, search).
- [x] Membangun UI mobile-first `BibleScreen.tsx` (Tab Catatan, Tab Progres 66 Kitab, Tab Panduan) & mendaftarkan modul ke `ModuleRegistry`.
- [x] Menulis & menjalankan unit test penuh untuk Modul Baca Alkitab.

---

## Fase 3C: Modul — Penjadwalan & Todo Tidak Terjadwalkan (Selesai & Terverifikasi)
- [x] Memperbarui `AppShell.tsx` menggunakan *collapsible left side drawer* (expand/minimize) menggantikan *bottom navigation bar*.
- [x] Membangun `plannerService.ts` (jadwal sekali/berulang dengan tanggal mulai–akhir, deteksi bentrok, deteksi lewat waktu/overdue, filter rentang tanggal custom, todo backlog + sub-checklist, cancel/hapus, promote/demote).
- [x] Membangun `PlannerScreen.tsx` (modul terpadu 2 tab: Jadwal & Todo, pemisahan aktif vs selesai/batal, validasi jadwal lewat waktu).
- [x] Mendaftarkan modul `planner` ke `ModuleRegistry` & menjalankan unit test penuh.

---

## Fase 3D: Modul — Belajar (Selesai & Terverifikasi)
- [x] Membangun `promptGenerator.ts` (Mode 1 T-Shaped Explorer & Mode 2 Pembuat Modul 25 Menit dengan struktur Pre-Prompt + JSON Form + Post-Prompt).
- [x] Membangun `studyService.ts` (Pomodoro session log, Todo Belajar + koneksi ke Planner Jadwal/Todo, List Materi Menarik, proteksi kategori).
- [x] Membangun UI mobile-first `StudyScreen.tsx` (Tab Pomodoro, Tab Todo & Materi, Tab Prompt AI dengan 1-klik Copy) & mendaftarkan ke `ModuleRegistry`.
- [x] Menulis & menjalankan unit test penuh untuk Modul Belajar.

---

## Backlog Modul Berikutnya (Belum Dirinci — Kerjakan Satu per Satu)
- [x] Modul: Laporan Olahraga (timer sesi & rest, paket deterministik/custom/AI JSON, pre-workout check-in, panduan otot & nutrisi deterministik, todo & log keluhan)
- [x] Modul: Data Diri Terpusat (`profile`) + Auto-geser jadwal wajib & resolusi bentrok di `planner`
- [x] Modul: Laporan Makanan / Minuman (`nutrition` — catat asupan, dampak & batas aman, skor kepatuhan saran, rekomendasi & prompt AI JSON, todo meal prep)
- [x] Modul: Laporan dari Smart Band (`smart_band` — input manual/CSV opsional, template CSV download di panduan, readiness score & sleep debt deterministik, graceful fallback)
- [x] Modul: Prompt Studio (`prompt_builder` — multi-pilih Framework/Skills/Rules/Pipelines/Format/Contoh ber-kategori, lampiran file, preset bawaan Laporan/LaTeX/Ibadah/Ask-First, share & import preset, generator komponen AI)
- [x] Modul: Tracker Kesalahan / Dosa Harian (`mistake_tracker` — counter +1/-1 harian, pilihan custom, rekap frekuensi pengulangan, & pengingat evaluasi malam custom)
- [x] Menulis konten **Argumen & Bukti Kebenaran Alkitab** di modul Baca Alkitab (tab *Argumen & Bukti*, terverifikasi dengan referensi sejarah, manuskrip, & arkeologi kredibel) & menyimpannya di Perpustakaan Buku.
- [ ] Pengingat Penulis: Setiap kali menambahkan bacaan rohani/traktat baru, selalu nyatakan sumber/gerejanya secara eksplisit.
- [ ] Penyederhanaan & pengembangan lanjutan **Prompt Studio** (masih terasa rumit, perlu diringkas/disempurnakan lebih lanjut)
- [ ] Pengembangan lanjutan aplikasi **Pemasukan & Pengeluaran**
- [x] **Akun Admin, Whitelist Pengguna Buku Terkunci, & Kotak Saran Anonim (`v1.9.0`):** Kotak saran terbuka tanpa login/email (nama opsional), Google OAuth real (tanpa demo) yang menolak/tidak menyimpan akun selain Admin & daftar email terdaftar, serta panel Admin kelola pengguna (`allowed_users`) untuk akses buku terkunci (`isLocked`).
- [x] **Konfigurasi Firebase Auth & Firestore + `VITE_ADMIN_EMAIL` di Vercel (`wellbeing-hub-app-f4204`):** Google Sign-In aktif, `wellbeing-apps.vercel.app` masuk *Authorised domains*, Firestore rules (`suggestions`, `allowed_users`) terpasang, dan seluruh `VITE_FIREBASE_*` + `VITE_ADMIN_EMAIL` tersimpan di Vercel Environment Variables.
- [x] **Buku Terkunci Online-Only & Parser Matematika (`v1.10.8`):** `lockedBooksService.ts`, upgrade `SimpleMarkdown` (`<details>`, `<a id>`, anchor jump, gambar), serta tombol Upload Folder Modul Admin di `BooksScreen.tsx` (tidak tertanam di bundle / `localStorage`).
- [x] **Finalisasi Keamanan Admin & Upload Modul Matematika:** `VITE_ADMIN_EMAIL_HASH` aktif di Vercel, Firestore Rules (`locked_books`, `locked_book_assets`) terpasang, serta fitur zoom gambar fullscreen & hak akses per bab/expired (`v1.10.10`) selesai.
- [x] **Modul Kumpulan Game — Game Dito (`games`):** Mesin permainan 52 kartu remi tanpa joker (2–7 pemain, 7 kartu awal, tebak kartu spesifik, cangkul, paket 4-sama otomatis, urutan periodik), lobby undangan pemain terdaftar, notifikasi HP & in-app, pesan undangan siap salin, dan leaderboard server.
- [ ] Modul: Evaluasi Pertemanan & Keluarga (insight awal sudah dicatat di `DESIGN.md`)
- [ ] *Future Enhancement (Keuangan)*: Perhitungan inflasi, *Present Value* (PV), dan *Discounted Cash Flow* (DCF).
- [ ] *Future Enhancement (Platform)*: Akun berbayar dengan integrasi AI otomatis serta sinkronisasi otomatis ke bank & smartwatch.

---

## Catatan Operasional: Lokasi Kredensial Lokal (Aman, Tidak di Repo)
- **Password Trakteer (`wellbeinghub`):** Tersimpan di **Google Password Manager** (Chrome).
- **Kode PIN / Recovery Trakteer (`wellbeinghub`):** Tersimpan secara lokal di **Windows Credential Manager** pada laptop pemilik:
  1. Tekan **Start** → ketik **`Credential Manager`** (Pengelola Kredensial) → buka.
  2. Pilih **Windows Credentials** → **Generic Credentials** → **`Trakteer_PIN_Or_Recovery_WellbeingHub`** (User: `wellbeinghub`).
  3. Klik **Show** di bagian Password (memerlukan **PIN / Password login Windows**).
