import type { BookItem } from './types';

export const BUILTIN_START_TO_TARGET_BOOK: BookItem = {
  id: 'book_from_start_to_target',
  title: 'From Start to Target: Model Umum Eksplorasi, Konteks, & Efisiensi Jalur',
  categoryId: 'bkat_umum',
  author: 'Pembuat Aplikasi · Ide Orisinal (Non-Formal, Minimum Asumsi)',
  tags: [
    'start-to-target',
    'eksplorasi',
    'eksploitasi',
    'konteks',
    'bobot',
    'prompting',
    'penelitian',
    'reinforcement-learning',
    'strategi',
    'refleksi'
  ],
  isBuiltIn: true,
  createdAt: '2026-12-30T00:00:00.000Z',
  updatedAt: '2026-12-30T00:00:00.000Z',
  pages: [
    {
      pageNumber: 1,
      header: 'PENGANTAR & PERNYATAAN ORISINALITAS',
      title: 'Tentang Model "From Start to Target"',
      content:
        'Model ini dirancang sebagai **kerangka berpikir umum (general-purpose mental model)** untuk memahami bagaimana suatu proses bergerak dari titik awal (**Start**) menuju tujuan (**Target**).\n\n' +
        '**Sifat Model (Belum Formal & Minimum Asumsi):**\n' +
        '• Model ini **sengaja belum diformalkan** ke dalam persamaan matematika yang kaku dan **tidak dibuat spesifik** hanya untuk satu disiplin ilmu.\n' +
        '• Tujuannya adalah menjaga agar gagasan intinya tetap luas, fleksibel, dan mudah diterapkan di berbagai bidang dengan **meminimalkan asumsi** awal.\n\n' +
        '**Catatan Orisinalitas:**\n' +
        'Seluruh gagasan utama dalam buku ini **dirumuskan secara orisinal oleh pembuat aplikasi tanpa membaca rumusan atau teori orang lain terlebih dahulu**. Referensi literatur di halaman akhir disertakan semata-mata sebagai pembanding bahwa pola pikir yang muncul ternyata sejalan dengan sejumlah rumusan ilmiah yang sudah ada.',
      footer: 'Lanjut ke Halaman 2 untuk struktur dasar Start, Target, & Percabangan Jalur.'
    },
    {
      pageNumber: 2,
      title: '1. Start, Target, Eksploitasi, & Eksplorasi Bercabang',
      content:
        '• **Start ke Target Membutuhkan Step atau Waktu:** Untuk berpindah dari kondisi awal (*Start*) menuju tujuan (*Target*), diperlukan rangkaian langkah (*step*) dan waktu.\n' +
        '• **Satu Start, Banyak Kemungkinan Target:** Dari satu titik *Start* yang sama, proses dapat bercabang menuju berbagai *Target*. Sebagian *Target* sesuai dengan yang diharapkan, dan sebagian lainnya tidak diharapkan.\n' +
        '• **Eksploitasi 1 Jalur:** Jika hanya menekuni satu jalur lurus (*eksploitasi*), hasilnya bisa berhasil dan cepat, tetapi bisa juga gagal atau buntu.\n' +
        '• **Eksplorasi Membentuk Percabangan:** Ketika melakukan *eksplorasi*, setiap pilihan langkah baru membentuk cabang-cabang jalur.\n' +
        '• **Faktor Kebetulan & Perlunya Pengulangan:** Satu langkah yang tampak berhasil (atau gagal) mungkin terjadi karena kebetulan. Oleh karena itu, beberapa langkah perlu **diulang** untuk memastikan keyakinan.\n' +
        '• **Bahaya Eksplorasi Buta vs. Efisiensi Percobaan:** Eksplorasi tanpa arah (*blind exploration*) menghasilkan terlalu banyak cabang untuk dicoba satu per satu. Karena menuju *Target* membutuhkan **efisiensi jumlah step percobaan**, harus ada keputusan di setiap titik: **lanjutkan jalur ini, atau hentikan?** Melanjutkan jalur bisa membawa ke keberhasilan, tetapi bisa juga menjadi pemborosan langkah.'
    },
    {
      pageNumber: 3,
      title: '2. Konteks Terisolasi, Konteks Global, & Ketidakpastian Step',
      content:
        '• **Dua Jenis Konteks:** Setiap step berikutnya dipengaruhi oleh konteks dari step-step sebelumnya, yang dapat berupa:\n' +
        '  1. **Konteks Terisolasi:** hanya berasal dari jalur yang sedang diambil saat ini.\n' +
        '  2. **Konteks Global:** berasal dari akumulasi semua jalur yang pernah diambil sebelumnya.\n' +
        '• **Urutan Menentukan Hasil:** Urutan pembuatan step serta keputusan jalur mana yang dilanjutkan terlebih dahulu ikut menentukan hasil dari step berikutnya.\n' +
        '• **Hasil Tidak Diketahui Sebelum Dieksekusi:** Hasil sebuah step baru tidak dapat dipastikan sebelum step itu benar-benar dibuat/dicoba.\n' +
        '• **Bobot Konteks yang Berbeda Tiap Jalur:** Setiap jalur menyumbangkan konteks dengan **bobot pengaruh yang berbeda** terhadap pemilihan step berikutnya.'
    },
    {
      pageNumber: 4,
      title: '3. Propagasi Kesalahan, Rollback, & Sisa Kesalahan Tersembunyi',
      content:
        '• **Kesalahan Bisa Menyebar Lintas Jalur:** Saat membuat suatu step, kesalahan dapat terjadi. Kesalahan tersebut bisa terbawa terus sebagai **konteks** ke step berikutnya—bahkan ke jalur lain mana pun yang diambil sesudahnya (jika konteks bersifat global).\n' +
        '• **Menemukan Kesalahan Lampau dari Masa Depan (*Backtracking / Rollback*):** Terkadang kesalahan di masa lampau baru terdeteksi setelah menempuh jalur di masa depan. Ketika itu terjadi, seluruh step sejak titik kesalahan perlu dikembalikan (*rollback*), termasuk **menghapus konteks yang tercemar** oleh kesalahan tersebut.\n' +
        '• **Kesalahan yang Tertinggal (*Residual Error*):** Dalam praktiknya, ada kesalahan yang tidak terhapus bersih atau tidak pernah terdeteksi di masa depan. Akibatnya, kesalahan terus menumpuk dari waktu ke waktu dan dapat membuat proses gagal menemukan jalur menuju *Target*.'
    },
    {
      pageNumber: 5,
      title: '4. Pembobotan Dinamis, Batas Atas Konteks, Keyakinan, & Pengulangan',
      content:
        '• **Batas Atas Kapasitas Konteks:** Konteks lampau yang dipakai untuk menyusun step baru bersifat terbatas. Setiap step lampau memiliki bobotnya masing-masing, dan sebagian step bernilai **nol** (diabaikan) karena adanya **batas atas** jumlah/bobot konteks yang bisa ditampung.\n' +
        '• **Bobot Berubah Dinamis & Seleksi Insight Terbaik:** Setiap kali step baru diambil, besar bobot konteks berubah. Konteks lampau yang dipilih adalah yang dianggap paling baik atau memberi **insight baru** untuk mendekati *Target*.\n' +
        '• **Batas Atas & Bobot Bergantung pada Konteks Itu Sendiri:** Jumlah batas atas bobot tidak harus sama di setiap step; baik pilihan konteks, besar bobot, maupun batas atasnya bergantung pada kondisi konteks saat itu—termasuk **tingkat keyakinan terhadap jalur**:\n' +
        '  - Jika **yakin** pada suatu jalur → cenderung semakin menekuni jalur tersebut (*eksploitasi*).\n' +
        '  - Jika **kurang yakin** → cenderung beralih ke jalur lain atau membuka jalur baru (*eksplorasi*).\n' +
        '• **Efek Pengulangan Step & Jalur:**\n' +
        '  - Jika suatu step diulang, konteks dari percobaan step yang sama sebelumnya bisa **menumpuk**.\n' +
        '  - Setiap percobaan ulang pada **step yang sama** maupun pada **jalur yang sama** dapat menghasilkan **konteks yang berbeda**.'
    },
    {
      pageNumber: 6,
      title: '5. Analogi Sederhana: Ahli Matematika, Ahli Ekonomi, & Masalah Konteks',
      content:
        'Agar lebih mudah dibayangkan dalam kehidupan nyata, bayangkan tiga orang:\n' +
        '• **Ahli Matematika** (terbiasa berpikir lewat aksioma, pembuktian, dan struktur formal).\n' +
        '• **Ahli Ekonomi** (terbiasa berpikir lewat insentif, biaya peluang, pasar, dan perilaku manusia).\n' +
        '• **Setengah Matematika, Setengah Ekonomi** (memiliki gabungan kedua cara pandang tersebut).\n\n' +
        '**Mengapa Hasil Mereka Bisa Berbeda?**\n' +
        '• **Urutan Belajar yang Berbeda:** Ketiganya menempuh urutan *step* belajar yang berbeda sejak awal, sehingga masing-masing membentuk **konteks akumulasi pribadi yang berbeda** pula.\n' +
        '• **Konteks Global Tim vs. Konteks Khas Individu:** Saat ketiganya digabungkan dalam satu tim penelitian, seluruh temuan bersama menjadi **konteks global**. Namun di saat yang sama, setiap individu tetap membawa **konteks akumulasi pribadinya yang khas**, dengan **bobot pengaruh** serta **batas atas kapasitas konteks** seperti yang telah dijelaskan sebelumnya.\n\n' +
        '**Masalah Konteks dalam Praktik Sehari-hari:**\n' +
        'Dalam implementasi yang lebih sederhana—seperti saat melakukan **penelitian**, **proses belajar**, maupun **membangun proyek**—masalah pengelolaan konteks inilah yang paling sering memicu hambatan:\n' +
        '• Kebanyakan konteks global membuat fokus pecah atau asumsi keliru ikut terbawa.\n' +
        '• Kesalahan pemahaman di awal yang lupa di-*rollback* menumpuk menjadi hambatan di tahap akhir.\n' +
        '• Keterbatasan kapasitas konteks membuat *insight* penting tergeser menjadi berbobot nol.'
    },
    {
      pageNumber: 7,
      title: '6. Penerapan Model di Berbagai Bidang',
      content:
        '1. **Prompting & AI Agents:**\n' +
        '   - Satu tujuan (*Start*) bisa dicoba lewat banyak gaya prompt (*Target*). Mengulang prompt pada sesi yang terisolasi mencegah kesalahan chat lama (*konteks global tercemar*) merusak jawaban baru.\n' +
        '   - *Context window* AI mencerminkan **batas atas bobot konteks**; hanya konteks/aturan paling relevan yang perlu diberi bobot tinggi.\n' +
        '   - Fitur generate ulang 2 versi di modul Belajar adalah penerapan langsung *eksplorasi cabang tanpa menimpa versi aman*.\n\n' +
        '2. **Penelitian Ilmiah & R&D:**\n' +
        '   - Menguji hipotesis bercabang membutuhkan pengulangan eksperimen (*mengatasi kebetulan*) serta keputusan tegas kapan menghentikan jalur riset buntu demi efisiensi waktu & dana.\n' +
        '   - Kesalahan asumsi dasar di awal eksperimen bisa merusak seluruh kesimpulan masa depan jika tidak di-*rollback*.\n\n' +
        '3. **Reinforcement Learning (RL) & Pencarian AI:**\n' +
        '   - Menggambarkan dilema eksplorasi vs. eksploitasi, *credit assignment* (menemukan step mana yang menyebabkan error/reward), serta pembobotan pengalaman lampau (*experience replay*).\n\n' +
        '4. **Debugging Software & Rekayasa Sistem:**\n' +
        '   - Bug yang baru muncul di masa depan sering berasal dari *commit* lampau (`git bisect` / *rollback*). Jika sisa bug kecil tidak dibersihkan, *technical debt* menumpuk.\n\n' +
        '5. **Pengambilan Keputusan Karier, Belajar, & Bisnis:**\n' +
        '   - Eksperimen kecil sebelum berkomitmen penuh, belajar dari jalur lain (*konteks global*) tanpa terjebak *sunk cost fallacy* ketika sebuah jalur terbukti tidak menjanjikan.'
    },
    {
      pageNumber: 8,
      header: 'PEMBANDING LITERATUR & KUTIPAN TOKOH AI',
      title: '7. Referensi Sejalan & Kutipan Kenneth Owen Stanley',
      content:
        'Meskipun model ini dirumuskan secara mandiri oleh penulis tanpa membaca literatur berikut terlebih dahulu, beberapa kerangka ilmiah mapan membahas fenomena yang sejajar:\n\n' +
        '• **Exploration–Exploitation Dilemma & Multi-Armed Bandits** (Richard S. Sutton & Andrew G. Barto, *Reinforcement Learning: An Introduction*): Keseimbangan antara menekuni jalur terbaik saat ini vs. mencoba jalur baru di tengah ketidakpastian hasil.\n' +
        '• **Monte Carlo Tree Search (MCTS)** (Coulom, 2006; Silver et al., *AlphaGo/MuZero*): Pencabangan jalur keputusan, evaluasi selektif apakah suatu cabang layak dilanjutkan, dan pembaruan nilai berdasarkan hasil simulasi.\n' +
        '• **Tree of Thoughts (ToT)** (Shunyu Yao et al., 2023): Penalaran bercabang pada LLM yang mengevaluasi beberapa jalur pikiran dan melakukan *backtracking* saat menemukan kesalahan.\n' +
        '• **Prioritized Experience Replay** (Tom Schaul et al., 2015): Memberi bobot berbeda pada pengalaman lampau berdasarkan seberapa besar *insight*/kejutan error-nya untuk pembelajaran berikutnya.\n' +
        '• **Attention Mechanism & Context Window Limits** (Ashish Vaswani et al., 2017, *"Attention Is All You Need"*): Pembatasan jumlah token/konteks aktif dengan pemberian bobot (*attention weights*) yang berubah dinamis tergantung konteks saat itu.\n\n' +
        '**Kutipan Kenneth Owen Stanley (Why Greatness Cannot Be Planned, 2015):**\n' +
        '> *"Objectives are well and good when they are sufficiently modest, but things get a lot more complicated when they\'re more ambitious. In fact, objectives actually become obstacles towards more exciting achievements, like those involving discovery, creativity, invention, or innovation—or even achieving true happiness. In other words (and here is the paradox), the greatest achievements become less likely when they are made objectives."* — Kenneth O. Stanley & Joel Lehman\n\n' +
        'Inti gagasan Stanley: untuk mencapai *Target* terbaik (penemuan besar), kita tidak bisa hanya merancang jalur lurus yang kaku menuju target itu—dibutuhkan percobaan baru yang menjelajah di luar konteks/jalur yang sudah dilakukan sebelumnya (*stepping stones* dan *novelty*).\n\n' +
        '**Siapa Kenneth Owen Stanley & Kredibilitasnya:**\n' +
        '• **Penemu Algoritma AI:** Pencipta **NEAT** (*Neuroevolution of Augmenting Topologies*) dan konsep **Novelty Search** (pencarian berbasis kebaruan).\n' +
        '• **University of Central Florida (UCF):** Profesor Ilmu Komputer lebih dari satu dekade dan Direktur *Evolutionary Complexity Research Group (EPlex)*.\n' +
        '• **Geometric Intelligence → Uber AI Labs:** Co-founder Geometric Intelligence (diakuisisi Uber pada 2016 menjadi Uber AI Labs) dan menjabat sebagai **Head of Core AI Research**.\n' +
        '• **OpenAI:** Memimpin **Open-Endedness Team** di OpenAI untuk riset AI yang mampu bereksplorasi secara berkelanjutan.\n' +
        '• **Maven:** Pendiri (Founder) & CEO Maven.\n' +
        '• **Lila Sciences (sekarang):** Menjabat sebagai **Senior Vice President of Open-Endedness** di Lila Sciences untuk penemuan ilmiah otomatis berbasis AI.',
      footer: 'Model "From Start to Target" bersifat terbuka untuk terus disempurnakan maupun diformalkan di masa depan.'
    }
  ]
};
