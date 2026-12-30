import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
import {
  CANONIZATION_INTRO,
  CANONIZATION_SECTIONS,
  CANONIZATION_TITLE,
  CHURCH_DOCTRINES_INTRO,
  CHURCH_DOCTRINES_SECTIONS,
  CHURCH_DOCTRINES_TITLE,
  CHURCH_TEACHING_CONTRAST,
  CREDIBLE_SOURCE_WARNING,
  GOSPEL_EVIDENCE_INTRO,
  GOSPEL_EVIDENCE_SECTIONS,
  GOSPEL_EVIDENCE_TITLE,
  QURAN_GOSPEL_COMPARISON_INTRO,
  QURAN_GOSPEL_COMPARISON_SECTIONS,
  QURAN_GOSPEL_COMPARISON_TITLE
} from '@modules/bible_study/gospelEvidence';
import type { BookItem, BookPage, BooksState } from './types';

export const BOOKS_STORAGE_KEY = 'books_v1';

export const DEFAULT_BOOKS_CATEGORIES: Category[] = [
  { id: 'bkat_penginjilan', name: 'Penginjilan & Iman', createdAt: '2026-12-29T00:00:00.000Z' },
  { id: 'bkat_umum', name: 'Umum & Refleksi', createdAt: '2026-12-29T00:00:00.000Z' }
];

export const BUILTIN_EVANGELISM_BOOK: BookItem = {
  id: 'book_bagaimanakan_nasibku',
  title: 'BAGAIMANAKAN NASIBKU?',
  categoryId: 'bkat_penginjilan',
  author: 'Traktat Penginjilan · GRII / Pusat Literatur Kristen Momentum',
  tags: ['penginjilan', 'keselamatan', 'iman', 'doa', 'anugerah', 'grii', 'momentum'],
  isBuiltIn: true,
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  pages: [
    {
      pageNumber: 1,
      title: 'RENCANA ALLAH',
      content:
        'Allah mengasihi Saudara dan menginginkan agar Saudara memiliki kehidupan yang penuh damai sejahtera, berkelimpahan, dan kekal.\n\n' +
        '"... kita hidup dalam damai sejahtera dengan Allah oleh karena Tuhan kita, Yesus Kristus." (Roma 5:1)\n\n' +
        '"Karena begitu besar kasih Allah akan dunia ini, sehingga Ia telah mengaruniakan Anak-Nya yang tunggal, supaya setiap orang yang percaya kepada-Nya tidak binasa, melainkan beroleh hidup yang kekal." (Yohanes 3:16)\n\n' +
        '"... Aku datang, supaya mereka mempunyai hidup, dan mempunyainya dalam segala kelimpahan." (Yohanes 10:10b)',
      footer: 'Mengapa banyak orang tidak mengalami kehidupan sebagaimana yang direncanakan Allah itu?'
    },
    {
      pageNumber: 2,
      title: 'DOSA MEMISAHKAN MANUSIA DARI ALLAH',
      content:
        'Allah menciptakan kita untuk hidup di dalam rencana-Nya, yaitu hidup yang berkelimpahan dan penuh kebahagiaan. Namun kita lebih memilih untuk bebas dari Allah dan menjalankan kehendak kita sendiri. Inilah yang disebut sebagai dosa. Dosa mengakibatkan hubungan dan persekutuan kita terpisah dari Allah.\n\n' +
        '"Karena semua orang telah berbuat dosa dan telah kehilangan kemuliaan Allah." (Roma 3:23)\n\n' +
        '"Sebab upah dosa ialah maut; tetapi karunia Allah hidup yang kekal dalam Kristus Yesus, Tuhan kita." (Roma 6:23)',
      footer: 'Lalu, apakah yang diupayakan manusia untuk mengatasi kesulitan ini?'
    },
    {
      pageNumber: 3,
      content:
        'Manusia di sepanjang abad dan tempat berusaha untuk menjembatani keterpisahan ini dengan berbagai upaya seperti kehidupan moral dan etika yang baik, melakukan kebaikan, menjalankan disiplin agama yang ketat, serta filsafat. Namun semuanya hanya menghadapkan manusia kepada keputusasaan karena usaha ini tidak membuahkan hasil sedikit pun.\n\n' +
        '"Ada jalan yang disangka orang lurus, tetapi ujungnya menuju maut." (Amsal 14:12)\n\n' +
        '"Tetapi yang merupakan pemisah antara kamu dan Allahmu ialah segala kejahatanmu, dan yang membuat Dia menyembunyikan diri terhadap kamu, sehingga Ia tidak mendengar, ialah segala dosamu." (Yesaya 59:2)',
      footer: 'Hanya ada satu jalan keluar untuk mengatasi masalah ini.'
    },
    {
      pageNumber: 4,
      title:
        'YESUS KRISTUS ADALAH SATU-SATUNYA JALAN KELUAR UNTUK MASALAH INI. KEMATIANNYA DI KAYU SALIB DAN KEBANGKITANNYA DARI ANTARA ORANG MATI TELAH MEMBAYAR HUKUMAN ATAS DOSA DAN MENJADI PENGANTARA ANTARA ALLAH DAN MANUSIA',
      content:
        '"... Allah itu esa dan esa pula Dia yang menjadi pengantara antara Allah dan manusia, yaitu manusia Kristus Yesus." (1 Timotius 2:5)\n\n' +
        '"... Kristus telah mati karena dosa-dosa kita, sesuai dengan Kitab Suci, bahwa Ia telah dikuburkan, dan bahwa Ia telah dibangkitkan, pada hari yang ketiga, sesuai dengan Kitab Suci." (1 Korintus 15:3b-4)\n\n' +
        '"... Allah menunjukkan kasih-Nya kepada kita, oleh karena Kristus telah mati untuk kita, Ketika kita masih berdosa." (Roma 5:8)'
    },
    {
      pageNumber: 5,
      title:
        'KITA HARUS MENERIMA KRISTUS SEHINGGA DAPAT MENGALAMI KEHIDUPAN SEBAGAIMANA YANG DIRENCANAKAN ALLAH ITU',
      content:
        '"Tetapi semua orang yang menerima-Nya diberi-Nya kuasa untuk menjadi anak-anak Allah, yaitu mereka yang percaya dalam nama-Nya." (Yohanes 1:12)\n\n' +
        '"... jika kamu mengaku dengan mulutmu, bahwa Yesus adalah Tuhan, dan percaya dalam hatimu, bahwa Allah telah membangkitkan Dia dari antara orang mati, maka kamu akan diselamatkan." (Roma 10:9)',
      footer: 'Bagaimanakah cara menerima Kristus itu?'
    },
    {
      pageNumber: 6,
      content:
        'Kita menerima Kristus dengan cara mengundang-Nya masuk ke dalam hati kita menjadi Tuhan dan Juruselamat kita secara pribadi melalui doa yang dinaikkan dengan iman. Allah berjanji di dalam firman-Nya bahwa jikalau kita berdoa menurut kehendak-Nya, maka kita akan menerima-Nya.\n\n' +
        '"Dan inilah keberanian percaya kita kepada-Nya yaitu bahwa Ia mengabulkan doa kita, jikalau kita meminta sesuatu kepada-Nya menurut kehendak-Nya." (1 Yohanes 5:14)\n\n' +
        'Menerima Kristus berarti menyerahkan seluruh totalitas hidup kita untuk dikuasai oleh Kristus, baik pikiran, perasaan, maupun kemampuan kita, dan menerima anugerah pengampunan dosa serta kehidupan yang kekal sebagaimana yang telah dijanjikan-Nya.'
    },
    {
      pageNumber: 7,
      header: 'Berikut ini sebuah saran doa:',
      content:
        'Tuhan Yesus, saya sadar bahwa saya seorang berdosa, saya membutuhkan anugerah pengampunan-Mu. Saya bersyukur oleh karena Engkau telah mati bagi dosa-dosa saya dan telah bangkit untuk memberikan kehidupan kekal kepada orang yang percaya kepada-Mu. Saat ini saya mengundang-Mu masuk ke dalam hati saya menjadi Juruselamat dan Tuhan saya. Kuasailah hidup saya menjadi seorang yang berkenan kepada-Mu.\n\n' +
        'Apakah doa ini menyatakan keinginan hati Saudara? Jika demikian, ucapkanlah doa ini dengan iman. Percayalah bahwa Kristus telah masuk ke dalam hidup Saudara ketika Saudara berdoa.'
    },
    {
      pageNumber: 8,
      content:
        'Apakah Saudara telah berdoa mengundang Yesus Kristus masuk ke dalam hidup Saudara tadi? Jika "Ya," di manakah Dia saat ini dalam hubungannya dengan Saudara?\n\n' +
        'SEMENJAK SAUDARA MENGUNDANG YESUS KRISTUS MASUK KE DALAM KEHIDUPAN SAUDARA, ADA BANYAK HAL YANG TELAH TERJADI\n' +
        '1. Dosa-dosa Saudara telah diampuni.\n' +
        '2. Kehidupan kekal telah diberikan kepada Saudara.\n' +
        '3. Saudara telah menjadi anak-anak Allah.\n' +
        '4. Kehidupan Saudara telah berada di dalam rencana Allah.'
    },
    {
      pageNumber: 9,
      title: 'SAUDARA DISELAMATKAN HANYA KARENA ANUGERAH ALLAH SEMATA',
      content:
        '"Sebab karena kasih karunia kamu diselamatkan oleh iman; itu bukan hasil usahamu, tetapi pemberian Allah, itu bukan hasil pekerjaanmu, jangan ada orang yang memegahkan diri." (Efesus 2:8-9)\n\n' +
        'Dengan menerima Kristus, Saudara dilahirkan kembali ke dalam keluarga Allah melalui pekerjaan Roh Kudus bukan karena jasa atau pekerjaan Saudara. Semua ini telah terjadi karena Allah mengasihi Saudara. Oleh karena itu menerima Kristus merupakan pengalaman yang paling indah dari pengalaman lainnya di dalam hidup Saudara. Maukah Saudara bersyukur atas karunia-Nya yang besar ini?'
    },
    {
      pageNumber: 10,
      content:
        'Saudara baru memulai suatu kehidupan baru yang indah di dalam Kristus. Untuk pertumbuhan rohani selanjutnya, kiranya Saudara melakukan hal-hal tersebut di bawah ini:\n' +
        '1. Membaca Alkitab Saudara setiap hari sehingga makin mengenal Kristus di dalam kehidupan Saudara.\n' +
        '2. Berbicara kepada Allah dalam doa setiap hari.\n' +
        '3. Bersaksi kepada orang lain tentang Kristus yang telah menyelamatkan Saudara.\n' +
        '4. Berbakti bersama orang percaya lainnya di dalam gereja.',
      footer:
        'Jika isi buku ini Saudara rasakan manfaatnya, maukah Saudara memberikannya kepada orang lain lagi? Tuhan memberkati Saudara.'
    },
    {
      pageNumber: 11,
      title: 'KREDIT PENERBIT',
      content:
        'Traktat ini diterbitkan oleh Pusat Literatur Kristen Momentum\n' +
        'FINE BOOK SELECTION\n' +
        'PENGINJILAN\n' +
        '11600009'
    }
  ]
};

export const BUILTIN_TIME_TRACT_BOOK: BookItem = {
  id: 'book_apa_itu_waktu',
  title: 'APA ITU WAKTU?',
  categoryId: 'bkat_penginjilan',
  author: 'STEPHEN TONG EVANGELISTIC MINISTRIES INTERNATIONAL (STEMI) · GRII',
  tags: ['waktu', 'stemi', 'grii', 'stephen tong', 'bijaksana', 'jadwal', 'kesempatan'],
  isBuiltIn: true,
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  pages: [
    {
      pageNumber: 1,
      header: 'STEMI • STEPHEN TONG EVANGELISTIC MINISTRIES INTERNATIONAL',
      title: 'APA ITU WAKTU?',
      content:
        '"Ajarlah kami menghitung hari-hari kami sedemikian, hingga kami beroleh hati yang bijaksana." (Mazmur 90:12)\n\n' +
        'Pepatah Barat mengatakan "Waktu adalah uang". Tetapi pengertian ini sesungguhnya sangat dangkal. Pepatah Cina mengatakan bahwa seinci Waktu tidak dapat dibeli dengan seinci emas. Penekanannya adalah sekalipun Waktu dianggap berharga seperti emas, tidaklah mungkin seseorang menggantikan Waktu dengan emas. Sangatlah dangkal mempersamakan Waktu dengan uang.\n\n' +
        'Tiga definisi Waktu yaitu:\n\n' +
        '1. Waktu adalah kehidupan\n' +
        'Masa hidup kita tidak mungkin lebih lama daripada Waktu yang kita miliki. Maka, menyia-nyiakan Waktu berarti menyia-nyiakan hidup.\n' +
        'Saya sering bertanya kepada orang, "Apakah kamu percaya kepada Yesus Kristus? Pernahkah kamu mendengarkan Injil Yesus Kristus?"\n' +
        'Bersediakah kamu datang ke gereja untuk menyembah Tuhan dan mendengarkan Injil?\n' +
        'Jawaban mereka seringkali, "Saya bersedia, tetapi saya terlalu sibuk. Saya tidak punya waktu!"\n' +
        'Mereka hidup dalam kurun waktu, dan telah menggunakan waktu. Tetapi mereka mengatakan tidak punya waktu. Bukankah ini hal yang bertentangan? Mengapa mereka kekurangan waktu? Mengapa mereka tidak dapat mengatur waktu mereka dan menyisihkan waktu untuk mendengarkan Firman Tuhan dan menghadiri kebaktian?\n' +
        'Kapankah kita memiliki cukup waktu? Apakah kita akan menunggu sampai sakit menjelang ajal sebelum dapat menemukan waktu? Dengan tidak berkeinginan untuk meluangkan waktu sejenak memikirkan hidup, itulah sebabnya waktu dan hidup diserahkan kepada uang. Inilah model kehidupan yang dijalani banyak orang masa kini. Apakah kita salah seorang dari mereka?\n\n' +
        '2. Waktu adalah kesempatan\n' +
        'Kesempatan tidak datang setiap waktu. Tetapi semua kesempatan ditemukan di dalam waktu. Tidak seorangpun tahu berapa banyak waktu yang telah dan akan dilewatkannya di dunia. Sebagian orang merencanakan beberapa hal dan tiba-tiba malamnya meninggal dunia. Jika sebentar lagi kita meninggal dunia, siapkah Anda?\n' +
        'Waktu adalah kesempatan. Adakah kesempatan bagi kita untuk bertobat, untuk mendengarkan firman Tuhan, untuk menerima anugerah Tuhan? Pernahkah kita, dengan gerakan Roh Kudus dan disadarkan Alkitab, menyadari betapa cemarnya hidup kita? Sudahkah kita mendengar berita anugerah, bahwa dosa kita dapat diampuni? Begitu banyak kesempatan bagi kita untuk datang ke hadapan Tuhan Yesus. Mengapa kita menolakNya terus? Allah tidak boleh dipermainkan. Dia telah bermurah hati dan bersabar, memberikan kesempatan untuk bertobat dan takluk kepadaNya. Sudahkah kita mengambil kesempatan itu?\n\n' +
        '3. Waktu adalah catatan\n' +
        'Jangan berpikir bahwa tidak seorangpun mengetahui dosa-dosa kita. Jangan lupa, waktu adalah catatan! Allah Sang Pencipta mencatat setiap momen dalam hidup kita.\n' +
        'Doa Musa dalam Mazmur 90:12 sangatlah mengagumkan. Dia menghubungkan waktu dengan bijaksana, dan mengetahui bahwa dia harus mencari pengertian dari Tuhan yang melampaui waktu. Orang bijaksana hidup dalam waktu. Namun orang bodoh menyia-nyiakan waktu hidupnya dengan kejahatan.\n' +
        'Bagaimanakan kita menilai waktu kita? Dengan apakah kita mengisi waktu? Di atas dasar apakah kita menghidupi hidup kita? Apakah hidup kita dipimpin dan diarahkan oleh kebijaksanaan; dari manakah kebijaksanaan itu?\n' +
        'Allahlah yang menciptakan waktu, namun demikian Ia sendiri melampaui waktu. Dialah satu-satunya yang dapat memberikan kita bijaksana ketika kita hidup di dalam waktu. Allah Sang Pemberi Hidup, juga telah menentukan keberadaan dan masa hidup kita, agar kita mencari Dia. Janganlah meremehkan kesempatan yang telah diberikan kepada kita.\n' +
        'Jangan menyia-nyiakan waktu yang telah diberikanNya. Kita harus belajar untuk menghitung hari-hari kita dengan hati yang bijaksana. Kiranya Tuhan Yesus Kristus menganugerahkan kita hati yang bijaksana.',
      footer: 'Diringkas dari: Time, A Gospel Tract by Rev. DR. Stephen Tong'
    },
    {
      pageNumber: 2,
      header: 'CATATAN TAMBAHAN PEMBUAT APLIKASI (BUKAN DARI BUKU SUMBER STEMI DI ATAS)',
      title: 'Teladan Para Gembala: Segera Bergerak & Bersemangat Memberitakan Kristus',
      content:
        'Catatan ini bukan berasal langsung dari buku sumber STEMI di halaman sebelumnya, melainkan ditambahkan oleh pembuat aplikasi sebagai refleksi penggunaan waktu:\n\n' +
        'Ketika para gembala di padang mendengar berita sukacita dari malaikat tentang kelahiran Juruselamat, mereka tidak menunda-nunda atau membiarkan waktu berlalu begitu saja—mereka langsung bergerak cepat:\n' +
        '"Setelah malaikat-malaikat itu meninggalkan mereka dan kembali ke sorga, gembala-gembala itu berkata seorang kepada yang lain: \'Marilah kita pergi ke Betlehem untuk melihat apa yang terjadi di sana, seperti yang diberitahukan Tuhan kepada kita.\' Lalu mereka cepat-cepat berangkat dan menjumpai Maria dan Yusuf dan bayi itu, yang sedang berbaring di dalam palungan." (Lukas 2:15–16)\n\n' +
        'Bukan hanya cepat bertindak, setelah melihat Yesus, para gembala itu pun bersemangat memberitakan kelahiran-Nya kepada orang lain dan memuliakan Allah:\n' +
        '"Dan ketika mereka melihat-Nya, mereka memberitahukan apa yang telah dikatakan kepada mereka tentang Anak itu... Maka kembalilah gembala-gembala itu sambil memuji dan memuliakan Allah karena segala sesuatu yang mereka dengar dan mereka lihat, semuanya sesuai dengan apa yang telah dikatakan kepada mereka." (Lukas 2:17, 20)',
      footer: 'Ditambahkan oleh pembuat aplikasi · Referensi: Lukas 2:15–17, 20'
    }
  ]
};

export const BUILTIN_SINNER_TRACT_BOOK: BookItem = {
  id: 'book_siapa_bilang_orang_berdosa',
  title: 'Siapa Bilang Saya Orang Berdosa?',
  categoryId: 'bkat_penginjilan',
  author: 'Khotbah Pdt. Dr. Stephen Tong (terjemahan) · STEMI · GRII',
  tags: [
    'dosa',
    'natur berdosa',
    'pertobatan',
    'pengampunan',
    'kehendak bebas',
    'stemi',
    'grii',
    'stephen tong'
  ],
  isBuiltIn: true,
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  pages: [
    {
      pageNumber: 1,
      header: 'STEMI • STEPHEN TONG EVANGELISTIC MINISTRIES INTERNATIONAL',
      title: 'Siapa Bilang Saya Orang Berdosa?',
      content:
        '"Semua orang telah menyeleweng, mereka semua tidak berguna, tidak ada yang berbuat baik, seorangpun tidak" (Roma 3:12)\n\n' +
        'Saudara, jika ada orang yang bertanya padamu, "Apakah engkau orang baik?" Mungkin engkau akan menjawab dengan spontan, "Saya tidak mencuri, apalagi merampok. Tentu saya orang baik!"\n\n' +
        'Hanya karena kita tidak mencuri, apakah itu berarti kita tidak serakah?\n' +
        'Mungkin kita tidak merampok, namun apakah itu berarti kita tidak egois?\n' +
        'Mungkin kita tidak membunuh, apakah itu berarti kita juga tidak membenci?\n\n' +
        'Ketika engkau bertanya pada dirimu,\n' +
        '"Apakah saya orang baik?"\n\n' +
        'Betapa pun tidak relanya engkau, di dalam sudut hatimu yang paling dalam engkau harus mengaku bahwa sekali pun dirimu tidak pernah melanggar peraturan atau melakukan kejahatan yang besar berdasarkan standar manusia, setiap dari kita sungguh memiliki benih keberdosaan. Oleh sebab itu, ketika kita bertanya, "Apakah ada orang baik?" maka jawabannya adalah seperti kata pepatah, "Orang baik hanya ada dua macam. Yang pertama, baru saja meninggal. Yang kedua, masih belum lahir."\n\n' +
        'Natur berdosa berbeda dengan perbuatan dosa. Natur berdosa menghasilkan dosa.\n\n' +
        'Semua manusia berdosa di hadapan Allah karena telah mewarisi natur berdosa dari nenek moyang mereka, yaitu Adam. Oleh sebab itu, Kekristenan lebih menekankan motivasi di balik perbuatan (sebab) dan bukan ekspresi perbuatan itu sendiri (akibat).\n\n' +
        'Apakah manusia dihakimi karena natur berdosa atau karena perbuatan dosanya? Alkitab memberitahukan kepada kita, "Setiap orang akan menerima balasan sesuai dengan perbuatannya masing-masing. Entah itu perbuatan baik mau pun perbuatan jahat." Alkitab tidak mengatakan, "Manusia dihakimi karena manusia adalah keturunan Adam." Alkitab juga mengatakan, "Manusia dinyatakan berdosa karena apa yang dilakukannya layak untuk dihakimi dan karena Allah kita adalah adil adanya." Anak kecil mau pun bayi yang telah meninggal sebelum mengerti apa-apa, apakah Allah akan menghakimi mereka? Walau pun Allah adalah adil namun Ia juga penuh kasih dan belas kasihan. Dia tidak akan menghakimi mereka. Bahkan mungkin sekali Allah akan memberikan kepada mereka anugerah pengampunan dosa.\n\n' +
        'Manusia diciptakan oleh Allah. Tetapi kita tidak dapat berkata bahwa Allah menciptakan manusia berdosa. Bukan Allah yang menciptakan manusia berdosa. Sebaliknya, Allah mengasihi manusia sehingga Dia memberikan kehendak bebas kepada manusia. Apakah bebas itu baik? Ada sisi positif dan negatifnya. Dengan adanya kebebasan maka manusia dapat membuat pilihan. Manusia dapat memilih apa yang bermoral dan apa yang baik sehingga dunia menjadi penuh warna dan menarik.\n\n' +
        'Dengan adanya kebebasan, manusia dapat memiliki kesempatan untuk menikmati kebahagiaan. Jika Allah tidak memberikan kebebasan kepada manusia maka setiap manusia akan memiliki pilihan yang sama, melakukan perbuatan yang sama, memiliki logika dan cara berpikir yang sama. Jika demikian, bukankah manusia telah menjadi sekumpulan robot?\n\n' +
        'Setiap hal pastilah memiliki dua sisi. Kebebasan juga akan membawa bahaya yang melewati batas sehingga memungkinkan timbulnya berbagai perbuatan dosa.\n\n' +
        'Ketika manusia menikmati kebebasan, manusia juga harus mengendalikan diri supaya ia tidak menjadi brutal. Ketika manusia menikmati berkat dari Tuhan maka ada tanggung jawab yang melekat padanya. Ini adalah pengertian yang tidak boleh dilupakan oleh manusia.\n\n' +
        'Karena semua manusia berdosa dan upah dosa adalah maut, apa yang selanjutnya harus kita lakukan?\n\n' +
        'Setiap manusia membutuhkan Yesus seperti orang sakit membutuhkan dokter. Rumah sakit adalah tempat yang paling higienis. Tetapi rumah sakit juga adalah tempat yang didatangi oleh semua orang yang membawa paling banyak kuman berpenyakit. Hanya dokter yang dapat menghadapi penyakit. Hanya Yesus Kristus yang dapat menghadapi semua dosa kita.\n\n' +
        'Dia adalah Anak Tunggal Allah, hanya Dia yang dapat menyelamatkan kita dari kematian kekal!\n\n' +
        'Demi menyelamatkan kita dari akibat dosa, Dia rela mati di atas kayu salib, dan bangkit pada hari yang ketiga sehingga orang yang percaya kepada-Nya, mengaku dosa dan bertobat, akan diampuni dan tidak lagi menjadi budak dosa. Mereka tidak perlu lagi menghadapi penghukuman neraka. Melainkan mereka akan menikmati kebahagiaan hidup yang kekal.\n\n' +
        'Saudara yang terkasih, semoga engkau tidak hanya mendapat jawaban atas pertanyaanmu melainkan kiranya engkau juga dapat bersandar kepada Tuhan Yesus supaya engkau menang dari dosa dan mendapatkan hidup baru yang penuh sukacita!',
      footer:
        'Khotbah Pdt. Dr. Stephen Tong (terjemahan) · STEMI (Stephen Tong Evangelistic Ministries International)'
    }
  ]
};

export const BUILTIN_GOSPEL_EVIDENCE_BOOK: BookItem = {
  id: 'book_argumen_bukti_injil',
  title: GOSPEL_EVIDENCE_TITLE,
  categoryId: 'bkat_penginjilan',
  author: 'Kajian Sejarah, Manuskrip, & Arkeologi Terverifikasi',
  tags: [
    'apologetika',
    'sejarah',
    'manuskrip',
    'arkeologi',
    'kebangkitan',
    'lukas',
    'p46',
    'p75',
    'injil',
    'alkitab'
  ],
  isBuiltIn: true,
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
    pages: [
      {
        pageNumber: 1,
        header: 'PENGANTAR KAJIAN BUKTI INJIL',
        title: GOSPEL_EVIDENCE_TITLE,
        content: GOSPEL_EVIDENCE_INTRO
      },
      {
        pageNumber: 2,
        title: CHURCH_TEACHING_CONTRAST.heading,
        content: CHURCH_TEACHING_CONTRAST.body
      },
      {
        pageNumber: 3,
        title: CREDIBLE_SOURCE_WARNING.heading,
        content: CREDIBLE_SOURCE_WARNING.body
      },
      ...GOSPEL_EVIDENCE_SECTIONS.map((sec, idx) => ({
        pageNumber: idx + 4,
        title: sec.heading,
        content: sec.body,
        footer: sec.references?.length
          ? `Sumber: ${sec.references.join(' | ')}`
          : undefined
      }))
    ]
};

export const BUILTIN_QURAN_GOSPEL_COMPARISON_BOOK: BookItem = {
  id: 'book_perbandingan_injil_alquran',
  title: QURAN_GOSPEL_COMPARISON_TITLE,
  categoryId: 'bkat_penginjilan',
  author: 'Kajian Perbandingan Sejarah, Manuskrip, & Saksi Mata',
  tags: [
    'perbandingan',
    'injil',
    'alquran',
    'sejarah',
    'manuskrip',
    'saksi mata',
    'penyaliban',
    'kebangkitan',
    'apologetika'
  ],
  isBuiltIn: true,
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  pages: [
    {
      pageNumber: 1,
      header: 'PENGANTAR PERBANDINGAN SEJARAH',
      title: QURAN_GOSPEL_COMPARISON_TITLE,
      content: QURAN_GOSPEL_COMPARISON_INTRO
    },
    {
      pageNumber: 2,
      title: CHURCH_TEACHING_CONTRAST.heading,
      content: CHURCH_TEACHING_CONTRAST.body
    },
    {
      pageNumber: 3,
      title: CREDIBLE_SOURCE_WARNING.heading,
      content: CREDIBLE_SOURCE_WARNING.body
    },
    ...QURAN_GOSPEL_COMPARISON_SECTIONS.map((sec, idx) => ({
      pageNumber: idx + 4,
      title: sec.heading,
      content: sec.body,
      footer: sec.references?.length
        ? `Sumber: ${sec.references.join(' | ')}`
        : undefined
    }))
  ]
};

export const BUILTIN_CHURCH_DOCTRINES_BOOK: BookItem = {
  id: 'book_aliran_doktrin_gereja',
  title: CHURCH_DOCTRINES_TITLE,
  categoryId: 'bkat_penginjilan',
  author: 'Kajian Alkitabiah & Sejarah Gereja (1 Kor. 1, Kis. 15, Ef. 4, Rm. 14)',
  tags: [
    'doktrin',
    'denominasi',
    'aliran',
    'injil',
    'kesatuan',
    'reformed',
    'arminian',
    'korintus',
    'roma14',
    'apologetika',
    'alkitab'
  ],
  isBuiltIn: true,
  createdAt: '2026-12-29T00:00:00.000Z',
  updatedAt: '2026-12-29T00:00:00.000Z',
  pages: [
    {
      pageNumber: 1,
      header: 'PENGANTAR KAJIAN ALIRAN DOKTRIN',
      title: CHURCH_DOCTRINES_TITLE,
      content: CHURCH_DOCTRINES_INTRO
    },
    {
      pageNumber: 2,
      title: CHURCH_TEACHING_CONTRAST.heading,
      content: CHURCH_TEACHING_CONTRAST.body
    },
    ...CHURCH_DOCTRINES_SECTIONS.map((sec, idx) => ({
      pageNumber: idx + 3,
      title: sec.heading,
      content: sec.body,
      footer: sec.references?.length
        ? `Sumber: ${sec.references.join(' | ')}`
        : undefined
    }))
  ]
};

export const BUILTIN_CANONIZATION_BOOK: BookItem = {
  id: 'book_kanonisasi_dan_batasan_bukti',
  title: CANONIZATION_TITLE,
  categoryId: 'bkat_penginjilan',
  author: 'Catatan Keterbatasan Penulis · Kajian Epistemologi & Iman',
  tags: [
    'kanonisasi',
    'alkitab',
    'tomas',
    'keyakinan',
    'bukti',
    'logika',
    'apologetika'
  ],
  isBuiltIn: true,
  createdAt: '2026-12-30T00:00:00.000Z',
  updatedAt: '2026-12-30T00:00:00.000Z',
  pages: [
    {
      pageNumber: 1,
      header: 'BATASAN PEMBUKTIAN & KEJUJURAN PENULIS',
      title: CANONIZATION_TITLE,
      content: CANONIZATION_INTRO
    },
    {
      pageNumber: 2,
      title: CHURCH_TEACHING_CONTRAST.heading,
      content: CHURCH_TEACHING_CONTRAST.body
    },
    ...CANONIZATION_SECTIONS.map((sec, idx) => ({
      pageNumber: idx + 3,
      title: sec.heading,
      content: sec.body,
      footer: sec.references?.length
        ? `Sumber: ${sec.references.join(' | ')}`
        : undefined
    }))
  ]
};

export function createInitialBooksState(): BooksState {
  return {
    categories: [...DEFAULT_BOOKS_CATEGORIES],
    items: [
      BUILTIN_EVANGELISM_BOOK,
      BUILTIN_TIME_TRACT_BOOK,
      BUILTIN_SINNER_TRACT_BOOK,
      BUILTIN_GOSPEL_EVIDENCE_BOOK,
      BUILTIN_QURAN_GOSPEL_COMPARISON_BOOK,
      BUILTIN_CHURCH_DOCTRINES_BOOK,
      BUILTIN_CANONIZATION_BOOK
    ]
  };
}

export function loadBooksState(storage: StorageAdapter = defaultStorage): BooksState {
  const saved = storage.getItem<BooksState | null>(BOOKS_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.categories)) {
    return createInitialBooksState();
  }
  const existingItems = Array.isArray(saved.items) ? saved.items : [];
  const builtins = [
    BUILTIN_EVANGELISM_BOOK,
    BUILTIN_TIME_TRACT_BOOK,
    BUILTIN_SINNER_TRACT_BOOK,
    BUILTIN_GOSPEL_EVIDENCE_BOOK,
    BUILTIN_QURAN_GOSPEL_COMPARISON_BOOK,
    BUILTIN_CHURCH_DOCTRINES_BOOK,
    BUILTIN_CANONIZATION_BOOK
  ];
  const builtinIds = new Set(builtins.map((b) => b.id));
  const mergedBuiltins = builtins.map((b) => {
    const savedVer = existingItems.find((x) => x.id === b.id);
    if (savedVer && savedVer.updatedAt > b.updatedAt) {
      return savedVer;
    }
    return b;
  });
  // Hanya pertahankan buku buatan pengguna atau kategori Penginjilan & Iman di localStorage;
  // buku bawaan/feed non-penginjilan bersifat online-only agar memori tidak membengkak.
  const withoutBuiltins = existingItems.filter(
    (b) => !builtinIds.has(b.id) && !(b.isBuiltIn && b.categoryId !== 'bkat_penginjilan')
  );
  return {
    categories:
      saved.categories.length > 0 ? saved.categories : [...DEFAULT_BOOKS_CATEGORIES],
    items: [...mergedBuiltins, ...withoutBuiltins]
  };
}

export interface BooksFeedPayload {
  books?: BookItem[];
}

export function splitRemoteBooksByPersistence(remoteBooks: readonly BookItem[]): {
  offlineBooks: BookItem[];
  onlineOnlyBooks: BookItem[];
} {
  const offlineBooks: BookItem[] = [];
  const onlineOnlyBooks: BookItem[] = [];
  for (const remote of remoteBooks) {
    if (!remote || !remote.id || !remote.title || !Array.isArray(remote.pages)) continue;
    const sanitized: BookItem = { ...remote, isLocked: false, isBuiltIn: true };
    if (sanitized.categoryId === 'bkat_penginjilan') {
      offlineBooks.push(sanitized);
    } else {
      onlineOnlyBooks.push(sanitized);
    }
  }
  return { offlineBooks, onlineOnlyBooks };
}

/**
 * Menggabungkan buku kategori Penginjilan & Iman dari server feed (/books-feed.json) ke state lokal.
 * Buku selain kategori Penginjilan & Iman tidak disimpan di localStorage (online-only di memori).
 */
export function mergeRemoteBooksIntoState(
  state: BooksState,
  remoteBooks: readonly BookItem[]
): BooksState {
  const { offlineBooks } = splitRemoteBooksByPersistence(remoteBooks);
  if (offlineBooks.length === 0) return state;

  const byId = new Map<string, BookItem>();
  for (const b of state.items) byId.set(b.id, b);

  let changed = false;
  for (const sanitized of offlineBooks) {
    const local = byId.get(sanitized.id);
    if (!local || sanitized.updatedAt >= local.updatedAt) {
      byId.set(sanitized.id, sanitized);
      changed = true;
    }
  }

  if (!changed) return state;
  return {
    ...state,
    items: Array.from(byId.values())
  };
}

export async function fetchRemoteBooksFeed(): Promise<BookItem[] | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;
  try {
    const customUrl = (
      import.meta.env.VITE_BOOKS_FEED_URL as string | undefined
    )?.trim();
    const res = await fetch(customUrl || '/books-feed.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as BooksFeedPayload | null;
    return Array.isArray(data?.books) ? data.books : null;
  } catch {
    return null;
  }
}

export function saveBooksState(
  state: BooksState,
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(BOOKS_STORAGE_KEY, state);
}

export function addBooksCategory(
  state: BooksState,
  name: string,
  now: Date = new Date()
): { ok: boolean; state: BooksState; category?: Category; error?: string } {
  const res = addCategory(state.categories, name, now);
  if (!res.ok) return { ok: false, state, error: res.error };
  return {
    ok: true,
    category: res.category,
    state: { ...state, categories: res.categories }
  };
}

export function deleteBooksCategory(
  state: BooksState,
  categoryId: string
): { ok: boolean; state: BooksState; error?: string } {
  const count = state.items.filter((b) => b.categoryId === categoryId).length;
  const res = deleteCategoryIfEmpty(state.categories, categoryId, count);
  if (!res.ok) return { ok: false, state, error: res.error };
  return { ok: true, state: { ...state, categories: res.categories } };
}

export function generateBookTags(input: {
  title: string;
  author?: string;
  categoryName?: string;
  manualTags?: string[];
}): string[] {
  const stopWords = new Set([
    'yang',
    'dan',
    'di',
    'ke',
    'dari',
    'untuk',
    'dengan',
    'atau',
    'apa',
    'itu',
    'ini',
    'siapa',
    'saya',
    'aku'
  ]);
  const base = (input.manualTags ?? [])
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  if (base.length > 0) {
    return Array.from(new Set(base)).slice(0, 10);
  }
  const tokens = `${input.title} ${input.author ?? ''} ${input.categoryName ?? ''}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));
  return Array.from(new Set(tokens)).slice(0, 8);
}

export function addBook(
  state: BooksState,
  input: {
    title: string;
    categoryId?: string;
    newCategoryName?: string;
    author?: string;
    tags?: string[];
    isLocked?: boolean;
    videoUrl?: string;
    videoTitle?: string;
    pages: Array<Omit<BookPage, 'pageNumber'>>;
  },
  now: Date = new Date()
): { ok: boolean; state: BooksState; book?: BookItem; error?: string } {
  const title = input.title.trim();
  if (!title) return { ok: false, state, error: 'Judul buku wajib diisi.' };
  const validPages = input.pages
    .map((p, idx) => ({
      pageNumber: idx + 1,
      header: p.header?.trim() || undefined,
      title: p.title?.trim() || undefined,
      content: p.content.trim(),
      footer: p.footer?.trim() || undefined,
      videoUrl: p.videoUrl?.trim() || undefined,
      videoTitle: p.videoTitle?.trim() || undefined
    }))
    .filter((p) => p.content.length > 0 || Boolean(p.title));

  if (validPages.length === 0) {
    return { ok: false, state, error: 'Isi minimal 1 halaman buku.' };
  }

  let nextCategories = state.categories;
  let targetCategoryId = input.categoryId ?? '';
  if (input.newCategoryName !== undefined) {
    const catRes = addCategory(state.categories, input.newCategoryName, now);
    if (!catRes.ok && catRes.category) targetCategoryId = catRes.category.id;
    else if (!catRes.ok || !catRes.category) {
      return { ok: false, state, error: catRes.error ?? 'Gagal membuat kategori.' };
    } else {
      nextCategories = catRes.categories;
      targetCategoryId = catRes.category.id;
    }
  }
  if (!nextCategories.some((c) => c.id === targetCategoryId)) {
    targetCategoryId = nextCategories[0]?.id ?? DEFAULT_BOOKS_CATEGORIES[0].id;
  }

  const catName =
    nextCategories.find((c) => c.id === targetCategoryId)?.name ?? '';
  const tags = generateBookTags({
    title,
    author: input.author,
    categoryName: catName,
    manualTags: input.tags
  });

  const isoNow = now.toISOString();
  const book: BookItem = {
    id: generateId('book'),
    title,
    categoryId: targetCategoryId,
    author: input.author?.trim() || undefined,
    tags,
    isLocked: input.isLocked || undefined,
    videoUrl: input.videoUrl?.trim() || undefined,
    videoTitle: input.videoTitle?.trim() || undefined,
    pages: validPages,
    createdAt: isoNow,
    updatedAt: isoNow
  };

  return {
    ok: true,
    book,
    state: {
      ...state,
      categories: nextCategories,
      items: [book, ...state.items]
    }
  };
}

export function deleteBook(state: BooksState, bookId: string): BooksState {
  return {
    ...state,
    items: state.items.filter((b) => b.id !== bookId)
  };
}

export function queryBooks(
  state: BooksState,
  options: { categoryId?: string; searchQuery?: string; tag?: string }
): BookItem[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  const tagFilter = (options.tag ?? '').trim().toLowerCase();
  const catNameMap = new Map(
    state.categories.map((c) => [c.id, c.name.toLowerCase()])
  );
  return state.items.filter((b) => {
    if (options.categoryId && options.categoryId !== 'all' && b.categoryId !== options.categoryId) {
      return false;
    }
    if (tagFilter) {
      const tags = (b.tags ?? []).map((t) => t.toLowerCase());
      if (!tags.includes(tagFilter)) return false;
    }
    if (q) {
      const catName = catNameMap.get(b.categoryId) ?? '';
      return (
        b.title.toLowerCase().includes(q) ||
        catName.includes(q) ||
        (b.author ?? '').toLowerCase().includes(q) ||
        (b.tags ?? []).some((t) => t.toLowerCase().includes(q)) ||
        b.pages.some((p) => p.content.toLowerCase().includes(q))
      );
    }
    return true;
  });
}
