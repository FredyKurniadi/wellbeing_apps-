export interface Category {
  id: string;
  name: string;
  createdAt: string;
}

export interface CategoryMutationResult {
  ok: boolean;
  categories: Category[];
  category?: Category;
  error?: string;
}

export const CATEGORY_NOT_EMPTY_ERROR =
  'Kategori masih memiliki isi. Silakan pindahkan atau hapus item di dalamnya terlebih dahulu.';

/**
 * Membuat ID unik yang ringkas dan aman tanpa dependensi eksternal.
 */
export function generateId(prefix: string = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Menambahkan kategori baru (case-insensitive duplicate check).
 */
export function addCategory(
  categories: readonly Category[],
  rawName: string,
  now: Date = new Date()
): CategoryMutationResult {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return {
      ok: false,
      categories: [...categories],
      error: 'Nama kategori tidak boleh kosong.'
    };
  }

  const duplicate = categories.find(
    (c) => c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      categories: [...categories],
      category: duplicate,
      error: `Kategori "${duplicate.name}" sudah ada.`
    };
  }

  const newCategory: Category = {
    id: generateId('cat'),
    name: trimmed,
    createdAt: now.toISOString()
  };

  return {
    ok: true,
    categories: [...categories, newCategory],
    category: newCategory
  };
}

/**
 * Mengubah nama kategori yang ada.
 */
export function renameCategory(
  categories: readonly Category[],
  categoryId: string,
  rawNewName: string
): CategoryMutationResult {
  const trimmed = rawNewName.trim();
  if (!trimmed) {
    return {
      ok: false,
      categories: [...categories],
      error: 'Nama kategori tidak boleh kosong.'
    };
  }

  const target = categories.find((c) => c.id === categoryId);
  if (!target) {
    return {
      ok: false,
      categories: [...categories],
      error: 'Kategori tidak ditemukan.'
    };
  }

  const duplicate = categories.find(
    (c) => c.id !== categoryId && c.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (duplicate) {
    return {
      ok: false,
      categories: [...categories],
      error: `Kategori "${duplicate.name}" sudah ada.`
    };
  }

  const updated = categories.map((c) =>
    c.id === categoryId ? { ...c, name: trimmed } : c
  );

  return {
    ok: true,
    categories: updated,
    category: updated.find((c) => c.id === categoryId)
  };
}

/**
 * Menghapus kategori hanya jika tidak ada item yang menggunakan kategori tersebut.
 */
export function deleteCategoryIfEmpty(
  categories: readonly Category[],
  categoryId: string,
  itemCountInCategory: number
): CategoryMutationResult {
  const target = categories.find((c) => c.id === categoryId);
  if (!target) {
    return {
      ok: false,
      categories: [...categories],
      error: 'Kategori tidak ditemukan.'
    };
  }

  if (itemCountInCategory > 0) {
    return {
      ok: false,
      categories: [...categories],
      error: CATEGORY_NOT_EMPTY_ERROR
    };
  }

  return {
    ok: true,
    categories: categories.filter((c) => c.id !== categoryId)
  };
}
