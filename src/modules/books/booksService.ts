import {
  addCategory,
  deleteCategoryIfEmpty,
  generateId,
  type Category
} from '@shared/categories/categoryService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';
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
  author: 'Traktat Penginjilan',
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
  author: 'STEPHEN TONG EVANGELISTIC MINISTRIES INTERNATIONAL (STEMI)',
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
    }
  ]
};

export function createInitialBooksState(): BooksState {
  return {
    categories: [...DEFAULT_BOOKS_CATEGORIES],
    items: [BUILTIN_EVANGELISM_BOOK, BUILTIN_TIME_TRACT_BOOK]
  };
}

export function loadBooksState(storage: StorageAdapter = defaultStorage): BooksState {
  const saved = storage.getItem<BooksState | null>(BOOKS_STORAGE_KEY, null);
  if (!saved || !Array.isArray(saved.categories)) {
    return createInitialBooksState();
  }
  const existingItems = Array.isArray(saved.items) ? saved.items : [];
  const withoutBuiltins = existingItems.filter(
    (b) =>
      b.id !== BUILTIN_EVANGELISM_BOOK.id &&
      b.id !== BUILTIN_TIME_TRACT_BOOK.id
  );
  return {
    categories:
      saved.categories.length > 0 ? saved.categories : [...DEFAULT_BOOKS_CATEGORIES],
    items: [BUILTIN_EVANGELISM_BOOK, BUILTIN_TIME_TRACT_BOOK, ...withoutBuiltins]
  };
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

export function addBook(
  state: BooksState,
  input: {
    title: string;
    categoryId?: string;
    newCategoryName?: string;
    author?: string;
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
      footer: p.footer?.trim() || undefined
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

  const isoNow = now.toISOString();
  const book: BookItem = {
    id: generateId('book'),
    title,
    categoryId: targetCategoryId,
    author: input.author?.trim() || undefined,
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
  options: { categoryId?: string; searchQuery?: string }
): BookItem[] {
  const q = (options.searchQuery ?? '').trim().toLowerCase();
  return state.items.filter((b) => {
    if (options.categoryId && options.categoryId !== 'all' && b.categoryId !== options.categoryId) {
      return false;
    }
    if (q) {
      return (
        b.title.toLowerCase().includes(q) ||
        (b.author ?? '').toLowerCase().includes(q) ||
        b.pages.some((p) => p.content.toLowerCase().includes(q))
      );
    }
    return true;
  });
}
