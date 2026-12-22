# Pertanyaan Klarifikasi & Validasi Rancangan

Silakan isi bagian yang bertanda **HURUF KAPITAL (`JAWABAN ANDA: ...`)** di bawah ini.
Setiap pertanyaan sudah disertai **PILIHAN / REKOMENDASI / CONTOH** agar Anda cukup memilih atau menyesuaikan dengan cepat.

---

## Bagian A: Keputusan Teknis Utama (Sebelum Coding Dimulai)

### 1. Teknologi Aplikasi HP (*Mobile Tech Stack*)
Karena aplikasi ini ditujukan untuk **HP**, teknologi mana yang ingin Anda gunakan?
- **PILIHAN A (REKOMENDASI — Cepat & Ringan di HP):** **PWA (*Progressive Web App*)** dengan **React + TypeScript + Vite + Tailwind CSS**. Bisa langsung di-install ke *Home Screen* HP (Android/iOS) seperti aplikasi native, berjalan offline, dan sangat cepat diiterasi satu per satu tanpa ribet *build* Android Studio/Xcode di awal. (Nantinya tetap bisa dibungkus ke APK Android lewat Capacitor jika mau).
- **PILIHAN B:** **Flutter (Dart)** — Aplikasi native Android/iOS murni. Cocok jika Anda memang sudah memasang Flutter SDK + Android Studio di laptop ini.
- **PILIHAN C:** **React Native (Expo)** — Aplikasi native Android/iOS dengan ekosistem JS/TS; bisa dites langsung di HP lewat aplikasi Expo Go.

`JAWABAN ANDA: [PILIHAN A / PILIHAN B / PILIHAN C — CONTOH: PILIHAN A (PWA React + TypeScript)]`
bebas, saya tidak paham

---

### 2. Jenis HP & Penyimpanan Data (*Storage & Backup*)
HP apa yang Anda pakai sehari-hari, dan bagaimana data sebaiknya disimpan?
- **TARGET HP:** `Android` / `iPhone (iOS)`
- **PENYIMPANAN DATA:**
  - **PILIHAN 1 (REKOMENDASI AWAL):** **100% Lokal di HP (*Offline-First*) + Tombol Export/Import JSON** (data aman di perangkat pribadi tanpa butuh server/login di fase awal; bisa di-backup manual kapan saja).
  - **PILIHAN 2:** **Cloud Sync** (mis. Supabase/Firebase sejak awal agar data tersinkronisasi antar perangkat, butuh koneksi internet & akun).

`JAWABAN TARGET HP: ANDROID`
`JAWABAN PENYIMPANAN: LEBIH BAIK LOKAL SAJA

---

## Bagian B: Validasi Usulan Tambahan di `DESIGN.md`

Mohon beri tanda **`TERIMA`** atau **`TOLAK`** (atau tulis catatan ubahan) pada usulan `[PENDING]` berikut di [DESIGN.md](./DESIGN.md):

### 1. Usulan Modul 1 (*Lesson Learnt Harian*)
- **Edit & Hapus Poin Lesson Learnt:** `JAWABAN: [TERIMA]`
- **Pencarian Kata Kunci (*Quick Search*):** `JAWABAN: [TERIMA]`
- **Pengelompokan Tampilan per Tanggal (*Grouping by Date*):** `JAWABAN: [TERIMA]`
- **Saat menduplikasi *lesson learnt* lama, tanggal hasil duplikasi menggunakan tanggal apa?**
  - Pilihan: `TANGGAL HARI INI (REKOMENDASI)` / `TANGGAL ASLI ITEM`
  - `JAWABAN: [TANGGAL HARI INI ]`

### 2. Klarifikasi Kecil Modul 1 (*Lesson Learnt*)
Di `readme.md` tertulis: *"saya juga bisa memindahkan suatu lesson learn itu ke lesson learn lain atau duplikasi"*.
Yang dimaksud **"memindahkan ke lesson learnt lain"** itu apakah:
- **PILIHAN 1 (REKOMENDASI):** Memindahkan poin *lesson learnt* dari **satu kategori ke kategori lain** (atau dari satu tanggal ke tanggal lain)?
- **PILIHAN 2:** Menggabungkan (*merge*) dua poin *lesson learnt* menjadi satu poin?

`JAWABAN ANDA: [PILIHAN 1, KATEGORI, BUKAN TANGGAL]`

---

### 3. Usulan Modul 2 (*Pengeluaran & Pemasukan*)
- **Mata Uang Default:** `JAWABAN: [IDR (RUPIAH)]`
- **Konversi 1-Klik Opsi Keputusan Menjadi Transaksi Nyata:** `JAWABAN: [TOLAK], keputusan itu tidak paket, tapi bisa dipilih apa saja sub keputusan yang diambil pada kenyataannya`
- **Pencatatan Cicilan (*Partial Payment*) & Status Lunas pada Hutang-Piutang:** `JAWABAN: [TERIMA], tapi bunga defaultnya 0. pastikan semua perhitungan rumusnya telah divalidasi dan perhitungannya sudah benar.`
- **Ringkasan Neraca Sederhana (*Net Worth Snapshot* + % Alokasi):** `JAWABAN: [TOLAK], ini sebenarnya saya juga tidak bisa langsung menjawab, nanti anda perlu tulis penjelasan teknis neracanya. karena saya lupa pelajaran tersebut. ini boleh di skip dahulu agar progres pengerjaan aplikasi bisa dimulai dahulu tanpa menunggu saya beres belajar`

---

## Bagian C: Urutan Pengerjaan & Referensi Tambahan

1. **Apakah Anda setuju urutan implementasi dimulai dari `Shared Core` → `Modul 1 (Lesson Learnt)` → baru setelah selesai lanjut ke `Modul 2 (Keuangan)`?**
   `JAWABAN: [YA SETUJU / UBAH URUTAN MENJADI: ...]`

2. **Pengingat Transfer Knowledge:** Saya sudah menemukan dan mempelajari rules & skills di `C:\Users\fredy\Downloads\machine_learning` (`GEMINI.md` dan `.agents/skills/`). Apakah ada **proyek/folder lain** (mis. proyek web/mobile/UI yang pernah Anda buat) yang ingin saya pelajari polanya?
   `JAWABAN: [TIDAK ADA, CUKUP DARI SANA / ADA, PATH-NYA: ...]`
