import { describe, expect, it } from 'vitest';
import { CATEGORY_NOT_EMPTY_ERROR } from '@shared/categories/categoryService';
import {
  addLessonLearntItem,
  DEFAULT_CATEGORIES,
  deleteLessonLearntCategory,
  deleteLessonLearntItem,
  duplicateLessonLearntToday,
  moveLessonLearntToCategory,
  queryLessonLearntGroups,
  updateLessonLearntItem
} from './lessonLearntService';
import type { LessonLearntState } from './types';

describe('lessonLearntService', () => {
  const day17 = new Date(2026, 11, 17, 9, 0, 0); // 2026-12-17
  const day12 = new Date(2026, 11, 12, 9, 0, 0); // 2026-12-12
  const day01 = new Date(2026, 11, 1, 9, 0, 0);  // 2026-12-01

  const emptyState: LessonLearntState = {
    categories: [...DEFAULT_CATEGORIES],
    items: []
  };

  it('otomatis mengisi tanggal hari ini saat menambah lesson learnt', () => {
    const res = addLessonLearntItem(
      emptyState,
      { content: 'Fokus pada 1 hal penting dulu', categoryId: 'cat_friends' },
      day17
    );
    expect(res.ok).toBe(true);
    expect(res.item?.date).toBe('2026-12-17');
    expect(res.item?.source).toBe('Kesadaran Sendiri');
    expect(res.state.items).toHaveLength(1);
  });

  it('dapat membuat kategori baru on-the-fly saat menulis lesson learnt', () => {
    const res = addLessonLearntItem(
      emptyState,
      { content: 'Belajar React Hooks', newCategoryName: 'Coding' },
      day17
    );
    expect(res.ok).toBe(true);
    expect(res.state.categories.some((c) => c.name === 'Coding')).toBe(true);
    expect(res.item?.categoryId).toBe(
      res.state.categories.find((c) => c.name === 'Coding')?.id
    );
  });

  it('memindahkan kategori item tanpa mengubah tanggalnya', () => {
    const added = addLessonLearntItem(
      emptyState,
      { content: 'Minum air cukup', categoryId: 'cat_friends' },
      day12
    );
    const moved = moveLessonLearntToCategory(
      added.state,
      added.item!.id,
      'cat_health',
      day17
    );
    expect(moved.ok).toBe(true);
    expect(moved.item?.categoryId).toBe('cat_health');
    expect(moved.item?.date).toBe('2026-12-12');
  });

  it('menduplikasi lesson learnt lama ke tanggal hari ini', () => {
    const added = addLessonLearntItem(
      emptyState,
      { content: 'Review harian malam hari', categoryId: 'cat_friends' },
      day01
    );
    const dup = duplicateLessonLearntToday(added.state, added.item!.id, day17);
    expect(dup.ok).toBe(true);
    expect(dup.state.items).toHaveLength(2);
    expect(dup.item?.date).toBe('2026-12-17');
    expect(dup.item?.content).toBe('Review harian malam hari');
  });

  it('menolak hapus kategori yang masih berisi dan mengizinkan setelah dipindah/dihapus', () => {
    const added = addLessonLearntItem(
      emptyState,
      { content: 'Poin penting', categoryId: 'cat_workplace' },
      day17
    );

    const blocked = deleteLessonLearntCategory(added.state, 'cat_workplace');
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe(CATEGORY_NOT_EMPTY_ERROR);

    const cleaned = deleteLessonLearntItem(added.state, added.item!.id);
    const allowed = deleteLessonLearntCategory(cleaned, 'cat_workplace');
    expect(allowed.ok).toBe(true);
    expect(allowed.state.categories.some((c) => c.id === 'cat_workplace')).toBe(false);
  });

  it('memfilter 1d / 1w / 1m dan mendukung pencarian lintas tanggal serta edit', () => {
    let state = emptyState;
    state = addLessonLearntItem(state, { content: 'Hari ini belajar Vite', categoryId: 'cat_workplace' }, day17).state;
    state = addLessonLearntItem(state, { content: 'Minggu ini olahraga lari', categoryId: 'cat_health' }, day12).state;
    state = addLessonLearntItem(state, { content: 'Awal bulan belajar arsitektur', categoryId: 'cat_workplace' }, day01).state;

    expect(queryLessonLearntGroups(state, { timeFilter: '1d', now: day17 })).toHaveLength(1);
    expect(queryLessonLearntGroups(state, { timeFilter: '1w', now: day17 })).toHaveLength(2);
    expect(queryLessonLearntGroups(state, { timeFilter: '1m', now: day17 })).toHaveLength(3);

    // Search mencari di semua tanggal tanpa terbatasi filter 1d
    const searchRes = queryLessonLearntGroups(state, {
      timeFilter: '1d',
      searchQuery: 'arsitektur',
      now: day17
    });
    expect(searchRes).toHaveLength(1);
    expect(searchRes[0].date).toBe('2026-12-01');

    // Edit teks & tanggal
    const targetId = state.items[0].id;
    const edited = updateLessonLearntItem(
      state,
      targetId,
      { content: 'Updated text', date: '2026-12-10' },
      day17
    );
    expect(edited.ok).toBe(true);
    expect(edited.item?.content).toBe('Updated text');
    expect(edited.item?.date).toBe('2026-12-10');

    // Tambah dengan tanggal lampau (backfill)
    const backfilled = addLessonLearntItem(
      state,
      { content: 'Catatan kemarin lupa ditulis', categoryId: 'cat_workplace', date: '2026-12-15' },
      day17
    );
    expect(backfilled.ok).toBe(true);
    expect(backfilled.item?.date).toBe('2026-12-15');
  });

  it('mendukung sumber default, tambah sumber baru, dan filter berdasarkan sumber', () => {
    let state = emptyState;
    state = addLessonLearntItem(
      state,
      {
        content: 'Nada bicara terlalu keras',
        categoryId: 'cat_family',
        source: 'Kritik dari Orang Lain',
        sourcePerson: 'Ibu'
      },
      day17
    ).state;
    state = addLessonLearntItem(
      state,
      {
        content: 'Jangan menunda tugas',
        categoryId: 'cat_sin',
        newSourceName: 'Khotbah Minggu'
      },
      day17
    ).state;

    expect(state.sources).toContain('Khotbah Minggu');
    const byCritique = queryLessonLearntGroups(state, {
      timeFilter: '1d',
      sourceFilter: 'Kritik dari Orang Lain',
      now: day17
    });
    expect(byCritique).toHaveLength(1);
    expect(byCritique[0].items[0].content).toBe('Nada bicara terlalu keras');
    expect(byCritique[0].items[0].sourcePerson).toBe('Ibu');

    // Pencarian juga menemukan berdasarkan nama pemberi kritik
    const byPerson = queryLessonLearntGroups(state, {
      timeFilter: '1d',
      searchQuery: 'ibu',
      now: day17
    });
    expect(byPerson).toHaveLength(1);
  });

  it('menyimpan metadata Retrieval Cues (tempat, situasi, emosi, aksi) & notes bebas serta ikut tercari', () => {
    const res = addLessonLearntItem(
      emptyState,
      {
        content: 'Dengarkan dulu sebelum menyela',
        categoryId: 'cat_workplace',
        location: 'Ruang Rapat Lantai 3',
        situation: 'Saat presentasi proyek Q4',
        emotion: 'Cemas / Tertekan',
        actionPlan: 'Catat poin pertanyaan di buku dulu',
        notes: 'Rekan setim sempat terlihat ragu saat dipotong pembicaraannya.'
      },
      day17
    );
    expect(res.ok).toBe(true);
    expect(res.item?.location).toBe('Ruang Rapat Lantai 3');
    expect(res.item?.notes).toContain('Rekan setim');

    const byCue = queryLessonLearntGroups(res.state, {
      timeFilter: '1d',
      searchQuery: 'Lantai 3',
      now: day17
    });
    expect(byCue).toHaveLength(1);

    const byNotes = queryLessonLearntGroups(res.state, {
      timeFilter: '1d',
      searchQuery: 'Rekan setim',
      now: day17
    });
    expect(byNotes).toHaveLength(1);
  });
});
