---
description: Aturan kerja wajib untuk proyek aplikasi mobile Wellbeing Modular di folder wellbeing_apps/
---

# Aturan Proyek `wellbeing_apps/`

Aturan ini berlaku khusus untuk seluruh pekerjaan di dalam `wellbeing_apps/` dan melengkapi aturan global pengguna di `~/.gemini/config/rules/01_model_routing_dan_quota_fallback.md`.

## 1. Prinsip Arsitektur & Pengembangan
- **Target Platform (Mobile-First):** Aplikasi ditujukan untuk **HP (mobile)**, bukan desktop/laptop. Seluruh desain UI/UX, navigasi (mis. *bottom navigation* / *drawer*, *one-handed reachability*, *touch target* minimal 44–48px), dan performa harus mengutamakan layar ponsel.
- **Modularitas (*Core + Feature Modules*):**
  - Aplikasi berbentuk *super-app* modular yang akan terus bertambah fiturnya seiring waktu.
  - Kode yang bersifat umum dan berulang (komponen UI dasar, tema, *date/time helpers*, *storage/database adapter*, *state management*, sistem kategori generik, *error handling*, navigasi) **wajib** ditempatkan di `shared/` atau `core/`, bukan diduplikasi di setiap modul.
  - Setiap modul fitur (mis. `lesson_learnt`, `finance`, dst.) harus terisolasi rapi dalam folder modulnya sendiri, berkomunikasi lewat kontrak/interface yang jelas, dan dapat didaftarkan ke *app shell* secara plug-and-play.
- **Pengembangan Bertahap (Satu per Satu):**
  - Jangan membangun banyak modul sekaligus dalam satu waktu. Kerjakan dan verifikasi satu fase/modul hingga tuntas sebelum melangkah ke modul berikutnya.
  - Jangan merancang detail modul yang belum akan dikerjakan secara berlebihan; fokus pada fondasi dan modul aktif saat ini.
- **Standar Kode Profesional:**
  - *Clean code*, fungsi kecil & terfokus, *early return*, tanpa duplikasi logika.
  - Setiap fitur inti (*business logic*, validasi, kalkulasi) wajib memiliki unit test yang terverifikasi.

## 2. Alur Kerja Rancangan, Validasi, & TODO
- **Baca [TODO.md](./TODO.md) dan [DESIGN.md](./DESIGN.md) di awal setiap sesi** sebelum memulai pekerjaan baru.
- **Status Validasi Rancangan:** Setiap usulan rancangan baru di `DESIGN.md` harus diberi label status yang jelas:
  - `[ACCEPTED]` — Disetujui pengguna untuk diimplementasikan.
  - `[PENDING]` — Usulan tambahan dari agen yang belum divalidasi pengguna.
  - `[REJECTED]` — Ditolak pengguna (tetap dicatat singkat agar tidak diusulkan ulang).
- **Klarifikasi ke Pengguna:** Jika ada kebutuhan yang ambigu atau keputusan arsitektur penting sebelum implementasi, tuliskan di [QUESTIONS.md](./QUESTIONS.md) dengan bagian yang harus diisi pengguna menggunakan **HURUF KAPITAL** dan *placeholder* contoh/rekomendasi/pilihan.
- Perbarui status `[ ]` → `[x]` di `TODO.md` setiap kali tugas selesai dan teruji.
- **Wajib Sinkronisasi Panduan & Dokumentasi:** Setiap kali ada penambahan modul baru atau perubahan alur/fitur pada aplikasi, agen **wajib langsung memperbarui** panduan pengguna di dalam aplikasi ([src/core/GuideModal.tsx](./src/core/GuideModal.tsx) dan panduan in-app modul terkait) serta dokumentasi di [DESIGN.md](./DESIGN.md) dan [TODO.md](./TODO.md) sebelum menyatakan tugas selesai. Seluruh **rumus/perhitungan** di modul mana pun wajib dijelaskan secara transparan di panduan in-app.
- **Wajib Kompatibilitas & Migrasi Data Berantai (`v1 → v_{n-1} → v_n`):** Setiap kali ada perubahan struktur data penyimpanan (*storage* / *schema*) di modul mana pun, agen **wajib**:
  1. Menaikkan `CURRENT_BACKUP_SCHEMA_VERSION` di [src/shared/storage/storageAdapter.ts](./src/shared/storage/storageAdapter.ts) dan menambahkan *step migrator* pada `BACKUP_MIGRATIONS` sehingga data backup dari versi `v_1` hingga `v_{n-1}` tetap kompatibel saat di-import ke `v_n`.
  2. Menambahkan/memperbarui unit test migrasi di [src/shared/storage/storageAdapter.test.ts](./src/shared/storage/storageAdapter.test.ts) (yang otomatis dijalankan di pipeline CI GitHub Actions).
  3. Memperbarui `APP_VERSION` dan `APP_CHANGELOG` di [src/core/changelog.ts](./src/core/changelog.ts) serta `version` di [package.json](./package.json).
- **Aturan Buku Non-Penginjilan = Online-Only:** Buku umum di luar kategori `Penginjilan & Iman` (`bkat_penginjilan`) yang tidak terintegrasi ke modul lain **wajib bersifat online-only** (disajikan lewat feed server/cloud ke memori RAM, **tidak** ditanam di bundle `src/` dan **tidak** disimpan ke `localStorage`), agar memori perangkat pengguna tidak membengkak.
- **Aturan Kebersihan, Bahasa Sederhana, & Privasi Info Update (`src/core/changelog.ts`, `public/releases.json`, & Inbox Update):** Seluruh informasi rilis/update yang tampil ke pengguna (**Riwayat Versi** maupun **Inbox & Notifikasi Update**) **hanya** boleh berisi ringkasan fitur baru atau perbaikan bug yang benar-benar penting dan mudah dipahami oleh pengguna awam—**dilarang** mencantumkan istilah teknis/infrastruktur yang tidak dipahami atau tidak perlu diketahui pengguna (seperti nama file kode, env var, koleksi database, provider/hosting seperti Vercel/Firebase/Firestore/YouTube Playlist, arsitektur keamanan, atau jejak kesalahan internal AI).

## 3. Penggunaan Skills Proyek
- Sebelum merancang modul baru, membuat struktur *shared core*, atau mengaudit kesiapan kode modul, aktifkan skill `.agents/skills/modular-wellbeing-architect/SKILL.md`.
