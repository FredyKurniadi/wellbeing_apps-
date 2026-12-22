import type { BibleBookMeta } from './types';

export const BIBLE_BOOKS: readonly BibleBookMeta[] = [
  // PERJANJIAN LAMA (39 Kitab)
  {
    id: 'kejadian',
    order: 1,
    name: 'Kejadian',
    testament: 'PL',
    chapters: 50,
    author: 'Musa (tradisi Pentateukh)',
    writtenYear: '± 1445–1405 SM',
    historicalContext: 'Mencatat asal-usul alam semesta, kejatuhan manusia, air bah, serta era para bapa leluhur (Abraham, Ishak, Yakub, Yusuf) sebelum Israel menjadi bangsa di Mesir.',
    geographicalContext: 'Membentang dari Mesopotamia (Ur Kasdim, Haran), tanah Kanaan (Sikhem, Hebron, Bersyeba), hingga delta Sungai Nil di Mesir (Gosyen).'
  },
  {
    id: 'keluaran',
    order: 2,
    name: 'Keluaran',
    testament: 'PL',
    chapters: 40,
    author: 'Musa',
    writtenYear: '± 1445–1405 SM',
    historicalContext: 'Pembebasan bangsa Israel dari perbudakan Mesir, pemberian Sepuluh Perintah Allah di Gunung Sinai, dan pembangunan Kemah Suci.',
    geographicalContext: 'Delta timur Mesir (Raamses, Pitom), Laut Teberau, hingga Semenanjung Sinai (Gunung Sinai/Horeb).'
  },
  {
    id: 'imamat',
    order: 3,
    name: 'Imamat',
    testament: 'PL',
    chapters: 27,
    author: 'Musa',
    writtenYear: '± 1445–1405 SM',
    historicalContext: 'Peraturan ibadah, sistem korban, kekudusan imam dan umat Israel saat berkemah di kaki Gunung Sinai.',
    geographicalContext: 'Padang gurun di kaki Gunung Sinai (Semenanjung Sinai).'
  },
  {
    id: 'bilangan',
    order: 4,
    name: 'Bilangan',
    testament: 'PL',
    chapters: 36,
    author: 'Musa',
    writtenYear: '± 1445–1405 SM',
    historicalContext: 'Pengembaraan generasi Israel selama 40 tahun di padang gurun akibat ketidaktaatan di Kadesh-Barnea hingga siap masuk Kanaan.',
    geographicalContext: 'Dari Gunung Sinai menuju Kadesh-Barnea (Negev), Edom, hingga Dataran Moab di seberang Sungai Yordan (dekat Yerikho).'
  },
  {
    id: 'ulangan',
    order: 5,
    name: 'Ulangan',
    testament: 'PL',
    chapters: 34,
    author: 'Musa (penutup oleh Yosua/penulis lain)',
    writtenYear: '± 1405 SM',
    historicalContext: 'Khotbah perpisahan Musa kepada generasi baru Israel untuk memperbarui perjanjian sebelum menyeberang ke Tanah Perjanjian.',
    geographicalContext: 'Dataran Moab di sebelah timur Sungai Yordan dan Gunung Nebo (tempat Musa wafat).'
  },
  {
    id: 'yosua',
    order: 6,
    name: 'Yosua',
    testament: 'PL',
    chapters: 24,
    author: 'Yosua (dan catatan imam kemudian)',
    writtenYear: '± 1400–1375 SM',
    historicalContext: 'Penaklukan tanah Kanaan dan pembagian wilayah pusaka kepada 12 suku Israel setelah wafatnya Musa.',
    geographicalContext: 'Sungai Yordan, Yerikho, Ai, Pegunungan Tengah Kanaan, Lembah Ayalon, Hazor di utara, dan Sikhem.'
  },
  {
    id: 'hakim_hakim',
    order: 7,
    name: 'Hakim-hakim',
    testament: 'PL',
    chapters: 21,
    author: 'Tidak diketahui (tradisi: Samuel)',
    writtenYear: '± 1050–1000 SM',
    historicalContext: 'Masa krisis pasca-Yosua ketika Israel belum punya raja; siklus dosa, penindasan bangsa sekitar, seruan tobat, dan pembebasan oleh para hakim.',
    geographicalContext: 'Tersebar di berbagai wilayah suku Israel di Kanaan: Lembah Yizreel, Gilead (timur Yordan), hingga dataran Filistin di pesisir barat.'
  },
  {
    id: 'rut',
    order: 8,
    name: 'Rut',
    testament: 'PL',
    chapters: 4,
    author: 'Tidak diketahui (tradisi: Samuel)',
    writtenYear: '± 1000 SM',
    historicalContext: 'Kisah kesetiaan di tengah masa kelaparan zaman Hakim-hakim yang menjadi cikal bakal garis keturunan Raja Daud.',
    geographicalContext: 'Tanah Moab (timur Laut Mati) dan Betlehem di wilayah suku Yehuda.'
  },
  {
    id: '1_samuel',
    order: 9,
    name: '1 Samuel',
    testament: 'PL',
    chapters: 31,
    author: 'Samuel, Natan, dan Gad (kompilasi)',
    writtenYear: '± 930–722 SM',
    historicalContext: 'Transisi dari era Hakim-hakim menuju kerajaan Israel di bawah Raja Saul dan kebangkitan Daud di tengah ancaman bangsa Filistin.',
    geographicalContext: 'Silo, Rama, Gibea, Lembah Ela (Daud vs Goliat), dan padang gurun Yehuda (En-Gedi, Zif).'
  },
  {
    id: '2_samuel',
    order: 10,
    name: '2 Samuel',
    testament: 'PL',
    chapters: 24,
    author: 'Natan, Gad, dan penyusun istana',
    writtenYear: '± 930–722 SM',
    historicalContext: 'Pemerintahan Raja Daud atas seluruh Israel, penetapan Yerusalem sebagai ibu kota, perjanjian Daud, hingga konflik keluarga (Absalom).',
    geographicalContext: 'Hebron (ibu kota awal Yehuda), Yerusalem (Kota Daud), serta wilayah seberang Yordan (Mahanaim).'
  },
  {
    id: '1_raja_raja',
    order: 11,
    name: '1 Raja-raja',
    testament: 'PL',
    chapters: 22,
    author: 'Tidak diketahui (tradisi: Yeremia)',
    writtenYear: '± 560–540 SM',
    historicalContext: 'Masa kejayaan Salomo dan pembangunan Bait Suci, lalu pecahnya kerajaan menjadi Israel (Utara) dan Yehuda (Selatan), serta pelayanan Nabi Elia.',
    geographicalContext: 'Yerusalem (Bait Suci), Samaria (ibu kota Utara), Gunung Karmel, hingga Fenisia (Sarfat).'
  },
  {
    id: '2_raja_raja',
    order: 12,
    name: '2 Raja-raja',
    testament: 'PL',
    chapters: 25,
    author: 'Tidak diketahui (tradisi: Yeremia)',
    writtenYear: '± 560–540 SM',
    historicalContext: 'Pelayanan Elisa, kejatuhan Kerajaan Utara oleh Asyur (722 SM), dan kejatuhan Yerusalem oleh Babel (586 SM) akibat penyembahan berhala.',
    geographicalContext: 'Samaria, Yerusalem, Asyur (Niniwe), dan Babel (Mesopotamia).'
  },
  {
    id: '1_tawarikh',
    order: 13,
    name: '1 Tawarikh',
    testament: 'PL',
    chapters: 29,
    author: 'Ezra (tradisi Kronik)',
    writtenYear: '± 450–400 SM',
    historicalContext: 'Ditulis bagi umat yang pulang dari pembuangan untuk mengingatkan garis keturunan dan fokus ibadah Daud bagi Bait Suci.',
    geographicalContext: 'Yerusalem sebagai pusat ibadah umat Yehuda pasca-pembuangan.'
  },
  {
    id: '2_tawarikh',
    order: 14,
    name: '2 Tawarikh',
    testament: 'PL',
    chapters: 36,
    author: 'Ezra (tradisi Kronik)',
    writtenYear: '± 450–400 SM',
    historicalContext: 'Sejarah raja-raja Yehuda dari Salomo hingga dekrit Raja Koresh dari Persia yang mengizinkan pemulangan ke Yerusalem.',
    geographicalContext: 'Yerusalem, Kerajaan Yehuda, hingga wilayah kekaisaran Babel dan Persia.'
  },
  {
    id: 'ezra',
    order: 15,
    name: 'Ezra',
    testament: 'PL',
    chapters: 10,
    author: 'Ezra',
    writtenYear: '± 450–400 SM',
    historicalContext: 'Gelombang kepulangan umat Yahudi dari pembuangan Babel (di bawah Zerubabel lalu Ezra) untuk membangun kembali Bait Suci dan pembaruan Taurat.',
    geographicalContext: 'Dari Babel menuju Yerusalem (provinsi Yehuda di bawah Kekaisaran Persia).'
  },
  {
    id: 'nehemia',
    order: 16,
    name: 'Nehemia',
    testament: 'PL',
    chapters: 13,
    author: 'Nehemia',
    writtenYear: '± 430–400 SM',
    historicalContext: 'Pembangunan kembali tembok Yerusalem dalam 52 hari di tengah perlawanan politik lokal, diikuti reformasi sosial dan rohani.',
    geographicalContext: 'Susa (ibu kota musim dingin Persia) dan kota Yerusalem beserta tembok serta gerbang-gerbangnya.'
  },
  {
    id: 'ester',
    order: 17,
    name: 'Ester',
    testament: 'PL',
    chapters: 10,
    author: 'Tidak diketahui',
    writtenYear: '± 450–350 SM',
    historicalContext: 'Penyelamatan umat Yahudi di perantauan Kekaisaran Persia pada zaman Raja Ahasyweros (Xerxes I) yang melahirkan hari raya Purim.',
    geographicalContext: 'Benteng Susa (Persia / Iran modern) dan 127 provinsi kekaisaran Persia.'
  },
  {
    id: 'ayub',
    order: 18,
    name: 'Ayub',
    testament: 'PL',
    chapters: 42,
    author: 'Tidak diketahui',
    writtenYear: 'Latar era patriarkal; penulisan ± abad ke-6–4 SM',
    historicalContext: 'Pergulatan teologis tentang penderitaan orang benar, keadilan Allah, dan kedaulatan Tuhan atas ciptaan.',
    geographicalContext: 'Tanah Us (diperkirakan di sebelah timur/tenggara Kanaan, dekat Edom atau Aram).'
  },
  {
    id: 'mazmur',
    order: 19,
    name: 'Mazmur',
    testament: 'PL',
    chapters: 150,
    author: 'Daud, Asaf, bani Korah, Salomo, Musa, dll.',
    writtenYear: '± 1400–400 SM (kompilasi pasca-pembuangan)',
    historicalContext: 'Kumpulan nyanyian liturgi, ratapan, ucapan syukur, dan doa umat Israel lintas generasi dalam suka maupun krisis.',
    geographicalContext: 'Berpusat pada ibadah di Sion/Yerusalem, dengan latar pengungsian Daud di padang gurun Yehuda.'
  },
  {
    id: 'amsal',
    order: 20,
    name: 'Amsal',
    testament: 'PL',
    chapters: 31,
    author: 'Salomo, Agur, Lemuel, dan orang bijak',
    writtenYear: '± 950–700 SM',
    historicalContext: 'Pendidikan hikmat praktis istana dan keluarga Israel tentang takut akan Tuhan sebagai permulaan pengetahuan.',
    geographicalContext: 'Yerusalem dan lingkungan istana Kerajaan Yehuda.'
  },
  {
    id: 'pengkhotbah',
    order: 21,
    name: 'Pengkhotbah',
    testament: 'PL',
    chapters: 12,
    author: 'Tradisi: Salomo (Qohelet)',
    writtenYear: '± 935 SM (atau pasca-pembuangan ± abad ke-5 SM)',
    historicalContext: 'Refleksi filosofis tentang kesia-siaan hidup tanpa Tuhan dan pentingnya menikmati pemberian Allah dengan takut akan Dia.',
    geographicalContext: 'Yerusalem.'
  },
  {
    id: 'kidung_agung',
    order: 22,
    name: 'Kidung Agung',
    testament: 'PL',
    chapters: 8,
    author: 'Salomo',
    writtenYear: '± 960 SM',
    historicalContext: 'Puisi cinta dan pernikahan yang merayakan keindahan kasih antara suami dan istri sebagai karunia Allah.',
    geographicalContext: 'Yerusalem, En-Gedi, Saro, dan pegunungan Libanon/Gilead.'
  },
  {
    id: 'yesaya',
    order: 23,
    name: 'Yesaya',
    testament: 'PL',
    chapters: 66,
    author: 'Nabi Yesaya bin Amos',
    writtenYear: '± 740–680 SM',
    historicalContext: 'Nubuat penghakiman atas Yehuda dan bangsa-bangsa saat ancaman Asyur, serta penghiburan tentang Hamba Tuhan dan Mesias.',
    geographicalContext: 'Yerusalem, Kerajaan Yehuda, menghadapi ancaman Asyur (Niniwe) dan Babel.'
  },
  {
    id: 'yeremia',
    order: 24,
    name: 'Yeremia',
    testament: 'PL',
    chapters: 52,
    author: 'Nabi Yeremia (ditulis oleh Barukh)',
    writtenYear: '± 627–580 SM',
    historicalContext: 'Peringatan menjelang kejatuhan Yerusalem ke tangan Babel (586 SM) dan janji Perjanjian Baru yang tertulis di hati.',
    geographicalContext: 'Anatot, Yerusalem, hingga pelarian ke Mesir (Tahpanhes).'
  },
  {
    id: 'ratapan',
    order: 25,
    name: 'Ratapan',
    testament: 'PL',
    chapters: 5,
    author: 'Nabi Yeremia (tradisi)',
    writtenYear: '± 586 SM',
    historicalContext: 'Puisi akrostik dukacita atas kehancuran Yerusalem dan Bait Suci oleh tentara Babel.',
    geographicalContext: 'Reruntuhan kota Yerusalem.'
  },
  {
    id: 'yehezkiel',
    order: 26,
    name: 'Yehezkiel',
    testament: 'PL',
    chapters: 48,
    author: 'Nabi Yehezkiel',
    writtenYear: '± 593–571 SM',
    historicalContext: 'Pelayanan di tengah komunitas buangan Yahudi di Babel; penglihatan kemuliaan Tuhan, tulang-tulang kering, dan pemulihan.',
    geographicalContext: 'Tepi Sungai Kebar di Babel (Mesopotamia).'
  },
  {
    id: 'daniel',
    order: 27,
    name: 'Daniel',
    testament: 'PL',
    chapters: 12,
    author: 'Daniel',
    writtenYear: '± 605–530 SM',
    historicalContext: 'Kesetiaan orang muda Yahudi di istana Babel dan Persia serta penglihatan apokaliptik tentang kerajaan-kerajaan dunia.',
    geographicalContext: 'Kota Babel dan Susa (Persia).'
  },
  {
    id: 'hosea',
    order: 28,
    name: 'Hosea',
    testament: 'PL',
    chapters: 14,
    author: 'Nabi Hosea',
    writtenYear: '± 755–715 SM',
    historicalContext: 'Gambaran pernikahan Hosea sebagai simbol kasih setia Allah terhadap Kerajaan Israel Utara yang tidak setia menjelang penaklukan Asyur.',
    geographicalContext: 'Kerajaan Israel Utara (Samaria, Betel, Yizreel).'
  },
  {
    id: 'yoel',
    order: 29,
    name: 'Yoel',
    testament: 'PL',
    chapters: 3,
    author: 'Nabi Yoel',
    writtenYear: '± abad ke-9 atau ke-5 SM',
    historicalContext: 'Wabah belalang hebat dipakai sebagai seruan pertobatan menuju Hari Tuhan dan janji pencurahan Roh Kudus.',
    geographicalContext: 'Yerusalem dan Kerajaan Yehuda.'
  },
  {
    id: 'amos',
    order: 30,
    name: 'Amos',
    testament: 'PL',
    chapters: 9,
    author: 'Nabi Amos (peternak dari Tekoa)',
    writtenYear: '± 760–750 SM',
    historicalContext: 'Kecaman terhadap ketidakadilan sosial, korupsi, dan ibadah munafik di masa kemakmuran palsu Israel Utara.',
    geographicalContext: 'Berasal dari Tekoa (Yehuda), bernubuat di Betel dan Samaria (Israel Utara).'
  },
  {
    id: 'obaja',
    order: 31,
    name: 'Obaja',
    testament: 'PL',
    chapters: 1,
    author: 'Nabi Obaja',
    writtenYear: '± 586 SM (atau abad ke-9 SM)',
    historicalContext: 'Kitab terpendek di PL; nubuat penghakiman terhadap bangsa Edom yang bersukacita saat Yerusalem jatuh.',
    geographicalContext: 'Wilayah pegunungan batu Edom di tenggara Laut Mati (sekitar Petra).'
  },
  {
    id: 'yunus',
    order: 32,
    name: 'Yunus',
    testament: 'PL',
    chapters: 4,
    author: 'Tradisi: Nabi Yunus bin Amitai',
    writtenYear: '± 780–750 SM',
    historicalContext: 'Menunjukkan belas kasihan Allah yang melampaui batas bangsa Israel hingga kepada musuh bebuyutan mereka, Niniwe.',
    geographicalContext: 'Gat-Hefer (Galilea), pelabuhan Yafo, Laut Tengah (menuju Tarsis), dan Niniwe (ibu kota Asyur di tepi Sungai Tigris).'
  },
  {
    id: 'mikha',
    order: 33,
    name: 'Mikha',
    testament: 'PL',
    chapters: 7,
    author: 'Nabi Mikha dari Moresyet',
    writtenYear: '± 735–700 SM',
    historicalContext: 'Sezaman dengan Yesaya; mengecam penindasan orang kecil oleh pemimpin dan menubuatkan kelahiran Mesias di Betlehem.',
    geographicalContext: 'Desa Moresyet-Gat di dataran rendah Yehuda, Samaria, Yerusalem, dan Betlehem.'
  },
  {
    id: 'nahum',
    order: 34,
    name: 'Nahum',
    testament: 'PL',
    chapters: 3,
    author: 'Nabi Nahum',
    writtenYear: '± 663–612 SM',
    historicalContext: 'Penghiburan bagi Yehuda melalui nubuat kehancuran Niniwe (Asyur) yang kejam, yang tergenapi pada 612 SM.',
    geographicalContext: 'Niniwe (Asyur) dan penyebutan Tebes/No-Amon di Mesir.'
  },
  {
    id: 'habakuk',
    order: 35,
    name: 'Habakuk',
    testament: 'PL',
    chapters: 3,
    author: 'Nabi Habakuk',
    writtenYear: '± 612–605 SM',
    historicalContext: 'Dialog jujur nabi dengan Tuhan tentang mengapa Allah memakai bangsa Babel yang kejam, berujung pada iman: "orang benar akan hidup oleh percayanya".',
    geographicalContext: 'Kerajaan Yehuda menjelang invasi Babel.'
  },
  {
    id: 'zefanya',
    order: 36,
    name: 'Zefanya',
    testament: 'PL',
    chapters: 3,
    author: 'Nabi Zefanya',
    writtenYear: '± 640–621 SM',
    historicalContext: 'Nubuat di awal masa Raja Yosia tentang Hari Tuhan yang menghakimi penyembahan berhala dan memulihkan sisa umat yang rendah hati.',
    geographicalContext: 'Yerusalem (Yehuda).'
  },
  {
    id: 'hagai',
    order: 37,
    name: 'Hagai',
    testament: 'PL',
    chapters: 2,
    author: 'Nabi Hagai',
    writtenYear: '520 SM',
    historicalContext: 'Mendorong umat yang pulang dari Babel untuk berhenti menunda dan menyelesaikan pembangunan Bait Suci kedua.',
    geographicalContext: 'Yerusalem (provinsi Yehuda di bawah Persia).'
  },
  {
    id: 'zakharia',
    order: 38,
    name: 'Zakharia',
    testament: 'PL',
    chapters: 14,
    author: 'Nabi Zakharia',
    writtenYear: '520–480 SM',
    historicalContext: 'Sezaman dengan Hagai; penglihatan rohani untuk menguatkan pembangunan Bait Suci serta nubuat detail tentang kedatangan Raja Mesias.',
    geographicalContext: 'Yerusalem.'
  },
  {
    id: 'maleakhi',
    order: 39,
    name: 'Maleakhi',
    testament: 'PL',
    chapters: 4,
    author: 'Nabi Maleakhi',
    writtenYear: '± 450–420 SM',
    historicalContext: 'Kitab terakhir PL; menegur kelesuan rohani imam dan umat pasca-Nehemia serta menjanjikan utusan pembuka jalan sebelum Tuhan datang.',
    geographicalContext: 'Yerusalem (Yehuda).'
  },

  // PERJANJIAN BARU (27 Kitab)
  {
    id: 'matius',
    order: 40,
    name: 'Matius',
    testament: 'PB',
    chapters: 28,
    author: 'Rasul Matius (Lewi, mantan pemungut cukai)',
    writtenYear: '± 50–70 M',
    historicalContext: 'Ditulis terutama bagi pembaca Yahudi untuk membuktikan Yesus adalah Mesias yang menggenapi nubuat Perjanjian Lama.',
    geographicalContext: 'Betlehem, Mesir, Galilea (Nazaret, Kapernaum), hingga Yerusalem.'
  },
  {
    id: 'markus',
    order: 41,
    name: 'Markus',
    testament: 'PB',
    chapters: 16,
    author: 'Yohanes Markus (rekan Petrus & Paulus)',
    writtenYear: '± 55–65 M',
    historicalContext: 'Injil terpendek dan paling dinamis; ditulis untuk pembaca Romawi yang menekankan tindakan Yesus sebagai Hamba yang menderita.',
    geographicalContext: 'Galilea, Dekapolis, Kaisarea Filipi, hingga Yerusalem (diperkirakan ditulis dari Roma).'
  },
  {
    id: 'lukas',
    order: 42,
    name: 'Lukas',
    testament: 'PB',
    chapters: 24,
    author: 'Lukas (tabib, rekan sekerja Paulus)',
    writtenYear: '± 60–62 M',
    historicalContext: 'Ditulis secara historis dan teratur untuk Teofilus (pembaca non-Yahudi); menonjolkan kasih Yesus bagi orang tersisih dan semua bangsa.',
    geographicalContext: 'Yudea, Galilea, Samaria, perjalanan menuju Yerusalem, hingga Emaus.'
  },
  {
    id: 'yohanes',
    order: 43,
    name: 'Yohanes',
    testament: 'PB',
    chapters: 21,
    author: 'Rasul Yohanes bin Zebedeus',
    writtenYear: '± 85–95 M',
    historicalContext: 'Menegaskan keilahian Yesus sebagai Firman Allah melalui 7 tanda mukjizat dan 7 pernyataan "Akulah" agar pembaca percaya dan beroleh hidup.',
    geographicalContext: 'Yudea (Yerusalem, Betania), Samaria (Sikhar), Galilea (Kana, Danau Tiberias); ditulis di Efesus.'
  },
  {
    id: 'kisah_para_rasul',
    order: 44,
    name: 'Kisah Para Rasul',
    testament: 'PB',
    chapters: 28,
    author: 'Lukas',
    writtenYear: '± 62–64 M',
    historicalContext: 'Sejarah pertumbuhan gereja mula-mula dari Yerusalem ke seluruh Kekaisaran Romawi oleh kuasa Roh Kudus melalui Petrus dan Paulus.',
    geographicalContext: 'Yerusalem, Yudea, Samaria, Antiokhia Siria, Asia Kecil, Yunani (Filipi, Athena, Korintus), hingga Roma.'
  },
  {
    id: 'roma',
    order: 45,
    name: 'Roma',
    testament: 'PB',
    chapters: 16,
    author: 'Rasul Paulus (ditulis oleh Tertius)',
    writtenYear: '± 57 M',
    historicalContext: 'Paparan teologis paling sistematis tentang kebenaran Allah, pembenaran oleh iman, hidup dalam Roh, dan relasi Yahudi-non-Yahudi.',
    geographicalContext: 'Ditulis dari Korintus (Yunani) ditujukan kepada jemaat di Roma (ibu kota Kekaisaran Romawi).'
  },
  {
    id: '1_korintus',
    order: 46,
    name: '1 Korintus',
    testament: 'PB',
    chapters: 16,
    author: 'Rasul Paulus',
    writtenYear: '± 55 M',
    historicalContext: 'Menjawab perpecahan, persoalan moral, karunia rohani, dan kebangkitan di tengah jemaat kota pelabuhan yang kosmopolitan.',
    geographicalContext: 'Ditulis dari Efesus untuk jemaat di Korintus (kota pelabuhan strategis di Akhaya/Yunani).'
  },
  {
    id: '2_korintus',
    order: 47,
    name: '2 Korintus',
    testament: 'PB',
    chapters: 13,
    author: 'Rasul Paulus',
    writtenYear: '± 55–56 M',
    historicalContext: 'Pembelaan kerasulan Paulus, rekonsiliasi dengan jemaat, dan prinsip kekuatan Allah yang sempurna dalam kelemahan.',
    geographicalContext: 'Ditulis dari Makedonia (Yunani utara) untuk jemaat di Korintus.'
  },
  {
    id: 'galatia',
    order: 48,
    name: 'Galatia',
    testament: 'PB',
    chapters: 6,
    author: 'Rasul Paulus',
    writtenYear: '± 49–55 M',
    historicalContext: 'Mempertahankan kemurnian Injil bahwa keselamatan hanya oleh iman kepada Kristus, bukan oleh kewajiban sunat Taurat.',
    geographicalContext: 'Wilayah Galatia (Anatolia tengah / Turki modern: Antiokhia Pisidia, Ikonium, Listra, Derbe).'
  },
  {
    id: 'efesus',
    order: 49,
    name: 'Efesus',
    testament: 'PB',
    chapters: 6,
    author: 'Rasul Paulus',
    writtenYear: '± 60–62 M',
    historicalContext: 'Surat penjara tentang kemuliaan gereja sebagai tubuh Kristus, kesatuan umat, dan perlengkapan senjata rohani.',
    geographicalContext: 'Ditulis dari tahanan di Roma untuk Efesus (kota pelabuhan utama di provinsi Asia / Turki barat).'
  },
  {
    id: 'filipi',
    order: 50,
    name: 'Filipi',
    testament: 'PB',
    chapters: 4,
    author: 'Rasul Paulus',
    writtenYear: '± 61–62 M',
    historicalContext: 'Surat ucapan syukur dan sukacita dari penjara atas dukungan jemaat pertama yang didirikan Paulus di Eropa.',
    geographicalContext: 'Ditulis dari Roma untuk Filipi (koloni Romawi di Makedonia, Yunani utara).'
  },
  {
    id: 'kolose',
    order: 51,
    name: 'Kolose',
    testament: 'PB',
    chapters: 4,
    author: 'Rasul Paulus',
    writtenYear: '± 60–62 M',
    historicalContext: 'Menegaskan keutamaan dan kecukupan penuh Kristus di atas ajaran sinkretisme dan filsafat lokal.',
    geographicalContext: 'Ditulis dari Roma untuk Kolose di Lembah Likus (Turki barat daya, dekat Laodikia).'
  },
  {
    id: '1_tesalonika',
    order: 52,
    name: '1 Tesalonika',
    testament: 'PB',
    chapters: 5,
    author: 'Rasul Paulus',
    writtenYear: '± 50–51 M',
    historicalContext: 'Salah satu surat Paulus paling awal; menguatkan jemaat muda di tengah penganiayaan serta meluruskan pemahaman tentang kedatangan Kristus kedua kali.',
    geographicalContext: 'Ditulis dari Korintus untuk Tesalonika (ibu kota provinsi Makedonia).'
  },
  {
    id: '2_tesalonika',
    order: 53,
    name: '2 Tesalonika',
    testament: 'PB',
    chapters: 3,
    author: 'Rasul Paulus',
    writtenYear: '± 51–52 M',
    historicalContext: 'Meluruskan kesalahpahaman bahwa Hari Tuhan sudah tiba dan mendorong jemaat tetap bekerja tertib.',
    geographicalContext: 'Ditulis dari Korintus untuk Tesalonika.'
  },
  {
    id: '1_timotius',
    order: 54,
    name: '1 Timotius',
    testament: 'PB',
    chapters: 6,
    author: 'Rasul Paulus',
    writtenYear: '± 63–65 M',
    historicalContext: 'Surat pastoral berisi petunjuk tata tertib gereja, syarat penatua/diaken, dan melawan ajaran sesat.',
    geographicalContext: 'Ditujukan kepada Timotius yang sedang melayani jemaat di Efesus.'
  },
  {
    id: '2_timotius',
    order: 55,
    name: '2 Timotius',
    testament: 'PB',
    chapters: 4,
    author: 'Rasul Paulus',
    writtenYear: '± 66–67 M',
    historicalContext: 'Surat terakhir Paulus menjelang eksekusi mati di bawah Kaisar Nero; pesan estafet kesetiaan memberitakan Firman.',
    geographicalContext: 'Ditulis dari penjara bawah tanah di Roma kepada Timotius di Efesus.'
  },
  {
    id: 'titus',
    order: 56,
    name: 'Titus',
    testament: 'PB',
    chapters: 3,
    author: 'Rasul Paulus',
    writtenYear: '± 63–65 M',
    historicalContext: 'Instruksi menata jemaat-jemaat baru, mengangkat penatua, dan menjaga kesaksian hidup yang sehat di masyarakat.',
    geographicalContext: 'Pulau Kreta di Laut Tengah.'
  },
  {
    id: 'filemon',
    order: 57,
    name: 'Filemon',
    testament: 'PB',
    chapters: 1,
    author: 'Rasul Paulus',
    writtenYear: '± 60–62 M',
    historicalContext: 'Permohonan pribadi agar Filemon menerima kembali budaknya Onesimus bukan lagi sebagai budak, melainkan sebagai saudara seiman.',
    geographicalContext: 'Ditulis dari penjara di Roma menuju rumah Filemon di Kolose.'
  },
  {
    id: 'ibrani',
    order: 58,
    name: 'Ibrani',
    testament: 'PB',
    chapters: 13,
    author: 'Tidak disebutkan secara eksplisit',
    writtenYear: '± 64–69 M (sebelum Bait Suci hancur 70 M)',
    historicalContext: 'Menguatkan orang Kristen berlatar Yahudi agar tidak mundur ke Yudaisme lama, karena Kristus adalah Imam Besar dan korban yang sempurna.',
    geographicalContext: 'Kemungkinan ditujukan ke komunitas Kristen Yahudi di Roma atau Palestina.'
  },
  {
    id: 'yakobus',
    order: 59,
    name: 'Yakobus',
    testament: 'PB',
    chapters: 5,
    author: 'Yakobus (saudara Tuhan Yesus, pemimpin jemaat Yerusalem)',
    writtenYear: '± 45–49 M',
    historicalContext: 'Surat praktis bagi orang percaya Yahudi di perantauan tentang iman yang nyata lewat perbuatan, pengendalian lidah, dan keadilan.',
    geographicalContext: 'Ditulis dari Yerusalem kepada "kedua belas suku di perantauan".'
  },
  {
    id: '1_petrus',
    order: 60,
    name: '1 Petrus',
    testament: 'PB',
    chapters: 5,
    author: 'Rasul Petrus',
    writtenYear: '± 62–64 M',
    historicalContext: 'Menghibur jemaat yang mulai mengalami tekanan sosial dan fitnah menjelang penganiayaan Kaisar Nero.',
    geographicalContext: 'Ditulis dari "Babel" (kode untuk Roma) kepada jemaat di Pontus, Galatia, Kapadokia, Asia, dan Bitinia (Turki modern).'
  },
  {
    id: '2_petrus',
    order: 61,
    name: '2 Petrus',
    testament: 'PB',
    chapters: 3,
    author: 'Rasul Petrus',
    writtenYear: '± 65–67 M',
    historicalContext: 'Peringatan terakhir Petrus terhadap guru-guru palsu yang menyangkal kedatangan Kristus kembali.',
    geographicalContext: 'Ditulis dari Roma kepada jemaat-jemaat di Asia Kecil.'
  },
  {
    id: '1_yohanes',
    order: 62,
    name: '1 Yohanes',
    testament: 'PB',
    chapters: 5,
    author: 'Rasul Yohanes',
    writtenYear: '± 85–95 M',
    historicalContext: 'Melawan ajaran awal Gnostik yang menyangkal kemanusiaan Yesus; menegaskan ujian iman sejati: kebenaran, kekudusan, dan kasih.',
    geographicalContext: 'Efesus dan jemaat-jemaat sekitar provinsi Asia.'
  },
  {
    id: '2_yohanes',
    order: 63,
    name: '2 Yohanes',
    testament: 'PB',
    chapters: 1,
    author: 'Rasul Yohanes ("Penatua")',
    writtenYear: '± 85–95 M',
    historicalContext: 'Nasihat singkat untuk berjalan dalam kasih dan kebenaran serta berhati-hati agar tidak mendukung pengajar sesat keliling.',
    geographicalContext: 'Wilayah provinsi Asia (sekitar Efesus).'
  },
  {
    id: '3_yohanes',
    order: 64,
    name: '3 Yohanes',
    testament: 'PB',
    chapters: 1,
    author: 'Rasul Yohanes ("Penatua")',
    writtenYear: '± 85–95 M',
    historicalContext: 'Pujian kepada Gayus yang murah hati menjamu penginjil keliling dan teguran terhadap Diotrefes yang gila hormat.',
    geographicalContext: 'Wilayah provinsi Asia (sekitar Efesus).'
  },
  {
    id: 'yudas',
    order: 65,
    name: 'Yudas',
    testament: 'PB',
    chapters: 1,
    author: 'Yudas (saudara Yakobus dan Tuhan Yesus)',
    writtenYear: '± 65–80 M',
    historicalContext: 'Seruan mendesak untuk berjuang mempertahankan iman dari penyusup yang menyalahgunakan kasih karunia Allah.',
    geographicalContext: 'Lingkungan jemaat Kristen awal (Palestina / Siria).'
  },
  {
    id: 'wahyu',
    order: 66,
    name: 'Wahyu',
    testament: 'PB',
    chapters: 22,
    author: 'Rasul Yohanes',
    writtenYear: '± 95 M (zaman Kaisar Domitianus)',
    historicalContext: 'Penglihatan apokaliptik untuk menguatkan 7 jemaat yang tertekan oleh tuntutan penyembahan kaisar Romawi dengan jaminan kemenangan akhir Kristus.',
    geographicalContext: 'Ditulis saat pembuangan di Pulau Patmos (Laut Aegea), ditujukan kepada 7 jemaat di Asia Kecil (Efesus hingga Laodikia).'
  }
];

export function getBibleBookById(bookId: string): BibleBookMeta | undefined {
  return BIBLE_BOOKS.find((b) => b.id === bookId);
}

/**
 * Menghasilkan hyperlink langsung ke pasal/ayat di Alkitab SABDA.
 */
export function buildBiblePassageUrl(
  bookName: string,
  chapterStart: number,
  chapterEnd?: number,
  verseRange?: string
): string {
  const cleanChapterEnd =
    chapterEnd && chapterEnd > chapterStart ? `-${chapterEnd}` : '';
  const cleanVerse =
    verseRange && verseRange.trim() && !cleanChapterEnd
      ? `:${verseRange.trim()}`
      : '';
  const passage = `${bookName} ${chapterStart}${cleanChapterEnd}${cleanVerse}`;
  return `https://alkitab.sabda.org/passage.php?passage=${encodeURIComponent(passage)}`;
}
