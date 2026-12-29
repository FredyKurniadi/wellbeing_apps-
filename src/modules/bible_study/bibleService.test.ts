import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import { BIBLE_BOOKS, buildBiblePassageUrl, getBibleBookById } from './bibleCatalog';
import { generateBiblePassageAiPrompt, getDeterministicBibleGuide } from './bibleGuide';
import {
  addBibleEntry,
  addChurchInfo,
  calculateBibleProgress,
  DEFAULT_BIBLE_CATEGORIES,
  deleteBibleCategory,
  deleteBibleEntry,
  deleteChurchInfo,
  loadBibleState,
  normalizeInstagramUrl,
  queryBibleEntryGroups,
  updateChurchInfo
} from './bibleService';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import type { BibleStudyState } from './types';

describe('bibleCatalog', () => {
  it('memuat lengkap 66 kitab (39 PL + 27 PB) beserta penulis, tahun, sejarah, dan geografi', () => {
    expect(BIBLE_BOOKS).toHaveLength(66);
    expect(BIBLE_BOOKS.filter((b) => b.testament === 'PL')).toHaveLength(39);
    expect(BIBLE_BOOKS.filter((b) => b.testament === 'PB')).toHaveLength(27);

    for (const book of BIBLE_BOOKS) {
      expect(book.author.trim().length).toBeGreaterThan(0);
      expect(book.writtenYear.trim().length).toBeGreaterThan(0);
      expect(book.historicalContext.trim().length).toBeGreaterThan(0);
      expect(book.geographicalContext.trim().length).toBeGreaterThan(0);
      expect(book.chapters).toBeGreaterThan(0);
    }
  });

  it('menghasilkan hyperlink SABDA yang valid untuk kitab, pasal, dan ayat', () => {
    expect(buildBiblePassageUrl('Lukas', 1, 1, '1-4')).toBe(
      'https://alkitab.sabda.org/passage.php?passage=Lukas%201%3A1-4'
    );
    expect(buildBiblePassageUrl('Mazmur', 1, 3)).toBe(
      'https://alkitab.sabda.org/passage.php?passage=Mazmur%201-3'
    );
  });
});

describe('bibleGuide (deterministik)', () => {
  it('mengarahkan pembaca pemula ke Injil Lukas terlebih dahulu', () => {
    const guide = getDeterministicBibleGuide({
      experience: 'new',
      goal: 'know_jesus'
    });
    expect(guide.steps[0].bookId).toBe('lukas');
    expect(getBibleBookById('lukas')?.name).toBe('Lukas');
  });
});

describe('bibleService', () => {
  const day17 = new Date(2026, 11, 17, 8, 0, 0);
  const day16 = new Date(2026, 11, 16, 8, 0, 0);
  const emptyState: BibleStudyState = {
    categories: [...DEFAULT_BIBLE_CATEGORIES],
    entries: []
  };

  it('menyimpan form catatan bacaan lengkap dengan terjemahan opsional dan multi-link', () => {
    const res = addBibleEntry(
      emptyState,
      {
        bookId: 'lukas',
        chapterStart: 1,
        chapterEnd: 2,
        verseRange: '1-20',
        pericopeTitle: 'Kelahiran Yesus',
        verseText: 'Hari ini telah lahir bagimu Juruselamat...',
        summary: 'Tuhan datang dengan kerendahan hati.',
        translation: 'TB2',
        categoryId: 'bcat_iman',
        externalLinks: [
          { label: 'Khotbah YouTube', url: 'https://youtube.com/watch?v=abc' },
          { label: 'IG Reels', url: 'https://instagram.com/p/xyz' }
        ]
      },
      day17
    );

    expect(res.ok).toBe(true);
    expect(res.entry?.date).toBe('2026-12-17');
    expect(res.entry?.translation).toBe('TB2');
    expect(res.entry?.externalLinks).toHaveLength(2);
  });

  it('memvalidasi rentang pasal dan menolak hapus kategori yang masih terpakai', () => {
    const invalid = addBibleEntry(
      emptyState,
      {
        bookId: 'obaja', // 1 pasal
        chapterStart: 2,
        summary: 'Test',
        categoryId: 'bcat_iman'
      },
      day17
    );
    expect(invalid.ok).toBe(false);

    const valid = addBibleEntry(
      emptyState,
      {
        bookId: 'obaja',
        chapterStart: 1,
        summary: 'Keadilan Tuhan',
        categoryId: 'bcat_iman'
      },
      day17
    );
    const blockedCat = deleteBibleCategory(valid.state, 'bcat_iman');
    expect(blockedCat.ok).toBe(false);
    expect(blockedCat.error).toBe(CATEGORY_NOT_EMPTY_ERROR);

    const cleaned = deleteBibleEntry(valid.state, valid.entry!.id);
    const allowedCat = deleteBibleCategory(cleaned, 'bcat_iman');
    expect(allowedCat.ok).toBe(true);
  });

  it('menghitung progres pasal unik dan streak harian dengan akurat', () => {
    let state = emptyState;
    state = addBibleEntry(
      state,
      { bookId: 'lukas', chapterStart: 1, chapterEnd: 2, summary: 'Hari 1', categoryId: 'bcat_iman' },
      day16
    ).state;
    state = addBibleEntry(
      state,
      { bookId: 'lukas', chapterStart: 2, chapterEnd: 3, summary: 'Hari 2', categoryId: 'bcat_iman' },
      day17
    ).state;

    const progress = calculateBibleProgress(state.entries, day17);
    expect(progress.readChapters).toBe(3); // Pasal 1, 2, 3 unik
    expect(progress.streakDays).toBe(2);
    expect(progress.totalChapters).toBe(1189);

    const groups = queryBibleEntryGroups(state, {
      timeFilter: '1d',
      now: day17
    });
    expect(groups).toHaveLength(1);
    expect(groups[0].date).toBe('2026-12-17');

    // Tambah bacaan dengan tanggal lampau (backfill)
    const backfilled = addBibleEntry(
      state,
      {
        bookId: 'lukas',
        chapterStart: 4,
        summary: 'Bacaan kemarin',
        categoryId: 'bcat_iman',
        date: '2026-12-14'
      },
      day17
    );
    expect(backfilled.ok).toBe(true);
    expect(backfilled.entry?.date).toBe('2026-12-14');
  });

  it('membuat prompt tafsir pasal Alkitab dengan konteks asli, perikop, paralel, & bahasa asli', () => {
    const lukas = getBibleBookById('lukas')!;
    const promptNt = generateBiblePassageAiPrompt(lukas, 1);
    expect(promptNt).toContain('Lukas Pasal 1');
    expect(promptNt).toContain('Yunani Koine');
    expect(promptNt).toContain('Konteks Perikop Sebelum & Sesudah');
    expect(promptNt).toContain('Konteks Paralel');

    const mazmur = getBibleBookById('mazmur')!;
    const promptOt = generateBiblePassageAiPrompt(mazmur, 23, 'TUHAN, gembalaku yang baik', '1-6');
    expect(promptOt).toContain('Ibrani / Aram');
    expect(promptOt).toContain('Mazmur 23:1-6 — Perikop "TUHAN, gembalaku yang baik"');
  });

  it('menambah, memperbarui, menormalkan Instagram, dan menghapus info gereja beserta jadwal ibadah', () => {
    expect(normalizeInstagramUrl('@grii_pusat')).toBe('https://instagram.com/grii_pusat');
    expect(normalizeInstagramUrl('https://instagram.com/gki')).toBe('https://instagram.com/gki');

    let state: BibleStudyState = { categories: [...DEFAULT_BIBLE_CATEGORIES], entries: [] };
    const added = addChurchInfo(state, {
      name: 'Gereja Contoh A',
      denomination: 'Reformed',
      instagramUrl: '@gerejacontoha',
      schedules: [{ label: 'Kebaktian Umum 1', day: 'Minggu', time: '09:00 WIB' }]
    });
    expect(added.ok).toBe(true);
    expect(added.church?.instagramUrl).toBe('https://instagram.com/gerejacontoha');
    state = added.state;
    expect(state.churches).toHaveLength(1);

    const updated = updateChurchInfo(state, added.church!.id, {
      name: 'Gereja Contoh A (Pusat)',
      instagramUrl: 'gerejacontoha_official',
      schedules: [
        { label: 'Kebaktian Umum 1', day: 'Minggu', time: '07:30 WIB' },
        { label: 'Kebaktian Pemuda', day: 'Sabtu', time: '17:00 WIB' }
      ]
    });
    expect(updated.ok).toBe(true);
    state = updated.state;
    expect(state.churches?.[0].schedules).toHaveLength(2);

    state = deleteChurchInfo(state, added.church!.id);
    expect(state.churches).toHaveLength(0);

    const loaded = loadBibleState(new MemoryStorageAdapter());
    expect(loaded.churches?.length).toBeGreaterThanOrEqual(6);
    expect(loaded.churches?.some((c) => c.city === 'Bandung')).toBe(true);
  });
});
