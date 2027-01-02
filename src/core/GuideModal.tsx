import {
  BookHeart,
  BookOpen,
  CalendarClock,
  Download,
  Dumbbell,
  GraduationCap,
  HardDrive,
  HelpCircle,
  Library,
  Menu,
  ShieldAlert,
  Sparkles,
  StickyNote,
  UserCheck,
  Utensils,
  Wallet,
  Watch
} from 'lucide-react';
import { downloadSmartBandCsvTemplate } from '@modules/smart_band/SmartBandScreen';
import { SMART_BAND_CSV_TEMPLATE } from '@modules/smart_band/smartBandService';
import { BottomSheet } from '@shared/ui/BottomSheet';

interface GuideModalProps {
  open: boolean;
  activeModuleId: string;
  onClose: () => void;
}

const GUIDE_TITLES: Record<string, string> = {
  hub: 'Panduan Wellbeing Hub',
  lesson_learnt: 'Panduan Lesson Learnt',
  finance: 'Panduan Keuangan & Arus Kas',
  bible_study: 'Panduan Baca Alkitab',
  planner: 'Panduan Jadwal & Todo',
  study: 'Panduan Modul Belajar',
  workout: 'Panduan Modul Olahraga',
  nutrition: 'Panduan Makanan & Minuman',
  profile: 'Panduan Data Diri & Jadwal Wajib',
  smart_band: 'Panduan Laporan Smart Band',
  prompt_builder: 'Panduan Prompt Studio',
  mistake_tracker: 'Panduan Tracker Kesalahan / Dosa',
  notes: 'Panduan Notes Biasa',
  books: 'Panduan Perpustakaan Buku',
  games: 'Panduan Kumpulan Game (Game Dito)'
};

export function GuideModal({ open, activeModuleId, onClose }: GuideModalProps) {
  const title = GUIDE_TITLES[activeModuleId] ?? 'Panduan Penggunaan';

  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="space-y-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
        {activeModuleId === 'hub' && <HubGuide />}
        {activeModuleId === 'lesson_learnt' && <LessonLearntGuide />}
        {activeModuleId === 'finance' && <FinanceGuide />}
        {activeModuleId === 'bible_study' && <BibleGuide />}
        {activeModuleId === 'planner' && <PlannerGuide />}
        {activeModuleId === 'study' && <StudyGuide />}
        {activeModuleId === 'workout' && <WorkoutGuide />}
        {activeModuleId === 'nutrition' && <NutritionGuide />}
        {activeModuleId === 'profile' && <ProfileGuide />}
        {activeModuleId === 'smart_band' && <SmartBandGuide />}
        {activeModuleId === 'prompt_builder' && <PromptBuilderGuide />}
        {activeModuleId === 'mistake_tracker' && <MistakeTrackerGuide />}
        {activeModuleId === 'notes' && <NotesGuide />}
        {activeModuleId === 'games' && <GamesGuide />}
        {activeModuleId === 'books' && <BooksGuide />}

        {/* Pengingat umum selalu disertakan langsung di tiap modul agar mudah ditemukan */}
        <section className="rounded-xl bg-slate-900 p-3 text-white">
          <div className="flex items-center gap-1.5 font-bold text-sky-300">
            <HardDrive className="h-4 w-4" />
            <span>Catatan Data & Backup</span>
          </div>
          <p className="mt-1 text-slate-200">
            Data tersimpan <strong>100% lokal di HP Anda</strong> (offline).
            Gunakan tombol <strong>Export / Import Data (JSON)</strong> di Beranda
            Aplikasi secara berkala agar data tidak hilang saat ganti HP/browser.
          </p>
        </section>

        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-bold text-white active:bg-indigo-700"
        >
          <HelpCircle className="h-4 w-4" />
          <span>Mengerti, Tutup Panduan</span>
        </button>
      </div>
    </BottomSheet>
  );
}

function HubGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
        <Menu className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
        <span>Navigasi, Tema, & Install ke HP</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Rutinitas Harian Terpusat (Todo Pagi &amp; Todo Malam):</strong> Di atas
          Daftar Aplikasi terdapat checklist <strong>Todo Pagi</strong> (Doa Pagi → Baca Renungan →
          Baca Lesson Learnt &amp; Pengingat Kesalahan → Doa Penutup), <strong>Baca Alkitab
          Harian</strong>, dan <strong>Todo Malam</strong> (Evaluasi Kesalahan → Lesson Learnt →
          Doa Pengakuan Dosa &amp; Syukur). Ketuk tombol pintasan (mis.{' '}
          <em>Baca Renungan</em>) untuk langsung menuju halaman terkait, dan ketuk tombol{' '}
          <strong>Atur Jam</strong> di satu tempat saja untuk menyinkronkan jadwal ke Todo &amp;
          Jadwal serta pengingat aplikasi terkait. Saat dicentang selesai di Beranda, jadwal hari
          ini di Todo &amp; Jadwal otomatis berstatus selesai.
        </li>
        <li>
          Ketuk salah satu kartu aplikasi di <strong>Beranda Aplikasi</strong> untuk
          membukanya secara fokus. Untuk kembali ke Beranda, ketuk tombol{' '}
          <strong>←</strong> di kiri atas (atau tombol <em>Back</em> HP Anda).
        </li>
        <li>
          <strong>Mode Coba Tutorial, Cek Versi, &amp; Update Otomatis:</strong> Setiap aplikasi memiliki tombol{' '}
          <strong>Tutorial</strong> (dan tombol <strong>Coba Tutorial</strong> di Beranda) untuk
          mencoba dalam mode terisolasi yang otomatis terhapus saat keluar. Aplikasi otomatis memperbarui ke versi terbaru setiap 1 jam di tab yang sama (tanpa menambah tab baru). Ketuk{' '}
          <strong>v1.x.x</strong> di Beranda kapan saja untuk melihat riwayat update atau menekan tombol update manual.
        </li>
        <li>
          Pengaturan <strong>Light / Dark Mode</strong>,{' '}
          <strong>Export / Import Data (JSON)</strong>,{' '}
          <strong>Sinkronisasi Otomatis Google Drive Pribadi (SSO)</strong> (data baru maupun
          lampau tersimpan langsung ke Drive pribadi pengguna, tanpa server kami),{' '}
          <strong>Inbox Notifikasi Update</strong>{' '}
          (ikon lonceng), <strong>Video Tutorial per Versi &amp; Donasi</strong>,{' '}
          <strong>Kotak Saran &amp; 2 Tipe Request Akses</strong> (request buku terkunci maupun
          request akses Generate QR 1 jam Perbandingan Injil &amp; Al-Quran beserta email referral
          opsional), dan tombol{' '}
          <strong>Reset Semua Data</strong> (dengan konfirmasi) tersedia langsung di Beranda.
          Tampilan juga otomatis menyesuaikan layar HP maupun layar lebar laptop.
        </li>
        <li>
          <strong>Install di Android:</strong> Buka di Chrome HP → ketuk titik tiga
          (<strong>⋮</strong>) → pilih <em>Tambahkan ke layar utama / Install app</em>{' '}
          agar berjalan offline seperti aplikasi biasa.
        </li>
        <li>
          Setiap modul memiliki tombol panduan (<strong>?</strong>) masing-masing
          di pojok kanan atas.
        </li>
      </ul>
    </section>
  );
}

function LessonLearntGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-400">
        <BookOpen className="h-4 w-4" />
        <span>Cara Pakai Lesson Learnt</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          Ketuk tombol <strong>+ Add</strong> di kanan bawah untuk mencatat poin
          pembelajaran hari ini (tanggal terisi otomatis).
        </li>
        <li>
          Pilih kategori (<em>Relasi Teman</em>, <em>Keluarga</em>, <em>Tempat Kerja</em>,{' '}
          <em>Dosa</em>, dll.), <strong>Sumber</strong> (<em>Kesadaran Sendiri</em>,{' '}
          <em>Kritik dari Orang Lain</em> beserta <strong>nama pemberi kritik</strong>), serta{' '}
          <strong>Metadata Retrieval Cues</strong> (tempat, emosi, situasi, langkah perbaikan)
          dan <strong>Notes</strong> bebas agar pelajaran lebih mudah diingat kembali.
        </li>
        <li>
          Gunakan filter <strong>1 Hari / 1 Minggu / 1 Bulan</strong>, filter{' '}
          <strong>Kategori</strong>, filter <strong>Sumber</strong>, atau kotak pencarian untuk
          mencari catatan lama lintas tanggal.
        </li>
        <li>
          Anda bisa <strong>Edit</strong>, <strong>Pindah</strong> kategori, atau{' '}
          <strong>Duplikasi</strong> poin lama ke hari ini.
        </li>
        <li>
          Di menu <strong>Kategori</strong>, kategori hanya bisa dihapus jika sudah
          kosong (pindahkan atau hapus isinya terlebih dahulu).
        </li>
      </ul>
    </section>
  );
}

function FinanceGuide() {
  return (
    <section className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
      <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
        <Wallet className="h-4 w-4" />
        <span>Cara Pakai &amp; Rumus Keuangan</span>
      </div>

      <div>
        <p className="font-bold text-slate-900 dark:text-white">
          1. Cara Memilih Arus Kas (Ilmu Manajemen):
        </p>
        <ul className="mt-1 list-disc space-y-1 pl-4">
          <li>
            <strong>Dashboard Selisih &amp; Rasio:</strong> Menampilkan{' '}
            <code>Selisih = Total Pemasukan − Total Pengeluaran</code> serta{' '}
            <code>Rasio Pengeluaran = (Total Pengeluaran ÷ Total Pemasukan) × 100%</code>.
            Bagian <strong>Perhitungan Perpuluhan (10%)</strong> saat ini berstatus{' '}
            <em>Coming Soon</em> (belum dihitung otomatis).
          </li>
          <li>
            <strong>Diskusi Opsi via WhatsApp:</strong> Di tab <strong>Opsi</strong>, Anda dapat
            menambahkan tanggapan terstruktur (<em>Setuju / Pertanyaan / Alternatif / Catatan</em>)
            dengan nama penulis otomatis dari <strong>Data Diri</strong>, lalu menekan{' '}
            <strong>Salin WA</strong> untuk dibagikan ke keluarga/grup (format Base64 aman dari
            perubahan markdown WhatsApp) dan di-<em>merge</em> lewat <strong>Import WhatsApp</strong>.
          </li>
          <li>
            <strong>Operasi:</strong> Pemasukan/pengeluaran rutin harian &amp; kerja
            (Gaji, Bonus, Makan, Transportasi, Kesehatan, Hiburan).
          </li>
          <li>
            <strong>Investasi:</strong> Pembelian/penjualan aset produktif atau
            instrumen investasi (Saham, Reksadana, Deposito, Properti, Dividen/Hasil).
          </li>
          <li>
            <strong>Pendanaan:</strong> Arus kas pinjaman/modal (Terima Hutang, Bayar
            Cicilan Hutang, Beri Pinjaman/Piutang, Terima Pelunasan).
          </li>
        </ul>
      </div>

      <div>
        <p className="font-bold text-slate-900 dark:text-white">
          2. Rumus Perhitungan (Untuk Validasi):
        </p>
        <ul className="mt-1 list-disc space-y-1 pl-4">
          <li>
            <strong>Arus Kas Bersih (Net Cash Flow):</strong>{' '}
            <code>Total Pemasukan - Total Pengeluaran</code> (dihitung total maupun
            per pos Operasi, Investasi, Pendanaan).
          </li>
          <li>
            <strong>Alokasi Kategori (%):</strong>{' '}
            <code>(Total Kategori / Total Pengeluaran atau Pemasukan) × 100%</code>.
          </li>
          <li>
            <strong>Expected Benefit &amp; Opportunity Cost:</strong>{' '}
            <code>Expected = Skor × (Keyakinan% / 100)</code> (default keyakinan{' '}
            <code>100%</code>);{' '}
            <code>Opportunity Cost = max(Expected Dilepas) - Total Expected Diambil</code>.
            Dilengkapi penilaian <strong>Kemudahan Exit ke Cash (Likuiditas)</strong>.
          </li>
          <li>
            <strong>Hutang &amp; Piutang (Bunga Default 0%):</strong>{' '}
            <code>Bunga = Pokok × (Bunga% / 100)</code>;{' '}
            <code>Total Kewajiban = Pokok + Bunga</code>;{' '}
            <code>Sisa = max(0, Total Kewajiban - Total Cicilan)</code>. Status
            otomatis <em>Lunas</em> saat <code>Sisa = 0</code>.
          </li>
        </ul>
      </div>

      <p className="text-[11px] text-slate-600 dark:text-slate-300">
        Filter tanggal, jenis arus kas, tipe, kategori, dan pencarian di tab{' '}
        <strong>Dashboard</strong> &amp; <strong>Transaksi</strong> langsung
        memperbarui grafik dan daftar transaksi secara bersamaan.
      </p>
    </section>
  );
}

function BibleGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-1.5 font-bold text-amber-700 dark:text-amber-400">
        <BookHeart className="h-4 w-4" />
        <span>Cara Pakai Baca Alkitab</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Tab Catatan:</strong> Ketuk <strong>+ Catat</strong> untuk
          mengisi kitab, pasal/ayat, judul perikop, terjemahan (opsional), ringkasan,
          serta link sumber (IG/YouTube). Info penulis, tahun, konteks sejarah,
          geografis, dan tautan <em>Buka di Alkitab SABDA</em> otomatis tampil.
        </li>
        <li>
          <strong>Tab Baca Pasal (Split View SABDA &amp; Tafsir AI):</strong> Muat isi pasal
          Alkitab langsung dari <em>Alkitab SABDA</em> dan/atau ketuk{' '}
          <strong>Salin Prompt Tafsir AI</strong> lalu tempel hasilnya lewat{' '}
          <strong>Paste Hasil AI</strong> (penjelasan makna pasal berdasarkan konteks asli,
          perikop sebelum/sesudah, paralel PL/PB/Injil, &amp; studi kata bahasa asli Ibrani/Yunani).
          Jika keduanya aktif, layar terbagi <strong>kiri (SABDA) &amp; kanan (AI)</strong>; jika
          hanya satu yang aktif, tampil satu halaman penuh. Gunakan tombol{' '}
          <strong>&lt; / &gt;</strong> untuk menyembunyikan/menampilkan salah satu panel. Centang
          per <strong>ayat</strong>, per <strong>perikop</strong>, atau per <strong>pasal</strong>{' '}
          untuk mencatat progres 66 kitab, atau <strong>tekan lama (hold)</strong> ayat untuk
          catatan cepat.
        </li>
        <li>
          <strong>Tab Renungan:</strong> Muat e-Santapan Harian SABDA per tanggal dengan checkbox
          per paragraf. Isi <strong>Yang Didapat</strong> dan <strong>Komitmen</strong> lalu tekan{' '}
          <strong>Simpan &amp; Masuk Lesson Learnt</strong> agar otomatis tercatat di Lesson
          Learnt (kategori <em>Renungan</em>), gunakan <strong>Simpan Offline</strong> untuk
          menyimpan bacaan, atau ketuk <strong>Share Renungan</strong> untuk membagikan ajakan
          singkat beserta link sumber.
        </li>
        <li>
          <strong>Tab Argumen &amp; Bukti:</strong> Berada setelah tab <em>Panduan</em>, berisi
          2 kajian terreferensi: (1) bukti sejarah, manuskrip (Papirus 46, Papirus 75, 1QIsaᵃ),
          arkeologi (Sir William Ramsay), &amp; kebangkitan Kristus; serta (2) perbandingan
          sejarah Keempat Injil (Matius, Markus, Lukas, Yohanes) vs. Al-Quran (penanggalan
          naskah, saksi mata, dan catatan sejarawan abad ke-1–2 seperti Tacitus &amp; Yosefus).
        </li>
        <li>
          <strong>Tab Info Gereja:</strong> Direktori gereja lintas denominasi (wilayah Bandung:
          GRII, GKI, GII, HKBP, GBI) lengkap dengan filter kota, alamat (klik untuk{' '}
          <strong>Google Maps</strong>), website resmi, akun Instagram, dan jadwal ibadah.
        </li>
        <li>
          <strong>Tab Progres (Target, Hutang, &amp; Point):</strong> Atur jam baca harian dan
          target (pasal/perikop). Kekurangan harian tercatat sebagai <strong>Hutang</strong>;
          membaca melebihi target tidak mengurangi hutang, melainkan menjadi <strong>Point</strong>{' '}
          setelah seluruh hutang lunas. Lihat pula persentase baca Perjanjian Lama,
          Perjanjian Baru, Total 66 kitab, dan <em>streak</em> harian Anda.
        </li>
        <li>
          <strong>Tab Panduan:</strong> Jika baru mulai membaca Alkitab, isi form
          singkat untuk mendapat rekomendasi urutan kitab yang sesuai.
        </li>
      </ul>
    </section>
  );
}

function PlannerGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-1.5 font-bold text-sky-700 dark:text-sky-400">
        <CalendarClock className="h-4 w-4" />
        <span>Cara Pakai Jadwal & Todo</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Tab Jadwal:</strong> Untuk agenda dengan jam spesifik (sekali,
          harian, atau mingguan dengan tanggal mulai–akhir). Kegiatan selanjutnya
          dipisah dari daftar selesai/batal.
        </li>
        <li>
          <strong>Validasi Lewat Waktu &amp; Geser Otomatis:</strong> Jadwal aktif yang
          jamnya sudah lewat ditandai kuning agar Anda konfirmasi. Untuk{' '}
          <strong>Jadwal Wajib Isi Data Aplikasi</strong>, yang harian otomatis bergeser ke{' '}
          <strong>jam berikutnya (+1 jam)</strong> dan yang bulanan bergeser ke{' '}
          <strong>hari berikutnya (+1 hari)</strong>.
        </li>
        <li>
          <strong>Resolusi Bentrok Jadwal:</strong> Jika jadwal baru bertumpukan dengan jadwal
          lain, daftar jadwal yang bentrok ditampilkan. Anda bisa memilih{' '}
          <em>Tetap Simpan (Paralel)</em>, <em>Geser Jadwal Baru</em>, atau{' '}
          <em>Geser +1 Jam</em> pada jadwal yang sudah ada.
        </li>
        <li>
          <strong>Tab Todo &amp; Prinsip Waktu:</strong> Untuk tugas tanpa tanggal kaku
          (dilengkapi prioritas &amp; sub-checklist). Ketuk <strong>Jadwalkan</strong> kapan
          pun siap dikerjakan. Di bawah daftar Todo tersedia{' '}
          <strong>10 Prinsip Manajemen Waktu &amp; Todo</strong> yang dapat diurutkan
          prioritasnya atau disembunyikan sesuai kebutuhan Anda.
        </li>
      </ul>
    </section>
  );
}

function StudyGuide() {
  return (
    <section className="space-y-2.5 rounded-2xl border border-violet-200 bg-violet-50/40 p-3.5 dark:border-violet-900/60 dark:bg-violet-950/20">
      <div className="flex items-center gap-1.5 font-bold text-violet-700 dark:text-violet-300">
        <GraduationCap className="h-4 w-4" />
        <span>Cara Pakai Modul Belajar</span>
      </div>
      <ul className="list-disc space-y-1 pl-4">
        <li>
          <strong>Tab Pomodoro:</strong> Atur durasi fokus/istirahat (default 25/5
          menit) dan catat sesi fokus harian Anda.
        </li>
        <li>
          <strong>Tab Todo &amp; Kategori (Jurusan/Topik):</strong> Terbagi ke
          sub-halaman terpisah <em>Todo</em>, <em>Materi</em>, dan{' '}
          <em>Cari Modul</em> agar layar tetap ringkas. Saat Todo dikirim ke Jadwal
          atau Todo Umum, Todo tetap tersimpan dengan status{' '}
          <strong>Sudah Terjadwal</strong> / <strong>Sudah di Todo Umum</strong>.
          Sambungkan <em>Modul Belajar</em> ke <strong>Materi Menarik</strong>, lalu
          sambungkan <em>Todo</em> ke <strong>Materi Menarik</strong> tersebut agar
          Todo otomatis terhubung ke Modul Belajarnya.
        </li>
        <li>
          <strong>Tab Modul &amp; Reader:</strong> Daftar Modul dan halaman{' '}
          <em>Buat / Import Modul</em> dipisahkan. Di dalam Peta Jalan Sesi, sesi
          yang sudah di-import memiliki tombol <strong>Baca</strong> yang membuka
          halaman Reader khusus lengkap dengan tombol <strong>Tandai Selesai</strong>{' '}
          dan lanjut ke sesi berikutnya.
        </li>
      </ul>
      <p className="font-bold text-violet-800 dark:text-violet-300">
        Alur 3 Tahap Belajar Mandiri dengan AI Web:
      </p>
      <ol className="list-decimal space-y-1.5 pl-4">
        <li>
          <strong>Tahap 1 (Tab Prompt AI → Tahap 1):</strong> Isi topik apa saja,
          pilih kedalaman (SMP/SMA/S1/S2/Praktisi), lalu klik{' '}
          <em>Buat Starter Prompt 1</em> → <strong>Salin</strong> → kirim ke AI web
          (ChatGPT / Gemini / Claude).
        </li>
        <li>
          <strong>Tahap 2 (Tab Prompt AI → Tahap 2):</strong> <em>Copy</em> seluruh
          balasan JSON dari AI → <em>Paste</em> ke kotak <em>Import Form</em> di
          Tahap 2 → klik <strong>Bentuk Form</strong>. Anda dapat mengisi sebagian,
          menambah opsi sendiri, atau melewatinya karena <strong>semua kolom bersifat
          opsional</strong>:
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-slate-600 dark:text-slate-300">
            <li>
              <strong>Banyak opsional tidak diisi:</strong> AI lebih bebas mencari
              sudut pandang baru (<em>mengincar novelty</em>).
            </li>
            <li>
              <strong>Semua opsional diisi lengkap:</strong> hasil lebih{' '}
              <em>terfokus</em>, tetapi lebih mungkin ada hal di luar fokus tersebut
              yang terlewatkan.
            </li>
          </ul>
          Setelah itu klik <em>Buat Starter Prompt 2</em> → <strong>Salin</strong> dan
          kirim ke AI web untuk mendapat <strong>Daftar Modul (25 mnt/modul)</strong>.
        </li>
        <li>
          <strong>Tahap 3 (Tab Modul — Prompt Bertahap &amp; Reader):</strong>{' '}
          <em>Paste</em> Daftar Modul dari AI di Tab <strong>Modul</strong>. Ketuk{' '}
          <strong>Prompt Sesi 1</strong> (otomatis tersalin ke clipboard), kirim ke
          AI web, lalu tempel hasilnya di kotak upload untuk dibaca (mendukung{' '}
          <strong>LaTeX</strong> &amp; <strong>blok kode + salin</strong>). Ketuk{' '}
          <strong>Next</strong> untuk langsung menyalin prompt Sesi 2, 3, dst.
        </li>
      </ol>
    </section>
  );
}

function WorkoutGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
        <Dumbbell className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
        <span>Cara Pakai Modul Olahraga</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Isi Profil Kesehatan (Tab AI &amp; Cek):</strong> Lengkapi usia, berat/tinggi
          badan, target, dan riwayat cedera terlebih dahulu agar paket bawaan, panduan otot,
          dan estimasi nutrisi menyesuaikan kondisi tubuh Anda.
        </li>
        <li>
          <strong>Alur Prompt AI + Import JSON:</strong> Isi form{' '}
          <em>Cek Kondisi Sebelum Mulai</em> (jeda makan, tidur, pegal, cedera, data opsional{' '}
          <em>smart band</em>, &amp; target sesi), lalu ketuk{' '}
          <strong>Simpan Cek &amp; Salin Prompt AI</strong>. Kirim ke AI web, tempel balasan
          JSON-nya, tekan <strong>Pratinjau Daftar Gerakan AI</strong> untuk memilih gerakan via
          checkbox, lalu import ke Tab <strong>Sesi</strong>.
        </li>
        <li>
          <strong>Timer Sesi &amp; Rest:</strong> Pilih paket (Sistem / Custom / AI), tekan{' '}
          <strong>Start Sesi</strong>, pantau daftar gerakan sebelumnya, sedang berjalan, dan
          berikutnya. Hanya sesi yang memiliki set selesai dan disimpan yang masuk ke{' '}
          <strong>Riwayat Sesi</strong> (serta mudah dihapus jika salah tekan).
        </li>
        <li>
          <strong>Statistik, Todo, Foto Progres &amp; Panduan (Filter Alat):</strong> Lihat rekap
          total sesi, menit aktif, dan set di atas Riwayat. Tersedia panduan otot dengan filter{' '}
          <strong>Semua / Tanpa Alat / Pakai Alat</strong> serta jeda makan deterministik.
        </li>
      </ul>
    </section>
  );
}

function ProfileGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
        <UserCheck className="h-4 w-4 text-sky-600 dark:text-sky-400" />
        <span>Cara Pakai Data Diri Terpusat</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Data Diri Terpusat:</strong> Isi tanggal lahir (umur dihitung otomatis),
          berat/tinggi badan, target, riwayat cedera, &amp; kondisi gizi (maag, hipertensi, gula
          darah) sekali di sini agar dipakai bersama oleh modul <strong>Olahraga</strong> dan{' '}
          <strong>Makanan &amp; Minuman</strong>.
        </li>
        <li>
          <strong>Pemisahan Harian, Bulanan &amp; Foto Progres:</strong> Catat berat/tidur/energi
          di <strong>Data Harian</strong> dan evaluasi lingkar/target + <strong>Foto Progres
          Tubuh</strong> (pilih foto → preview → tekan <strong>Simpan Foto Progres</strong>, maks 1
          foto/bulan) di <strong>Data Bulanan</strong>. Ketuk foto atau riwayat kapan saja untuk
          melihat detail dan mengedit.
        </li>
        <li>
          <strong>Preferensi Jadwal Wajib &amp; Auto-Selesai:</strong> Atur jam pengisian data
          harian &amp; tanggal evaluasi bulanan lalu ketuk <strong>Sinkronkan ke Jadwal</strong>.
          Di Jadwal, ketuk <strong>Selesaikan</strong> untuk membuka form Data Diri — jadwal
          otomatis selesai begitu form disimpan.
        </li>
        <li>
          <strong>Waktu Pakai &amp; Estimasi Jadwal:</strong> Kartu di Beranda otomatis mencatat
          jam buka–tutup aplikasi per 12 jam (Pagi &lt;12:00 dan Malam 12:00–24:00) dalam 2 mode
          tampilan (<strong>Garis Jam 12j</strong> &harr; <strong>Mode Akumulasi</strong>) untuk
          memperkirakan kebutuhan waktu renungan pagi &amp; evaluasi malam Anda.
        </li>
        <li>
          <strong>API Key Gemini Pribadi (Opsional):</strong> Anda dapat memasukkan API Key gratis
          dari <code>aistudio.google.com</code> (lihat tombol <strong>Cara Dapat Key</strong> —
          jika diminta <em>Choose an imported project</em>, cukup klik <strong>Create project</strong>{' '}
          langsung di dialog AI Studio tersebut tanpa perlu buka Google Cloud Console). Jika tidak
          diisi, seluruh fitur tetap berjalan normal lewat salin-tempel manual.
        </li>
      </ul>
    </section>
  );
}

function NutritionGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
        <Utensils className="h-4 w-4 text-amber-600 dark:text-amber-400" />
        <span>Cara Pakai Makanan &amp; Minuman</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Cari via Open Food Facts API (Tanpa Akun &amp; Gratis):</strong> Anda tidak
          perlu membuat akun atau memasukkan API key. Di bagian paling atas Tab{' '}
          <strong>Catat</strong>, Anda bisa <strong>Scan Barcode</strong> (via kamera bila
          didukung perangkat), ketik <strong>Kode Barcode</strong>, atau cari{' '}
          <strong>Nama Makanan</strong>, lalu centang beberapa produk sekaligus untuk dicatat
          bersama jam makannya.
        </li>
        <li>
          <strong>Makanan Tanpa Merk (Sate, Warteg), Estimasi AI, &amp; Air 100ml:</strong> Di
          bawah bagian API tersedia Katalog Lokal Indonesia offline, tombol{' '}
          <strong>+ Estimasi AI</strong> (form opsional untuk memperkirakan nutrisi makanan tak
          bermerek via prompt AI &rarr; daftar checkbox), dan tombol <strong>+ Manual</strong>.
          Untuk air minum, gunakan tombol <strong>&minus; / +</strong> kelipatan <strong>100ml</strong>{' '}
          lalu tekan <strong>Catat Air</strong> agar tidak salah pencatatan.
        </li>
        <li>
          <strong>Tracker Selisih, Dampak Kurang/Lebih, &amp; Jeda Olahraga:</strong> Tab{' '}
          <strong>Dampak &amp; Saran</strong> menampilkan selisih target (kurang berapa) dan sisa
          kuota batas aman (masih boleh berapa / berlebih berapa), dampak kekurangan maupun
          kelebihan nutrisi, saran menu ditambah/dihindari, serta penyesuaian olahraga. Jam makan
          terakhir Anda juga otomatis dibaca oleh modul <strong>Olahraga</strong> untuk menghitung
          jeda waktu aman sebelum latihan (60–90 menit setelah makan berat ≥300 kcal, 30–40 menit
          setelah camilan ringan).
        </li>
        <li>
          <strong>Form Prompt AI &amp; Update Otomatis:</strong> Tab <strong>AI &amp; Rumus</strong>{' '}
          menyediakan form terstruktur (keluhan, preferensi, bahan/budget). Saat saran AI atau
          rekomendasi makanan ditandai <strong>Sudah</strong>, asupannya otomatis tercatat sehingga
          batas konsumsi dan dampak hari ini langsung terupdate. (Fitur{' '}
          <em>Todo Makan</em> sementara bertanda <strong>Coming Soon</strong>).
        </li>
      </ul>
    </section>
  );
}

function SmartBandGuide() {
  return (
    <section className="space-y-2.5 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
        <Watch className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
        <span>Panduan, Template CSV &amp; Rumus Smart Band</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>100% Manual &amp; Opsional:</strong> Jika tidak memiliki smart band/smartwatch,
          Anda boleh mengosongkannya — modul lain tetap berjalan normal dan menuliskan{' '}
          <em>&ldquo;Tidak ada data smart band&rdquo;</em>.
        </li>
        <li>
          <strong>Rumus Skor Kesiapan (0–100):</strong> Dasar <strong>75</strong>; selisih
          durasi tidur terhadap target menambah/mengurangi hingga ±15 poin{' '}
          <code>round((tidur - target) × 8)</code>; Resting HR naik ≥5 bpm dari rata-rata 7 hari
          dikurangi <strong>10 poin</strong>; SpO2 &lt;95% dikurangi <strong>15 poin</strong>;
          skor stres &gt;60 dikurangi 10 poin (&lt;30 ditambah 5 poin).
        </li>
        <li>
          <strong>Sleep Debt (7 Hari):</strong>{' '}
          <code>Σ max(0, TargetTidur - TidurAktual)</code>.
        </li>
      </ul>
      <div className="space-y-1.5 pt-1">
        <p className="font-semibold text-slate-800 dark:text-slate-200">
          Contoh Format CSV (selain <code>date</code> opsional):
        </p>
        <pre className="overflow-x-auto rounded-xl bg-slate-900 p-2 font-mono text-[10px] text-slate-100">
          {SMART_BAND_CSV_TEMPLATE}
        </pre>
        <button
          type="button"
          onClick={downloadSmartBandCsvTemplate}
          className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download Template CSV</span>
        </button>
      </div>
    </section>
  );
}

function PromptBuilderGuide() {
  return (
    <section className="space-y-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3.5 dark:border-indigo-900/60 dark:bg-indigo-950/20">
      <div className="flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
        <Sparkles className="h-4 w-4" />
        <span>Cara Pakai Prompt Studio</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Tab Rakit Prompt:</strong> Isi Tugas Utama, catat <em>Lampiran File</em> beserta
          kegunaannya (file langsung dilampirkan saat kirim ke AI web), lalu pilih{' '}
          <strong>0, 1, atau banyak</strong> preset dari berbagai kategori (<em>Framework</em>,{' '}
          <em>Rules</em>, <em>Pipelines</em>, <em>Skills</em>, <em>Format Output</em>,{' '}
          <em>Contoh Baik/Buruk</em>).
        </li>
        <li>
          <strong>Isian Form Dinamis:</strong> Jika Rule/Pipeline yang dipilih meminta detail
          tambahan (mis. format laporan, format sitasi, atau audiens CG), kolom pengisiannya
          otomatis muncul sebelum prompt dirakit.
        </li>
        <li>
          <strong>Tab Pustaka &amp; Bagikan:</strong> Gunakan <strong>Salin Paket</strong> atau{' '}
          <strong>Salin Bagikan</strong> untuk mengirim preset/template ke teman, dan{' '}
          <strong>Import dari Teman</strong> untuk menempelkan preset dari orang lain (struktur
          JSON otomatis di-parsing ke pustaka Anda). Template utuh juga bisa di-<strong>Edit</strong>{' '}
          kapan saja untuk mengubah kombinasi Skill/Rule/Framework-nya.
        </li>
        <li>
          <strong>Tab Buat Komponen:</strong> Buat komponen baru lewat Form Terstruktur (termasuk
          menambahkan pertanyaan form dinamis <code>{'{{key}}'}</code>) atau lewat{' '}
          <strong>Generate via AI Web</strong> (AI bisa membuat lebih dari 1 Skill/Rule/Framework
          sekaligus).
        </li>
        <li>
          <strong>Tab Review AI (2 Session Terisolasi A &amp; B):</strong> Session A menghasilkan
          jawaban awal dengan tampilan rapi (Markdown &amp; rumus matematika otomatis terformat) dan
          tombol <strong>Salin Output</strong>. Saat menilai di Tab Review AI, penilaian dijalankan
          pada <strong>Session B yang terpisah</strong> (tanpa riwayat Session A agar objektif),
          lalu hasil kritik maupun <strong>Prompt Baru</strong> dari Session B dapat langsung
          dikirim kembali ke <strong>Session Awal (A)</strong> untuk menyempurnakan jawaban — atau
          disalin manual bila tanpa API Key.
        </li>
      </ul>
    </section>
  );
}

function NotesGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-teal-700 dark:text-teal-300">
        <StickyNote className="h-4 w-4" />
        <span>Cara Pakai Notes Biasa</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          Ketuk <strong>+ Catatan</strong> untuk menulis catatan bebas beserta kategori, tag
          (dipisah koma), sumber/konteks, dan opsi <strong>Pin</strong> agar selalu di paling atas.
        </li>
        <li>
          Setiap catatan otomatis menyimpan metadata <strong>Last Update (Terakhir Diubah)</strong>,
          waktu dibuat, kategori, dan jumlah kata/karakter yang bisa dilihat saat mengetuk catatan.
        </li>
      </ul>
    </section>
  );
}

function BooksGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-indigo-700 dark:text-indigo-300">
        <Library className="h-4 w-4" />
        <span>Cara Pakai Perpustakaan Buku</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          Tampilan awal menampilkan daftar <strong>Judul Buku</strong> per kategori (termasuk
          buku bawaan <strong>BAGAIMANAKAN NASIBKU?</strong>, <strong>APA ITU WAKTU?</strong>,{' '}
          <strong>Siapa Bilang Saya Orang Berdosa?</strong>,{' '}
          <strong>Argumen &amp; Bukti Sejarah Kebenaran Injil Keselamatan</strong>, dan{' '}
          <strong>Perbandingan Sejarah: Keempat Injil vs. Al-Quran</strong>).
        </li>
        <li>
          Gunakan kolom pencarian atau chip <strong>Tag</strong> untuk mencari buku berdasarkan{' '}
          <strong>kategori, judul, tag, atau isi</strong>. Saat menambah buku baru, tag dibuat
          otomatis jika dikosongkan.
        </li>
        <li>
          Ketuk judul buku untuk membuka isinya halaman demi halaman lengkap dengan tombol{' '}
          <strong>Sebelumnya / Berikutnya</strong> atau lompat halaman. Buku yang memiliki{' '}
          <strong>Video Penjelasan</strong> akan menampilkan pemutar video online di bagian atas
          bacaan.
        </li>
        <li>
          Gunakan tombol <strong>+ Kategori</strong> dan <strong>+ Buku</strong> untuk menambah
          kategori atau buku baru (pisahkan antar halaman dengan <code>---</code>). Kategori kosong
          dapat dihapus kapan saja.
        </li>
        <li>
          Buku bertanda <strong>Terkunci</strong> hanya dapat dibuka oleh Admin atau email Google
          yang telah didaftarkan Admin melalui panel <em>Kelola Pengguna</em>.
        </li>
      </ul>
    </section>
  );
}

function MistakeTrackerGuide() {
  return (
    <section className="space-y-2.5 rounded-2xl border border-rose-200 bg-rose-50/40 p-3.5 dark:border-rose-900/60 dark:bg-rose-950/20">
      <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-300">
        <ShieldAlert className="h-4 w-4" />
        <span>Cara Pakai Tracker Kesalahan / Dosa</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Tab Bacaan Dosa:</strong> Menampilkan traktat{' '}
          <strong>Siapa Bilang Saya Orang Berdosa?</strong> (STEMI / GRII — Pdt. Dr. Stephen Tong)
          lengkap dengan ajakan doa sebelum membaca, tautan sumber GRII, catatan netralitas &amp;
          standar Alkitab, serta tombol menuju <em>Argumen &amp; Bukti Alkitab</em>.
        </li>
        <li>
          <strong>Tab Catat:</strong> Ketuk <strong>+</strong> / <strong>-</strong> kapan pun
          dalam sehari untuk menghitung berapa kali suatu kesalahan/dosa terulang. Ketuk{' '}
          <strong>+ Pilihan Baru</strong> untuk menambah daftar kesalahan sendiri.
        </li>
        <li>
          <strong>Tab Rekap &amp; Ulang:</strong> Pantau frekuensi pengulangan per pilihan untuk
          hari ini, 7 hari, 30 hari, dan total keseluruhan.
        </li>
        <li>
          <strong>Tab Pengingat &amp; Pilihan:</strong> Atur jam <strong>Doa Malam &amp; Pengakuan Dosa</strong>{' '}
          (default <code>21:00</code>) serta jadwal <strong>Doa &amp; Renungan Pagi</strong>{' '}
          (memilih sumber renungan seperti Aplikasi Baca Alkitab, Rencana 3 Tahun/GKI, atau buku
          pribadi), lalu sinkronkan ke Jadwal &amp; Todo. Tersedia pula tombol{' '}
          <strong>Buat Doa Pengakuan Dosa &amp; Ucapan Syukur</strong> berstruktur Doa Bapa Kami.
        </li>
      </ul>
    </section>
  );
}

function GamesGuide() {
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 p-3.5 dark:border-slate-800">
      <div className="flex items-center gap-2 font-bold text-fuchsia-700 dark:text-fuchsia-300">
        <span>Panduan Kumpulan Game — Game Dito</span>
      </div>
      <ul className="list-disc space-y-1.5 pl-4">
        <li>
          <strong>Login &amp; Undangan:</strong> Pemain mendaftarkan email dan masuk lewat menu Akun.
          Host membuat room dan mengundang pemain terdaftar (2–7 pemain). Gunakan tombol{' '}
          <strong>Salin Undangan</strong> untuk mengajak teman baru.
        </li>
        <li>
          <strong>Notifikasi, Lobby, &amp; Spectator:</strong> Pemain yang diundang menerima
          notifikasi di HP dan di dalam aplikasi. Selama masih ada lobby/game aktif, tidak bisa
          membuat lobby baru. Semua pemain yang sudah <strong>Accept</strong> terlihat di Lobby, dan
          host atau pemain yang sudah accept bisa menekan <strong>Mulai Game</strong>. Teman yang
          diundang tetapi belum bergabung saat game dimulai otomatis masuk sebagai{' '}
          <strong>Spectator</strong> (bisa melihat kartu tiap pemain dan log permintaan).
        </li>
        <li>
          <strong>Aturan Main:</strong> 52 kartu remi tanpa Joker (masing-masing 7 kartu, urutan
          giliran acak periodik). Pada giliran Anda, tanyakan 1 kartu spesifik ke 1 lawan (hanya
          untuk angka/huruf yang sudah Anda pegang dan jenis yang belum Anda miliki). Jika benar,
          kartu berpindah dan Anda boleh menebak lagi; jika salah, ambil 1 kartu cangkul (bila
          masih ada) dan giliran berpindah.
        </li>
        <li>
          <strong>Paket 4-Sama &amp; Leaderboard:</strong> 4 kartu dengan angka/huruf yang sama
          otomatis terbuka di meja. Pemenang adalah pemilik paket terbanyak dan langsung tercatat di
          Leaderboard server.
        </li>
      </ul>
    </section>
  );
}
