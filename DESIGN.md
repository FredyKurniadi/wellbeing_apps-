# Rancangan Aplikasi Wellbeing Modular (Mobile-First)

Dokumen ini merapikan dan melengkapi rancangan awal dari [readme.md](./readme.md).
Sesuai kesepakatan, pengembangan dilakukan **bertahap satu per satu**, dan rancangan detail baru difokuskan pada **fondasi bersama (*Shared Core*)** serta **2 modul pertama** (*Lesson Learnt* dan *Pengeluaran & Pemasukan*). Modul lainnya dicatat sebagai backlog ringkas dan akan dirinci saat gilirannya tiba.

## Keterangan Status Validasi
- `[ACCEPTED]` — Kebutuhan dari Anda di `readme.md` (sudah disetujui).
- `[PENDING]` — Usulan rancangan tambahan dari asisten; **menunggu validasi Anda** (terima / tolak / ubah).
- `[REJECTED]` — Usulan yang Anda tolak (dicatat agar tidak diusulkan kembali).

---

## 1. Visi Produk, Rencana Rilis, & Arsitektur Umum

### Visi & Konteks Rilis Publik
- `[ACCEPTED]` **Momentum Tahun Baru & Resolusi:** Aplikasi dirancang agar siap dipakai publik menjelang Tahun Baru untuk membantu pengguna menjalankan resolusi harian (belajar, baca Alkitab, jadwal & todo, keuangan, olahraga, dll.).
- `[ACCEPTED]` **Distribusi Terbuka (Public PWA):** Aplikasi akan di-*deploy* secara publik sehingga siapa pun bisa mengunduh/meng-*install* ke HP secara gratis dan berjalan *offline-first* (data lokal di perangkat masing-masing).
- `[ACCEPTED]` **Bagian Sumbangan / Donasi:** Menyediakan halaman/tombol dukungan sukarela (donasi) di dalam aplikasi.
- `[ACCEPTED]` **Visi Jangka Panjang (Ditunda / Fase Lanjutan):** Opsi akun berbayar dengan integrasi AI otomatis serta sinkronisasi otomatis ke bank/smartwatch dicatat untuk fase masa depan (tidak dikerjakan sekarang karena kompleksitas integrasi dan kebutuhan awal tetap fokus *offline-first* + deterministik).

### Arsitektur & *Shared Core* (Fondasi Modular)

Agar aplikasi mudah ditambah modul baru di masa depan tanpa menulis ulang kode yang sama:

- `[ACCEPTED]` **Navigasi *Hub-and-Spoke* (Homepage App Launcher + Isolated Module View):** Halaman awal berfungsi sebagai *App Launcher* (grid 2 kolom aplikasi + pengaturan global Light/Dark & Export/Import). Saat sebuah modul dibuka, tampilannya terisolasi penuh (hanya tombol `←` kembali ke Beranda, judul modul, dan `?` Panduan) serta mendukung tombol/gestur *Back* Android via `History API`.
- `[ACCEPTED]` **Arsitektur *Core + Feature Modules*:**
  - `core/` & `shared/`: berisi komponen dan logika yang dipakai lintas modul.
  - `modules/<nama_modul>/`: setiap fitur berdiri sendiri dan didaftarkan melalui *Module Registry* ke *App Shell* (beranda / daftar aplikasi).
- `[ACCEPTED]` **Tech Stack & Penyimpanan (Ditetapkan):** PWA (*Progressive Web App*) **React + TypeScript + Vite + Tailwind CSS** untuk target HP **Android** (100% lokal / *offline-first* + Export/Import JSON backup).
- `[ACCEPTED]` **Komponen *Shared Core* yang Disiapkan Sejak Awal:**
  1. **Module Registry & App Shell:** Halaman beranda (*Hub*) berisi kartu/ikon modul aktif agar Anda bisa berpindah antar-modul dengan mudah saat modul bertambah.
  2. **Generic Date & Time Helper:** Otomatis mengisi tanggal hari ini saat entri dibuat, plus komponen *filter* rentang waktu standar (`1 Hari Terakhir`, `1 Minggu Terakhir`, `1 Bulan Terakhir`).
  3. **Generic Category Manager:** Logika tambah kategori baru *on-the-fly*, edit/hapus kategori, serta proteksi wajib: kategori **tidak dapat dihapus** jika masih memiliki item/data di dalamnya (menampilkan pesan instruksi untuk memindahkan atau menghapus item terlebih dahulu). *(Dapat dipakai di Lesson Learnt, Keuangan, Makanan, Olahraga, dll.)*
  4. **Local-First Storage Adapter:** Abstraksi penyimpanan data di HP (mis. SQLite / IndexedDB / local DB sesuai *tech stack* terpilih) sehingga modul tidak bergantung langsung pada detail teknis database, serta memudahkan ekspor/backup atau sinkronisasi cloud di masa depan.
  5. **Shared Mobile UI Kit:** Komponen tombol *Quick Add* (FAB / *bottom sheet*), chip filter/sort, dialog konfirmasi, *empty state*, dan format angka/mata uang.

---

## 2. Modul 1: Lesson Learnt Harian

Modul untuk mencatat intisari pembelajaran harian secara ringkas dalam bentuk poin-poin terstruktur.

### Fitur Inti
- `[ACCEPTED]` **Tanggal Otomatis:** Saat menulis *lesson learnt*, pengguna tidak perlu mengetik tanggal; sistem otomatis mengisi tanggal hari berjalan saat entri dibuat.
- `[ACCEPTED]` **Format Poin-Poin & Tombol Add:** Setiap *lesson learnt* ditulis sebagai poin ringkas. Tersedia tombol **Add** untuk menambah poin *lesson learnt* baru secara terpisah.
- `[ACCEPTED]` **Filter Waktu Sederhana (3 Pilihan):**
  - `1 Hari Terakhir`
  - `1 Minggu Terakhir`
  - `1 Bulan Terakhir`
- `[ACCEPTED]` **Manajemen Kategori Dinamis:**
  - Saat menulis *lesson learnt*, pengguna memilih kategori yang ada, atau memilih opsi **"+ Kategori Baru"** lalu mengetikkan nama kategorinya langsung.
  - Kategori kosong dapat dihapus.
  - Jika pengguna mencoba menghapus kategori yang masih berisi *lesson learnt*, penghapusan **ditolak** dan muncul pesan: *"Kategori masih memiliki isi. Silakan pindahkan atau hapus lesson learnt di dalamnya terlebih dahulu."*
- `[ACCEPTED]` **Pindah & Duplikasi Item:** Suatu *lesson learnt* dapat **dipindahkan** ke kategori lain (bukan pindah tanggal) atau **diduplikasi**.

### Usulan Tambahan (Tervalidasi)
- `[ACCEPTED]` **Edit & Hapus Poin Lesson Learnt:** Kemampuan mengedit teks/kategori atau menghapus poin yang sudah tersimpan (dengan konfirmasi hapus).
- `[ACCEPTED]` **Pencarian Kata Kunci (*Quick Search*):** Kotak pencarian sederhana untuk mencari kata tertentu di seluruh poin *lesson learnt* tanpa bergantung pada filter tanggal.
- `[ACCEPTED]` **Penandaan Hari (*Grouping by Date*):** Di tampilan daftar (mis. saat filter 1 minggu / 1 bulan), poin-poin dikelompokkan rapi di bawah header tanggal masing-masing (mis. `Hari Ini - 17 Des 2026`, `Kemarin - 16 Des 2026`).
- `[ACCEPTED]` **Duplikasi ke Tanggal Hari Ini:** Saat menduplikasi *lesson learnt* lama, tanggal hasil duplikasi otomatis menggunakan **tanggal hari ini**.

---

## 3. Modul 2: Pengeluaran & Pemasukan (Neraca Keuangan)

Modul untuk mencatat arus kas, mengevaluasi opsi keputusan finansial (*opportunity cost* kasar), melacak hutang-piutang, serta melihat alokasi kekayaan sesuai landasan ilmu akuntansi & manajemen keuangan di [FINANCE_KNOWLEDGE_BASE.md](./docs/FINANCE_KNOWLEDGE_BASE.md).

### A. Transaksi Terealisasi & Opsi Keputusan (*Opportunity Cost*)
- `[ACCEPTED]` **Tindakan yang Telah Diambil (Realized Transactions):** Mencatat pemasukan dan pengeluaran aktual yang sudah terjadi (nominal, kategori, tanggal otomatis hari ini, catatan).
- `[ACCEPTED]` **Tindakan yang Mungkin Diambil (Options / Decision Log):**
  - Mencatat beberapa **opsi alternatif** tindakan finansial sebelum/saat mengambil keputusan.
  - Setiap opsi dapat dilengkapi **argumen/alasan** mengapa suatu transaksi dipilih atau tidak dipilih.
  - Digunakan untuk mengukur secara kasar ***opportunity cost*** (mis. membandingkan nilai/manfaat opsi yang dipilih vs opsi terbaik yang dilepas).
- `[REJECTED]` **Konversi 1-Klik Paket Opsi Menjadi Transaksi Nyata:** Ditolak karena keputusan bukan berupa paket utuh, melainkan terdiri dari sub-keputusan yang dapat dipilih secara individual saat dieksekusi.

### B. Pencatatan & Rekap Hutang-Piutang
- `[ACCEPTED]` **Dua Arah Pencatatan:**
  - **Piutang (Orang lain berhutang ke saya):** siapa orangnya, tanggal, nominal, catatan.
  - **Hutang (Saya berhutang ke orang lain):** siapa orangnya, tanggal, nominal, catatan.
- `[ACCEPTED]` **Tenggat & Bunga Opsional:**
  - Tersedia field **tenggat pembayaran** dan **bunga hutang** (serta catatan/aturan lain jika ada).
  - **Default:** tidak ada tenggat (`null`) dan tidak ada bunga (`0%`).
- `[ACCEPTED]` **Rekap 2 Sisi & Pengurutan:**
  - Tampilan rekap terpisah menjadi 2 tab/bagian: **"Saya Hutang ke Siapa"** dan **"Siapa Hutang ke Saya"**.
  - Menampilkan daftar nama orang beserta total nominal hutangnya, dan **dapat di-sort berdasarkan besar hutang** (terbesar ↔ terkecil).
- `[ACCEPTED]` **Pembayaran Sebagian (*Cicilan / Partial Payment*) & Status Lunas:** Kemampuan mencatat pelunasan penuh atau cicilan bertahap per transaksi hutang/piutang, sehingga rekap otomatis menampilkan sisa hutang aktual dan menandai status `Belum Lunas` / `Lunas` (bunga default `0%`, seluruh rumus wajib tervalidasi unit test).

### C. Alokasi Dana, Neraca, & Editor Kategori
- `[ACCEPTED]` **Perhitungan Alokasi Keuangan:** Menghitung seberapa besar alokasi uang pada berbagai pos (mis. investasi, makan, transportasi, hutang, pemasukan, dll.) mirip neraca keuangan pribadi.
- `[ACCEPTED]` **Kategori Awal (*Default Presets*) & Editor Kategori:**
  - Sistem menyediakan daftar kategori standar yang umum dipakai (dapat langsung dipakai atau diubah):
    - *Pemasukan:* Gaji/Pendapatan, Bonus, Hasil Investasi, Lainnya.
    - *Pengeluaran:* Makan & Minum, Transportasi, Kebutuhan Harian, Kesehatan/Olahraga, Hiburan, Lainnya.
    - *Alokasi Aset / Investasi:* Kas/Tunai, Tabungan/Rekening, Investasi (Saham/Reksadana/dll.).
    - *Kewajiban / Piutang:* Hutang, Piutang.
  - Pengguna dapat **menambah atau mengurangi kategori** lewat editor kategori (menggunakan *Generic Category Manager* dari *Shared Core*, termasuk proteksi hapus jika kategori masih memiliki transaksi).
- `[ACCEPTED]` **Mata Uang Default:** `IDR` (Rupiah).
- `[REJECTED]` **Ringkasan Neraca Sederhana (*Net Worth Snapshot*):** Ditunda/dilewati dulu agar tidak memblokir progres; butuh penjelasan teknis neraca sebelum diimplementasikan nanti.

### D. Rancangan Detail UI & Alur Kerja (Terimplementasi) `[ACCEPTED]`
- `[ACCEPTED]` **Struktur 4 Sub-Tab Mobile-First:**
  1. **Dashboard & Charts (Filter Global):** Ringkasan Net Cashflow, **Trend Perubahan dari Saat ke Saat**, **Klasifikasi Arus Kas Manajemen** (*Operasi*, *Investasi*, *Pendanaan*), serta **Alokasi per Kategori**. Filter rentang waktu (`1H`, `1M`, `1B`, `Rentang Tanggal`), arus kas, tipe, kategori, dan pencarian berlaku serentak pada Chart maupun List Transaksi.
  2. **Transaksi Terealisasi:** Catat pemasukan/pengeluaran dengan klasifikasi arus kas & kategori wajib.
  3. **Opsi & Opportunity Cost:** Memilih sub-keputusan individual + klasifikasi arus kas & kategori + argumen + **Keyakinan Berhasil (`%`, default `100%`)** + **Kemudahan Exit ke Cash (*Likuiditas*)**.
  4. **Hutang & Piutang:** Rekap 2 sisi + sort + cicilan (bunga default `0%`) + seluruh rumus tercantum di panduan in-app (`GuideModal.tsx`).

### E. Pengembangan Masa Depan (*Future Enhancements — Belum Dikerjakan Sekarang*)
- `[ACCEPTED]` **Analisis Lanjutan (Ditunda):** Perhitungan inflasi, *Present Value* (PV), dan *Discounted Cash Flow* (DCF) dicatat sebagai pengembangan fase lanjutan karena terlalu kompleks untuk kebutuhan saat ini.

---

## 4. Modul 3 (Aktif Dikerjakan): Baca Alkitab

Rancangan hasil validasi & komentar pengguna:

### A. Ruang Lingkup & Pencatatan Bacaan (Form Terstruktur)
- `[ACCEPTED]` **Opsi 1 (Tracker + Jurnal Renungan):** Aplikasi mencatat progres baca, *streak*, dan catatan renungan terstruktur; membaca teks lengkap ayat menggunakan Alkitab fisik atau tautan eksternal.
- `[ACCEPTED]` **Form Catatan Bacaan Terstruktur:**
  - Pilih **Kitab** (66 kitab PL/PB) & **Pasal / Ayat** (tanggal otomatis hari ini, *reuse* `shared/date`).
  - **Judul Perikop**, **Teks/Catatan Ayat**, **Ringkasan/Renungan**, dan **Terjemahan** (opsional, mis. TB, TB2, NIV, ESV).
  - **Link Sumber Eksternal (Opsional):** Bisa menambahkan satu atau lebih tautan (IG, YouTube, artikel, dll.) yang berkaitan dengan ayat tersebut.
  - **Kategori / Topik Renungan:** Menggunakan *Generic Category Manager* (`shared/categories`).
- `[ACCEPTED]` **Info Kitab Otomatis & Konteks Kritis:** Saat kitab dipilih, aplikasi otomatis menampilkan **Penulis**, **Perkiraan Tahun Penulisan**, **Konteks Sejarah**, **Posisi Geografis**, serta **Hyperlink langsung ke ayat/pasal** tersebut (Alkitab SABDA).

### B. Peta Progres & Pencarian
- `[ACCEPTED]` **Peta Progres 66 Kitab & Streak:** Menampilkan persentase baca Perjanjian Lama, Perjanjian Baru, Total, dan *streak* harian + filter riwayat `1 Hari Terakhir`, `1 Minggu Terakhir`, `1 Bulan Terakhir` + *Quick Search*.

### C. Panduan Baca Alkitab Deterministik (Pengganti Reading Plan)
- `[REJECTED]` **Mode Rencana Baca / Target Harian:** Ditolak (tidak perlu target N pasal/hari).
- `[ACCEPTED]` **Form Panduan Baca Alkitab (Deterministik):** Panduan terstruktur berbasis aturan deterministik bagi pengguna umum/pemula (mis. pemula diarahkan ke Injil **Lukas**, dilanjutkan Kisah Para Rasul, dst. sesuai jawaban form).

---

## 5. Modul 4 (Aktif Dikerjakan): Penjadwalan & List Todo Tidak Terjadwalkan (Terpadu)

Rancangan hasil validasi & komentar pengguna:

### A. Modul Penjadwalan (Berbasis Tanggal & Jam)
- `[ACCEPTED]` **Pemisahan Bagian Aktif vs Selesai/Batal:**
  - **Kegiatan Selanjutnya:** Daftar jadwal aktif terurut berdasarkan tanggal & jam (`mulai – selesai`).
  - **Validasi Jadwal Lewat (*Overdue*):** Kegiatan selanjutnya yang waktunya sudah lewat ditandai warna/badge berbeda untuk meminta validasi pengguna: tandai **Selesai**, **Jadwalkan Ulang**, **Batalkan**, atau **Kembalikan ke Todo**.
  - **Selesai / Dibatalkan:** Ditempatkan di bagian/tab terpisah agar daftar utama tetap bersih dan mudah dibaca.
- `[ACCEPTED]` **Peringatan Bentrok Waktu (*Overlap Check*):** Peringatan jika jam jadwal baru bertabrakan dengan jadwal lain di tanggal yang sama.
- `[ACCEPTED]` **Jadwal Berulang (*Recurring*):** Pilihan `Sekali`, `Harian`, atau `Mingguan` dengan jam spesifik, **tanggal mulai**, dan **tanggal berakhir**—langsung men-generate item jadwal ke agenda.
- `[ACCEPTED]` **Filter Rentang Waktu:** `Hari Ini`, `7 Hari Ke Depan`, `30 Hari Ke Depan`, serta **Filter Tanggal Mulai – Tanggal Berakhir** (*custom range*).
- `[REJECTED]` **Ekspor Kalender `.ics`:** Tidak diperlukan.

### B. List Todo Tidak Terjadwalkan (Backlog Fleksibel)
- `[ACCEPTED]` **Quick Capture Tanpa Tanggal:** Tambah tugas cukup dengan judul + kategori (`shared/categories`) + catatan opsional.
- `[ACCEPTED]` **Prioritas & Estimasi Durasi (Opsional):** Prioritas (`Tinggi` / `Sedang` / `Rendah`) dan estimasi (`< 15 mnt`, `30 mnt`, `1 jam+`).
- `[ACCEPTED]` **Sub-Checklist Opsional:** Langkah-langkah kecil di dalam satu todo.
- `[ACCEPTED]` **Pemisahan Status & Aksi:** Daftar **Belum Selesai** dan **Selesai / Dibatalkan** terpisah; mendukung *Cancel*, *Hapus*, filter kategori/prioritas, dan *Quick Search*.

### C. Integrasi & Struktur Menu
- `[ACCEPTED]` **Disatukan sebagai 1 Modul Terpadu (2 Tab: Jadwal & Todo):** Tombol **"Jadwalkan"** pada Todo memindahkan tugas ke Penjadwalan, dan jadwal dapat dikembalikan ke Todo Backlog.

---

## 6. Modul 5 (Aktif Dikerjakan): Modul Belajar

Rancangan hasil validasi pengguna (mengadopsi standar `corporate_finance` dengan output *prompt* deterministik untuk AI web):

### A. Pomodoro Timer & Sesi Fokus
- `[ACCEPTED]` **Timer Pomodoro Mobile-First:** Preset `25 menit fokus / 5 menit istirahat` (atau durasi custom), kontrol `Start / Pause / Reset`, dan pencatatan sesi selesai ke riwayat harian.

### B. Todo Khusus Belajar & List Materi Menarik
- `[ACCEPTED]` **Todo Khusus Belajar (Terhubung ke Jadwal & Todo):** Daftar tugas belajar (Aktif vs Selesai/Batal) dengan tombol untuk meneruskan ke modul **Jadwal & Todo** (*"Ke Jadwal"* / *"Ke Todo"*).
- `[ACCEPTED]` **List Materi Menarik:** Menyimpan topik/link materi menarik, kategori (`shared/categories`), catatan alasan, dan status (`Ingin Dipelajari` / `Sedang Dipelajari` / `Selesai`).

### C. Generator Prompt Deterministik (Form Kaya Konteks → Pre-Prompt + JSON + Post-Prompt)
- `[ACCEPTED]` **Tahap 1 — Form Diagnostik Dinamis (`===WELLBEING_FORM_START===`):** Prompt 1 memaksa AI mengembalikan 1 blok JSON berisi gambaran awal T-Shaped + daftar field form dinamis (`text`, `textarea`, `select`, `multiselect`, `number`) untuk di-parse dan dijawab di web.
- `[ACCEPTED]` **Tahap 2 — Daftar Modul Kurikulum 25 Menit (`===WELLBEING_ROADMAP_START===`):** Prompt 2 memaksa AI mengembalikan 1 blok JSON berisi daftar lengkap modul kurikulum (6–15 modul, masing-masing 25 menit Pomodoro).
- `[ACCEPTED]` **Tahap 3 — Prompt Bertahap (Tombol Next) & Reader Offline (`===WELLBEING_MODULE_START===`):** Setelah daftar modul di-import ke Tab *Modul*, web otomatis menyiapkan **Prompt Modul 1**. Setelah hasil modul di-paste dan dibaca (dengan *Markdown + LaTeX KaTeX + Code Block Copy* & kuis interaktif), tombol **Next** otomatis menghasilkan prompt untuk Modul 2, 3, dst. secara berurutan.

---

## 7. Catatan Insight Mentah & Backlog Modul Berikutnya (Belum Dirinci)

Insight awal dari pengguna dicatat di sini agar tidak hilang dan akan dirinci saat gilirannya tiba:

1. **Laporan Olahraga (Insight Awal):**
   - Timer/pencatatan sesi: ada **istirahat (*rest*)**, **start**, **end**, dll.
   - **Todo khusus olahraga** (bisa disambung ke Todo atau Penjadwalan).
   - **Panduan kecil** untuk pengguna yang ingin membesarkan otot tertentu (*muscle target guide*).
   - **Profil Kesehatan Awal:** Sebelum mendapat panduan, pengguna mengisi riwayat kesehatan, usia, jenis kelamin, dll.
   - **Kolom Keluhan / Progress:** Mencatat keluhan/cedera atau progres latihan yang bisa **di-export** untuk dikirim ke AI atau tersimpan sebagai riwayat lengkap (membantu menentukan latihan otot berikutnya jika ada cedera).
   - **Koneksi Deterministik Lintas Modul (Masa Depan):** Dapat disambungkan ke pengaturan jam tidur dan rekomendasi makanan secara deterministik (tanpa langganan AI).
2. **Evaluasi Pertemanan & Keluarga (Ide Modul Baru):**
   - Modul refleksi & evaluasi diri dalam relasi pertemanan dan keluarga.
3. **Laporan Makanan / Minuman (Insight Awal — Belum Dirinci):**
   - Pencatatan asupan harian, estimasi kalori, dan nutrisi.
   - **Rekomendasi Kontekstual:** Berdasarkan berat badan, olahraga yang sudah dilakukan, makanan yang sudah dimakan sebelumnya, serta kondisi kesehatan atau keluhan.
   - **Pelacakan Kepatuhan Saran:** Menampilkan seberapa banyak saran/rekomendasi yang telah dilakukan berdasarkan makanan yang dikonsumsi.
   - **Dampak & Batas Konsumsi Makanan Tidak Sehat:** Jika mengonsumsi makanan/minuman yang kurang sehat, tampilkan perkiraan dampaknya, perkiraan seberapa banyak sudah dikonsumsi, dan persentase dibandingkan batas ideal/maksimal harian yang diperbolehkan.
4. **Laporan dari Smart Band:** Integrasi/input data metrik kesehatan dari *smart band* (tidur, detak jantung, langkah, dll.).

---

## 8. Modul 6 (Selesai & Terverifikasi): Olahraga & Kebugaran (`workout`)

Status rancangan modul ini **`[ACCEPTED]`** dan telah diimplementasikan.

### A. Profil Kesehatan & Kebugaran Awal (`[ACCEPTED]`)
- **Prasyarat Sebelum Panduan & Generator:** Pengguna mengisi data dasar sekali (dapat diperbarui kapan saja):
  - Usia, jenis kelamin, tinggi badan (cm), berat badan (kg).
  - Tingkat kebugaran (`Pemula` / `Menengah` / `Lanjut`) dan target utama (`Membesarkan Otot / Hipertrofi`, `Menurunkan Lemak`, `Stamina / Kardio`, `Pemulihan / Mobilitas`).
  - **Riwayat Kesehatan & Cedera:** Pilihan cepat kondisi umum (mis. *nyeri lutut*, *punggung bawah/HNP*, *bahu*, *hipertensi*, *asma*) + catatan bebas.
- Profil ini otomatis ikut disertakan pada setiap **Prompt AI** dan kalkulasi deterministik.

### B. Form Cek Kesiapan Sebelum Mulai (*Pre-Workout Check-in*) (`[PENDING]` — baru)
- Sebelum memulai sesi atau membuat prompt AI, pengguna mengisi kondisi terkini:
  - **Asupan Makan:** Sudah makan berapa lama sebelumnya (mis. `< 30 menit`, `30–60 menit`, `1–2 jam`, `> 2 jam`, `Belum makan`) & jenis makanan (ringan/berat).
  - **Tidur & Pemulihan:** Cukup tidur atau kurang tidur (opsional jam tidur), serta **masih pegal (*DOMS*)** di bagian otot mana.
  - **Keluhan / Cedera Terkini:** Apakah ada nyeri/cedera baru hari ini.
  - **Data Opsional Smart Band:** *SpO2* (%), *Heart Rate* istirahat (bpm), skor tidur, atau langkah harian (semua opsional).
  - **Preferensi / Target Sesi:** Fokus otot atau tujuan yang ingin dicapai (dengan catatan: sistem/AI dapat menyarankan alternatif yang lebih aman bila kondisi tubuh/cedera tidak mendukung preferensi tersebut).

### C. Tab 1 — Paket Gerakan & Timer Sesi Terstruktur (`[PENDING]`)
- **Sumber Paket Latihan:**
  1. **Paket Bawaan Deterministik:** Paket gerakan siap pakai yang disesuaikan otomatis dengan Profil Kesehatan & target otot (aman tanpa AI).
  2. **Paket Custom:** Pengguna bisa membuat/mengubah daftar gerakan, jumlah set, repetisi/durasi, dan waktu *rest* sendiri.
  3. **Paket Hasil Import JSON dari AI:** Paket latihan lengkap beserta panduan & catatan yang di-import dari keluaran AI.
- **Tampilan Timer Sesi Aktif (Mobile-First, 1 tangan):**
  - Menampilkan **gerakan aktif saat ini**, **sesi/set ke berapa** (mis. `Set 2 / 3`), target repetisi/durasi, **Rest Timer** otomatis antar set & jeda antar gerakan, serta tombol **Start / Selesai Set / Istirahat / End Sesi** (`startTime` & `endTime` tercatat).
- **Mode Catat Manual (Backfill) & Riwayat Ringkas:**
  - Input **Tanggal** (default hari ini, bisa pilih tanggal lampau) + tabel/baris horizontal ringkas (`Tanggal | Paket/Fokus | Durasi | Catatan`) dengan filter lipat.

### D. Tab 2 — Generator Prompt AI + Import JSON Paket Latihan (`[PENDING]`)
- Mengikuti pola alur **Web ↔ Pengguna ↔ AI** seperti di Modul Belajar:
  - **1-Klik Salin Prompt** yang otomatis menggabungkan:
    1. **Profil Kesehatan Awal**
    2. **Form Pre-Workout Check-in** (makan, tidur, pegal, cedera, data opsional smart band, preferensi target)
    3. **Ringkasan Histori Olahraga Deterministik** (otot yang baru dilatih 7–14 hari terakhir, frekuensi, keluhan terakhir)
    4. **Instruksi Output JSON Ketat** agar AI menghasilkan paket gerakan (nama gerakan, set, rep/durasi, *rest* antar set, jeda antar gerakan), panduan pemanasan/pendinginan, panduan makan sebelum/sesudah latihan, serta alternatif aman jika ada cedera/kurang tidur.
  - **Form Paste / Import JSON:** Keluaran JSON dari AI langsung di-parse menjadi **Paket Latihan** yang bisa langsung dijalankan di Tab Timer Sesi.

### E. Tab 3 — Todo Khusus Olahraga & Log Keluhan/Progres (`[PENDING]`)
- **Todo Khusus Olahraga:** Daftar target latihan (**Aktif** vs **Selesai/Batal**) dengan tombol **"Ke Jadwal"** / **"Ke Todo"** menuju modul **Penjadwalan & Todo**.
- **Log Keluhan, Cedera & Progres:** Tanggal (default hari ini), area tubuh, skala nyeri (`1–10`), deskripsi progres pemulihan, dan status (`Aktif` / `Membaik` / `Selesai`).

### F. Tab 4 — Panduan Otot, Jeda Makan & Nutrisi Deterministik (`[PENDING]`)
- **Panduan Target Otot (*Muscle Target Guide*):** Daftar gerakan (*bodyweight* & alat sederhana) per kelompok otot dengan peringatan otomatis bila ada riwayat cedera di area terkait.
- **Panduan Jeda Makan & Nutrisi Deterministik (Berdasarkan Berat Badan & Target):**
  - Rekomendasi jeda waktu antara makan dan mulai olahraga (makan besar vs camilan ringan), saran asupan sebelum & sesudah latihan, estimasi kebutuhan protein (gram/hari) & hidrasi (liter/hari) berdasarkan berat badan, serta estimasi jam tidur pemulihan.

---

## 9. Modul 7 (Selesai & Terverifikasi): Laporan Makanan & Minuman (`nutrition`) + Data Diri Terpusat (`profile`)

Status rancangan modul ini **`[ACCEPTED]`** dan telah diimplementasikan (termasuk pemisahan **Data Diri Terpusat (`profile`)** untuk data harian/bulanan & jadwal wajib isi aplikasi, serta deteksi & resolusi bentrok jadwal di `planner`).

### A. Fondasi Kebutuhan Harian & Integrasi Lintas Modul (`[PENDING]`)
- **Profil & Kondisi Kesehatan:** Memanfaatkan data dasar (usia, gender, tinggi/berat badan, target, riwayat kesehatan/keluhan) yang dapat disinkronkan dari Modul Olahraga (atau diisi lokal bila belum ada), ditambah kondisi spesifik gizi (mis. *maag/GERD*, *hipertensi*, *gula darah/diabetes*, *kolesterol*, *alergi makanan*).
- **Kalkulasi Target Harian Deterministik (Rumus Transparan):**
  - Menghitung estimasi **Kalori Harian** (*Mifflin-St Jeor* + faktor aktivitas + penyesuaian otomatis jika hari itu ada sesi olahraga tercatat), **Protein (g)**, **Karbohidrat (g)**, **Lemak (g)**, **Serat (g)**, dan **Target Air (liter)**.
  - Menghitung **Batas Aman Maksimal Harian (*Safety Caps*)** untuk komponen berisiko: **Gula tambahan**, **Natrium/Garam**, **Lemak Jenuh/Gorengan**, dan **Kafein**.

### B. Tab 1 — Catat Asupan Cepat (*Quick Log*) & Hidrasi (`[PENDING]`)
- **Input Tanggal & Waktu Makan:** Tanggal default hari ini (bisa *backfill* tanggal lampau), kategori waktu (`Sarapan`, `Makan Siang`, `Makan Malam`, `Camilan`, `Minuman`), dan jam.
- **Katalog Makanan/Minuman Lokal + Custom + Pengali Porsi:**
  - Daftar preset makanan & minuman umum Indonesia lengkap dengan estimasi kalori, makro, gula, natrium, serta label kualitas (`Sehat / Seimbang` vs `Perlu Dibatasi / Kurang Sehat`), dengan pengali porsi (`0.5×`, `1×`, `1.5×`, `2×`).
  - Mendukung penambahan **makanan/minuman custom** (tersimpan sebagai favorit agar 1-tap untuk pencatatan berikutnya).
- **Quick-Add Air Putih:** Tombol cepat `+250 ml` dan `+500 ml`.
- **Tampilan Ringkas Mobile-First:** Progress bar kalori, protein, & air di atas, diikuti daftar asupan berbentuk baris tabel horizontal ringkas (`Jam | Nama | Kalori/Tag`) + filter lipat.

### C. Tab 2 — Dampak Makanan Kurang Sehat & Kepatuhan Saran (`[PENDING]`)
- **Monitor Makanan/Minuman Kurang Sehat:**
  - Menjumlahkan total asupan komponen yang perlu dibatasi (gula tambahan, natrium, gorengan/lemak jenuh, kafein) dan menampilkan **berapa banyak sudah dikonsumsi**, **persentase dibanding batas ideal/maksimal harian** (mis. `140% — Melewati batas`), serta **penjelasan perkiraan dampak** (mis. lonjakan gula darah, retensi cairan/tekanan darah, atau pemicu asam lambung).
- **Pelacakan Kepatuhan Saran (*Adherence Tracker*):**
  - Menghitung secara deterministik **seberapa banyak saran yang telah dipenuhi** hari itu berdasarkan makanan yang benar-benar dicatat (mis. `3/4 saran terpenuhi = 75%`: target protein tercapai, air cukup, sayur terpenuhi, gula di bawah batas).

### D. Tab 3 — Rekomendasi Kontekstual Deterministik & Prompt AI (`[PENDING]`)
- **Rekomendasi Menu Deterministik (Non-AI):**
  - Menyarankan apa yang sebaiknya dimakan/diminum berikutnya berdasarkan: **berat badan & target**, **olahraga yang sudah dilakukan hari ini**, **makanan yang sudah dikonsumsi sebelumnya** (sisa kuota kalori/makro), serta **kondisi kesehatan/keluhan aktif**.
- **Alur Prompt AI + Import JSON:**
  - **1-Klik Salin Prompt AI** yang otomatis menggabungkan profil, kondisi kesehatan, histori olahraga terakhir, dan log makanan hari ini/beberapa hari terakhir.
  - **Paste & Import JSON** keluaran AI agar rekomendasi menu dari AI langsung masuk sebagai daftar saran harian (yang juga terhitung di *Adherence Tracker* bila dijalankan).

### E. Tab 4 — Tren Asupan, Todo Meal Prep & Panduan Rumus (`[PENDING]`)
- **Grafik Tren:** Perbandingan asupan Kalori, Protein, dan konsumsi Makanan Kurang Sehat antar hari (`1W` / `1M`).
- **Todo Khusus Nutrisi / Meal Prep:** Daftar target belanja/bekal sehat yang dapat diteruskan ke modul **Jadwal & Todo**.
- **Panduan Rumus:** Dokumentasi rumus BMR/TDEE, kebutuhan protein, dan standar batas gula/garam/kafein di modul & `GuideModal.tsx`.

---

## 10. Modul 8 (Selesai & Terverifikasi): Laporan Smart Band (`smart_band`)

Status rancangan modul ini **`[ACCEPTED]`** dan telah diimplementasikan.

### A. Sumber Data & Integrasi Lintas Modul (`[ACCEPTED]`)
- **Input Manual & 100% Opsional:** Karena tidak semua pengguna memiliki *smartwatch/smart band*, seluruh pencatatan bersifat **manual dan opsional** (dengan **Tanggal Pengisian** default hari ini, bisa *backfill*): Langkah (*Steps*), Kalori Aktif (*kcal*), Durasi Tidur (jam, plus opsional *Deep / Light / REM*), Skor Tidur (`0–100`), Detak Jantung Istirahat (*Resting HR* bpm), *SpO2* (%), dan Skor Stres.
- **Import CSV + Contoh & Tombol Download Template di Panduan:** Mendukung import file CSV, dan di panduan modul serta `GuideModal.tsx` **wajib tersedia contoh format & tombol download template CSV** (`template-smartband.csv`).
- **Graceful Fallback di Modul Lain:** Jika data Smart Band tidak ada/kosong, modul lain (**Olahraga**, **Makanan**, **Data Diri**, & Prompt AI) cukup menampilkan keterangan **"Tidak ada data smart band"** dan **tetap berfungsi normal**.

### B. Tab 1 — Ringkasan, Catat Cepat & Riwayat Ringkas (`[PENDING]`)
- **Kartu Status Hari Ini:** Langkah vs target harian (mis. 8.000 langkah), Durasi Tidur vs target (7–9 jam), *Resting HR*, dan *SpO2*.
- **Tabel Riwayat Ringkas:** Daftar metrik harian dalam baris horizontal ringkas (`Tanggal | Langkah | Tidur | RHR/SpO2 | Hapus`) dengan filter lipat (`1D / 1W / 1M`).

### C. Tab 2 — Analisis Tidur, Kesiapan Pemulihan (*Readiness*) & Target Tidur (`[PENDING]`)
- **Skor Kesiapan Pemulihan Deterministik (`0–100`):** Dihitung lokal dari durasi tidur, perbandingan *Resting HR* hari ini terhadap rata-rata 7 hari terakhir (lonjakan *RHR* bisa menandakan kelelahan/*overtraining*), *SpO2* (`< 95%` memicu peringatan), dan skor stres.
- **Pelacakan *Sleep Debt* & Pengingat Jam Tidur:** Menghitung kekurangan jam tidur dalam 7 hari terakhir, merekomendasikan jam tidur malam ini, dan menyediakan tombol kirim pengingat **"Waktu Tidur"** ke modul **Jadwal & Todo**.

### D. Tab 3 — Rekap Tren & Prompt Konsultasi AI (`[PENDING]`)
- **Rekap Harian / Mingguan / Bulanan:** Rata-rata langkah, rata-rata durasi tidur, rata-rata *Resting HR*, dan rentang *SpO2*.
- **1-Klik Salin Prompt AI:** Menggabungkan Data Diri + Tren Smart Band 7–14 hari + Riwayat Olahraga + Keluhan untuk mengevaluasi kualitas tidur, risiko *overtraining*, dan penyesuaian intensitas aktivitas.

### E. Tab 4 — Panduan, Template Download, & Rumus Transparan (`[ACCEPTED]`)
- **Wajib untuk Semua Modul:** Seluruh perhitungan/rumus (*Readiness Score*, *Sleep Debt*, rata-rata tren, serta ambang batas *SpO2*, *Resting HR*, & durasi tidur) **wajib tertulis jelas** di panduan modul & `GuideModal.tsx`, disertai **contoh & tombol download template CSV**.

---

## 11. Modul 9 (Selesai & Terverifikasi): Prompt Studio (`prompt_builder`)

Status rancangan modul ini **`[ACCEPTED]`** dan telah diimplementasikan.

- **Tab 1 — Rakit Prompt (`[ACCEPTED]`):** Form tugas utama & konteks, daftar **Lampiran File** (*nama file* + *digunakan untuk apa*, tanpa ekstraktor PDF karena file dilampirkan langsung ke AI), **multi-pilih (0, 1, atau banyak)** komponen (*Framework, Skills, Rules, Pipelines, Yang Selalu Dikerjakan, Yang Perlu Dihindari, Format Output, Contoh Baik/Buruk*) dengan filter **Kategori/Kasus**, kolom form dinamis `{{key}}`, opsi format **Markdown / XML Tags**, serta **Riwayat 15 Prompt Terakhir**.
- **Tab 2 — Pustaka & Bagikan (`[ACCEPTED]`):** Berisi **Preset Bawaan** siap pakai (termasuk *Ask-First Klarifikasi Konteks*, *Preferensi Format Laporan & Sitasi Penelitian*, *LaTeX Matematika Valid*, dan *Analisis Ibadah/CG Teks Asli & Perikop*), **Template Utuh** (dapat di-**Edit** kombinasi Skill/Rule-nya), serta tombol **Salin Bagikan / Salin Paket** & **Import dari Teman** (auto-parsing JSON).
- **Tab 3 — Buat / Generate Komponen (`[ACCEPTED]`):** Form Terstruktur (dengan kategori & variabel form dinamis `{{key}}`) serta **Form Generate via AI Web** (bisa menghasilkan **lebih dari 1** Skill/Rule/Framework sekaligus).
- **Tab 4 — Review AI / Kritik Lintas-AI (`[ACCEPTED]`):** Menempelkan prompt lama + jawaban AI pertama untuk dinilai/dikritik oleh **AI lain** yang berbeda, lalu mengekstrak **Prompt Baru** siap salin ke AI awal atau sesi baru.

---

## 12. Rancangan Platform: Distribusi Vercel, Notifikasi & Inbox Update, Video Tutorial per Versi, Firebase, & Donasi `[ACCEPTED]`

Status rancangan bagian ini **`[ACCEPTED]`** (pondasi aplikasi telah diimplementasikan pada `v1.7.0`, sedangkan deploy akun eksternal & rekaman video YouTube dicatat di `TODO.md`).

### A. Distribusi & Pembaruan Aplikasi + Konten (`[PENDING]`)
- **Aplikasi PWA di Vercel (Auto-Update Tanpa Export/Import):**
  - Aplikasi di-deploy ke **Vercel** sehingga pengguna dapat meng-install PWA ke layar utama HP.
  - Saat ada versi kode baru di Vercel, Service Worker otomatis mengunduh pembaruan ketika aplikasi dibuka dengan internet, sementara data lokal pengguna di `localStorage` tetap terjaga dan dimigrasikan otomatis (`v1 → v_{n-1} → v_n`).
- **Pemisahan Update Data/Konten (API / Database):**
  - Perubahan data/konten (seperti daftar buku/bacaan baru, daftar pengumuman, atau katalog info gereja bersama jika dibutuhkan) dapat diambil dari API/JSON statis di Vercel atau **Firebase** (Firestore/Realtime Database) dan di-cache secara lokal agar tetap bisa dibaca offline, sehingga tidak perlu build ulang aplikasi setiap kali ada penambahan konten.

### B. Notifikasi Update & Halaman Inbox (`[PENDING]`)
- **Inbox di App Shell / Hub:**
  - Menyediakan bagian **Inbox** (dengan indikator badge jumlah pesan belum dibaca) yang menyimpan riwayat notifikasi pembaruan versi aplikasi, penambahan konten baru, serta catatan perubahan (*changelog*) penting.
  - Pengguna menerima **notifikasi in-app** saat versi baru tersedia atau baru saja diunduh.

### C. Portal Web Vercel: Video Tutorial per Versi & Donasi Sukarela (`[PENDING]`)
- **Video Tutorial per Versi Aplikasi (YouTube Playlist):**
  - Di halaman web Vercel, disediakan daftar/embed **video tutorial berdasarkan versi aplikasi** (sehingga pengguna versi lama maupun terbaru dapat menonton panduan yang sesuai).
  - Rencana produksi video: dibuat menggunakan AI yang mengontrol laptop untuk merekam alur penggunaan aplikasi (memperhatikan kapasitas *storage* laptop), lalu diunggah ke **1 Playlist YouTube khusus** agar hemat storage hosting. *(Status: rencana/belum direkam; dicatat di `TODO.md`.)*
- **Bagian Donasi Sukarela (*Support / Buy Me a Coffee*):**
  - Di web Vercel (dan dapat ditautkan dari *App Shell* / *Side Drawer*), tersedia halaman/tombol donasi sukarela (mis. *Buy Me a Coffee*, Saweria, Trakteer, atau QRIS) bagi pengguna yang ingin mendukung pengembangan aplikasi.

---

## 13. Rancangan Akun Admin & Pengguna, Kotak Saran ke Admin, & Hak Akses Khusus

- **Autentikasi Akun Admin & Whitelist Pengguna Khusus (Google OAuth) `[ACCEPTED]`:**
  - Menggunakan Firebase Auth (Google OAuth) tanpa mode demo. Admin dikenali melalui `VITE_ADMIN_EMAIL` / `VITE_ADMIN_EMAIL_HASH` di environment Vercel (tanpa menyimpan email pribadi di GitHub).
  - Selain Admin, siapa pun dapat mencoba login dengan email Google, namun jika email tersebut belum didaftarkan oleh Admin di daftar **Kelola Pengguna** (`allowed_users`), akun tidak dibuat dan tidak disimpan.
  - Admin dapat menambah atau menghapus daftar email pengguna khusus tersebut untuk membuka buku-buku terkunci (`isLocked`) di Perpustakaan Buku.
- **Kotak Saran ke Admin (Tanpa Login & Tanpa Email) `[ACCEPTED]`:**
  - Siapa saja dapat mengirim saran, masukan, atau laporan bug ke Admin tanpa perlu login atau mengisi email (tersedia input nama opsional, default `Anonim`). Hanya Admin yang dapat melihat daftar saran masuk, mengubah status, dan menghapusnya.

---

## 14. Modul: Kumpulan Game (`games`) — Game Dito `[ACCEPTED]`

- **Koleksi Game Modular (`games`):** Menyediakan wadah kumpulan game (diawali dengan **Game Dito**) yang terhubung dengan akun email terdaftar, undangan real-time, notifikasi in-app & HP, serta leaderboard server.
- **Aturan Inti Game Dito:** 52 kartu remi tanpa Joker, 2–7 pemain (masing-masing 7 kartu di awal), urutan acak periodik, tebak kartu spesifik berdasarkan angka/huruf yang dimiliki (bukan kartu yang sudah dipegang), tebakan benar mengambil kartu & lanjut menebak, tebakan salah mengambil 1 kartu cangkul (jika masih ada) & pindah giliran, paket 4-sama otomatis terbuka di meja, dan pemenang dihitung dari paket terbanyak.
