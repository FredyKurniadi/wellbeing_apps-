import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import {
  addBook,
  addBooksCategory,
  BUILTIN_CANONIZATION_BOOK,
  BUILTIN_CHURCH_DOCTRINES_BOOK,
  BUILTIN_EVANGELISM_BOOK,
  BUILTIN_GOSPEL_EVIDENCE_BOOK,
  BUILTIN_QURAN_GOSPEL_COMPARISON_BOOK,
  BUILTIN_SINNER_TRACT_BOOK,
  BUILTIN_START_TO_TARGET_BOOK,
  BUILTIN_TIME_TRACT_BOOK,
  createInitialBooksState,
  deleteBook,
  deleteBooksCategory,
  loadBooksState,
  mergeRemoteBooksIntoState,
  queryBooks,
  saveBooksState
} from './booksService';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  extractAssetKeysFromBook,
  filterAccessibleLockedBooks,
  getBookAccessLabel,
  parseMatematikaMarkdownBook
} from './lockedBooksService';

describe('booksService', () => {
  it('menyediakan buku bawaan Bagaimanakan Nasibku? dengan 10 halaman lengkap', () => {
    const state = createInitialBooksState();
    const book = state.items.find((b) => b.id === BUILTIN_EVANGELISM_BOOK.id);
    expect(book).toBeDefined();
    expect(book?.title).toBe('BAGAIMANAKAN NASIBKU?');
    expect(book?.pages).toHaveLength(11);
    expect(book?.pages[0].title).toBe('RENCANA ALLAH');
    expect(book?.pages[6].header).toBe('Berikut ini sebuah saran doa:');
    expect(book?.pages[9].footer).toContain('Tuhan memberkati Saudara.');
    expect(book?.pages[10].content).toContain('Pusat Literatur Kristen Momentum');

    const timeBook = state.items.find((b) => b.id === BUILTIN_TIME_TRACT_BOOK.id);
    expect(timeBook?.title).toBe('APA ITU WAKTU?');
    expect(timeBook?.author).toContain('STEMI');

    const sinnerBook = state.items.find((b) => b.id === BUILTIN_SINNER_TRACT_BOOK.id);
    expect(sinnerBook?.title).toBe('Siapa Bilang Saya Orang Berdosa?');
    expect(sinnerBook?.tags).toContain('dosa');
    expect(sinnerBook?.tags).toContain('grii');

    const evidenceBook = state.items.find(
      (b) => b.id === BUILTIN_GOSPEL_EVIDENCE_BOOK.id
    );
    expect(evidenceBook?.title).toContain('Argumen & Bukti');
    expect(evidenceBook?.pages[1].title).toContain('Kontras Ajaran');
    expect(evidenceBook?.tags).toContain('arkeologi');

    const compBook = state.items.find(
      (b) => b.id === BUILTIN_QURAN_GOSPEL_COMPARISON_BOOK.id
    );
    expect(compBook?.title).toContain('Al-Quran');
    expect(compBook?.pages[1].title).toContain('Kontras Ajaran');
    expect(compBook?.tags).toContain('alquran');

    const docBook = state.items.find(
      (b) => b.id === BUILTIN_CHURCH_DOCTRINES_BOOK.id
    );
    expect(docBook?.title).toContain('Aliran Doktrin');
    expect(docBook?.tags).toContain('denominasi');

    const startTargetBook = state.items.find(
      (b) => b.id === BUILTIN_START_TO_TARGET_BOOK.id
    );
    expect(startTargetBook?.title).toContain('From Start to Target');
    expect(startTargetBook?.pages).toHaveLength(8);
    expect(startTargetBook?.tags).toContain('eksplorasi');

    const canonBook = state.items.find(
      (b) => b.id === BUILTIN_CANONIZATION_BOOK.id
    );
    expect(canonBook?.title).toContain('Kanonisasi');
    expect(canonBook?.pages).toHaveLength(9);
  });

  it('menambah kategori & buku baru serta melindungi kategori yang masih berisi buku', () => {
    let state = createInitialBooksState();
    const catRes = addBooksCategory(state, 'Pengembangan Diri');
    expect(catRes.ok).toBe(true);
    state = catRes.state;

    const bookRes = addBook(state, {
      title: 'Buku Kebiasaan Baik',
      categoryId: catRes.category!.id,
      pages: [{ content: 'Halaman 1 tentang konsistensi.' }]
    });
    expect(bookRes.ok).toBe(true);
    expect(bookRes.book?.tags?.length).toBeGreaterThan(0);
    state = bookRes.state;

    const blocked = deleteBooksCategory(state, catRes.category!.id);
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe(CATEGORY_NOT_EMPTY_ERROR);

    expect(queryBooks(state, { searchQuery: 'Kebiasaan' })).toHaveLength(1);
    expect(queryBooks(state, { searchQuery: 'Pengembangan Diri' })).toHaveLength(1);
    expect(queryBooks(state, { tag: 'dosa' })).toHaveLength(1);

    state = deleteBook(state, bookRes.book!.id);
    expect(deleteBooksCategory(state, catRes.category!.id).ok).toBe(true);
  });

  it('mem-parse modul Matematika Markdown menjadi BookItem terkunci dengan halaman & asset key', () => {
    const sampleMd = `# Modul Belajar Matematika Kelas X: Eksponen dan Logaritma
> **Rancangan & Progres:** [rancangan](./rancangan_MA10_1.md)

## Daftar Isi
1. [Bagian 1](#bagian-1)

## 1. Bentuk Akar
<a id="bagian-1"></a>
Rumus: $a^{\\frac{1}{2}} = \\sqrt{a}$
![Grafik Eksponen](./assets/exp_ubah_basis.png)
`;
    const book = parseMatematikaMarkdownBook(
      'MA10_1_eksponen_dan_logaritma.md',
      'Matematika/kelas_10/MA10_1_eksponen_dan_logaritma.md',
      sampleMd
    );
    expect(book.isLocked).toBe(true);
    expect(book.title).toContain('Eksponen dan Logaritma');
    expect(book.tags).toContain('matematika');
    expect(book.tags).toContain('kelas-10');
    expect(book.pages).toHaveLength(2);
    expect(book.pages[1].content).not.toContain('rancangan_MA10_1.md');
    expect(book.pages[1].content).toContain('kelas_10/assets/exp_ubah_basis.png');
    expect(extractAssetKeysFromBook(book)).toEqual(['kelas_10/assets/exp_ubah_basis.png']);
  });

  it('menyaring akses buku terkunci per bab dan tanggal kedaluwarsa berbeda-beda', () => {
    const bookA = parseMatematikaMarkdownBook('MA10_1.md', 'kelas_10/MA10_1.md', '# Bab 1');
    const bookB = parseMatematikaMarkdownBook('MA10_2.md', 'kelas_10/MA10_2.md', '# Bab 2');
    const bookC = parseMatematikaMarkdownBook('MA10_3.md', 'kelas_10/MA10_3.md', '# Bab 3');
    const allBooks = [bookA, bookB, bookC];

    const now = new Date('2026-12-30T10:00:00');
    const userRecord = {
      id: 'user@example.com',
      email: 'user@example.com',
      addedAt: '2026-12-30T00:00:00Z',
      bookGrants: [
        { bookId: bookA.id, grantedAt: '2026-12-30T00:00:00Z', expiresAt: null }, // selamanya
        { bookId: bookB.id, grantedAt: '2026-12-30T00:00:00Z', expiresAt: '2026-12-29' }, // expired
        { bookId: bookC.id, grantedAt: '2026-12-30T00:00:00Z', expiresAt: '2027-01-15' } // aktif
      ]
    };

    const visible = filterAccessibleLockedBooks(allBooks, userRecord, false, now);
    expect(visible.map((b) => b.id)).toEqual([bookA.id, bookC.id]);
    expect(getBookAccessLabel(bookA.id, userRecord, false)).toBe('Akses Selamanya');
    expect(getBookAccessLabel(bookC.id, userRecord, false)).toBe('Akses s/d 2027-01-15');
    expect(filterAccessibleLockedBooks(allBooks, null, true, now)).toHaveLength(3);
  });

  it('menggabungkan buku baru & pembaruan dari server feed tanpa menimpa buku lokal dan tanpa perlu update versi', () => {
    const storage = new MemoryStorageAdapter();
    let state = createInitialBooksState();

    const updatedTitle = 'From Start to Target (Edisi Server Terbaru)';
    const remoteFeed = [
      {
        ...BUILTIN_START_TO_TARGET_BOOK,
        title: updatedTitle,
        updatedAt: '2099-01-01T00:00:00.000Z'
      },
      {
        id: 'book_feed_baru',
        title: 'Bacaan Tambahan dari Server',
        categoryId: 'bkat_umum',
        tags: ['refleksi'],
        pages: [{ pageNumber: 1, content: 'Konten baru dari books-feed.json' }],
        createdAt: '2026-12-30T00:00:00.000Z',
        updatedAt: '2026-12-30T00:00:00.000Z'
      }
    ];

    state = mergeRemoteBooksIntoState(state, remoteFeed);
    saveBooksState(state, storage);

    const reloaded = loadBooksState(storage);
    expect(reloaded.items.find((b) => b.id === BUILTIN_START_TO_TARGET_BOOK.id)?.title).toBe(
      updatedTitle
    );
    expect(reloaded.items.find((b) => b.id === 'book_feed_baru')?.title).toBe(
      'Bacaan Tambahan dari Server'
    );
  });
});
