export interface EvidenceSection {
  heading: string;
  body: string;
  references?: string[];
}

export const GOSPEL_EVIDENCE_TITLE =
  'Argumen & Bukti Sejarah Kebenaran Injil Keselamatan';

export const SENSITIVE_CONTENT_NOTICE =
  'Pemberitahuan Konten (Opt-In): Bagian ini membahas topik iman dan perbandingan sejarah antar-keyakinan secara akademis. Tulisan ini bukan paksaan—Anda berhak penuh untuk setuju, tidak setuju, atau berhenti membaca kapan saja dan kembali ke fitur utama aplikasi.';

export const GOSPEL_EVIDENCE_SUMMARY: string[] = [
  'Poros iman Kristen bertumpu pada fakta sejarah kebangkitan Yesus (1 Korintus 15:14)—bukan sekadar dongeng moral.',
  'Surat 1 Korintus (~53–55 M) mengutip kredo lisan abad ke-1 (~30–35 M), didukung naskah awal P46, P75, serta ketelitian arkeologi Lukas (Sir William Ramsay).',
  'Ratusan saksi mata masih hidup saat Injil diberitakan (1 Kor. 15:6), dan para rasul seperti Yakobus, Petrus, serta Paulus berani mati tanpa keuntungan duniawi.',
  'Pembaca dianjurkan menguji segala sesuatu secara mandiri (1 Tes. 5:21; Kis. 17:11) dan berdoa memohon pimpinan Roh Kudus.'
];

export const CREDIBLE_SOURCE_WARNING: EvidenceSection = {
  heading: 'Peringatan Penting: Penulisan AI, Standar Sumber Kredibel, & Cara Bertanya yang Benar',
  body:
    'Penafian Penulis, GRII, & Kepenulisan AI:\n' +
    '• Seluruh teks kajian di bagian Argumen & Bukti ini disusun menggunakan bantuan AI berdasarkan rancangan pembuat aplikasi—BUKAN dibuat oleh GRII dan BUKAN pula pernyataan resmi dari gereja atau denominasi mana pun.\n' +
    '• Per tanggal 29 Desember 2026, sepanjang pengetahuan pembuat aplikasi (dan penelusuran katalog PLK Momentum), GRII belum pernah menerbitkan buku yang isinya membahas atau membandingkan Al-Quran secara khusus seperti tulisan perbandingan di aplikasi ini.\n' +
    '• Penafian ini dicantumkan agar tidak menimbulkan kesalahpahaman atau pelemparan tanggung jawab kepada gereja mana pun apabila terdapat kekeliruan penulisan.\n\n' +
    'Sebelum menerima isi bacaan apa pun—termasuk tulisan di aplikasi ini—pembaca diperingatkan untuk menguji sumbernya secara mandiri:\n\n' +
    '1. Standar Menilai Kredibilitas Sumber:\n' +
    '• Dapat Dilacak ke Bukti Primer: Sumber kredibel merujuk pada naskah kuno fisik (beserta kode katalog/museumnya), artefak arkeologi, catatan sejarah sezaman, atau kajian akademis yang dapat diperiksa ulang—bukan sekadar "kata orang" atau kutipan tanpa asal-usul.\n' +
    '• Diakui Lintas Kubu: Fakta sejarah paling kuat adalah fakta yang diakui oleh peneliti dari latar belakang berbeda (sarjana Kristen, non-Kristen, maupun sekuler/agnostik), bukan klaim sepihak.\n' +
    '• Memisahkan Data & Penafsiran: Sumber yang jujur membedakan antara data sejarah mentah (mis. tarikh manuskrip) dan kesimpulan teologis.\n' +
    '• Bebas Konflik Kepentingan: Waspadai narasumber yang digerakkan oleh kepentingan pribadi, politik, popularitas, atau finansial.\n\n' +
    '2. Standar Bertanya Saat Mengecek Kebenaran:\n' +
    '• Jangan hanya bertanya "apakah ini benar?", melainkan tanyakan: "Apa bukti primernya? Kapan sumbernya ditulis? Apakah ada catatan independen dari luar kelompoknya? Apa keberatan terkuat dari pihak lain?"\n' +
    '• Baca langsung sumber primernya (Alkitab, Al-Quran, serta catatan sejarawan kuno seperti Flavius Yosefus dan Tacitus), bukan hanya mendengar potongan ceramah atau ringkasan sepihak.\n\n' +
    '3. Peringatan Tentang Keterbatasan Manusia:\n' +
    'Baik pendeta, ulama, maupun sejarawan tetaplah manusia yang tidak sempurna dan bisa salah. Jika Anda bertanya kepada ulama yang memiliki kepentingan pribadi atau politik—atau bertanya kepada pendeta yang juga memiliki bias, kepentingan pribadi, atau politik—tidak ada jaminan bahwa pendapat mereka pasti benar. Jangan pernah menyerahkan pencarian kebenaran secara buta kepada satu tokoh manusia pun; uji setiap klaim dengan bukti yang dapat diverifikasi dan berdoalah memohon pimpinan Tuhan.',
  references: [
    'Prinsip Kritik Sumber Sejarah (External & Internal Criticism) dalam Historiografi Modern'
  ]
};

export const CHURCH_TEACHING_CONTRAST: EvidenceSection = {
  heading: 'Kontras Ajaran: Mengapa Beberapa Gereja Tidak Mengajarkan Hal yang Sama?',
  body:
    'Pembaca perlu menyadari bahwa tidak semua gereja mengajarkan pendekatan yang sama dengan tulisan di aplikasi ini. Berikut kontras nyata antar-pandangan di kalangan gereja agar pembaca dapat menimbang secara objektif:\n\n' +
    '1. Otoritas Alkitab vs. Tradisi Gereja / Pemimpin Mutlak:\n' +
    '• Sebagian gereja historis menempatkan Tradisi Suci dan keputusan pimpinan/konsili gereja sejajar sebagai penafsir resmi yang mengikat; sedangkan di sebagian kelompok otoriter/kultus, jemaat dilarang mempertanyakan perkataan pemimpin.\n' +
    '• Kontras dengan bacaan ini: Penulis berpegang bahwa Alkitab adalah standar kebenaran tertinggi, pemimpin gereja mana pun bisa salah, dan jemaat justru diperintahkan menguji segala sesuatu dengan Kitab Suci (1 Tes. 5:21; Kis. 17:11).\n\n' +
    '2. Kebangkitan sebagai Fakta Sejarah vs. Sekadar Simbol:\n' +
    '• Sebagian gereja liberal modern menafsirkan mukjizat dan kebangkitan Yesus secara metaforis/simbolis serta menganggap semua jalan kepercayaan sama saja.\n' +
    '• Kontras dengan bacaan ini: Kebangkitan Yesus dipandang sebagai peristiwa sejarah nyata yang menjadi penentu sah atau sia-sianya iman Kristen (1 Kor. 15:14), sambil tetap menghormati sesama manusia secara bermartabat.\n\n' +
    '3. Kesiapan Menanggung Salib vs. Teologi Kemakmuran & Kenyamanan:\n' +
    '• Sebagian gereja menekankan bahwa iman identik dengan kelimpahan materi, kenyamanan, dan bebas penderitaan (theology of glory), atau memilih diam agar aman secara sosial/politik.\n' +
    '• Kontras dengan bacaan ini: Jalan mengikut Kristus tidak selalu mudah (seperti para martir abad pertama), namun pemberita Injil yang benar dipanggil untuk tetap teguh memberitakan kebenaran tanpa takut karena Tuhan sendiri menjaga firman-Nya (2 Tim. 2:9).\n\n' +
    '4. Perbandingan Langsung dengan Gereja Spesifik di Direktori Aplikasi (Bandung — Mana yang Bertentangan / Tidak Diajarkan):\n' +
    '• GRII Bandung (Jl. Dr. Cipto No. 7 | griibandung.org | @griibdg — Reformed Injili): Tidak menerbitkan dan tidak mengajarkan tulisan perbandingan Al-Quran maupun analisis sejarah versi AI di aplikasi ini. Secara doktrin, GRII mengajarkan teologi Reformed (kedaulatan Allah dalam pemilihan/TULIP) yang dapat berbeda dari pembaca berpandangan Arminian.\n' +
    '• GKI Maulana Yusuf Bandung (Jl. Maulana Yusuf No. 20 | gkimy.or.id | @gkimy20 — Gereja Kristen Indonesia): Sebagai gereja arus utama/ekumenis dalam Sinode GKI yang mengedepankan kerukunan dan dialog lintas iman, GKI tidak mengajarkan perbandingan langsung antar-kitab suci seperti di bacaan ini, dan pendekatan apologetika konfrontatif dapat bertentangan dengan pedoman pastoral/ekumenis mereka.\n' +
    '• GII Hok Im Tong Dago & Gardujati (Jl. Ir. H. Juanda No. 285 & Jl. Gardujati No. 51 | giihitdago.com / hokimtong.org | @giihitdago / @giihit — Gereja Injili Indonesia): Berfokus pada pemuridan, komsel, dan penginjilan praktis; tidak mengajarkan ataupun mengesahkan materi perbandingan Al-Quran & bukti manuskrip AI di aplikasi ini.\n' +
    '• HKBP Bandung (Jl. LLRE Martadinata No. 74 | hkbpbandung.org | @nhkbpbandung — Lutheran): Berpegang pada Konfesi HKBP dan ajaran Lutheran yang menjunjung tinggi tata liturgi serta sakramen gerejawi; pendekatan analisis bebas/AI di aplikasi ini tidak diajarkan di HKBP dan tidak mewakili ajaran resmi HKBP.\n' +
    '• GBI Sukawarna Bandung (Jl. Aruna No. 19 | gbisukawarna.org | @gbisukawarna — Pentakosta/Karismatik): Menekankan karya Roh Kudus, pujian-penyembahan kontemporer, dan karunia-karunia rohani; tidak mengajarkan kajian perbandingan kitab suci versi AI ini dan penekanan historis-kritisnya berbeda dari gaya pengajaran GBI.\n' +
    '→ Seluruh alamat, website, dan Instagram gereja di aplikasi dicantumkan murni sebagai direktori ibadah lokal—bukan berarti gereja-gereja tersebut menulis, menyetujui, atau mengajarkan isi tulisan ini.'
};

export const GOSPEL_EVIDENCE_INTRO =
  'Sulit untuk membuktikan seluruh isi Alkitab sekaligus dalam satu tulisan. Namun, bagian ini menyajikan pembuktian sejarah, naskah kuno, arkeologi, dan logika yang terverifikasi mengenai inti Injil keselamatan—yaitu kematian dan kebangkitan Yesus Kristus. Pembaca tetap dianjurkan memeriksa setiap sumber secara mandiri.';

export const GOSPEL_EVIDENCE_SECTIONS: EvidenceSection[] = [
  {
    heading: '1. Poros Utama Iman Kristen (1 Korintus 15:14, 17)',
    body:
      '"Tetapi andaikata Kristus tidak dibangkitkan, maka sia-sialah pemberitaan kami dan sia-sialah juga kepercayaan kamu... Jika Kristus tidak dibangkitkan, maka sia-sialah kepercayaan kamu dan kamu masih hidup dalam dosamu." (1 Korintus 15:14, 17)\n\n' +
      'Iman Kristen tidak berdiri di atas dongeng moral yang tidak bergantung pada fakta. Rasul Paulus sendiri mempertaruhkan seluruh kebenaran iman Kristen pada satu peristiwa sejarah: apakah Yesus Kristus benar-benar bangkit dari kematian atau tidak.',
    references: ['Alkitab: 1 Korintus 15:3–8, 14, 17']
  },
  {
    heading: '2. Apakah Naskah 1 Korintus Asli dan Berasal dari Abad Pertama?',
    body:
      'Keabsahan ayat ini bergantung pada apakah naskahnya benar-benar ada sejak awal kekristenan dan kapan ditulis:\n' +
      '• Surat 1 Korintus ditulis oleh Rasul Paulus sekitar tahun 53–55 M (~20–25 tahun setelah penyaliban Yesus).\n' +
      '• Lebih jauh lagi, mayoritas sarjana Perjanjian Baru lintas spektrum—termasuk sarjana agnostik/kritis seperti Bart Ehrman serta sejarawan seperti N.T. Wright dan Gary Habermas—sepakat bahwa 1 Korintus 15:3–7 mengutip sebuah pengakuan iman (kredo) lisan paling awal yang sudah dirumuskan dalam 1–5 tahun setelah penyaliban Yesus (sekitar 30–35 M). Paulus menggunakan istilah teknis rabinik ("yang telah kuterima... kusampaikan") untuk meneruskan tradisi suci yang sudah mapan sejak gereja mula-mula di Yerusalem.\n' +
      '• Salinan fisik tertua yang masih bertahan hingga hari ini antara lain Papirus 46 (P46 / Chester Beatty II) yang memuat surat-surat Paulus termasuk 1 Korintus, bertarikh sekitar 175–225 M (disimpan di Chester Beatty Library, Dublin, dan University of Michigan), serta naskah lengkap abad ke-4 seperti Codex Sinaiticus dan Codex Vaticanus.',
    references: [
      'Papirus 46 (P46 / P. Chester Beatty II, c. 175–225 M)',
      'Konsensus sarjana Perjanjian Baru mengenai kredo pra-Paulinus 1 Korintus 15:3–7 (Bart Ehrman, N.T. Wright, Gary Habermas)'
    ]
  },
  {
    heading: '3. Bukti Berlapis: Catatan Lukas (Lukas 1:1–4) & Temuan Arkeologi',
    body:
      'Dalam Lukas 1:1–4, penulis Injil Lukas menegaskan bahwa ia menyelidiki segala peristiwa dengan saksama dari mereka yang sejak semula adalah "saksi mata" (Yunani: autoptai).\n' +
      '• Penanggalan Penulisan: Konsensus akademis menempatkan penulisan Injil Lukas–Kisah Para Rasul pada rentang sekitar 60–85 M (sebagian sarjana berargumen sebelum 70 M karena Kisah Para Rasul berakhir saat Paulus menjadi tahanan rumah sekitar 62 M tanpa mencatat kehancuran Yerusalem tahun 70 M; mayoritas sarjana kritis menempatkannya sekitar 80–85 M). Dalam kedua rentang ini, penulisan terjadi pada abad pertama ketika para saksi mata atau generasi pertama masih hidup.\n' +
      '• Manuskrip Awal: Salah satu salinan papirus tertua Injil Lukas adalah Papirus 75 (P75 / Papyrus Bodmer XIV–XV, bertarikh sekitar 175–225 M) yang kini tersimpan di Perpustakaan Apostolik Vatikan.\n' +
      '• Pengujian Arkeologi (Sir William Ramsay): Pada abad ke-19, arkeolog Skotlandia Sir William Mitchell Ramsay awalnya berangkat ke Asia Kecil untuk membuktikan ketidakakuratan sejarah Lukas. Namun penggaliannya justru membalikkan keyakinannya: ia menemukan Lukas sangat akurat mencatat gelar pejabat lokal dan geografi abad pertama—contohnya penggunaan gelar "politarkhes" (politarchs) untuk penguasa kota Tesalonika (Kisah Para Rasul 17:6–8), yang dulu dianggap kesalahan Lukas hingga akhirnya ditemukan terukir pada prasasti-prasasti abad pertama di Tesalonika.',
    references: [
      'Papirus 75 (P75 / Bodmer XIV–XV, c. 175–225 M, Perpustakaan Vatikan)',
      'Sir William Mitchell Ramsay, St. Paul the Traveller and the Roman Citizen (1895) & prasasti Politarchs Tesalonika'
    ]
  },
  {
    heading: '4. Mengapa Kesaksian Kebangkitan Sulit Dijelaskan sebagai Kebohongan?',
    body:
      '• Saksi Mata Masih Hidup: Dalam 1 Korintus 15:6, Paulus menyebut Yesus menampakkan diri kepada lebih dari 500 orang sekaligus, dan menambahkan "kebanyakan dari mereka masih hidup sampai sekarang" (~55 M). Menipu orang yang tidak tahu itu mudah, tetapi menyebarkan klaim kebohongan tentang peristiwa publik di hadapan ratusan saksi mata yang masih hidup untuk membantahnya adalah mustahil bertahan.\n' +
      '• Perubahan Sikap Drastis Murid Yesus: Di kitab Injil, para murid melarikan diri ketakutan dan Petrus menyangkal Yesus saat penangkapan. Namun tak lama sesudahnya, di kota Yerusalem yang sama tempat Yesus disalibkan, mereka berani berkhotbah secara terbuka tanpa gentar menghadapi penjara dan ancaman mati. Bahkan tokoh skeptis seperti Yakobus (saudara Yesus) dan penganiaya jemaat seperti Saulus (Paulus) berbalik menjadi pengikut setia.\n' +
      '• Berani Mati Tanpa Keuntungan Duniawi: Sumber sejarah non-Kristen maupun Kristen paling awal mengonfirmasi kematian keras para pemimpin awal gereja: Yakobus anak Zebedeus dipenggal (Kis. 12:2); Yakobus saudara Yesus dihukum rajam sekitar 62 M (dicatat sejarawan Yahudi non-Kristen Flavius Yosefus dalam Antiquities of the Jews 20.9.1, ~93–94 M); serta Petrus dan Paulus gugur sebagai martir di Roma pada masa Kaisar Nero (dicatat dalam surat 1 Klemens pasal 5, ~96 M). Para pembohong tidak akan rela disiksa dan mati demi kebohongan yang mereka tahu sendiri mereka rekayasa—apalagi tanpa imbalan harta, kekuasaan, atau status duniawi.\n' +
      '• Mengapa Martir Generasi Berikutnya Bisa Beriman? Martir abad pertama akhir dan abad kedua (seperti Ignatius dari Antiokhia atau Polikarpus) memang bukan saksi mata langsung kebangkitan. Namun mereka mengenal langsung para rasul, mendengar kesaksian mereka secara langsung, dan menyaksikan sendiri integritas serta kesediaan para rasul itu mati untuk kesaksian tersebut.',
    references: [
      'Flavius Yosefus, Antiquities of the Jews 20.9.1 (c. 93–94 M)',
      '1 Klemens 5 (c. 96 M) — kesaksian awal kemartiran Petrus dan Paulus',
      'Kisah Para Rasul 12:2 & 1 Korintus 15:6–9'
    ]
  },
  {
    heading: '5. Nubuat yang Tergenapi (Bukti Tambahan) & Kebangkitan (Bukti Utama)',
    body:
      'Nubuat Perjanjian Lama mengenai penderitaan dan penebusan Mesias—seperti dalam Yesaya 53 dan Mazmur 22—bukanlah karangan belakangan setelah Yesus lahir. Penemuan Gulungan Besar Yesaya (Great Isaiah Scroll / 1QIsaᵃ) di Gua Qumran (Naskah Laut Mati, 1947) yang bertarikh sekitar 125–100 SM menurut analisis paleografi (dan didukung uji radiokarbon 356–103 SM) membuktikan teks Yesaya sudah ada lebih dari satu abad sebelum kelahiran Yesus.\n\n' +
      'Meski demikian, nubuat yang tergenapi berfungsi sebagai bukti pendukung; kebangkitan Yesus tetap merupakan bukti utama (1 Korintus 15:14).',
    references: [
      'Great Isaiah Scroll (1QIsaᵃ, c. 125–100 SM), Israel Museum Jerusalem',
      'Alkitab: Yesaya 53; Mazmur 22'
    ]
  },
  {
    heading: '6. Pertanyaan Logis & Kejujuran Intelektual',
    body:
      '• Jika Yesus berbohong, mungkinkah Tuhan membiarkan Dia bangkit? Dalam teologi Kristen (Kis. 2:24, 32), kebangkitan adalah meterai dan pembenaran langsung dari Allah Bapa atas seluruh perkataan serta klaim Yesus.\n' +
      '• Jika Tuhan tidak ada, bagaimana mungkin ada mukjizat? Mukjizat pada hakikatnya mensyaratkan adanya Pencipta yang berdaulat atas hukum alam. Metode sejarah dapat memverifikasi fakta-fakta minimal (penyaliban Yesus di bawah Pontius Pilatus, keyakinan tulus para murid bahwa mereka melihat Yesus yang bangkit, serta pertobatan Yakobus dan Paulus). Kesimpulan bahwa Allah membangkitkan Yesus adalah langkah iman yang rasional dan selaras dengan bukti sejarah tersebut.',
    references: ['Alkitab: Kisah Para Rasul 2:24, 32; Roma 1:4']
  },
  {
    heading: '7. Menguji dengan Tekun, Penyertaan Roh Kudus, & Keteguhan Pemberitaan Injil',
    body:
      '• Tuhan Menginginkan Umat-Nya Tidak Buta, Melainkan Menguji: Kekristenan tidak menuntut iman yang membuta. Firman Tuhan sendiri memerintahkan: "Ujilah segala sesuatu dan peganglah yang baik" (1 Tesalonika 5:21), memuji orang-orang Berea yang menyelidiki Kitab Suci setiap hari untuk memeriksa kebenarannya (Kisah Para Rasul 17:11), dan mengingatkan agar menguji setiap ajaran (1 Yohanes 4:1).\n' +
      '• Janji bagi Pencari Kebenaran yang Tulus: Alkitab berjanji bahwa siapa yang sungguh-sungguh mencari kebenaran dan mau melakukan kehendak Tuhan tidak akan dibiarkan tersesat: "Apabila kamu mencari Aku, kamu akan menemukan Aku; apabila kamu menanyakan Aku dengan segenap hati" (Yeremia 29:13), "Carilah, maka kamu akan mendapat" (Matius 7:7–8), dan "Barangsiapa mau melakukan kehendak-Nya, ia akan tahu entah ajaran-Ku ini berasal dari Allah" (Yohanes 7:17).\n' +
      '• Mencari Kebenaran dengan Tekun & Doa Memohon Roh Kudus: Mencari kebenaran bukanlah proses sekali selesai, melainkan perjalanan yang harus dijalani dengan tekun. Roh Kudus dijanjikan untuk memimpin ke dalam seluruh kebenaran (Yohanes 16:13).\n' +
      '  Saran Doa: "Tuhan, jika Engkau ada dan menghendaki saya mengenal kebenaran-Mu, sertailah saya dengan Roh Kudus-Mu. Berikan saya ketekunan, kejujuran hati, dan hikmat untuk menguji setiap bukti, serta jagalah saya agar tidak tersesat."\n' +
      '• Jalan Kekristenan Tidaklah Mudah, Namun Injil Tidak Dapat Dibungkam: Sama seperti para martir abad pertama, mengikut Kristus sering menuntut harga yang tidak mudah. Namun para penginjil dan gereja yang benar tidak perlu takut, karena Tuhan menghendaki Injil-Nya diberitakan ke seluruh dunia (Matius 24:14; 28:18–20). Tuhan tidak pernah tinggal diam ketika pemberitaan Injil coba dibungkam—bahkan jika pemberitanya dipenjara atau harus mati sekalipun, "firman Allah tidak terbelenggu" (2 Timotius 2:9) dan Injil akan terus diberitakan (Kisah Para Rasul 8:1–4; Filipi 1:12–14).',
    references: [
      'Alkitab: 1 Tesalonika 5:21; Kisah Para Rasul 17:11; 1 Yohanes 4:1',
      'Alkitab: Yeremia 29:13; Matius 7:7–8; Yohanes 7:17; Yohanes 16:13',
      'Alkitab: Matius 24:14; 2 Timotius 2:9; Kisah Para Rasul 8:1–4; Filipi 1:12–14'
    ]
  }
];

export const QURAN_GOSPEL_COMPARISON_TITLE =
  'Perbandingan Sejarah: Keempat Injil (Matius, Markus, Lukas, Yohanes) vs. Al-Quran';

export const QURAN_GOSPEL_COMPARISON_SUMMARY: string[] = [
  'Standar historiografi menilai keandalan dari kedekatan waktu & tempat (proximity), sumber primer, kesaksian ganda independen, dan kriteria rasa malu.',
  'Keempat Injil ditulis pada abad ke-1 (~65–100 M; surat Paulus ~53–55 M) di tengah saksi mata Yudea/Mediterania; Al-Quran dibukukan ~650 M (~600 tahun kemudian) di Jazirah Arab.',
  'Sejarawan non-Kristen abad ke-1–2 (Tacitus & Flavius Yosefus) mengonfirmasi penyaliban Yesus di bawah Pontius Pilatus.',
  'Bacaan ini bersifat terbuka untuk diuji: pembaca bebas mengecek sumber primer dan memilih kesimpulannya sendiri dengan saling menghormati.'
];

export const QURAN_GOSPEL_COMPARISON_INTRO =
  'Bacaan ini mengajak pembaca memeriksa dan membandingkan secara objektif dua sumber sejarah mengenai keselamatan, penyaliban, dan kebangkitan Yesus: keempat Injil (Matius, Markus, Lukas, Yohanes) dan Al-Quran. Pembaca diminta tetap mengecek setiap sumber sejarah secara mandiri dengan sikap hormat dan jujur.';

export const QURAN_GOSPEL_COMPARISON_SECTIONS: EvidenceSection[] = [
  {
    heading: '1. Standar Ilmu Sejarah untuk Menilai Kebenaran Masa Lampau (dan Mengapa Logis)',
    body:
      'Sebelum membandingkan dua sumber, pembaca perlu memahami bagaimana sejarawan profesional (metode kritik sumber / historiografi) menilai apakah sebuah catatan tentang masa lampau dapat dipercaya atau tidak:\n' +
      '• Kedekatan Waktu & Tempat (Proximity): Sumber yang ditulis paling dekat dengan waktu dan lokasi peristiwa jauh lebih kredibel daripada tulisan ratusan tahun kemudian dari wilayah lain. Mengapa logis? Karena semakin pendek jarak waktu, semakin kecil peluang distorsi memori, legenda, atau "efek bisik berantai", dan saksi mata yang masih hidup dapat langsung membantah jika ada kebohongan.\n' +
      '• Sumber Primer vs. Sekunder (Primary vs. Secondary Sources): Sejarawan memprioritaskan sumber primer (catatan saksi mata atau penyelidik sezaman) dibanding sumber sekunder yang ditulis jauh sesudahnya.\n' +
      '• Kesaksian Ganda yang Independen (Multiple Attestation): Suatu peristiwa jauh lebih kuat secara historis jika dicatat oleh beberapa sumber independen yang tidak saling menyalin (termasuk sumber netral/non-pendukung).\n' +
      '• Kriteria Rasa Malu / Kontra-Kepentingan (Criterion of Embarrassment): Penulis cenderung tidak mengarang hal yang mempermalukan atau merugikan citra kelompoknya sendiri—misalnya fakta bahwa para murid melarikan diri, Petrus menyangkal Yesus, dan para wanita (yang kesaksiannya kala itu sering diremehkan) menjadi saksi pertama kubur kosong. Mengapa logis? Jika seseorang mengarang cerita untuk mencari pengikut, ia akan membuat dirinya tampak heroik, bukan pengecut.\n' +
      '• Konsistensi Arkeologi & Konteks Lokal: Catatan yang akurat mengenai nama pejabat, geografi, dan adat lokal pada zamannya menandakan penulis benar-benar terhubung dengan realitas masa itu.',
    references: [
      'Metode Sejarah / Kritik Sumber (External & Internal Criticism): Primary Sources, Proximity, Multiple Attestation, Criterion of Embarrassment'
    ]
  },
  {
    heading: '2. Kapan Ditulis & Seberapa Dekat dengan Zaman Yesus?',
    body:
      '• Keempat Injil (Matius, Markus, Lukas, Yohanes): Yesus disalibkan sekitar tahun 30 atau 33 M. Menurut konsensus sarjana Perjanjian Baru, Injil Markus ditulis sekitar 65–70 M (~35–40 tahun setelah Yesus), Matius & Lukas sekitar 75–90 M (~45–60 tahun setelah Yesus; sebagian sarjana menempatkan Lukas pada 60–65 M), dan Yohanes sekitar 90–100 M (~60–70 tahun setelah Yesus). Bahkan surat-surat Paulus (seperti 1 Korintus, ~53–55 M) sudah beredar ~20–25 tahun setelah penyaliban. Salinan manuskrip fisik tertua Injil yang masih ada antara lain Papirus 52 (P52, fragmen Yohanes, tradisional ~125 M / rentang abad ke-2), Papirus 75 (P75, Lukas & Yohanes, ~175–225 M), Papirus 66 (P66, Yohanes, ~200 M), serta Papirus 46 (P46, surat Paulus, ~175–225 M).\n' +
      '• Al-Quran: Menurut sejarah Islam arus utama, wahyu Al-Quran disampaikan secara lisan oleh Nabi Muhammad antara tahun 610–632 M, lalu dikumpulkan dan dibakukan menjadi mushaf resmi pada masa Khalifah Utsman bin Affan sekitar tahun 650 M (naskah fisik tertua seperti Manuskrip Al-Quran Birmingham memiliki penanggalan radiokarbon perkamen 568–645 M). Artinya, Al-Quran muncul sekitar 580–620 tahun setelah peristiwa penyaliban dan kebangkitan Yesus.',
    references: [
      'Konsensus penanggalan Injil (Markus ~65–70 M; Matius/Lukas ~75–90 M; Yohanes ~90–100 M) & P52, P66, P75, P46',
      'Sejarah kodifikasi Mushaf Utsmani (~650 M) & Birmingham Qur’an Manuscript (uji radiokarbon Oxford, 568–645 M)'
    ]
  },
  {
    heading: '3. Bagaimana Isinya Ditulis & Diberitakan?',
    body:
      '• Keempat Injil: Ditulis oleh beberapa penulis berbeda dalam bahasa Yunani Koine di wilayah Mediterania/Yudea–Siria–Asia Kecil pada abad pertama. Matius dan Yohanes secara tradisional dikaitkan dengan rasul saksi mata langsung; Markus meneruskan kesaksian Petrus; Lukas (1:1–4) menyelidiki secara teliti keterangan para saksi mata (autoptai). Keempatnya memiliki sudut pandang masing-masing namun sepakat penuh pada inti Injil: Yesus disalibkan di bawah Pontius Pilatus, mati, dikuburkan, dan bangkit pada hari ketiga.\n' +
      '• Al-Quran: Disampaikan melalui pewahyuan lisan kepada satu orang (Nabi Muhammad) di Mekah dan Madinah (Jazirah Arab) pada abad ke-7 M, dihafal para sahabat dan dicatat di berbagai bahan sebelum distandardisasi dalam satu mushaf pada masa Khalifah Utsman (~650 M).',
    references: [
      'Alkitab: Matius 27–28; Markus 15–16; Lukas 1:1–4, 23–24; Yohanes 19–20',
      'Sejarah pengumpulan Al-Quran masa Abu Bakar & Utsman bin Affan'
    ]
  },
  {
    heading: '4. Kepada Siapa Diberitakan & Siapa Saksi Kebenarannya?',
    body:
      '• Keempat Injil & Pemberitaan Rasul Abad ke-1: Pertama kali diberitakan di Yerusalem—kota tempat Yesus baru saja disalibkan—dan menyebar ke seluruh Kekaisaran Romawi ketika para saksi mata (baik pengikut maupun penentang Yesus, pemimpin Yahudi, dan prajurit Romawi) masih hidup. Karena itu, klaim kebangkitan dapat langsung diuji oleh ratusan orang yang hidup sezaman.\n' +
      '• Al-Quran: Awalnya diberitakan kepada suku-suku Arab di Mekah dan Madinah pada abad ke-7 M (sekitar 600 tahun setelah Yesus). Para pendengar dan saksi langsungnya (para Sahabat) adalah saksi atas penyampaian lisan Muhammad di Arab abad ke-7—bukan saksi mata peristiwa sejarah Yesus di Yudea abad ke-1. Penduduk Mekah dan Madinah abad ke-7 tidak hidup di zaman Yesus, tidak menyaksikan langsung penyaliban di Yerusalem, dan tidak memiliki akses kepada para saksi mata abad pertama yang semuanya telah wafat berabad-abad sebelumnya.',
    references: [
      '1 Korintus 15:6 ("lebih dari lima ratus saudara... kebanyakan masih hidup")',
      'Konteks sejarah Mekah & Madinah abad ke-7 M (~610–632 M)'
    ]
  },
  {
    heading: '5. Mengapa Jarak Waktu & Saksi Mata Penting untuk Menguji Klaim?',
    body:
      'Secara prinsip investigasi sejarah, menipu orang yang tidak mengetahui peristiwa aslinya jauh lebih mudah daripada menipu ratusan saksi mata yang menyaksikan langsung kejadian tersebut—kecuali seluruh saksi mata itu sudah tiada.\n' +
      '• Jika kisah penyaliban dan kebangkitan Yesus adalah rekayasa abad ke-1 di Yerusalem, para penentang yang berkuasa (Sanhedrin dan otoritas Romawi) serta ratusan warga Yerusalem yang masih hidup dapat langsung membantahnya.\n' +
      '• Sebaliknya, sebuah klaim yang muncul ~600 tahun kemudian di wilayah geografis berbeda (Jazirah Arab) tidak lagi dapat dikonfrontasi dengan satu pun saksi mata abad pertama.',
    references: [
      'Prinsip kritik sumber sejarah (kedekatan waktu, kesaksian primer, & ketiadaan saksi pembantah)'
    ]
  },
  {
    heading: '6. Perbandingan Sumber Non-Kristen Abad ke-1–2 mengenai Penyaliban',
    body:
      'Salah satu perbedaan paling mendasar antara Alkitab dan Al-Quran terletak pada peristiwa salib:\n' +
      '• Keempat Injil serta surat Paulus menegaskan Yesus sungguh-sungguh mati disalibkan untuk penebusan dosa dan bangkit.\n' +
      '• Surah An-Nisa (4:157) dalam Al-Quran menyatakan bahwa orang-orang Yahudi tidak membunuh Yesus dan tidak menyalibkannya, melainkan yang disalibkan diserupakan bagi mereka.\n' +
      '• Bagaimana catatan sejarawan non-Kristen yang paling dekat dengan abad pertama? Sejarawan Romawi Tacitus (Annals 15.44, c. 116 M) dan sejarawan Yahudi Flavius Yosefus (Antiquities of the Jews 18.3.3, c. 93–94 M) keduanya mencatat sebagai fakta sejarah bahwa Yesus dieksekusi di bawah Pontius Pilatus pada masa Kaisar Tiberius. Tidak ada sumber sejarah abad ke-1 maupun abad ke-2 (Kristen, Yahudi, maupun Romawi) yang mencatat bahwa orang lain menggantikan Yesus di kayu salib.',
    references: [
      'Tacitus, Annals 15.44 (c. 116 M)',
      'Flavius Yosefus, Antiquities of the Jews 18.3.3 (c. 93–94 M)',
      'Al-Quran Surah An-Nisa 4:157; Matius 27; Yohanes 19'
    ]
  },
  {
    heading: '7. Ajakan Mengecek Ulang dengan Jujur & Hormat',
    body:
      'Tulisan ini tidak dimaksudkan untuk merendahkan siapa pun, melainkan mengundang setiap pembaca untuk memeriksa fakta sejarah secara jujur: mana catatan yang lahir paling dekat dengan peristiwa, ditulis oleh saksi mata/penyelidik langsung, dan terkonfirmasi oleh sumber-sumber independen abad pertama. Bacalah keempat Injil secara langsung, periksa referensi sejarahnya, dan berdoalah memohon pimpinan Tuhan untuk menyatakan kebenaran-Nya.',
    references: ['Matius 7:7; Yohanes 8:32; Kisah Para Rasul 17:11']
  }
];

export const CHURCH_DOCTRINES_TITLE =
  'Aliran Doktrin Gereja dalam Alkitab: Mana yang Boleh Berbeda & Mana yang Harus Sama?';

export const CHURCH_DOCTRINES_INTRO =
  'Bacaan ini membahas mengapa terdapat berbagai aliran/denominasi gereja, bukti bahwa pengelompokan serupa sudah pernah terjadi di Alkitab, serta membedakan inti Injil yang wajib sama dari perkara sekunder yang boleh berbeda.';

export const CHURCH_DOCTRINES_SUMMARY: string[] = [
  'Pengelompokan aliran sudah ada sejak jemaat mula-mula di Korintus (1 Kor. 1:10–13; 3:4–7), dan Paulus menegur agar Kristus tidak dibagi-bagi.',
  'Bukan satu label aliran manusia yang paling benar dan sempurna; semua gereja yang setia pada Injil menyembah Allah yang sama (Ef. 4:4–6).',
  'Inti Injil HARUS SAMA: kematian dan kebangkitan Kristus untuk penebusan dosa serta keselamatan oleh anugerah melalui iman (1 Kor. 15:3–4; Gal. 1:6–9; Ef. 2:8–9).',
  'Perkara sekunder BOLEH BERBEDA tanpa saling menghakimi: gaya ibadah, bentuk organisasi gereja, tata cara baptisan, dan penekanan doktrin non-esensial (Rm. 14:1–13).'
];

export const CHURCH_DOCTRINES_SECTIONS: EvidenceSection[] = [
  {
    heading: '1. Perbedaan Golongan Sudah Pernah Terjadi di Alkitab',
    body:
      'Adanya perbedaan kelompok atau penekanan pengajaran bukanlah hal baru. Di Perjanjian Baru, jemaat di Korintus terpecah-pecah menjadi golongan-golongan menurut tokoh pengajarnya:\n' +
      '"Yang aku maksudkan ialah, bahwa kamu masing-masing berkata: Aku dari golongan Paulus. Atau aku dari golongan Apolos. Atau aku dari golongan Kefas. Atau aku dari golongan Kristus. Adakah Kristus terbagi-bagi? Adakah Paulus disalibkan karena kamu?" (1 Korintus 1:12–13)\n\n' +
      'Rasul Paulus menegaskan bahwa para pengajar hanyalah pelayan Tuhan yang berbeda peran (1 Korintus 3:4–7). Demikian pula dalam Konsili Yerusalem (Kisah Para Rasul 15:1–29) dan perdebatan di Antiokhia (Galatia 2:11–14), para rasul sempat berdiskusi tajam soal adat istiadat, namun akhirnya bersatu pada kebenaran bahwa keselamatan hanya oleh kasih karunia Tuhan Yesus (Kisah Para Rasul 15:11).',
    references: [
      'Alkitab: 1 Korintus 1:10–13; 3:4–11',
      'Alkitab: Kisah Para Rasul 15:1–29; Galatia 2:11–14'
    ]
  },
  {
    heading: '2. Bukan Suatu Aliran Tertentu yang Benar, Karena Allah Tetap Sama',
    body:
      'Tidak ada satu pun denominasi atau aliran buatan manusia (baik Reformed, Arminian/Methodist, Lutheran, Baptis, Pentakosta/Karismatik, dan lainnya) yang berhak mengklaim diri sempurna 100%. Setiap sistem teologi disusun oleh manusia yang terbatas.\n\n' +
      'Alkitab mengingatkan kesatuan umat percaya di atas segalanya: "Satu tubuh, dan satu Roh, sebagaimana kamu telah dipanggil kepada satu pengharapan yang terkandung dalam panggilanmu, satu Tuhan, satu iman, satu baptisan, satu Allah dan Bapa dari semua, Allah yang di atas semua dan oleh semua dan di dalam semua." (Efesus 4:4–6; lihat juga 1 Korintus 12:4–6).\n\n' +
      'Oleh karena itu, selama berpegang pada inti Injil dan Firman Tuhan, Allah yang disembah tetaplah Allah yang sama.',
    references: [
      'Alkitab: Efesus 4:4–6; 1 Korintus 12:4–6',
      'Pengakuan Iman Rasuli (Apostles’ Creed) & Pengakuan Iman Nikea (Nicene Creed)'
    ]
  },
  {
    heading: '3. Injil yang HARUS SAMA (Perkara Pokok / Essentials)',
    body:
      'Meskipun gereja boleh berbeda dalam hal sekunder, ada inti Injil keselamatan yang TIDAK BOLEH berbeda atau dikompromikan:\n' +
      '• Kristus mati karena dosa-dosa kita sesuai Kitab Suci, dikuburkan, dan dibangkitkan pada hari ketiga (1 Korintus 15:3–4, 14).\n' +
      '• Keselamatan adalah anugerah Allah semata melalui iman kepada Yesus Kristus sebagai Tuhan dan Juruselamat, bukan hasil usaha atau pahala manusia (Efesus 2:8–9; Yohanes 14:6; Kisah Para Rasul 4:12).\n' +
      '• Pengakuan akan Allah yang esa (Bapa, Anak, dan Roh Kudus) dan otoritas Alkitab.\n\n' +
      'Rasul Paulus memperingatkan secara tegas dalam Galatia 1:6–9 bahwa siapa pun yang memberitakan "Injil yang lain" di luar kasih karunia Kristus sedang menyimpang dari berita para rasul.',
    references: [
      'Alkitab: 1 Korintus 15:3–4, 14; Galatia 1:6–9',
      'Alkitab: Efesus 2:8–9; Yohanes 14:6; Kisah Para Rasul 4:12'
    ]
  },
  {
    heading: '4. Hal yang BOLEH BERBEDA (Perkara Sekunder / Non-Essentials)',
    body:
      'Di luar inti Injil di atas, Roma 14:1–13 mengajarkan agar orang percaya tidak saling menghakimi dalam perkara-perkara sekunder (adiaphora): "Yang seorang menganggap hari yang satu lebih penting dari pada hari yang lain, tetapi yang lain menganggap semua hari sama saja. Hendaklah setiap orang benar-benar yakin dalam hatinya sendiri... Sebab tidak ada seorangpun di antara kita yang hidup untuk dirinya sendiri... jika kita hidup, kita hidup untuk Tuhan" (Roma 14:5–8).\n\n' +
      'Contoh hal yang boleh berbeda antar-gereja antara lain:\n' +
      '• Gaya liturgi & musik ibadah (himne klasik vs. kontemporer).\n' +
      '• Struktur pemerintahan gereja (presbiterian, episkopal, atau kongregasional).\n' +
      '• Tata cara atau waktu baptisan (percik/selam, anak/dewasa) dan jadwal perjamuan kudus.\n' +
      '• Penekanan teologis sekunder (mis. cara kerja pilihan Allah & kehendak bebas dalam Reformed vs. Arminian, atau cara memahami karunia Roh).\n\n' +
      'Prinsip klasik gereja merangkumnya dengan bijak: "Dalam hal pokok: kesatuan; dalam hal non-pokok: kebebasan; dalam segala hal: kasih."',
    references: [
      'Alkitab: Roma 14:1–13',
      'Aforisma klasik gereja (Rupertus Meldenius / tradisi Protestan): "In essentials, unity; in non-essentials, liberty; in all things, charity."'
    ]
  },
  {
    heading: '5. Perbandingan dengan Gereja-Gereja Spesifik di Direktori Aplikasi Ini',
    body:
      'Agar pembaca tidak salah mengira bahwa seluruh tulisan di aplikasi ini berasal dari salah satu gereja yang tercantum di tab Info Gereja, berikut posisi masing-masing gereja dibandingkan tulisan ini:\n' +
      '• GRII Bandung (Jl. Dr. Cipto No. 7 | griibandung.org | @griibdg): Beraliran Reformed Injili. Hanya 3 traktat STEMI/Momentum yang dikutip secara eksplisit dengan sumber; tulisan analisis sejarah, perbandingan Al-Quran, dan pendapat penulis bukan materi resmi GRII.\n' +
      '• GKI Maulana Yusuf Bandung (Jl. Maulana Yusuf No. 20 | gkimy.or.id | @gkimy20): Beraliran Protestan arus utama (GKI). Pendekatan apologetika perbandingan di aplikasi ini tidak disusun maupun disahkan oleh GKI.\n' +
      '• GII Hok Im Tong Dago & Gardujati (giihitdago.com / hokimtong.org | @giihitdago / @giihit): Beraliran Injili. Seluruh isi argumen dan refleksi pribadi/AI di aplikasi ini bukan terbitan GII Hok Im Tong.\n' +
      '• HKBP Bandung (Jl. LLRE Martadinata No. 74 | hkbpbandung.org | @nhkbpbandung): Beraliran Lutheran (Konfesi HKBP). Memiliki tradisi liturgi, katekisasi, dan tata gereja tersendiri serta tidak terlibat dengan aplikasi ini.\n' +
      '• GBI Sukawarna Bandung (Jl. Aruna No. 19 | gbisukawarna.org | @gbisukawarna): Beraliran Pentakosta/Karismatik. Memiliki penekanan ibadah dan pelayanan karismatik yang berbeda dari gaya catatan historis di aplikasi ini, dan tidak berafiliasi dengan aplikasi ini.\n\n' +
      'Pembuat aplikasi tidak terikat atau bekerja sama secara resmi dengan gereja mana pun di daftar tersebut; alamat, website, dan Instagram dicantumkan murni untuk membantu pembaca menemukan gereja lokal.',
    references: [
      'Direktori Gereja Bandung di aplikasi (churchDirectory.ts): GRII Bandung, GKI Maulana Yusuf, GII Hok Im Tong, HKBP Bandung, GBI Sukawarna'
    ]
  }
];

export const CANONIZATION_TITLE =
  'Kanonisasi, Batasan Pembuktian, & Nilai Keyakinan';

export const CANONIZATION_INTRO =
  'Bagian ini ditulis secara jujur mengenai batasan penulis aplikasi: penulis belum meneliti sejarah kanonisasi dan variasi versi Alkitab secara mendalam untuk bisa mengklaim kepastian penuh, sehingga fokus pembuktian di aplikasi ini dibatasi pada inti Injil tentang Yesus di Perjanjian Baru.';

export const CANONIZATION_SUMMARY: string[] = [
  'Pembuktian di aplikasi ini berfokus pada Injil tentang Yesus (terutama kebangkitan-Nya di 1 Kor. 15 & Injil Sinoptik/Yohanes), belum mencakup pembuktian seluruh isi Alkitab maupun kanonisasi.',
  'Hal yang belum terbukti tidak boleh langsung divonis benar atau salah secara mutlak (100% / 0%); manusia bergerak di antara tingkat keyakinan dengan mengumpulkan bukti.',
  'Dalam kehidupan sehari-hari pun (seperti naik ojek atau makan di restoran), manusia sering mempercayai sesuatu tanpa bukti mutlak 100%.',
  'Kisah Tomas (Yoh. 20:24–29) menunjukkan Tuhan memberi bukti kepada saksi mata, namun juga menghargai iman yang percaya; ayat "menguji" (1 Tes. 5:21; 1 Yoh. 4:1) konteks aslinya adalah menguji ajaran/nabi palsu.'
];

export const CANONIZATION_SECTIONS: EvidenceSection[] = [
  {
    heading: '1. Kejujuran Penulis: Mengapa Kanonisasi Tidak Dibahas Mendalam?',
    body:
      '• Pembuat aplikasi belum memiliki pemahaman yang cukup mendalam untuk memberikan informasi yang pasti kredibel mengenai sejarah kanonisasi Alkitab.\n' +
      '• Bagian ini sengaja ditulis agar pembaca sadar bahwa bukti-bukti yang dipaparkan pada bagian sebelumnya **hanya berfokus pada Injil tentang Yesus Kristus**, terutama kitab-kitab Perjanjian Baru yang ditinjau di Bagian 1 & 2 (seperti 1 Korintus 15, Matius, Markus, Lukas, dan Yohanes)—dan **belum** membuktikan seluruh isi Alkitab dari Kejadian sampai Wahyu.\n' +
      '• Alkitab sendiri memiliki beberapa variasi kanon dan versi di kalangan gereja (misalnya kanon Protestan 66 kitab vs. Katolik 73 kitab yang memuat Deuterokanonika, serta tradisi Ortodoks). Karena penulis belum meneliti sejauh itu, penulis tidak berani mengklaim mana versi kanon atau ajaran yang paling benar.',
    references: [
      'Cakupan tinjauan di aplikasi ini: 1 Korintus 15; Matius; Markus; Lukas; Yohanes (Perjanjian Baru)',
      'Catatan variasi kanon: Kanon Ibrani/Protestan (66 kitab) vs. Kanon Katolik/Deuterokanonika (73 kitab)'
    ]
  },
  {
    heading: '2. Kebangkitan sebagai Poros, Keterbatasan Bukti, & Konteks "Menguji"',
    body:
      '• **Poros Kebangkitan (1 Korintus 15:14, 17):** Rasul Paulus menulis bahwa jika Kristus tidak dibangkitkan, maka sia-sialah pemberitaan dan iman Kristen. Menurut pandangan pembuat aplikasi, bukti sejarah mengenai kematian dan kebangkitan Yesus inilah bagian yang paling bisa diuji secara historis.\n' +
      '• **Keterbuktian Bagian Lain Lebih Sulit:** Untuk kitab atau peristiwa lain di Alkitab, berdasarkan syarat dan metrik pembuktian sejarah yang sama, keterbuktiannya jauh lebih sulit diuji secara langsung.\n' +
      '• **Tidak Terbukti ≠ Salah:** Jika suatu hal belum dapat dibuktikan, kita tidak bisa langsung memvonisnya benar atau salah—statusnya adalah *belum terbukti*.\n' +
      '• **Batasan yang Memang Ada:** Terkadang ada hal-hal yang memang tidak dapat dibuktikan secara empiris, atau mungkin Tuhan memang memberi batasan tersebut sehingga sebagian perkara berlandaskan pada keyakinan dan kepercayaan tanpa bukti indrawi langsung.\n' +
      '• **Konteks Asli Ayat tentang "Menguji":** Sepintas sikap percaya tanpa bukti langsung tampak bertentangan dengan perintah untuk "menguji" (1 Tesalonika 5:21; 1 Yohanes 4:1; Kisah Para Rasul 17:11). Namun konteks aslinya adalah **menguji pengajaran rohani, nubuat, dan klaim para nabi/pengajar** agar jemaat tidak tertipu ajaran palsu dengan mencocokkannya pada Injil dan Kitab Suci—bukan menuntut pembuktian laboratorium atas segala perkara iman.',
    references: [
      'Alkitab: 1 Korintus 15:14, 17',
      'Konteks menguji pengajaran: 1 Tesalonika 5:20–21; 1 Yohanes 4:1–3; Kisah Para Rasul 17:11'
    ]
  },
  {
    heading: '3. Tomas, Keyakinan Tanpa Bukti Utuh, & Contoh Sehari-hari',
    body:
      '• **Perikop Tomas (Yohanes 20:24–29):** Rasul Tomas awalnya menolak percaya sebelum melihat bekas paku dan mencucukkan jarinya ke bekas paku serta mencucukkan tangannya ke lambung Yesus (Yoh. 20:25). Yesus tetap menunjukkan luka-Nya kepada Tomas lalu berkata: *"Jangan engkau tidak percaya lagi, melainkan percayalah"* (Yoh. 20:27), kemudian berfirman: ***"Karena engkau telah melihat Aku, maka engkau percaya. Berbahagialah mereka yang tidak melihat, namun percaya."*** (Yoh. 20:29).\n' +
      '• **Manusia Sering Mempercayai Hal Tanpa Bukti 100%:** Dalam hidup sehari-hari pun manusia sering mempercayai hal yang belum terbukti utuh menurut penilaian subjektifnya:\n' +
      '  - Saat Anda memesan dan naik ojek online (Gojek/Grab), seberapa yakin Anda pasti sampai dengan selamat? Tidak ada bukti 100% bahwa perjalanan itu bebas kecelakaan.\n' +
      '  - Saat Anda memilih restoran untuk makan bersama keluarga dan anak, seberapa yakin Anda makanannya bersih dan tidak beracun? Anda tidak menguji dapurnya di laboratorium terlebih dahulu.\n' +
      '• Jika kita jujur pada diri sendiri, hampir semua keputusan kepercayaan kita sehari-hari diambil tanpa keyakinan 100% maupun bukti yang utuh.',
    references: [
      'Alkitab: Yohanes 20:24–29 (Tomas dan kebahagiaan orang yang percaya)'
    ]
  },
  {
    heading: '4. Nilai Kebenaran, Dua Klaim yang Bertentangan, & Sikap Peneliti yang Tekun',
    body:
      '• **Kemungkinan Nilai Kebenaran Dua Klaim yang Bersaing:** Ketika ada dua pernyataan/ajaran berbeda (Pernyataan 1 dan Pernyataan 2), kemungkinan dasarnya adalah:\n' +
      '  1. Pernyataan 1 benar, Pernyataan 2 salah.\n' +
      '  2. Pernyataan 1 salah, Pernyataan 2 benar.\n' +
      '  3. Keduanya salah (misalnya ternyata ada penjelasan ketiga yang benar).\n' +
      '  *(Catatan logika: jika dua pernyataan saling **kontradiksi mutlak** seperti "X terjadi" vs. "X tidak terjadi", hukum non-kontradiksi tidak memungkinkan "keduanya benar" sekaligus. Namun jika keduanya merupakan klaim ajaran kompleks yang berbeda, bisa saja masing-masing mengandung sebagian unsur benar dan sebagian unsur keliru.)*\n' +
      '• **Tidak Memvonis 0% atau 100% Sebelum Terbukti:** Jika suatu hal belum terbukti, nilai kebenarannya tidak bisa divonis begitu saja hingga merasa yakin 100%. Yang mampu kita lakukan adalah **menaikkan atau menurunkan tingkat keyakinan** secara bertahap (tanpa menyentuh 0% atau 100% mutlak) seiring masuknya bukti/informasi baru—yang kredibilitas informasi baru itu pun tetap perlu diuji.\n' +
      '• **Pesan Penutup Penulis untuk Pencari Kebenaran:**\n' +
      '  - Jika ingin mendalami kanonisasi, carilah informasi lebih dalam dari sumber-sumber akademis/sejarah yang kredibel.\n' +
      '  - Berhentilah sekadar berandai-andai atau menyusun asumsi logika di kepala seolah-olah sedang mencari kebenaran, padahal tidak benar-benar tekun meneliti.\n' +
      '  - **Jangan pernah menilai atau menghakimi ajaran tertentu sebelum mempelajari ajarannya** secara langsung.\n' +
      '  - Seluruh tulisan di aplikasi ini berupaya keras **menghindari memvonis** mana yang mutlak benar atau salah (jika sampai ditemukan bagian yang terkesan memvonis, itu adalah ketidaktelitian penulis); penulis hanya menyajikan sejumlah bukti agar pembaca menguji kredibilitasnya sendiri.',
    references: [
      'Prinsip Logika Klasik (Law of Non-Contradiction) & Penalaran Probabilistik/Bayesian bertahap',
      'Alkitab: Amsal 18:13 ("Jikalau seseorang memberi jawab sebelum mendengar, itulah kebodohan dan kecelaannya")'
    ]
  },
  {
    heading: '5. Konteks Menguji Nubuatan Jarak Jauh & Gaya Bahasa Sastra Kuno',
    body:
      '• **Kesulitan Menguji Nubuatan Lintas Abad:** Dalam konteks perintah "menguji" nubuatan (Ulangan 18:21–22; 1 Tesalonika 5:20–21), ketika jarak waktu antara nubuatan dan penggenapannya terpaut ratusan tahun (misalnya dari Perjanjian Lama ke Perjanjian Baru), proses pengujian menjadi jauh lebih menantang.\n' +
      '• **Mengapa Nubuatan Tidak Eksplisit & Multi-Tafsir?** Menurut kajian sejarawan dan sarjana sastra Timur Dekat Kuno, nubuatan kuno memang **tidak ditulis seperti ramalan utuh atau berita koran modern yang serba eksplisit**. Sebaliknya, teks nubuatan memakai gaya bahasa sastra zaman itu: puisi Ibrani, metafora, simbolisme apokaliptik, tipologi, dan **penggenapan ganda/berlapis (*double fulfillment*)**—yakni memiliki makna relevan bagi pendengar di zamannya sekaligus menunjuk pada penggenapan yang lebih penuh di masa depan.\n' +
      '• Secara logis maupun teologis, jika nubuatan ditulis terlalu eksplisit bak skenario tanggal-demi-tanggal yang kaku, hal itu berbenturan dengan makna kontekstual bagi pendengar mula-mula serta ruang kehendak bebas manusia.',
    references: [
      'Alkitab: Ulangan 18:21–22; 1 Tesalonika 5:20–21',
      'Kajian genre sastra & nubuatan Timur Dekat Kuno (Ancient Near Eastern prophetic genre, tipologi, & double fulfillment)'
    ]
  },
  {
    heading: '6. Peringatan Psikologis & Contoh Nubuatan yang Sering Dipertentangkan',
    body:
      '⚠️ **PERINGATAN PENTING SEBELUM MEMBACA CONTOH DI BAWAH:**\n' +
      'Jangan sampai Anda terlalu terfokus pada beberapa contoh pertentangan di bawah ini hingga mempersempit cara pandang Anda sendiri. Dalam psikologi kognitif, terdapat bias bernama **Focusing Illusion** (Daniel Kahneman & David Schkade, 1998: *"Nothing in life is as important as you think it is, while you are thinking about it"*), **Tunnel Vision**, dan **Confirmation Bias**: ketika pikiran kita menyoroti beberapa kontroversi tertentu saja, otak cenderung membesar-besarkan bobot contoh tersebut dan melupakan gambaran besar (*base rate*) keseluruhan bukti lainnya.\n\n' +
      'Dengan kesadaran tersebut, berikut beberapa contoh nubuatan yang sering dipertentangkan di kalangan peneliti/penafsir:\n' +
      '• **Yesaya 7:14 (*\'Almah* vs. *Parthenos*):** Kata Ibrani *\'almah* berarti perempuan muda usia nikah, sedangkan terjemahan Yunani Septuaginta (LXX, dibuat para sarjana Yahudi sebelum zaman Yesus) memakai kata *parthenos* ("perawan") yang dikutip Matius 1:23. Perdebatan muncul antara tafsir penggenapan tunggal di zaman Raja Ahas vs. penggenapan ganda (*double fulfillment*) pada kelahiran Yesus.\n' +
      '• **Mazmur 22:17 (22:16) (*Ka\'ari* vs. "Mereka Menusuk"):** Teks Masoretik Ibrani abad pertengahan membaca *ka\'ari* ("seperti singa"), sedangkan Septuaginta (*oryxan*) serta perdebatan pembacaan fragmen Gulungan Laut Mati dari Nahal Hever (*5/6Hev-Sev 4Ps*, c. 50–100 M) dibaca sebagai kata kerja "menggali/menusuk" tangan dan kaki.\n' +
      '• **Yesaya 53 (Hamba yang Menderita):** Tradisi tafsir rabinik pasca-abad pertengahan (seperti Rashi) umumnya menafsirkan "hamba" di pasal ini sebagai bangsa Israel yang menderita, sedangkan tradisi Kristen (dan sebagian literatur Yahudi kuno/Targum) menafsirkannya sebagai Mesias yang menanggung dosa.\n' +
      '• **Daniel 9:24–27 (70 Tujuh Masa):** Memiliki beragam perhitungan kronologi dan penafsiran simbolis antara kelompok penafsir historis-kritis dan penafsir mesianik.\n\n' +
      'Sekali lagi: adanya perbedaan tafsir pada contoh-contoh di atas menunjukkan kompleksitas bahasa kuno—bukan alasan untuk menyempitkan penilaian menjadi vonis 0% atau 100% tanpa meneliti gambaran utuhnya.',
    references: [
      'Daniel Kahneman & David Schkade (1998), "Does Living in California Make People Happy? A Focusing Illusion in Judgments of Life Satisfaction" (Psychological Science)',
      'Raymond S. Nickerson (1998), "Confirmation Bias: A Ubiquitous Phenomenon in Many Guises"',
      'Debat tekstual & tafsir: Yesaya 7:14; Mazmur 22:16 (MT vs. LXX & Nahal Hever 5/6Hev-Sev 4Ps); Yesaya 53; Daniel 9:24–27'
    ]
  },
  {
    heading: '7. Pengujian Tulisan Post-Event, Pergeseran Makna Mesias, & Keterkaitan dengan "1. Bukti Injil"',
    body:
      '• **Masalah Penulisan Setelah Peristiwa Terjadi (*Post-Event Writing*):**\n' +
      '  - Pembahasan pada Bagian 5–6 di atas berfokus pada penafsiran teks Perjanjian Lama ke Perjanjian Baru. Namun dalam pengujian historis, ada isu lain yang sama pentingnya: kitab-kitab Injil (Matius, Markus, Lukas, Yohanes) **ditulis setelah peristiwa penyaliban dan kebangkitan terjadi**.\n' +
      '  - Ketika penulis sudah mengetahui bagaimana suatu kejadian berakhir, peneliti kritis selalu mewaspadai risiko **penyesuaian atau pemaksaan makna nubuat secara retrospektif** (*vaticinium ex eventu* / membaca mundur dari kejadian ke teks lama agar tampak cocok).\n' +
      '  - Penekanan dan cara mengutip PL pun terlihat berbeda antar-penulis Injil: misalnya **Matius** sering memakai pola kutipan *"supaya genaplah firman..."* untuk audiens Yahudi, **Lukas** menulis secara kronologis-historis untuk Teofilus (audiens Yunani-Romawi), sedangkan **Yohanes** secara jujur mencatat bahwa para murid sendiri baru memahami hubungan nubuat itu **setelah** Yesus bangkit (Yohanes 2:22; 12:16).\n' +
      '• **Pergeseran Radikal Konsep Mesias & Alasan Yesus Melarang Pengumuman Diri-Nya sebagai Mesias:**\n' +
      '  - Pada abad ke-1, harapan umum bangsa Yahudi tentang **Mesias** adalah seorang **raja dan panglima politik-militer** yang akan membebaskan Israel dari penjajahan Romawi (terlihat jelas dari kekecewaan murid di **Lukas 24:21**: *"Padahal kami dahulu mengharapkan, bahwa Dialah yang akan membebaskan bangsa Israel"*).\n' +
      '  - Yesus membawa **pergeseran radikal** yang mengejutkan para murid-Nya sendiri: Mesias bukanlah raja penakluk duniawi, melainkan Hamba yang harus menderita, ditolak, mati, dan bangkit (**Lukas 9:22; 24:26**).\n' +
      '  - Itulah sebabnya Yesus berulang kali **melarang** murid-murid maupun orang banyak menyebarkan bahwa Ia adalah Mesias (**Lukas 9:21; Markus 8:30; Matius 16:20** — dalam studi Perjanjian Baru disebut *Messianic Secret*) dan selalu menentukan **"waktu/saat-Nya"** sendiri (**Yohanes 2:4; 7:6–8; 12:23**). Ketika orang banyak hendak memaksa-Nya menjadi raja politik (**Yohanes 6:15**), Yesus menyingkir—karena pengakuan Mesias sebelum salib dan kebangkitan hanya akan memicu salah paham politik.\n' +
      '• **Bagaimana Tetap Menguji Kebenaran Injil?**\n' +
      '  - Persoalan *post-event writing* dan perbedaan redaksi antar-Injil ini memang nyata di Perjanjian Baru. Namun hal itu tidak otomatis menjadikan Injil karangan palsu: beberapa argumen historis yang mendukung keaslian inti Injil (kredo pra-Paulinus 1 Kor. 15:3–7 yang hanya berjarak 1–5 tahun, saksi mata yang masih hidup, *Criterion of Embarrassment*, serta kesediaan para rasul mati sebagai martir) sudah dijelaskan di bagian **"1. Bukti Injil"**.',
    references: [
      'Alkitab: Lukas 9:20–22; Lukas 24:21, 25–27; Markus 8:29–33; Matius 16:20; Yohanes 2:4, 22; 6:15; 7:6–8; 12:16, 23',
      'Konsep studi Perjanjian Baru: Messianic Secret (William Wrede) & Post-Resurrection Remembrance (Yoh. 2:22; 12:16)'
    ]
  }
];
