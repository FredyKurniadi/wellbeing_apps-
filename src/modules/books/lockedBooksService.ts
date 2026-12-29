import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc
} from 'firebase/firestore';
import {
  getFirestoreDb,
  type AllowedUserEmail,
  type BookAccessGrant
} from '@core/authAndFeedbackService';
import type { BookItem, BookPage } from './types';

export const LOCKED_BOOKS_COLLECTION = 'locked_books';
export const LOCKED_BOOKS_CATALOG_COLLECTION = 'locked_books_catalog';
export const LOCKED_BOOK_ASSETS_COLLECTION = 'locked_book_assets';

function detectClassFolder(relativePath: string, fileName: string): string {
  const combined = `${relativePath}/${fileName}`.toLowerCase();
  if (combined.includes('kelas_10') || combined.includes('ma10_')) return 'kelas_10';
  if (combined.includes('kelas_11') || combined.includes('ma11_')) return 'kelas_11';
  if (combined.includes('kelas_12') || combined.includes('ma12_')) return 'kelas_12';
  return 'umum';
}

function detectClassLabel(classFolder: string): string {
  if (classFolder === 'kelas_10') return 'Kelas X';
  if (classFolder === 'kelas_11') return 'Kelas XI';
  if (classFolder === 'kelas_12') return 'Kelas XII';
  return 'Matematika';
}

function generateMathTags(title: string, classFolder: string): string[] {
  const base = ['matematika', classFolder.replace('_', '-'), 'sma', 'akses-khusus'];
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !['modul', 'belajar', 'matematika', 'kelas'].includes(w));
  return Array.from(new Set([...base, ...words.slice(0, 6)]));
}

function normalizeAssetReferences(markdown: string, classFolder: string): string {
  return markdown.replace(
    /!\[([^\]]*)\]\((?:\.\/)?assets\/([^)]+)\)/g,
    (_m, alt, file) => `![${alt}](${classFolder}/assets/${file.trim()})`
  );
}

/**
 * Mengubah file Markdown modul Matematika menjadi objek BookItem terstruktur
 * dengan halaman-halaman per bagian (## heading) dan tag otomatis.
 */
export function parseMatematikaMarkdownBook(
  fileName: string,
  relativePath: string,
  rawMarkdown: string,
  now: Date = new Date()
): BookItem {
  const normalizedPath = relativePath.replace(/\\/g, '/');
  const classFolder = detectClassFolder(normalizedPath, fileName);
  const classLabel = detectClassLabel(classFolder);

  // Bersihkan baris tautan rancangan internal yang hanya relevan di folder lokal
  const cleanedMd = normalizeAssetReferences(
    rawMarkdown
      .replace(/\r\n/g, '\n')
      .replace(/^>\s*\*\*Rancangan\s*&\s*Progres:\*\*.*$/gim, ''),
    classFolder
  ).trim();

  const titleMatch = cleanedMd.match(/^#\s+(.+)$/m);
  const rawTitle = titleMatch
    ? titleMatch[1].trim()
    : fileName.replace(/\.md$/i, '').replace(/_/g, ' ');

  // Pisah berdasarkan heading level-2 (## ...)
  const parts = cleanedMd.split(/\n(?=##\s+)/);
  const pages: BookPage[] = [];

  parts.forEach((part, idx) => {
    const trimmed = part.trim();
    if (!trimmed) return;
    if (idx === 0 && trimmed.startsWith('# ') && !trimmed.includes('\n## ')) {
      // Intro sebelum ## pertama
      const withoutH1 = trimmed.replace(/^#\s+.+\n?/, '').trim();
      if (!withoutH1) return;
      pages.push({
        pageNumber: pages.length + 1,
        title: 'Pengantar',
        content: withoutH1
      });
      return;
    }
    const h2Match = trimmed.match(/^##\s+(.+)$/m);
    const pageTitle = h2Match ? h2Match[1].trim() : `Bagian ${pages.length + 1}`;
    const body = h2Match ? trimmed.replace(/^##\s+.+\n?/, '').trim() : trimmed;
    pages.push({
      pageNumber: pages.length + 1,
      title: pageTitle,
      content: body || trimmed
    });
  });

  if (pages.length === 0) {
    pages.push({
      pageNumber: 1,
      title: rawTitle,
      content: cleanedMd
    });
  }

  const slug = fileName.replace(/\.md$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  const iso = now.toISOString();

  return {
    id: `locked_${slug}`,
    title: rawTitle,
    categoryId: 'bkat_matematika_khusus',
    author: `Modul Ajar ${classLabel} · Akses Khusus`,
    tags: generateMathTags(rawTitle, classFolder),
    isBuiltIn: false,
    isLocked: true,
    createdAt: iso,
    updatedAt: iso,
    pages
  };
}

export function extractAssetKeysFromBook(book: BookItem): string[] {
  const keys = new Set<string>();
  const regex = /!\[[^\]]*\]\(([^)]+)\)/g;
  for (const page of book.pages) {
    let m: RegExpExecArray | null;
    while ((m = regex.exec(page.content)) !== null) {
      const key = m[1].trim();
      if (key && !key.startsWith('http://') && !key.startsWith('https://') && !key.startsWith('data:')) {
        keys.add(key);
      }
    }
  }
  return Array.from(keys);
}

function toFirestoreAssetDocId(assetKey: string): string {
  return assetKey.replace(/[^a-zA-Z0-9_-]/g, '__');
}

export async function loadLockedBooksFromFirestore(): Promise<{
  ok: boolean;
  books: BookItem[];
  error?: string;
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, books: [], error: 'Memerlukan koneksi internet untuk membuka buku terkunci.' };
  }
  const db = getFirestoreDb();
  if (!db) {
    return { ok: false, books: [], error: 'Firebase belum dikonfigurasi.' };
  }
  try {
    const snap = await getDocs(collection(db, LOCKED_BOOKS_COLLECTION));
    const books = snap.docs
      .map((d) => ({ ...(d.data() as BookItem), id: d.id, isLocked: true }))
      .sort((a, b) => a.title.localeCompare(b.title));
    return { ok: true, books };
  } catch {
    return {
      ok: false,
      books: [],
      error: 'Akses ditolak atau koneksi bermasalah. Pastikan akun Anda sudah didaftarkan Admin.'
    };
  }
}

export async function loadLockedBookAssetsFromFirestore(
  assetKeys: string[]
): Promise<Record<string, string>> {
  const db = getFirestoreDb();
  if (!db || assetKeys.length === 0) return {};
  if (typeof navigator !== 'undefined' && !navigator.onLine) return {};

  const result: Record<string, string> = {};
  await Promise.all(
    assetKeys.map(async (key) => {
      try {
        const snap = await getDoc(
          doc(db, LOCKED_BOOK_ASSETS_COLLECTION, toFirestoreAssetDocId(key))
        );
        if (snap.exists()) {
          const dataUrl = snap.data().dataUrl;
          if (typeof dataUrl === 'string' && dataUrl.startsWith('data:image/')) {
            result[key] = dataUrl;
          }
        }
      } catch {
        // Abaikan asset yang gagal dimuat
      }
    })
  );
  return result;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error(`Gagal membaca ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export async function uploadLockedBooksBatchFromFiles(
  files: FileList | File[],
  onProgress?: (msg: string) => void
): Promise<{ ok: boolean; booksCount: number; assetsCount: number; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, booksCount: 0, assetsCount: 0, error: 'Firebase belum dikonfigurasi.' };

  const allFiles = Array.from(files);
  const mdFiles = allFiles.filter(
    (f) =>
      /^MA\d+.*\.md$/i.test(f.name) &&
      !f.name.toLowerCase().startsWith('rancangan_')
  );
  const pngFiles = allFiles.filter((f) => /\.png$/i.test(f.name));

  if (mdFiles.length === 0 && pngFiles.length === 0) {
    return {
      ok: false,
      booksCount: 0,
      assetsCount: 0,
      error: 'Tidak ditemukan file MA*.md atau gambar .png di folder yang dipilih.'
    };
  }

  let booksCount = 0;
  let assetsCount = 0;

  try {
    for (const file of mdFiles) {
      const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      onProgress?.(`Mengunggah modul (${booksCount + 1}/${mdFiles.length}): ${file.name}...`);
      const text = await file.text();
      const book = parseMatematikaMarkdownBook(file.name, rel, text);
      await setDoc(doc(db, LOCKED_BOOKS_COLLECTION, book.id), book);
      await setDoc(
        doc(db, LOCKED_BOOKS_CATALOG_COLLECTION, book.id),
        toLockedCatalogEntry(book)
      );
      booksCount++;
    }

    for (const img of pngFiles) {
      const rel = ((img as File & { webkitRelativePath?: string }).webkitRelativePath || img.name).replace(
        /\\/g,
        '/'
      );
      const classFolder = detectClassFolder(rel, img.name);
      const assetKey = `${classFolder}/assets/${img.name}`;
      onProgress?.(`Mengunggah gambar (${assetsCount + 1}/${pngFiles.length}): ${img.name}...`);
      const dataUrl = await readFileAsDataUrl(img);
      await setDoc(doc(db, LOCKED_BOOK_ASSETS_COLLECTION, toFirestoreAssetDocId(assetKey)), {
        key: assetKey,
        dataUrl,
        updatedAt: new Date().toISOString()
      });
      assetsCount++;
    }

    return { ok: true, booksCount, assetsCount };
  } catch (err) {
    return {
      ok: false,
      booksCount,
      assetsCount,
      error: err instanceof Error ? err.message : 'Gagal mengunggah ke Firestore.'
    };
  }
}

export function isGrantActive(grant: BookAccessGrant, now: Date = new Date()): boolean {
  if (!grant.expiresAt) return true;
  const dateOnly = grant.expiresAt.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return true;
  const todayLocal = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-');
  return todayLocal <= dateOnly;
}

/**
 * Menyaring daftar buku terkunci berdasarkan hak akses per bab dan tanggal kedaluwarsa.
 * Admin selalu mendapat akses penuh; user legacy tanpa field bookGrants tetap mendapat akses hingga diatur ulang Admin.
 */
export function filterAccessibleLockedBooks(
  books: readonly BookItem[],
  userRecord: AllowedUserEmail | null | undefined,
  isAdmin: boolean,
  now: Date = new Date()
): BookItem[] {
  if (isAdmin) return [...books];
  if (!userRecord) return [];
  if (!Array.isArray(userRecord.bookGrants)) {
    return [...books];
  }
  const activeIds = new Set(
    userRecord.bookGrants.filter((g) => isGrantActive(g, now)).map((g) => g.bookId)
  );
  return books.filter((b) => activeIds.has(b.id));
}

export function getBookAccessLabel(
  bookId: string,
  userRecord: AllowedUserEmail | null | undefined,
  isAdmin: boolean
): string | null {
  if (isAdmin) return 'Admin · Akses Penuh';
  if (!userRecord || !Array.isArray(userRecord.bookGrants)) return 'Akses Selamanya';
  const grant = userRecord.bookGrants.find((g) => g.bookId === bookId);
  if (!grant) return null;
  return grant.expiresAt ? `Akses s/d ${grant.expiresAt.slice(0, 10)}` : 'Akses Selamanya';
}

export function toLockedCatalogEntry(book: BookItem) {
  return {
    id: book.id,
    title: book.title,
    categoryId: book.categoryId,
    author: book.author ?? '',
    tags: book.tags ?? [],
    pageCount: book.pages.length,
    isLocked: true,
    createdAt: book.createdAt,
    updatedAt: book.updatedAt
  };
}

export async function loadLockedBooksCatalogFromFirestore(): Promise<{
  ok: boolean;
  books: BookItem[];
}> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, books: [] };
  }
  const db = getFirestoreDb();
  if (!db) return { ok: false, books: [] };
  try {
    const snap = await getDocs(collection(db, LOCKED_BOOKS_CATALOG_COLLECTION));
    const books: BookItem[] = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? d.id),
          categoryId: String(data.categoryId ?? 'bkat_matematika_khusus'),
          author: data.author ? String(data.author) : undefined,
          tags: Array.isArray(data.tags) ? data.tags.map(String) : undefined,
          pageCount: typeof data.pageCount === 'number' ? data.pageCount : 0,
          pages: [],
          isLocked: true,
          createdAt: String(data.createdAt ?? ''),
          updatedAt: String(data.updatedAt ?? '')
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));
    return { ok: true, books };
  } catch {
    return { ok: false, books: [] };
  }
}

export async function deleteLockedBookFromFirestore(
  bookId: string
): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, error: 'Firebase belum dikonfigurasi.' };
  try {
    await Promise.all([
      deleteDoc(doc(db, LOCKED_BOOKS_COLLECTION, bookId)),
      deleteDoc(doc(db, LOCKED_BOOKS_CATALOG_COLLECTION, bookId)).catch(() => {})
    ]);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Gagal menghapus buku terkunci dari Firestore.' };
  }
}
