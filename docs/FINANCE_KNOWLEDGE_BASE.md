# Landasan Ilmu Akuntansi & Manajemen Keuangan (`wellbeing_apps/`)

Dokumen ini menjadi landasan konseptual untuk modul **Pengeluaran & Pemasukan** agar struktur data, klasifikasi transaksi, dan perhitungannya sesuai dengan ilmu akuntansi & manajemen keuangan yang dipelajari di perkuliahan (bukan sekadar pencatatan kas mentah).

---

## 1. Perbedaan Fundamental: Arus Kas vs. Konsumsi vs. Kekayaan Bersih

Kesalahan paling umum pada aplikasi pencatatan keuangan sederhana adalah **menganggap semua uang keluar sebagai "pengeluaran/beban"**. Dalam ilmu akuntansi:

1. **Beban / Konsumsi (*Expense*):** Uang keluar yang langsung mengurangi kekayaan bersih (*Net Worth*), misalnya makan, transportasi, hiburan, atau membayar **bunga** hutang.
2. **Perolehan Aset / Investasi (*Asset Conversion*):** Uang kas keluar untuk membeli saham, reksadana, emas, atau deposito **bukan beban**, melainkan perpindahan bentuk aset dari Kas → Aset Investasi. Kekayaan bersih tidak langsung berkurang saat membeli.
3. **Pelunasan Pokok Hutang (*Liability Reduction*):** Uang kas keluar untuk membayar **pokok** hutang mengurangi Kas sekaligus mengurangi Kewajiban secara seimbang. Yang menjadi beban murni hanyalah porsi **bunganya**.
4. **Persamaan Dasar Akuntansi:**
   $$\text{Aset} = \text{Kewajiban (Hutang)} + \text{Ekuitas (Kekayaan Bersih)}$$

---

## 2. Klasifikasi Laporan Arus Kas (Standar PSAK 2 / IAS 7)

Setiap aliran kas masuk atau keluar wajib diklasifikasikan ke dalam salah satu dari 3 aktivitas manajemen berikut:

1. **Arus Kas Operasi (*Operating Cash Flow*):**
   - Mencerminkan aktivitas penghasil pendapatan utama dan biaya hidup rutin sehari-hari.
   - *Contoh Masuk:* Gaji, bonus kerja, pendapatan usaha/jasa.
   - *Contoh Keluar:* Makan & minum, transportasi, listrik/air, kesehatan, hiburan, pembayaran bunga hutang.
   - *Makna Manajerial:* Arus kas operasi yang positif dan stabil menunjukkan gaya hidup berada di bawah kemampuan pendapatan (*living below your means*).

2. **Arus Kas Investasi (*Investing Cash Flow*):**
   - Mencerminkan penempatan atau pencairan modal untuk aset produktif/jangka panjang.
   - *Contoh Keluar:* Membeli saham, reksadana, obligasi, emas, aset produktif usaha.
   - *Contoh Masuk:* Hasil penjualan aset investasi, dividen, kupon, atau pencairan investasi.
   - *Makna Manajerial:* Mengukur seberapa besar surplus operasi yang dialokasikan untuk membangun aset masa depan.

3. **Arus Kas Pendanaan (*Financing Cash Flow*):**
   - Mencerminkan hubungan modal eksternal / pinjaman dengan pihak lain.
   - *Contoh Masuk:* Menerima pinjaman/hutang baru, menerima pelunasan pokok piutang dari orang lain.
   - *Contoh Keluar:* Membayar pokok hutang, meminjamkan uang kepada orang lain (timbulnya piutang).

---

## 3. Pengambilan Keputusan: *Opportunity Cost*, Likuiditas, & *Expected Value*

Dalam Ekonomi Manajerial dan Keuangan Perusahaan, keputusan tidak hanya dinilai dari nominal uang keluar, tetapi juga:

1. **Opportunity Cost (Biaya Peluang):**
   - Nilai manfaat dari **alternatif terbaik berikutnya yang harus dilepaskan** ketika memilih suatu keputusan.
   - Keputusan di dunia nyata sering bukan paket tunggal, melainkan kombinasi beberapa **sub-keputusan** yang dapat diambil atau dilepas secara terpisah.
2. **Expected Benefit (Manfaat Disesuaikan Keyakinan / Probabilitas):**
   - Tidak semua opsi memiliki kepastian hasil 100%. Oleh karena itu, digunakan pembobotan probabilitas keberhasilan (*Confidence %*, default `100%`):
     $$\text{Expected Benefit} = \text{Skor Manfaat} \times \frac{\text{Keyakinan (\%)}}{100}$$
   - **Opportunity Cost Kasar:**
     $$\text{Opportunity Cost} = \max(\text{Expected Benefit}_{\text{dilepas}}) - \sum \text{Expected Benefit}_{\text{diambil}}$$
3. **Likuiditas / Kemudahan *Exit* Menjadi Cash (*Exit Ease*):**
   - Dua opsi dengan *return* atau manfaat sama memiliki profil risiko berbeda tergantung seberapa cepat opsi tersebut bisa dicairkan kembali menjadi uang tunai (*cash*):
     - **Mudah (*High Liquidity*):** Bisa dicairkan cepat tanpa penalti besar (mis. tabungan, reksadana pasar uang, barang mudah jual).
     - **Sedang (*Medium Liquidity*):** Butuh waktu mingguan/bulanan atau ada biaya transaksi (mis. saham, emas, piutang jangka pendek).
     - **Sulit / Terkunci (*Low Liquidity*):** Dana terkunci jangka panjang atau sulit dijual cepat tanpa diskon besar (mis. properti, barang konsumsi langsung, kontrak jangka panjang).
4. **Menghindari *Sunk Cost Fallacy*:**
   - Uang yang sudah terlanjur dikeluarkan di masa lalu (*sunk cost*) tidak boleh memaksa kita mengambil keputusan buruk di masa depan; evaluasi selalu berfokus pada manfaat & biaya ke depan (*incremental cash flow*).

---

## 4. Prinsip Pengelolaan Hutang & Piutang

1. **Pemisahan Pokok (*Principal*) dan Bunga (*Interest*):**
   - Default transaksi antarindividu umumnya tanpa bunga (`0%`) dan tanpa tenggat kaku.
   - Jika ada kesepakatan bunga (flat sederhana):
     $$\text{Total Kewajiban} = \text{Pokok} + \left(\text{Pokok} \times \frac{\text{Bunga (\%)}}{100}\right)$$
     $$\text{Sisa Kewajiban} = \max\left(0,\; \text{Total Kewajiban} - \sum \text{Cicilan}\right)$$
2. **Rekap Counterparty (Per Orang) & Prioritas Pelunasan:**
   - Mengelompokkan total sisa per nama orang membantu melihat eksposur risiko kredit (piutang macet) maupun kewajiban mendesak (hutang terbesar / tenggat terdekat).

---

## 5. Checklist Anti-Kesalahan Umum Desain Aplikasi Keuangan
- [x] Memisahkan klasifikasi **Operasi / Investasi / Pendanaan** agar pembelian investasi tidak terlihat seperti "boros konsumsi".
- [x] Memisahkan **pokok** dan **bunga** serta mendukung cicilan bertahap.
- [x] Menyertakan **Likuiditas (Exit Ease)** dan **Keyakinan (%)** pada evaluasi *Opportunity Cost*.
- [ ] *(Tahap Lanjutan)* Menambahkan modul **Neraca (*Balance Sheet / Net Worth*)** setelah pengguna memvalidasi pemahaman persamaan $\text{Aset} = \text{Kewajiban} + \text{Ekuitas}$.
- [ ] *(Tahap Lanjutan)* Menambahkan **Time Value of Money (Inflasi, Present Value, DCF)**.
