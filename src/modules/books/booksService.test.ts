import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import {
  addBook,
  addBooksCategory,
  BUILTIN_CHURCH_DOCTRINES_BOOK,
  BUILTIN_EVANGELISM_BOOK,
  BUILTIN_GOSPEL_EVIDENCE_BOOK,
  BUILTIN_QURAN_GOSPEL_COMPARISON_BOOK,
  BUILTIN_SINNER_TRACT_BOOK,
  BUILTIN_TIME_TRACT_BOOK,
  createInitialBooksState,
  deleteBook,
  deleteBooksCategory,
  queryBooks
} from './booksService';
import {
  extractAssetKeysFromBook,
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
    expect(evidenceBook?.tags).toContain('arkeologi');

    const compBook = state.items.find(
      (b) => b.id === BUILTIN_QURAN_GOSPEL_COMPARISON_BOOK.id
    );
    expect(compBook?.title).toContain('Al-Quran');
    expect(compBook?.tags).toContain('alquran');

    const docBook = state.items.find(
      (b) => b.id === BUILTIN_CHURCH_DOCTRINES_BOOK.id
    );
    expect(docBook?.title).toContain('Aliran Doktrin');
    expect(docBook?.tags).toContain('denominasi');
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
});
