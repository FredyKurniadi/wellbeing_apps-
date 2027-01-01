---
name: modular-wellbeing-architect
description: >-
  Use this skill when designing, scaffolding, implementing, or auditing modules
  and shared core components in wellbeing_apps/ to ensure mobile-first UX,
  clean modular boundaries, zero duplication, and validated requirements.
---

# Modular Wellbeing Architect Skill

Gunakan prosedur ini setiap kali merancang, menambah, atau mengaudit modul di `wellbeing_apps/`.

## Langkah Wajib Awal Sesi
1. Baca [TODO.md](../../../TODO.md) untuk mengetahui fase aktif saat ini.
2. Baca [DESIGN.md](../../../DESIGN.md) untuk bagian modul yang sedang dikerjakan.
3. Periksa [QUESTIONS.md](../../../QUESTIONS.md) apakah masih ada pertanyaan krusial berstatus belum dijawab untuk modul tersebut. Jika ada keputusan teknis/produk yang memblokir implementasi, **jangan menebak** — minta validasi pengguna terlebih dahulu.

## Daftar Periksa Desain & Implementasi Modul

### 1. Pemisahan *Shared Core* vs *Feature Module*
- **Cek sebelum membuat utilitas/komponen baru:** Apakah komponen/fungsi ini bisa dipakai modul lain (mis. *date range filter*, *category picker/manager*, *currency/number formatter*, *empty state*, *confirmation dialog*, *local storage repository*)?
  - Jika **YA** → letakkan di `core/` atau `shared/` dan buat generik (terparameterisasi).
  - Jika **SPESIFIK MODUL** → letakkan di dalam folder `modules/<nama_modul>/`.
- Pastikan tidak ada *cross-module tight coupling* (modul A tidak boleh mengimpor internal state modul B secara langsung; gunakan kontrak/event atau *shared service* jika memang perlu integrasi).

### 2. Standar UX Mobile-First
- Navigasi utama nyaman dijangkau satu tangan (*bottom bar* / *fab* / *tab*).
- Input data harian (seperti mencatat *lesson learnt* atau transaksi cepat) harus minim ketukan (*quick-add flow*).
- Tanggal default otomatis terisi hari ini (tidak memaksa pengguna mengetik tanggal manual untuk entri hari berjalan).
- Pesan error & validasi jelas dan informatif (contoh: saat gagal menghapus kategori yang masih terpakai).

### 3. Validasi Rancangan & Lingkup
- Pastikan setiap fitur yang akan di-coding di `DESIGN.md` sudah berstatus `[ACCEPTED]`.
- Fitur bertanda `[PENDING]` tidak boleh langsung diimplementasikan tanpa persetujuan pengguna, kecuali pengguna secara eksplisit menyetujuinya.
- Fitur bertanda *Future Enhancement* (seperti kalkulasi inflasi/PV/DCF) dicatat di backlog `TODO.md`, bukan di-coding prematur.

### 4. Verifikasi Kualitas & Sinkronisasi Panduan Sebelum Menandai Selesai
- Jalankan unit test untuk *business logic* dan validasi (mis. aturan hapus kategori, kalkulasi saldo/hutang, filter tanggal).
- Jalankan *linter* / *type-check* / *build* sesuai tech stack yang dipilih tanpa error.
- **Cek Panduan & Dokumentasi:** Pastikan panduan penggunaan kontekstual di [src/core/GuideModal.tsx](../../../src/core/GuideModal.tsx) (serta panduan in-app modul terkait jika ada) dan [DESIGN.md](../../../DESIGN.md) sudah diperbarui mengikuti perubahan fitur/alur terbaru.
- **Cek Migrasi Skema & Versi:** Jika ada perubahan struktur data penyimpanan, pastikan `CURRENT_BACKUP_SCHEMA_VERSION` & `BACKUP_MIGRATIONS` di [src/shared/storage/storageAdapter.ts](../../../src/shared/storage/storageAdapter.ts) menangani migrasi berantai dari `v1` hingga `v_{n-1}` + unit test-nya lulus, serta `APP_CHANGELOG` di [src/core/changelog.ts](../../../src/core/changelog.ts) diperbarui.
- **Otomatisasi Tag Buku & Sumber Bacaan Rohani:**
  1. Setiap kali menambahkan bacaan atau buku baru ke modul `books`, AI **wajib otomatis meng-generate `tags`** yang relevan agar mudah dicari lewat kategori, judul, maupun tag.
  2. Jika pengguna memberikan bacaan rohani/renungan/traktat serupa di masa depan **tanpa menyebutkan gereja/sumbernya**, AI **wajib mengingatkan pengguna** untuk menyatakan sumbernya dan **otomatis menambahkannya ke `TODO.md`** untuk dijawab.
  3. **Buku Non-Penginjilan = Online-Only:** Buku di luar kategori `Penginjilan & Iman` (`bkat_penginjilan`) yang tidak terintegrasi ke modul lain **wajib online-only** (tidak disimpan di `localStorage` atau bundle `src/`).
- **Aturan Kebersihan, Bahasa Sederhana, & Privasi Info Update (`src/core/changelog.ts`, `public/releases.json`, & Inbox Update):** Seluruh info update yang tampil ke pengguna (baik di Riwayat Versi maupun Inbox & Notifikasi Update) **hanya** boleh berisi perubahan fitur atau perbaikan bug yang penting dan mudah dipahami oleh pengguna awam; **dilarang** membocorkan atau menulis hal teknis yang tidak perlu diketahui pengguna (nama file internal, variabel env, koleksi database, provider/hosting seperti Vercel/Firebase/Firestore/YouTube Playlist, arsitektur keamanan, atau detail kesalahan internal AI).
- **Aturan Keamanan `window.open` & Timer Periodik (Cegah Infinite Tab Loop):** `window.open(url, '_blank', 'noopener,noreferrer')` di browser modern **selalu mengembalikan `null`** meskipun tab berhasil terbuka. **Dilarang keras** menjadikan nilai `null` dari `window.open` sebagai pemicu *retry* pada event pengguna (`pointerdown`, `visibilitychange`, `setInterval`) atau sebagai syarat menunda pencatatan *timestamp*. Setiap aksi periodik lintas-tab wajib mengklaim *slot*/*timestamp* di `localStorage` secara sinkron **sebelum** proses asinkron atau pembukaan tab, dan wajib diuji unit test untuk skenario panggilan berulang.
- Perbarui `TODO.md` (`[ ]` → `[x]`) hanya setelah verifikasi lulus.
