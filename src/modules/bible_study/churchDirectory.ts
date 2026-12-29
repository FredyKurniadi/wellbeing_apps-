import type { ChurchInfoItem } from './types';

export const BUILTIN_CHURCHES: ChurchInfoItem[] = [
  {
    id: 'church_grii_bandung',
    name: 'GRII Bandung (Gereja Reformed Injili Indonesia)',
    denomination: 'Reformed Injili (GRII)',
    city: 'Bandung',
    location: 'Jl. Moh. Toha No. 229, Bandung',
    websiteUrl: 'https://griibandung.org/',
    instagramUrl: 'https://www.instagram.com/griibdg/',
    isBuiltIn: true,
    schedules: [
      { id: 'sch_grii_1', label: 'Kebaktian Umum 1', day: 'Minggu', time: '07:30 WIB' },
      { id: 'sch_grii_2', label: 'Kebaktian Umum 2 & Sekolah Minggu', day: 'Minggu', time: '10:00 WIB' },
      { id: 'sch_grii_3', label: 'Kebaktian Umum 3', day: 'Minggu', time: '16:00 WIB' },
      { id: 'sch_grii_4', label: 'Pemahaman Alkitab (PA)', day: 'Rabu', time: '19:00 WIB' },
      { id: 'sch_grii_5', label: 'Persekutuan Doa', day: 'Sabtu', time: '07:00 WIB' },
      { id: 'sch_grii_6', label: 'Persekutuan Pemuda Reformed', day: 'Sabtu', time: '17:00 WIB' }
    ],
    notes: 'Jadwal dapat berubah mengikuti warta jemaat resmi GRII Bandung.',
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z'
  },
  {
    id: 'church_gki_maulana_yusuf',
    name: 'GKI Maulana Yusuf Bandung',
    denomination: 'Gereja Kristen Indonesia (GKI)',
    city: 'Bandung',
    location: 'Jl. Maulana Yusuf No. 20, Citarum, Bandung Wetan, Kota Bandung 40115',
    websiteUrl: 'https://gkimy.or.id/',
    instagramUrl: 'https://www.instagram.com/gkimy20/',
    isBuiltIn: true,
    schedules: [
      { id: 'sch_gkimy_1', label: 'Ibadah Minggu 1', day: 'Minggu', time: '07:30 WIB' },
      { id: 'sch_gkimy_2', label: 'Ibadah Minggu 2', day: 'Minggu', time: '10:00 WIB' },
      { id: 'sch_gkimy_3', label: 'Ibadah Minggu 3', day: 'Minggu', time: '15:30 WIB' }
    ],
    notes: 'Cek warta jemaat atau Instagram @gkimy20 untuk pembaruan agenda.',
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z'
  },
  {
    id: 'church_gii_hit_dago',
    name: 'GII Hok Im Tong Dago',
    denomination: 'Gereja Injili Indonesia (GII)',
    city: 'Bandung',
    location: 'Jl. Cikapayang No. 2–4, Lebak Siliwangi, Coblong, Kota Bandung 40116',
    websiteUrl: 'https://giihitdago.com/',
    instagramUrl: 'https://www.instagram.com/giihitdago/',
    isBuiltIn: true,
    schedules: [
      { id: 'sch_giidago_1', label: 'Kebaktian Umum 1', day: 'Minggu', time: '06:00 WIB' },
      { id: 'sch_giidago_2', label: 'Kebaktian Umum 2', day: 'Minggu', time: '07:30 WIB' },
      { id: 'sch_giidago_3', label: 'Kebaktian Umum 3', day: 'Minggu', time: '10:00 WIB' },
      { id: 'sch_giidago_4', label: 'Kebaktian Umum 4', day: 'Minggu', time: '17:00 WIB' }
    ],
    notes: 'Tersedia pula ibadah anak (Sweety Kids) & remaja pada jam tertentu.',
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z'
  },
  {
    id: 'church_gii_hit_gardujati',
    name: 'GII Hok Im Tong Gardujati',
    denomination: 'Gereja Injili Indonesia (GII)',
    city: 'Bandung',
    location: 'Jl. Gardujati No. 51, Bandung, Jawa Barat 40181',
    websiteUrl: 'https://hokimtong.org/',
    instagramUrl: 'https://www.instagram.com/giihit/',
    isBuiltIn: true,
    schedules: [
      { id: 'sch_giigj_1', label: 'Kebaktian Umum 1', day: 'Minggu', time: '06:00 WIB' },
      { id: 'sch_giigj_2', label: 'Kebaktian Umum 2', day: 'Minggu', time: '07:30 WIB' },
      { id: 'sch_giigj_3', label: 'Kebaktian Umum 3', day: 'Minggu', time: '10:00 WIB', note: 'Mandarin & Hokkian' },
      { id: 'sch_giigj_4', label: 'Kebaktian Umum 4', day: 'Minggu', time: '17:00 WIB' },
      { id: 'sch_giigj_5', label: 'Kebaktian Doa Mid-Week', day: 'Rabu', time: '17:00 & 19:00 WIB' }
    ],
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z'
  },
  {
    id: 'church_hkbp_bandung_riau',
    name: 'HKBP Bandung Ressort Bandung (Riau / Martadinata)',
    denomination: 'Huria Kristen Batak Protestan (HKBP)',
    city: 'Bandung',
    location: 'Jl. L.L.R.E. Martadinata No. 96, Bandung, Jawa Barat 40114',
    websiteUrl: 'https://www.hkbpbandung.org/',
    instagramUrl: 'https://www.instagram.com/nhkbpbandung/',
    isBuiltIn: true,
    schedules: [
      { id: 'sch_hkbp_1', label: 'Ibadah Umum Pagi', day: 'Minggu', time: '07:00 WIB' },
      { id: 'sch_hkbp_2', label: 'Ibadah Umum Siang (Live Streaming)', day: 'Minggu', time: '10:00 WIB' },
      { id: 'sch_hkbp_3', label: 'Ibadah Umum Sore', day: 'Minggu', time: '15:00 WIB', note: 'Bahasa Indonesia' },
      { id: 'sch_hkbp_4', label: 'Ibadah Umum Malam', day: 'Minggu', time: '18:00 WIB' }
    ],
    notes: 'Penggunaan bahasa Batak / Indonesia mengikuti tingting mingguan gereja.',
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z'
  },
  {
    id: 'church_gbi_sukawarna',
    name: 'GBI Sukawarna Bandung (Aruna & Baranangsiang)',
    denomination: 'Gereja Bethel Indonesia (GBI)',
    city: 'Bandung',
    location: 'Jl. Aruna No. 19 & Jl. Baranangsiang No. 8 (ITC Kosambi), Bandung',
    websiteUrl: 'https://gbisukawarna.org/',
    instagramUrl: 'https://www.instagram.com/gbisukawarna/',
    isBuiltIn: true,
    schedules: [
      { id: 'sch_gbi_1', label: 'Ibadah Raya Baranangsiang 1', day: 'Minggu', time: '07:00 WIB' },
      { id: 'sch_gbi_2', label: 'Ibadah Raya Baranangsiang 2', day: 'Minggu', time: '09:00 WIB' },
      { id: 'sch_gbi_3', label: 'Ibadah Raya Baranangsiang 3', day: 'Minggu', time: '11:15 WIB' },
      { id: 'sch_gbi_4', label: 'Ibadah Raya Baranangsiang 4', day: 'Minggu', time: '15:00 WIB' },
      { id: 'sch_gbi_5', label: 'Evening Church Baranangsiang', day: 'Minggu', time: '17:00 WIB' }
    ],
    notes: 'Cabang Aruna juga memiliki ibadah pagi hingga sore; cek @gbisukawarna untuk jadwal terkini.',
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z'
  }
];
