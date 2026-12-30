import { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Cloud,
  FolderPlus,
  Lock,
  PlaySquare,
  Plus,
  Search,
  Trash2,
  Upload,
  WifiOff,
  X
} from 'lucide-react';
import {
  getAllowedUserRecord,
  isFirebaseConfigured,
  subscribeFirebaseAuth,
  type AllowedUserEmail,
  type AuthUserSession
} from '@core/authAndFeedbackService';
import {
  canReadQuranComparison,
  formatRemainingCountdown,
  getActiveRecipientQuranPass
} from '@core/quranQrAccessService';
import { QuranComparisonLockCard } from '@core/QuranComparisonLockCard';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ChristianReadingDisclaimer } from '@shared/ui/ChristianReadingDisclaimer';
import { EmptyState } from '@shared/ui/EmptyState';
import { SimpleMarkdown } from '@shared/ui/SimpleMarkdown';
import { SENSITIVE_CONTENT_NOTICE } from '@modules/bible_study/gospelEvidence';
import {
  addBook,
  addBooksCategory,
  deleteBook,
  deleteBooksCategory,
  fetchRemoteBooksFeed,
  loadBooksState,
  mergeRemoteBooksIntoState,
  queryBooks,
  saveBooksState,
  splitRemoteBooksByPersistence
} from './booksService';
import {
  deleteLockedBookFromFirestore,
  extractAssetKeysFromBook,
  filterAccessibleLockedBooks,
  getBookAccessLabel,
  loadLockedBookAssetsFromFirestore,
  loadLockedBooksCatalogFromFirestore,
  loadLockedBooksFromFirestore,
  uploadLockedBooksBatchFromFiles
} from './lockedBooksService';
import type { BookItem, BooksState } from './types';

export function BooksScreen() {
  const [state, setState] = useState<BooksState>(() => loadBooksState());
  const [categoryFilterId, setCategoryFilterId] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBook, setActiveBook] = useState<BookItem | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // Add Book / Category sheets
  const [addBookOpen, setAddBookOpen] = useState(false);
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookTags, setBookTags] = useState('');
  const [bookVideoUrl, setBookVideoUrl] = useState('');
  const [bookIsLocked, setBookIsLocked] = useState(false);
  const [bookCatId, setBookCatId] = useState(state.categories[0]?.id ?? 'bkat_penginjilan');
  const [bookNewCat, setBookNewCat] = useState('');
  const [bookRawPages, setBookRawPages] = useState('');
  const [authSession, setAuthSession] = useState<AuthUserSession | null>(null);
  const [qrNowMs, setQrNowMs] = useState(() => Date.now());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [cloudLockedBooks, setCloudLockedBooks] = useState<BookItem[]>([]);
  const [onlinePublicBooks, setOnlinePublicBooks] = useState<BookItem[]>([]);
  const [userGrantRecord, setUserGrantRecord] = useState<AllowedUserEmail | null>(null);
  const [lockedAssets, setLockedAssets] = useState<Record<string, string>>({});
  const [loadingCloudBooks, setLoadingCloudBooks] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    return subscribeFirebaseAuth((s) => setAuthSession(s));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setQrNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const hasQuranQrAccess = canReadQuranComparison(authSession, qrNowMs);
  const activeQuranGrant = getActiveRecipientQuranPass(qrNowMs);

  const canOpenLockedBooks = Boolean(
    authSession && (authSession.isAdmin || authSession.isWhitelisted)
  );

  // Katalog judul buku terkunci dapat dilihat semua user saat online, tetapi isinya (pages) hanya dimuat jika punya akses aktif
  useEffect(() => {
    if (!isOnline) {
      setCloudLockedBooks([]);
      setUserGrantRecord(null);
      setLockedAssets({});
      setActiveBook((prev) => (prev?.isLocked ? null : prev));
      return;
    }
    let cancelled = false;
    setLoadingCloudBooks(true);

    const loadCatalog = loadLockedBooksCatalogFromFirestore();
    const loadGranted =
      canOpenLockedBooks && authSession
        ? Promise.all([
            loadLockedBooksFromFirestore(),
            authSession.isAdmin
              ? Promise.resolve(null)
              : getAllowedUserRecord(authSession.email)
          ])
        : Promise.resolve(null);

    Promise.all([loadCatalog, loadGranted]).then(([catRes, grantedTuple]) => {
      if (cancelled) return;
      setLoadingCloudBooks(false);
      const catalogList = catRes.ok ? catRes.books : [];

      if (!grantedTuple || !authSession) {
        setUserGrantRecord(null);
        setLockedAssets({});
        setActiveBook((prev) => (prev?.isLocked ? null : prev));
        setCloudLockedBooks(catalogList);
        return;
      }

      const [booksRes, record] = grantedTuple;
      setUserGrantRecord(record);
      const accessible = booksRes.ok
        ? filterAccessibleLockedBooks(booksRes.books, record, authSession.isAdmin)
        : [];
      const accessibleMap = new Map(accessible.map((b) => [b.id, b]));

      // Gabungkan: yang punya akses mendapat pages lengkap; sisanya tetap tampil sebagai katalog terkunci (pages: [])
      const merged: BookItem[] = [];
      for (const b of accessible) merged.push(b);
      for (const cat of catalogList) {
        if (!accessibleMap.has(cat.id)) merged.push(cat);
      }
      merged.sort((a, b) => a.title.localeCompare(b.title));
      setCloudLockedBooks(merged);
    });

    return () => {
      cancelled = true;
    };
  }, [canOpenLockedBooks, isOnline, authSession]);

  useEffect(() => {
    if (!activeBook?.isLocked || !isOnline || !canOpenLockedBooks) return;
    const keys = extractAssetKeysFromBook(activeBook).filter((k) => !lockedAssets[k]);
    if (keys.length === 0) return;
    let cancelled = false;
    loadLockedBookAssetsFromFirestore(keys).then((loaded) => {
      if (cancelled || Object.keys(loaded).length === 0) return;
      setLockedAssets((prev) => ({ ...prev, ...loaded }));
    });
    return () => {
      cancelled = true;
    };
  }, [activeBook, isOnline, canOpenLockedBooks, lockedAssets]);

  const [addCatOpen, setAddCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  useEffect(() => {
    saveBooksState(state);
  }, [state]);

  // Sinkronkan bacaan dari server feed (/books-feed.json) saat online:
  // - Penginjilan & Iman disimpan lokal untuk offline
  // - Selain Penginjilan & Iman dimuat online-only di memori (tidak disimpan ke localStorage)
  useEffect(() => {
    if (!isOnline) {
      setOnlinePublicBooks([]);
      return;
    }
    let cancelled = false;
    void fetchRemoteBooksFeed().then((remoteBooks) => {
      if (cancelled || !remoteBooks) return;
      const { onlineOnlyBooks } = splitRemoteBooksByPersistence(remoteBooks);
      setOnlinePublicBooks(onlineOnlyBooks);
      setState((prev) => mergeRemoteBooksIntoState(prev, remoteBooks));
    });
    return () => {
      cancelled = true;
    };
  }, [isOnline]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const mergedCategories = useMemo(() => {
    const hasMathCat = state.categories.some((c) => c.id === 'bkat_matematika_khusus');
    if (cloudLockedBooks.length > 0 && !hasMathCat) {
      return [
        ...state.categories,
        {
          id: 'bkat_matematika_khusus',
          name: 'Matematika (Akses Khusus)',
          createdAt: '2026-12-30T00:00:00.000Z'
        }
      ];
    }
    return state.categories;
  }, [state.categories, cloudLockedBooks.length]);

  const allVisibleItems = useMemo(
    () => [...state.items, ...onlinePublicBooks, ...cloudLockedBooks],
    [state.items, onlinePublicBooks, cloudLockedBooks]
  );

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const b of allVisibleItems) {
      for (const t of b.tags ?? []) set.add(t);
    }
    return Array.from(set).sort();
  }, [allVisibleItems]);

  const filteredBooks = useMemo(
    () =>
      queryBooks(
        {
          ...state,
          categories: mergedCategories,
          items: allVisibleItems
        },
        {
          categoryId: categoryFilterId,
          searchQuery,
          tag: tagFilter || undefined
        }
      ),
    [state, mergedCategories, allVisibleItems, categoryFilterId, searchQuery, tagFilter]
  );

  const getCategoryName = (id: string) =>
    mergedCategories.find((c) => c.id === id)?.name ?? 'Umum';

  const handleUploadLockedFolder = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadProgress('Memulai pembacaan folder...');
    const res = await uploadLockedBooksBatchFromFiles(files, (msg) => setUploadProgress(msg));
    setUploadProgress(null);
    if (!res.ok) {
      setToast(res.error ?? 'Gagal mengunggah modul terkunci.');
      return;
    }
    const refreshed = await loadLockedBooksFromFirestore();
    if (refreshed.ok) setCloudLockedBooks(refreshed.books);
    setToast(`Berhasil mengunggah ${res.booksCount} modul & ${res.assetsCount} gambar!`);
  };

  const handleCreateBook = (e: React.FormEvent) => {
    e.preventDefault();
    const rawBlocks = bookRawPages
      .split(/\n---+\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    const pages = (rawBlocks.length > 0 ? rawBlocks : [bookRawPages]).map((blk) => ({
      content: blk
    }));

    const parsedTags = bookTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const res = addBook(state, {
      title: bookTitle,
      author: bookAuthor,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      videoUrl: bookVideoUrl.trim() || undefined,
      isLocked: bookIsLocked,
      categoryId: bookCatId === '__new__' ? undefined : bookCatId,
      newCategoryName: bookCatId === '__new__' ? bookNewCat : undefined,
      pages
    });
    if (!res.ok) {
      setToast(res.error ?? 'Gagal menyimpan buku.');
      return;
    }
    setState(res.state);
    setAddBookOpen(false);
    setBookTitle('');
    setBookAuthor('');
    setBookTags('');
    setBookVideoUrl('');
    setBookIsLocked(false);
    setBookRawPages('');
    setBookNewCat('');
    setToast('Buku ditambahkan ke perpustakaan!');
  };

  if (activeBook) {
    const pages = activeBook.pages;
    const safeIdx = Math.min(Math.max(0, pageIdx), Math.max(0, pages.length - 1));
    const currentPage = pages[safeIdx];

    return (
      <div className="space-y-3 pb-12">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveBook(null)}
            className="flex min-h-[40px] items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Daftar Buku</span>
          </button>
          {!activeBook.isBuiltIn && (!activeBook.isLocked || authSession?.isAdmin) && (
            <button
              type="button"
              onClick={async () => {
                if (activeBook.isLocked && cloudLockedBooks.some((b) => b.id === activeBook.id)) {
                  const res = await deleteLockedBookFromFirestore(activeBook.id);
                  if (!res.ok) {
                    setToast(res.error ?? 'Gagal menghapus buku cloud.');
                    return;
                  }
                  setCloudLockedBooks((prev) => prev.filter((b) => b.id !== activeBook.id));
                } else {
                  setState((prev) => deleteBook(prev, activeBook.id));
                }
                setActiveBook(null);
                setToast('Buku dihapus.');
              }}
              className="flex min-h-[36px] items-center gap-1 rounded-xl border border-rose-200 px-2.5 text-xs font-semibold text-rose-600 dark:border-rose-900/50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Hapus</span>
            </button>
          )}
        </div>

        <div className="min-w-0 overflow-x-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
              {getCategoryName(activeBook.categoryId)}
            </span>
            <h1 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
              {activeBook.title}
            </h1>
            {activeBook.author && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{activeBook.author}</p>
            )}
            {activeBook.tags && activeBook.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {activeBook.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {activeBook.id === 'book_perbandingan_injil_alquran' &&
            activeQuranGrant &&
            !authSession?.isAdmin &&
            !authSession?.canGenerateQuranQr && (
              <div className="mt-3 flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[11px] font-bold text-indigo-900 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-200">
                <span>Akses QR 1 Jam Aktif</span>
                <span className="font-mono">
                  ⏱ {formatRemainingCountdown(activeQuranGrant.expiresAtMs, qrNowMs)}
                </span>
              </div>
            )}

          {activeBook.id === 'book_perbandingan_injil_alquran' && !hasQuranQrAccess ? (
            <div className="py-4">
              <QuranComparisonLockCard
                onUnlocked={() => {
                  setQrNowMs(Date.now());
                  setToast('Akses 1 jam berhasil dibuka!');
                }}
              />
            </div>
          ) : (
            <>
          {(() => {
            const rawVideoUrl = currentPage?.videoUrl ?? activeBook.videoUrl;
            if (!rawVideoUrl) return null;
            const resolvedVideoUrl =
              rawVideoUrl.startsWith('/') && Capacitor.isNativePlatform()
                ? `https://wellbeing-apps.vercel.app${rawVideoUrl}`
                : rawVideoUrl;
            const videoTitle =
              currentPage?.videoTitle ??
              activeBook.videoTitle ??
              'Video Penjelasan Buku';
            return (
              <details className="mt-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/25">
                <summary className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-indigo-800 dark:text-indigo-200">
                  <PlaySquare className="h-4 w-4 shrink-0" />
                  <span>{videoTitle} (Ketuk untuk putar)</span>
                </summary>
                <div className="mt-2.5">
                  {isOnline ? (
                    <video
                      src={resolvedVideoUrl}
                      controls
                      playsInline
                      preload="metadata"
                      controlsList="nodownload"
                      onContextMenu={(e) => e.preventDefault()}
                      className="max-h-[460px] w-full rounded-xl bg-black"
                    />
                  ) : (
                    <p className="flex items-center gap-1.5 rounded-lg bg-amber-50 p-2.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      <WifiOff className="h-3.5 w-3.5 shrink-0" />
                      <span>Video membutuhkan koneksi internet dan tidak disimpan offline.</span>
                    </p>
                  )}
                </div>
              </details>
            );
          })()}

          {activeBook.tags?.includes('grii') && (
            <div className="mt-3">
              <ChristianReadingDisclaimer
                sourceLabel={activeBook.author ?? 'GRII / STEMI'}
              />
            </div>
          )}

          {activeBook.tags?.includes('apologetika') && (
            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
              {SENSITIVE_CONTENT_NOTICE}
            </div>
          )}

          {currentPage && (
            <div className="space-y-3 py-4">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>
                  Halaman {currentPage.pageNumber} dari {pages.length}
                </span>
                <select
                  value={safeIdx}
                  onChange={(e) => setPageIdx(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-800"
                >
                  {pages.map((p, i) => (
                    <option key={p.pageNumber} value={i}>
                      Hal. {p.pageNumber}
                      {p.title ? ` — ${p.title.slice(0, 24)}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {currentPage.header && (
                <p className="text-xs font-semibold italic text-slate-600 dark:text-slate-300">
                  {currentPage.header}
                </p>
              )}

              {currentPage.title && (
                <h2 className="text-sm font-extrabold leading-snug text-indigo-800 dark:text-indigo-300">
                  {currentPage.title}
                </h2>
              )}

              <SimpleMarkdown
                content={currentPage.content}
                resolveImageSrc={(src) =>
                  lockedAssets[src] ??
                  (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')
                    ? src
                    : undefined)
                }
              />

              {currentPage.footer && (
                <div className="rounded-xl border-l-4 border-amber-500 bg-amber-50/70 p-3 text-xs font-semibold text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
                  {currentPage.footer}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <button
              type="button"
              disabled={safeIdx <= 0}
              onClick={() => setPageIdx((i) => Math.max(0, i - 1))}
              className="flex min-h-[42px] items-center justify-center gap-1 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Sebelumnya</span>
            </button>
            <button
              type="button"
              disabled={safeIdx >= pages.length - 1}
              onClick={() => setPageIdx((i) => Math.min(pages.length - 1, i + 1))}
              className="flex min-h-[42px] items-center justify-center gap-1 rounded-xl bg-indigo-600 text-xs font-bold text-white disabled:opacity-40"
            >
              <span>Berikutnya</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-16">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Status Online-Only Buku Akses Khusus & Panel Upload Admin */}
      {canOpenLockedBooks && (
        <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-900/50 dark:bg-amber-950/25">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
              {isOnline ? <Cloud className="h-4 w-4" /> : <WifiOff className="h-4 w-4 text-rose-600" />}
              <span>
                {isOnline
                  ? loadingCloudBooks
                    ? 'Memuat Buku Akses Khusus...'
                    : `Buku Akses Khusus Online (${cloudLockedBooks.length} modul)`
                  : 'Offline: Buku Akses Khusus memerlukan internet'}
              </span>
            </div>
          </div>
          {authSession?.isAdmin && (
            <div className="space-y-1.5 border-t border-amber-200/70 pt-2 dark:border-amber-900/40">
              <input
                ref={folderInputRef}
                type="file"
                multiple
                webkitdirectory=""
                className="hidden"
                onChange={(e) => {
                  handleUploadLockedFolder(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                disabled={!isOnline || Boolean(uploadProgress)}
                onClick={() => folderInputRef.current?.click()}
                className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 text-[11px] font-bold text-white disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>
                  {uploadProgress ?? 'Upload Folder Modul Terkunci (Admin · MA*.md & PNG)'}
                </span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Search & Kategori */}
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, kategori, tag, atau isi..."
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setAddCatOpen(true)}
            className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>Kategori</span>
          </button>
          <button
            type="button"
            onClick={() => setAddBookOpen(true)}
            className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            <span>Buku</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilterId('all')}
            className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-semibold ${
              categoryFilterId === 'all'
                ? 'bg-slate-900 text-white dark:bg-indigo-600'
                : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Semua ({allVisibleItems.length})
          </button>
          {mergedCategories.map((cat) => (
            <div key={cat.id} className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => setCategoryFilterId(cat.id)}
                className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-semibold ${
                  categoryFilterId === cat.id
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat.name}
              </button>
              {state.categories.length > 1 && cat.id !== 'bkat_matematika_khusus' && (
                <button
                  type="button"
                  onClick={() => {
                    const res = deleteBooksCategory(state, cat.id);
                    if (!res.ok) setToast(res.error ?? 'Kategori masih berisi buku.');
                    else {
                      setState(res.state);
                      if (categoryFilterId === cat.id) setCategoryFilterId('all');
                      setToast('Kategori dihapus.');
                    }
                  }}
                  className="p-1 text-slate-400 hover:text-rose-500"
                  aria-label={`Hapus kategori ${cat.name}`}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        {allTags.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto pt-1 no-scrollbar">
            <span className="shrink-0 text-[10px] font-bold text-slate-400">
              Tag:
            </span>
            {tagFilter && (
              <button
                type="button"
                onClick={() => setTagFilter('')}
                className="shrink-0 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
              >
                Reset
              </button>
            )}
            {allTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTagFilter((prev) => (prev === t ? '' : t))}
                className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                  tagFilter === t
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                #{t}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Daftar Judul Buku (Klik judul untuk membuka isinya) */}
      {filteredBooks.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Belum ada buku di kategori ini"
          description="Ketuk + Buku untuk menambahkan buku baru."
        />
      ) : (
        <div className="space-y-2">
          {filteredBooks.map((book) => {
            const lockedOut = Boolean(
              book.isLocked && (!canOpenLockedBooks || book.pages.length === 0)
            );
            return (
            <button
              key={book.id}
              type="button"
              onClick={() => {
                if (lockedOut || (book.isLocked && !isOnline)) {
                  setToast(
                    !isOnline
                      ? 'Buku terkunci memerlukan koneksi internet dan tidak disimpan offline.'
                      : 'Buku terkunci. Login dengan email terdaftar atau konfirmasi donasi di menu Video & Donasi.'
                  );
                  return;
                }
                setActiveBook(book);
                setPageIdx(0);
              }}
              className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left transition-colors active:bg-slate-50 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                    {getCategoryName(book.categoryId)}
                  </span>
                  {book.id === 'book_perbandingan_injil_alquran' && !hasQuranQrAccess && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Lock className="h-2.5 w-2.5" />
                      <span>Perlu QR / Kode 1 Jam</span>
                    </span>
                  )}
                  {book.isLocked && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Lock className="h-2.5 w-2.5" />
                      <span>
                        {lockedOut
                          ? 'Terkunci'
                          : getBookAccessLabel(
                              book.id,
                              userGrantRecord,
                              Boolean(authSession?.isAdmin)
                            ) ?? 'Akses Khusus'}
                      </span>
                    </span>
                  )}
                </div>
                <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {book.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {book.pageCount ?? book.pages.length} halaman{book.author ? ` · ${book.author}` : ''}
                </p>
                {book.tags && book.tags.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {book.tags.slice(0, 4).map((t) => (
                      <span
                        key={t}
                        className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
            );
          })}
        </div>
      )}

      {/* SHEET TAMBAH KATEGORI */}
      <BottomSheet
        open={addCatOpen}
        onClose={() => setAddCatOpen(false)}
        title="Tambah Kategori Buku"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const res = addBooksCategory(state, newCatName);
            if (!res.ok) {
              setToast(res.error ?? 'Gagal menambah kategori.');
              return;
            }
            setState(res.state);
            setNewCatName('');
            setAddCatOpen(false);
            setToast('Kategori buku ditambahkan.');
          }}
          className="space-y-3 text-xs"
        >
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Nama kategori (mis. Pembinaan, Biografi)"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-indigo-600 font-bold text-white"
          >
            Simpan Kategori
          </button>
        </form>
      </BottomSheet>

      {/* SHEET TAMBAH BUKU BARU */}
      <BottomSheet
        open={addBookOpen}
        onClose={() => setAddBookOpen(false)}
        title="Tambah Buku Baru"
      >
        <form onSubmit={handleCreateBook} className="space-y-2.5 text-xs">
          <input
            type="text"
            value={bookTitle}
            onChange={(e) => setBookTitle(e.target.value)}
            placeholder="Judul buku"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={bookCatId}
              onChange={(e) => setBookCatId(e.target.value)}
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value="__new__">+ Kategori Baru</option>
            </select>
            <input
              type="text"
              value={bookAuthor}
              onChange={(e) => setBookAuthor(e.target.value)}
              placeholder="Penulis / Sumber (opsional)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <input
            type="url"
            value={bookVideoUrl}
            onChange={(e) => setBookVideoUrl(e.target.value)}
            placeholder="URL Video penjelasan (opsional, mis. /videos/... atau https://...)"
            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          {bookCatId === '__new__' && (
            <input
              type="text"
              value={bookNewCat}
              onChange={(e) => setBookNewCat(e.target.value)}
              placeholder="Nama kategori baru"
              className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          )}
          <input
            type="text"
            value={bookTags}
            onChange={(e) => setBookTags(e.target.value)}
            placeholder="Tag (opsional, pisahkan koma — otomatis dibuat jika kosong)"
            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          {authSession?.isAdmin && (
            <label className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] font-semibold text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
              <input
                type="checkbox"
                checked={bookIsLocked}
                onChange={(e) => setBookIsLocked(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>Kunci Buku (Hanya untuk Admin &amp; email terdaftar)</span>
            </label>
          )}
          <div>
            <label className="mb-1 block text-[10px] text-slate-500">
              Isi Buku (pisahkan antar halaman dengan baris <code>---</code>):
            </label>
            <textarea
              rows={6}
              value={bookRawPages}
              onChange={(e) => setBookRawPages(e.target.value)}
              placeholder={'Teks halaman 1...\n---\nTeks halaman 2...'}
              className="w-full rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-indigo-600 text-sm font-bold text-white"
          >
            Simpan Buku
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
