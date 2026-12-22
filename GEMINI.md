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

## 3. Penggunaan Skills Proyek
- Sebelum merancang modul baru, membuat struktur *shared core*, atau mengaudit kesiapan kode modul, aktifkan skill `.agents/skills/modular-wellbeing-architect/SKILL.md`.
