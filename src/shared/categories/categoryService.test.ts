import { describe, expect, it } from 'vitest';
import {
  addCategory,
  CATEGORY_NOT_EMPTY_ERROR,
  deleteCategoryIfEmpty,
  renameCategory,
  type Category
} from './categoryService';

describe('categoryService', () => {
  const initial: Category[] = [
    { id: 'cat_1', name: 'Teknologi', createdAt: '2026-12-17T00:00:00.000Z' },
    { id: 'cat_2', name: 'Kesehatan', createdAt: '2026-12-17T00:00:00.000Z' }
  ];

  it('menambah kategori baru dengan trim dan menolak duplikat case-insensitive', () => {
    const okRes = addCategory(initial, '  Produktivitas  ');
    expect(okRes.ok).toBe(true);
    expect(okRes.categories).toHaveLength(3);
    expect(okRes.category?.name).toBe('Produktivitas');

    const dupRes = addCategory(initial, 'teknologi');
    expect(dupRes.ok).toBe(false);
    expect(dupRes.categories).toHaveLength(2);

    const emptyRes = addCategory(initial, '   ');
    expect(emptyRes.ok).toBe(false);
  });

  it('mengubah nama kategori dan menolak nama duplikat', () => {
    const okRes = renameCategory(initial, 'cat_1', 'Software');
    expect(okRes.ok).toBe(true);
    expect(okRes.categories.find((c) => c.id === 'cat_1')?.name).toBe('Software');

    const dupRes = renameCategory(initial, 'cat_1', 'kesehatan');
    expect(dupRes.ok).toBe(false);
  });

  it('mengizinkan hapus kategori kosong dan menolak jika masih ada isi', () => {
    const blocked = deleteCategoryIfEmpty(initial, 'cat_1', 2);
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toBe(CATEGORY_NOT_EMPTY_ERROR);
    expect(blocked.categories).toHaveLength(2);

    const allowed = deleteCategoryIfEmpty(initial, 'cat_1', 0);
    expect(allowed.ok).toBe(true);
    expect(allowed.categories).toHaveLength(1);
    expect(allowed.categories[0].id).toBe('cat_2');
  });
});
