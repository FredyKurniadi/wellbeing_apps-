import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BookHeart,
  BookOpen,
  CalendarPlus,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Compass,
  ExternalLink,
  Flame,
  FolderPlus,
  Info,
  Link2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Tags,
  Trash2,
  X
} from 'lucide-react';
import {
  isFirebaseConfigured,
  subscribeFirebaseAuth,
  type AuthUserSession
} from '@core/authAndFeedbackService';
import {
  canReadQuranComparison,
  formatRemainingCountdown,
  getActiveRecipientQuranPass
} from '@core/quranQrAccessService';
import { QuranComparisonLockCard } from '@core/QuranComparisonLockCard';
import { addCategory, type Category } from '@shared/categories/categoryService';
import { callGeminiStateless } from '@shared/ai/geminiClient';
import { GeminiActionButton } from '@shared/ui/GeminiActionButton';
import {
  formatDisplayDate,
  getTodayIsoDate,
  STANDARD_TIME_FILTERS,
  type TimeFilter
} from '@shared/date/dateUtils';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ChristianReadingDisclaimer } from '@shared/ui/ChristianReadingDisclaimer';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { EmptyState } from '@shared/ui/EmptyState';
import { FilterChips } from '@shared/ui/FilterChips';
import { SimpleMarkdown } from '@shared/ui/SimpleMarkdown';
import {
  addLessonLearntItem,
  loadLessonLearntState,
  saveLessonLearntState
} from '@modules/lesson_learnt/lessonLearntService';
import {
  BIBLE_BOOKS,
  buildBiblePassageUrl,
  getBibleBookById
} from './bibleCatalog';
import {
  generateBiblePassageAiPrompt,
  getDeterministicBibleGuide,
  type ReaderExperience,
  type ReadingGoal
} from './bibleGuide';
import {
  CANONIZATION_INTRO,
  CANONIZATION_SECTIONS,
  CANONIZATION_SUMMARY,
  CANONIZATION_TITLE,
  CHURCH_DOCTRINES_INTRO,
  CHURCH_DOCTRINES_SECTIONS,
  CHURCH_DOCTRINES_SUMMARY,
  CHURCH_DOCTRINES_TITLE,
  CHURCH_TEACHING_CONTRAST,
  CREDIBLE_SOURCE_WARNING,
  GOSPEL_EVIDENCE_INTRO,
  GOSPEL_EVIDENCE_SECTIONS,
  GOSPEL_EVIDENCE_SUMMARY,
  GOSPEL_EVIDENCE_TITLE,
  QURAN_GOSPEL_COMPARISON_INTRO,
  QURAN_GOSPEL_COMPARISON_SECTIONS,
  QURAN_GOSPEL_COMPARISON_SUMMARY,
  QURAN_GOSPEL_COMPARISON_TITLE,
  SENSITIVE_CONTENT_NOTICE
} from './gospelEvidence';
import {
  addBibleEntry,
  addChurchInfo,
  calculateBibleProgress,
  computeBibleDebtAndPoints,
  deleteBibleCategory,
  deleteBibleEntry,
  deleteChurchInfo,
  deleteSavedDevotion,
  getVerseChapterKey,
  loadBibleState,
  markChapterOrPericopeRead,
  queryBibleEntryGroups,
  saveBibleState,
  saveDevotionOffline,
  saveDevotionReflection,
  syncBibleReadingPlanToPlanner,
  toggleDevotionParagraphRead,
  toggleVerseRead,
  updateBibleEntry,
  updateBibleReadingPlan,
  updateChurchInfo
} from './bibleService';
import {
  buildSabdaDevotionUrl,
  fetchSabdaDevotion,
  fetchSabdaPassage,
  type ScrapedDevotionResult,
  type ScrapedPassageResult
} from './sabdaScraper';
import type {
  BibleBookMeta,
  BibleStudyEntry,
  BibleStudyState,
  ChurchInfoItem
} from './types';

type BibleSubTab =
  | 'notes'
  | 'reader'
  | 'devotion'
  | 'progress'
  | 'guide'
  | 'evidence'
  | 'churches';
const NEW_CATEGORY_OPTION = '__new__';

export function BibleScreen() {
  const [state, setState] = useState<BibleStudyState>(() => loadBibleState());
  const [activeTab, setActiveTab] = useState<BibleSubTab>(() => {
    if (typeof window !== 'undefined') {
      const target = window.sessionStorage.getItem('wellbeing_bible_target_tab');
      if (target) {
        window.sessionStorage.removeItem('wellbeing_bible_target_tab');
        if (
          target === 'reader' ||
          target === 'devotion' ||
          target === 'progress' ||
          target === 'notes' ||
          target === 'guide' ||
          target === 'evidence' ||
          target === 'churches'
        ) {
          return target;
        }
      }
    }
    return 'notes';
  });

  // Reader SABDA & AI Split View state
  const [readerBookId, setReaderBookId] = useState<string>('lukas');
  const [readerChapter, setReaderChapter] = useState<number>(1);
  const [readerData, setReaderData] = useState<ScrapedPassageResult | null>(null);
  const [readerLoading, setReaderLoading] = useState(false);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [aiInputOpen, setAiInputOpen] = useState(false);
  const [aiDraftInput, setAiDraftInput] = useState('');
  const [aiCommentary, setAiCommentary] = useState('');
  const [showSabdaPane, setShowSabdaPane] = useState(true);
  const [showAiPane, setShowAiPane] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedPericopeId, setSelectedPericopeId] = useState<string>('all');
  const [readerToast, setReaderToast] = useState<string | null>(null);

  useEffect(() => {
    if (!readerToast) return;
    const t = window.setTimeout(() => setReaderToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [readerToast]);

  // Renungan Harian SABDA state
  const [devotionDate, setDevotionDate] = useState<string>(() => getTodayIsoDate());
  const [devotionData, setDevotionData] = useState<ScrapedDevotionResult | null>(null);
  const [devotionLoading, setDevotionLoading] = useState(false);
  const [devotionError, setDevotionError] = useState<string | null>(null);
  const [devotionLearned, setDevotionLearned] = useState('');
  const [devotionCommitment, setDevotionCommitment] = useState('');
  const [devotionReflection, setDevotionReflection] = useState('');

  // Quick Note via Hold / Tap on Verse
  const [quickNoteTarget, setQuickNoteTarget] = useState<{
    bookId: string;
    chapter: number;
    verse: number;
    heading?: string;
    text: string;
  } | null>(null);
  const [quickNoteText, setQuickNoteText] = useState('');
  const [quickNoteCatId, setQuickNoteCatId] = useState(
    state.categories[0]?.id ?? ''
  );
  const holdTimerRef = useRef<number | null>(null);

  // Edit entry + Point Info toggle
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [pointInfoOpen, setPointInfoOpen] = useState(false);
  const [authSession, setAuthSession] = useState<AuthUserSession | null>(null);
  const [qrNowMs, setQrNowMs] = useState(() => Date.now());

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

  const handleLoadSabdaPassage = async (
    targetBookId: string = readerBookId,
    targetChapter: number = readerChapter
  ) => {
    const book = getBibleBookById(targetBookId);
    if (!book) return;
    setReaderLoading(true);
    setReaderError(null);
    try {
      const res = await fetchSabdaPassage(book.name, targetChapter);
      setReaderData(res);
      setShowSabdaPane(true);
      const firstHeadingIdx = res.verses.findIndex((v) => Boolean(v.heading));
      setSelectedPericopeId(firstHeadingIdx >= 0 ? `p_${firstHeadingIdx}` : 'all');
    } catch (err) {
      setReaderData(null);
      setReaderError(
        err instanceof Error ? err.message : 'Gagal memuat pasal dari SABDA.'
      );
    } finally {
      setReaderLoading(false);
    }
  };

  const handleLoadSabdaDevotion = async (targetDate: string = devotionDate) => {
    setDevotionLoading(true);
    setDevotionError(null);
    try {
      const res = await fetchSabdaDevotion(targetDate);
      setDevotionData(res);
      const existing = state.devotionLogs?.find((l) => l.date === targetDate);
      setDevotionReflection(existing?.personalReflection ?? '');
    } catch (err) {
      setDevotionData(null);
      setDevotionError(
        err instanceof Error ? err.message : 'Gagal memuat renungan dari SABDA.'
      );
    } finally {
      setDevotionLoading(false);
    }
  };

  // Filter & Search
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('1w');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilterId, setCategoryFilterId] = useState<string>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionEntry, setActionEntry] = useState<BibleStudyEntry | null>(null);

  // Add Entry BottomSheet
  const [formOpen, setFormOpen] = useState(false);
  const [bookId, setBookId] = useState('lukas');
  const [chapterStart, setChapterStart] = useState(1);
  const [chapterEnd, setChapterEnd] = useState(1);
  const [verseRange, setVerseRange] = useState('');
  const [pericopeTitle, setPericopeTitle] = useState('');
  const [verseText, setVerseText] = useState('');
  const [summary, setSummary] = useState('');
  const [translation, setTranslation] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<string>(
    state.categories[0]?.id ?? NEW_CATEGORY_OPTION
  );
  const [newCatName, setNewCatName] = useState('');
  const [links, setLinks] = useState<Array<{ label: string; url: string }>>([]);
  const [linkLabelInput, setLinkLabelInput] = useState('');
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [entryDate, setEntryDate] = useState(() => getTodayIsoDate());
  const [formError, setFormError] = useState<string | null>(null);

  // Book Detail Sheet (Context: Author, Year, History, Geo)
  const [inspectBook, setInspectBook] = useState<BibleBookMeta | null>(null);

  // Category Manager Sheet
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [catInputName, setCatInputName] = useState('');
  const [catError, setCatError] = useState<string | null>(null);

  // Confirm Delete Entry
  const [deletingEntry, setDeletingEntry] = useState<BibleStudyEntry | null>(null);

  // Progress Tab Filter
  const [testamentFilter, setTestamentFilter] = useState<'ALL' | 'PL' | 'PB'>('ALL');

  // Deterministic Guide State
  const [experience, setExperience] = useState<ReaderExperience>('new');
  const [goal, setGoal] = useState<ReadingGoal>('know_jesus');
  const [evidenceTopic, setEvidenceTopic] = useState<
    'gospel' | 'comparison' | 'doctrine' | 'canon'
  >('gospel');

  // Info Gereja (Direktori Kurasi + Filter Kota) state
  const [churchSearch, setChurchSearch] = useState('');
  const [churchCityFilter, setChurchCityFilter] = useState<string>('all');
  const [churchSheetOpen, setChurchSheetOpen] = useState(false);
  const [editingChurch, setEditingChurch] = useState<ChurchInfoItem | null>(null);
  const [churchName, setChurchName] = useState('');
  const [churchDenom, setChurchDenom] = useState('');
  const [churchIg, setChurchIg] = useState('');
  const [churchWeb, setChurchWeb] = useState('');
  const [churchLoc, setChurchLoc] = useState('');
  const [churchNotes, setChurchNotes] = useState('');
  const [churchSchedules, setChurchSchedules] = useState<
    Array<{ id?: string; label: string; day: string; time: string; note?: string }>
  >([{ label: 'Kebaktian Umum 1', day: 'Minggu', time: '09:00 WIB', note: '' }]);
  const [churchError, setChurchError] = useState<string | null>(null);

  const openEditChurch = (c: ChurchInfoItem) => {
    setEditingChurch(c);
    setChurchName(c.name);
    setChurchDenom(c.denomination ?? '');
    setChurchIg(c.instagramUrl ?? '');
    setChurchWeb(c.websiteUrl ?? '');
    setChurchLoc(c.location ?? '');
    setChurchNotes(c.notes ?? '');
    setChurchSchedules(
      c.schedules.length > 0
        ? c.schedules.map((s) => ({ ...s }))
        : [{ label: 'Kebaktian Umum', day: 'Minggu', time: '09:00 WIB', note: '' }]
    );
    setChurchError(null);
    setChurchSheetOpen(true);
  };

  const handleSaveChurch = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: churchName,
      denomination: churchDenom,
      instagramUrl: churchIg,
      websiteUrl: churchWeb,
      location: churchLoc,
      schedules: churchSchedules,
      notes: churchNotes
    };
    const res = editingChurch
      ? updateChurchInfo(state, editingChurch.id, payload)
      : addChurchInfo(state, payload);
    if (!res.ok) {
      setChurchError(res.error ?? 'Gagal menyimpan info gereja.');
      return;
    }
    setState(res.state);
    setChurchSheetOpen(false);
    setToast(editingChurch ? 'Info gereja diperbarui.' : 'Info gereja ditambahkan.');
  };

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveBibleState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const selectedBook = useMemo(
    () => getBibleBookById(bookId) ?? BIBLE_BOOKS[0],
    [bookId]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of state.categories) map.set(c.id, c);
    return map;
  }, [state.categories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of state.entries) {
      counts.set(e.categoryId, (counts.get(e.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [state.entries]);

  const groups = useMemo(
    () =>
      queryBibleEntryGroups(state, {
        timeFilter,
        searchQuery,
        categoryFilterId
      }),
    [state, timeFilter, searchQuery, categoryFilterId]
  );

  const progress = useMemo(
    () =>
      calculateBibleProgress(
        state.entries,
        new Date(),
        state.readUnitLogs ?? [],
        state.readVersesByChapter ?? {}
      ),
    [state.entries, state.readUnitLogs, state.readVersesByChapter]
  );

  const debtAndPoints = useMemo(() => computeBibleDebtAndPoints(state), [state]);

  const guide = useMemo(
    () => getDeterministicBibleGuide({ experience, goal }),
    [experience, goal]
  );

  const openAddForm = (presetBookId?: string, presetChapter?: number) => {
    setEditingEntryId(null);
    const targetBook = getBibleBookById(presetBookId ?? 'lukas') ?? BIBLE_BOOKS[0];
    setBookId(targetBook.id);
    const ch = presetChapter && presetChapter <= targetBook.chapters ? presetChapter : 1;
    setChapterStart(ch);
    setChapterEnd(ch);
    setVerseRange('');
    setPericopeTitle('');
    setVerseText('');
    setSummary('');
    setTranslation('');
    setSelectedCatId(state.categories[0]?.id ?? NEW_CATEGORY_OPTION);
    setNewCatName('');
    setLinks([]);
    setLinkLabelInput('');
    setLinkUrlInput('');
    setEntryDate(getTodayIsoDate());
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (entry: BibleStudyEntry) => {
    setEditingEntryId(entry.id);
    setBookId(entry.bookId);
    setChapterStart(entry.chapterStart);
    setChapterEnd(entry.chapterEnd);
    setVerseRange(entry.verseRange);
    setPericopeTitle(entry.pericopeTitle);
    setVerseText(entry.verseText);
    setSummary(entry.summary);
    setTranslation(entry.translation);
    setSelectedCatId(entry.categoryId);
    setNewCatName('');
    setLinks(entry.externalLinks.map((l) => ({ label: l.label, url: l.url })));
    setLinkLabelInput('');
    setLinkUrlInput('');
    setEntryDate(entry.date);
    setFormError(null);
    setFormOpen(true);
  };

  const handleBookChange = (nextId: string) => {
    setBookId(nextId);
    setChapterStart(1);
    setChapterEnd(1);
  };

  const handleAddExternalLink = () => {
    const cleanUrl = linkUrlInput.trim();
    if (!cleanUrl) return;
    setLinks((prev) => [
      ...prev,
      { label: linkLabelInput.trim() || 'Link Sumber', url: cleanUrl }
    ]);
    setLinkLabelInput('');
    setLinkUrlInput('');
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const pendingLinks = [...links];
    if (linkUrlInput.trim()) {
      pendingLinks.push({
        label: linkLabelInput.trim() || 'Link Sumber',
        url: linkUrlInput.trim()
      });
    }

    if (editingEntryId) {
      const res = updateBibleEntry(state, editingEntryId, {
        bookId,
        chapterStart,
        chapterEnd,
        verseRange,
        pericopeTitle,
        verseText,
        summary,
        translation,
        categoryId: selectedCatId === NEW_CATEGORY_OPTION ? undefined : selectedCatId,
        date: entryDate
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Gagal memperbarui catatan.');
        return;
      }
      setState(res.state);
      setEditingEntryId(null);
      setFormOpen(false);
      setActiveTab('notes');
      setToast('Catatan baca Alkitab diperbarui.');
      return;
    }

    const res = addBibleEntry(state, {
      bookId,
      chapterStart,
      chapterEnd,
      verseRange,
      pericopeTitle,
      verseText,
      summary,
      translation,
      categoryId: selectedCatId === NEW_CATEGORY_OPTION ? undefined : selectedCatId,
      newCategoryName: selectedCatId === NEW_CATEGORY_OPTION ? newCatName : undefined,
      externalLinks: pendingLinks,
      date: entryDate
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menyimpan catatan.');
      return;
    }

    setState(res.state);
    setFormOpen(false);
    setActiveTab('notes');
    setToast('Catatan baca Alkitab tersimpan.');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    setCatError(null);
    const res = addCategory(state.categories, catInputName);
    if (!res.ok) {
      setCatError(res.error ?? 'Gagal menambah kategori.');
      return;
    }
    setState((prev) => ({ ...prev, categories: res.categories }));
    setCatInputName('');
  };

  const handleDeleteCategory = (catId: string) => {
    setCatError(null);
    const res = deleteBibleCategory(state, catId);
    if (!res.ok) {
      setCatError(res.error ?? 'Kategori tidak dapat dihapus.');
      return;
    }
    setState(res.state);
    if (categoryFilterId === catId) setCategoryFilterId('all');
  };

  const filteredCatalog = useMemo(() => {
    if (testamentFilter === 'ALL') return BIBLE_BOOKS;
    return BIBLE_BOOKS.filter((b) => b.testament === testamentFilter);
  }, [testamentFilter]);

  const previewUrl = buildBiblePassageUrl(
    selectedBook.name,
    chapterStart,
    chapterEnd,
    verseRange
  );

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Sub-navigation Tabs (wrap agar Info Gereja & Argumen langsung terlihat di HP) */}
      <div className="flex flex-wrap gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        {(
          [
            { id: 'notes', label: 'Catatan' },
            { id: 'reader', label: 'Baca Pasal' },
            { id: 'devotion', label: 'Renungan' },
            { id: 'progress', label: `Progres (${progress.totalPercent}%)` },
            { id: 'guide', label: 'Panduan' },
            { id: 'evidence', label: 'Argumen & Bukti' },
            { id: 'churches', label: `Info Gereja (${(state.churches ?? []).length})` }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[34px] rounded-xl px-2.5 text-[11px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CATATAN BACAAN */}
      {activeTab === 'notes' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`flex min-h-[38px] flex-1 items-center justify-between rounded-xl border px-3 text-xs font-medium ${
                filtersOpen || searchQuery.trim() || categoryFilterId !== 'all' || timeFilter !== '1w'
                  ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filter & Cari</span>
                {(searchQuery.trim() || categoryFilterId !== 'all' || timeFilter !== '1w') && (
                  <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Aktif
                  </span>
                )}
              </span>
              <span className="text-[11px] opacity-75">
                {filtersOpen ? 'Tutup' : 'Buka'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCatError(null);
                setCatManagerOpen(true);
              }}
              className="flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 active:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <Tags className="h-3.5 w-3.5 text-amber-600" />
              <span>Topik</span>
            </button>
          </div>

          {filtersOpen && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari kitab, perikop, atau catatan..."
                  className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-400"
                    aria-label="Hapus pencarian"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {searchQuery.trim() ? (
                <div className="rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  Menampilkan hasil pencarian di seluruh tanggal.
                </div>
              ) : (
                <FilterChips
                  options={STANDARD_TIME_FILTERS}
                  selected={timeFilter}
                  onChange={setTimeFilter}
                />
              )}

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCategoryFilterId('all')}
                  className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-medium ${
                    categoryFilterId === 'all'
                      ? 'bg-amber-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Semua Topik
                </button>
                {state.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilterId(cat.id)}
                    className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-medium ${
                      categoryFilterId === cat.id
                        ? 'bg-amber-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {groups.length === 0 ? (
            <EmptyState
              icon={<BookHeart className="h-6 w-6" />}
              title="Belum ada catatan baca Alkitab"
              description="Catat pasal yang Anda baca hari ini, perikop, renungan, hingga link sumber terkait."
              action={
                <button
                  type="button"
                  onClick={() => openAddForm()}
                  className="min-h-[44px] rounded-xl bg-amber-600 px-5 text-sm font-semibold text-white active:bg-amber-700"
                >
                  + Catat Bacaan
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {groups.map((group) => (
                <section key={group.date} className="space-y-1">
                  <h2 className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {formatDisplayDate(group.date)}
                  </h2>
                  <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                    {group.entries.map((entry) => {
                      const book = getBibleBookById(entry.bookId);
                      const catName =
                        categoryMap.get(entry.categoryId)?.name ?? 'Umum';
                      const passageLabel = `${book?.name ?? entry.bookId} ${
                        entry.chapterStart
                      }${
                        entry.chapterEnd > entry.chapterStart
                          ? `–${entry.chapterEnd}`
                          : ''
                      }${entry.verseRange ? `:${entry.verseRange}` : ''}`;
                      const passageUrl = buildBiblePassageUrl(
                        book?.name ?? entry.bookId,
                        entry.chapterStart,
                        entry.chapterEnd,
                        entry.verseRange
                      );

                      return (
                        <div
                          key={entry.id}
                          className="grid grid-cols-[1fr_auto] items-center gap-2 px-2.5 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => setActionEntry(entry)}
                            className="min-w-0 text-left"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-amber-700 dark:text-amber-300">
                                {passageLabel}
                              </span>
                              {entry.translation && (
                                <span className="shrink-0 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  {entry.translation}
                                </span>
                              )}
                              <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300">
                                {catName}
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                              {entry.pericopeTitle || entry.summary || entry.verseText || 'Tap untuk detail catatan'}
                            </p>
                          </button>

                          <a
                            href={passageUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-2 text-[10px] font-semibold text-white active:bg-slate-800 dark:bg-amber-600"
                            aria-label={`Buka ayat ${passageLabel}`}
                          >
                            <span>Ayat</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROGRES 66 KITAB, TARGET HARIAN, HUTANG & POINT */}
      {activeTab === 'progress' && (
        <div className="space-y-4">
          {/* Target Harian, Hutang Bacaan, & Point */}
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Bell className="h-4 w-4 text-amber-600" />
                <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                  Target Baca Harian, Hutang &amp; Point
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPointInfoOpen((v) => !v)}
                  className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  <Info className="h-3.5 w-3.5" />
                  <span>Arti Point</span>
                </button>
                <input
                  type="checkbox"
                  checked={debtAndPoints.plan.enabled}
                  onChange={(e) =>
                    setState((prev) =>
                      updateBibleReadingPlan(prev, { enabled: e.target.checked })
                    )
                  }
                  className="h-4 w-4 accent-amber-600"
                />
              </div>
            </div>

            {pointInfoOpen && (
              <p className="rounded-xl bg-indigo-50/70 p-2.5 text-[11px] leading-relaxed text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-200">
                <strong>Aturan Hutang &amp; Point:</strong> Setiap hari sejak tanggal mulai target,
                kekurangan bacaan dihitung sebagai <strong>Hutang</strong>. Membaca melebihi target
                harian <strong>tidak mengurangi hutang</strong>, tetapi menjadi{' '}
                <strong>Point</strong> (kelebihan pasal/perikop di atas target{' '}
                <em>sesudah seluruh hutang lunas</em>). Bacaan bersifat bebas (tidak harus urut;
                rekomendasi urutan ada di Tab Panduan).
              </p>
            )}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                <p className="text-[10px] font-semibold text-slate-500">Hari Ini</p>
                <p className="text-base font-extrabold text-slate-900 dark:text-white">
                  {debtAndPoints.todayReadCount}/{debtAndPoints.plan.dailyTargetCount}
                </p>
              </div>
              <div className="rounded-xl bg-rose-50 p-2.5 dark:bg-rose-950/30">
                <p className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                  Hutang Baca
                </p>
                <p className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                  {debtAndPoints.debt}
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2.5 dark:bg-emerald-950/30">
                <p className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                  Point
                </p>
                <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                  {debtAndPoints.points}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                  Jam Harian
                </label>
                <input
                  type="time"
                  value={debtAndPoints.plan.dailyTime}
                  onChange={(e) =>
                    setState((prev) =>
                      updateBibleReadingPlan(prev, { dailyTime: e.target.value })
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                  Satuan Target
                </label>
                <select
                  value={debtAndPoints.plan.unit}
                  onChange={(e) =>
                    setState((prev) =>
                      updateBibleReadingPlan(prev, {
                        unit: e.target.value as 'chapter' | 'pericope'
                      })
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="chapter">Pasal</option>
                  <option value="pericope">Perikop</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold text-slate-500">
                  Target / Hari
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={debtAndPoints.plan.dailyTargetCount}
                  onChange={(e) =>
                    setState((prev) =>
                      updateBibleReadingPlan(prev, {
                        dailyTargetCount: Number(e.target.value) || 1
                      })
                    )
                  }
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const res = syncBibleReadingPlanToPlanner(state);
                  setToast(
                    res.ok
                      ? `Jadwal baca Alkitab pukul ${debtAndPoints.plan.dailyTime} disinkronkan ke Jadwal & Todo!`
                      : (res.error ?? 'Gagal sinkron jadwal.')
                  );
                }}
                className="flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-slate-900 px-3 text-[11px] font-bold text-white dark:bg-amber-600"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Jadwalkan Tiap Hari</span>
              </button>
              {debtAndPoints.debt > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) =>
                      updateBibleReadingPlan(prev, { startDate: getTodayIsoDate() })
                    );
                    setToast('Hutang direset mulai hari ini.');
                  }}
                  className="min-h-[38px] rounded-xl border border-slate-200 px-3 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                >
                  Lunasi / Reset
                </button>
              )}
            </div>
          </section>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-slate-900 p-4 text-white">
              <div className="flex items-center gap-1.5 text-xs text-amber-300">
                <Flame className="h-4 w-4" />
                <span>Streak Harian</span>
              </div>
              <p className="mt-1 text-2xl font-bold">{progress.streakDays} Hari</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">Total Pasal Terbaca</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {progress.totalPercent}%
              </p>
              <p className="text-[11px] text-slate-500">
                {progress.readChapters} / {progress.totalChapters} pasal
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Perjanjian Lama</p>
              <p className="text-sm font-bold text-slate-900">{progress.otPercent}%</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Perjanjian Baru</p>
              <p className="text-sm font-bold text-slate-900">{progress.ntPercent}%</p>
            </div>
          </div>

          <div className="flex gap-2">
            {(['ALL', 'PL', 'PB'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTestamentFilter(t)}
                className={`min-h-[40px] flex-1 rounded-xl text-xs font-semibold ${
                  testamentFilter === t
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700'
                }`}
              >
                {t === 'ALL' ? 'Semua (66)' : t === 'PL' ? 'PL (39)' : 'PB (27)'}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            {filteredCatalog.map((book) => {
              const readList = progress.readChaptersByBook[book.id] ?? [];
              const pct = Math.round((readList.length / book.chapters) * 100);
              return (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => setInspectBook(book)}
                  className="w-full rounded-2xl border border-slate-200 bg-white p-3.5 text-left active:bg-slate-50"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-sm font-semibold text-slate-900">
                        {book.order}. {book.name}
                      </span>
                      <p className="text-[11px] text-slate-500">
                        {book.author} • {book.writtenYear}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-amber-700">
                      {readList.length}/{book.chapters} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: BACA PASAL (SCRAPE SABDA + CHECKBOX PER AYAT) */}
      {activeTab === 'reader' && (() => {
        const currentBook = getBibleBookById(readerBookId) ?? BIBLE_BOOKS[0];
        const chKey = getVerseChapterKey(currentBook.id, readerChapter);
        const checkedVerses = state.readVersesByChapter?.[chKey] ?? [];
        const allVerseNums = readerData?.verses.map((v) => v.verse) ?? [];
        const allChecked =
          allVerseNums.length > 0 && checkedVerses.length >= allVerseNums.length;

        return (
          <div className="space-y-3">
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="grid grid-cols-12 gap-2">
                <select
                  value={currentBook.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setReaderBookId(nextId);
                    setReaderChapter(1);
                    void handleLoadSabdaPassage(nextId, 1);
                  }}
                  className="col-span-8 min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  {BIBLE_BOOKS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={readerChapter}
                  onChange={(e) => {
                    const nextCh = Number(e.target.value);
                    setReaderChapter(nextCh);
                    void handleLoadSabdaPassage(currentBook.id, nextCh);
                  }}
                  className="col-span-4 min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  {Array.from({ length: currentBook.chapters }, (_, i) => i + 1).map(
                    (ch) => (
                      <option key={ch} value={ch}>
                        Pasal {ch}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={readerChapter <= 1}
                  onClick={() => {
                    const prev = Math.max(1, readerChapter - 1);
                    setReaderChapter(prev);
                    void handleLoadSabdaPassage(currentBook.id, prev);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 disabled:opacity-40 dark:border-slate-700"
                  aria-label="Pasal sebelumnya"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleLoadSabdaPassage()}
                  disabled={readerLoading}
                  className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-600 text-xs font-bold text-white disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${readerLoading ? 'animate-spin' : ''}`} />
                  <span>{readerLoading ? 'Memuat...' : 'Muat Ayat dari SABDA'}</span>
                </button>
                <button
                  type="button"
                  disabled={readerChapter >= currentBook.chapters}
                  onClick={() => {
                    const next = Math.min(currentBook.chapters, readerChapter + 1);
                    setReaderChapter(next);
                    void handleLoadSabdaPassage(currentBook.id, next);
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 disabled:opacity-40 dark:border-slate-700"
                  aria-label="Pasal berikutnya"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Pilih Perikop untuk Tafsir AI */}
              {(() => {
                const pericopes: Array<{
                  id: string;
                  title: string;
                  verseRangeLabel: string;
                  label: string;
                }> = [];
                if (readerData?.verses) {
                  readerData.verses.forEach((v, idx) => {
                    if (!v.heading) return;
                    let endV = v.verse;
                    for (let j = idx + 1; j < readerData.verses.length; j++) {
                      if (readerData.verses[j].heading) break;
                      endV = readerData.verses[j].verse;
                    }
                    const range = endV > v.verse ? `${v.verse}-${endV}` : `${v.verse}`;
                    pericopes.push({
                      id: `p_${idx}`,
                      title: v.heading,
                      verseRangeLabel: range,
                      label: `${v.heading} (${readerChapter}:${range})`
                    });
                  });
                }
                const activePericope = pericopes.find((p) => p.id === selectedPericopeId);

                return (
                  <div className="space-y-2">
                    {pericopes.length > 0 && (
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                          Pilih Perikop untuk Tanya AI:
                        </label>
                        <select
                          value={selectedPericopeId}
                          onChange={(e) => setSelectedPericopeId(e.target.value)}
                          className="min-h-[38px] w-full rounded-xl border border-violet-200 bg-violet-50/50 px-2.5 text-xs font-semibold text-slate-900 dark:border-violet-800 dark:bg-slate-800 dark:text-white"
                        >
                          {pericopes.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.label}
                            </option>
                          ))}
                          <option value="all">Seluruh Pasal {readerChapter}</option>
                        </select>
                      </div>
                    )}

                    {/* Tombol Prompt Tafsir AI & Paste Hasil AI */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const prompt = generateBiblePassageAiPrompt(
                            currentBook,
                            readerChapter,
                            activePericope?.title,
                            activePericope?.verseRangeLabel
                          );
                          const ok = await copyTextToClipboard(prompt);
                          setReaderToast(
                            ok
                              ? `Prompt tafsir ${
                                  activePericope
                                    ? `"${activePericope.title}"`
                                    : `${currentBook.name} ${readerChapter}`
                                } tersalin!`
                              : 'Salin manual jika clipboard diblokir.'
                          );
                        }}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-violet-600 px-2 text-[11px] font-bold text-white active:bg-violet-700"
                      >
                        <ClipboardCopy className="h-3.5 w-3.5 shrink-0" />
                        <span>Salin Prompt Tafsir AI</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAiInputOpen((v) => !v)}
                        className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-violet-300 bg-violet-50 px-2 text-[11px] font-bold text-violet-800 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-200"
                      >
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span>{aiInputOpen ? 'Tutup Form AI' : 'Paste Hasil AI'}</span>
                      </button>
                    </div>

                    <GeminiActionButton
                      label={
                        activePericope
                          ? `Tanya Gemini: ${activePericope.title}`
                          : 'Tanya Gemini Langsung (Session Baru)'
                      }
                      loadingLabel="Meminta Tafsir Gemini..."
                      loading={aiLoading}
                      onAction={async () => {
                        setAiLoading(true);
                        const prompt = generateBiblePassageAiPrompt(
                          currentBook,
                          readerChapter,
                          activePericope?.title,
                          activePericope?.verseRangeLabel
                        );
                        const res = await callGeminiStateless(prompt);
                        setAiLoading(false);
                        if (!res.ok || !res.text) {
                          setReaderToast(res.error ?? 'Gagal memanggil Gemini.');
                          return;
                        }
                        setAiCommentary(res.text);
                        setAiDraftInput(res.text);
                        setShowAiPane(true);
                        setAiInputOpen(false);
                        setReaderToast(
                          `Tafsir ${
                            activePericope
                              ? activePericope.title
                              : `${currentBook.name} ${readerChapter}`
                          } dimuat!`
                        );
                      }}
                    />
                  </div>
                );
              })()}

              {readerToast && (
                <p className="rounded-lg bg-slate-900 px-3 py-1.5 text-center text-[11px] font-semibold text-white">
                  {readerToast}
                </p>
              )}

              {aiInputOpen && (
                <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/40 p-2.5 dark:border-violet-900/50 dark:bg-violet-950/20">
                  <textarea
                    rows={5}
                    value={aiDraftInput}
                    onChange={(e) => setAiDraftInput(e.target.value)}
                    placeholder={`Tempelkan penjelasan AI untuk ${currentBook.name} ${readerChapter} (Markdown/teks)...`}
                    className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!aiDraftInput.trim()) return;
                        setAiCommentary(aiDraftInput.trim());
                        setShowAiPane(true);
                        setAiInputOpen(false);
                      }}
                      className="flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-violet-600 text-xs font-bold text-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Tampilkan Penjelasan AI</span>
                    </button>
                    {aiCommentary && (
                      <button
                        type="button"
                        onClick={() => {
                          setAiCommentary('');
                          setAiDraftInput('');
                          setAiInputOpen(false);
                        }}
                        className="min-h-[38px] rounded-xl border border-rose-200 px-3 text-xs font-semibold text-rose-600 dark:border-rose-900/50 dark:text-rose-300"
                      >
                        Hapus AI
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {readerError && (
              <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                <p>{readerError}</p>
                <a
                  href={buildBiblePassageUrl(currentBook.name, readerChapter)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold underline"
                >
                  <span>Buka {currentBook.name} {readerChapter} di Browser</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {/* Bar Kontrol Split View (< dan >) jika SABDA atau AI sudah dimuat */}
            {(Boolean(readerData) || Boolean(aiCommentary.trim())) && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 dark:border-slate-800 dark:bg-slate-900">
                {readerData ? (
                  showSabdaPane ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowSabdaPane(false);
                        if (aiCommentary.trim()) setShowAiPane(true);
                      }}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 px-2 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Tutup SABDA</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowSabdaPane(true)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-amber-100 px-2 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                    >
                      <span>Tampilkan SABDA</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )
                ) : (
                  <span className="text-[11px] text-slate-400">SABDA belum dimuat</span>
                )}

                {aiCommentary.trim() ? (
                  showAiPane ? (
                    <button
                      type="button"
                      onClick={() => {
                        setShowAiPane(false);
                        if (readerData) setShowSabdaPane(true);
                      }}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-violet-200 px-2 text-[11px] font-bold text-violet-700 dark:border-violet-800 dark:text-violet-300"
                    >
                      <span>Tutup AI</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAiPane(true)}
                      className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-violet-100 px-2 text-[11px] font-bold text-violet-800 dark:bg-violet-950/60 dark:text-violet-200"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Tampilkan AI</span>
                    </button>
                  )
                ) : (
                  <span className="text-[11px] text-slate-400">Penjelasan AI belum diisi</span>
                )}
              </div>
            )}

            {/* Container Dinamis: Full jika 1 panel, Split Kiri/Kanan jika 2 panel */}
            {(() => {
              const sabdaVisible = Boolean(readerData) && showSabdaPane;
              const aiVisible = Boolean(aiCommentary.trim()) && showAiPane;
              const isSplit = sabdaVisible && aiVisible;

              if (!sabdaVisible && !aiVisible) {
                return (
                  !readerLoading &&
                  !readerError && (
                    <EmptyState
                      icon={<BookOpen className="h-6 w-6" />}
                      title="Baca Alkitab & Tafsir AI"
                      description="Ketuk 'Muat Ayat dari SABDA' atau 'Salin Prompt Tafsir AI' lalu tempel hasilnya untuk membaca berdampingan."
                    />
                  )
                );
              }

              return (
                <div className={isSplit ? 'grid grid-cols-2 items-start gap-2' : 'space-y-3'}>
                  {sabdaVisible && readerData && (
                    <div
                      className={`space-y-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900 ${
                        isSplit ? 'max-h-[68vh] overflow-y-auto' : 'p-4'
                      }`}
                    >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      {readerData.passageTitle}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {checkedVerses.length}/{readerData.verses.length} ayat dibaca • Tekan lama
                      ayat untuk catat cepat
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) =>
                          markChapterOrPericopeRead(prev, {
                            bookId: currentBook.id,
                            chapter: readerChapter,
                            verses: allVerseNums,
                            checked: !allChecked
                          })
                        )
                      }
                      className="flex min-h-[34px] items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>{allChecked ? 'Pasal Selesai ✓' : 'Tandai Pasal'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddForm(currentBook.id, readerChapter)}
                      className="min-h-[34px] rounded-lg bg-amber-600 px-2.5 text-[11px] font-bold text-white"
                    >
                      + Catat Manual
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {readerData.verses.map((v, vIdx) => {
                    const isRead = checkedVerses.includes(v.verse);
                    // Hitung semua ayat dalam perikop ini untuk checkbox per perikop
                    const pericopeVerses: number[] = [];
                    if (v.heading) {
                      for (let j = vIdx; j < readerData.verses.length; j++) {
                        if (j > vIdx && readerData.verses[j].heading) break;
                        pericopeVerses.push(readerData.verses[j].verse);
                      }
                    }
                    const pericopeAllChecked =
                      pericopeVerses.length > 0 &&
                      pericopeVerses.every((pv) => checkedVerses.includes(pv));

                    return (
                      <div key={v.verse} className="space-y-1">
                        {v.heading && (
                          <div className="flex items-center justify-between gap-2 pt-2">
                            <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
                              {v.heading}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                setState((prev) =>
                                  markChapterOrPericopeRead(prev, {
                                    bookId: currentBook.id,
                                    chapter: readerChapter,
                                    verses: pericopeVerses,
                                    pericopeLabel: v.heading,
                                    checked: !pericopeAllChecked
                                  })
                                )
                              }
                              className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                pericopeAllChecked
                                  ? 'bg-emerald-600 text-white'
                                  : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <Check className="h-3 w-3" />
                              <span>{pericopeAllChecked ? 'Perikop ✓' : 'Tandai Perikop'}</span>
                            </button>
                          </div>
                        )}
                        <div
                          onPointerDown={() => {
                            if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
                            holdTimerRef.current = window.setTimeout(() => {
                              setQuickNoteTarget({
                                bookId: currentBook.id,
                                chapter: readerChapter,
                                verse: v.verse,
                                heading: v.heading,
                                text: v.text
                              });
                              setQuickNoteText('');
                              setQuickNoteCatId(state.categories[0]?.id ?? '');
                            }, 450);
                          }}
                          onPointerUp={() => {
                            if (holdTimerRef.current) {
                              window.clearTimeout(holdTimerRef.current);
                              holdTimerRef.current = null;
                            }
                          }}
                          onPointerCancel={() => {
                            if (holdTimerRef.current) {
                              window.clearTimeout(holdTimerRef.current);
                              holdTimerRef.current = null;
                            }
                          }}
                          className={`flex items-start gap-2 rounded-xl p-2 text-xs leading-relaxed transition-colors ${
                            isRead
                              ? 'bg-emerald-50/70 text-slate-700 dark:bg-emerald-950/30 dark:text-slate-300'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isRead}
                            onChange={() =>
                              setState((prev) =>
                                toggleVerseRead(prev, currentBook.id, readerChapter, v.verse)
                              )
                            }
                            className="mt-1 h-4 w-4 shrink-0 accent-emerald-600"
                          />
                          <span className="flex-1 select-none text-[13px] leading-relaxed text-slate-800 dark:text-slate-100">
                            <strong className="mr-1.5 text-amber-700 dark:text-amber-400">
                              {v.verse}
                            </strong>
                            {v.text}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setQuickNoteTarget({
                                bookId: currentBook.id,
                                chapter: readerChapter,
                                verse: v.verse,
                                heading: v.heading,
                                text: v.text
                              });
                              setQuickNoteText('');
                              setQuickNoteCatId(state.categories[0]?.id ?? '');
                            }}
                            className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                            title="Catatan cepat ayat ini"
                          >
                            + Catat
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
                  )}

                  {aiVisible && (
                    <div
                      className={`space-y-2.5 rounded-2xl border border-violet-200 bg-white p-3 dark:border-violet-900/50 dark:bg-slate-900 ${
                        isSplit ? 'max-h-[68vh] overflow-y-auto' : 'p-4'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 border-b border-violet-100 pb-2 dark:border-violet-900/40">
                        <h3 className="flex items-center gap-1.5 text-xs font-bold text-violet-900 dark:text-violet-200">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>Penjelasan AI: {currentBook.name} {readerChapter}</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setAiInputOpen(true)}
                          className="text-[10px] font-semibold text-violet-600 underline dark:text-violet-300"
                        >
                          Edit
                        </button>
                      </div>
                      <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                        <SimpleMarkdown content={aiCommentary} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        );
      })()}

      {/* TAB: RENUNGAN HARIAN (SCRAPE e-SH SABDA + CHECKBOX PER PARAGRAF) */}
      {activeTab === 'devotion' && (() => {
        const log = state.devotionLogs?.find((l) => l.date === devotionDate);
        const readSet = new Set(log?.readParagraphs ?? []);

        return (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <input
                type="date"
                value={devotionDate}
                onChange={(e) => setDevotionDate(e.target.value)}
                className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => void handleLoadSabdaDevotion(devotionDate)}
                disabled={devotionLoading}
                className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-600 px-3 text-xs font-bold text-white disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{devotionLoading ? 'Memuat...' : 'Muat Renungan'}</span>
              </button>
            </div>

            {devotionError && (
              <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                <p>{devotionError}</p>
                <a
                  href={buildSabdaDevotionUrl(devotionDate)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold underline"
                >
                  <span>Buka e-Santapan Harian di Browser</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            )}

            {devotionData ? (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="border-b border-slate-100 pb-2.5 dark:border-slate-800">
                  {devotionData.dateLabel && (
                    <p className="text-[11px] font-semibold text-slate-500">
                      {devotionData.dateLabel}
                    </p>
                  )}
                  <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                    {devotionData.title}
                  </h2>
                  {devotionData.passageRef && (
                    <a
                      href={`https://alkitab.sabda.org/passage.php?passage=${encodeURIComponent(devotionData.passageRef)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-amber-700 underline dark:text-amber-400"
                    >
                      <span>Nas: {devotionData.passageRef}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <p className="mt-1 text-[11px] text-slate-500">
                    {readSet.size}/{devotionData.paragraphs.length} bagian dicentang dibaca
                  </p>
                </div>

                <div className="space-y-2.5">
                  {devotionData.paragraphs.map((para, idx) => {
                    const isRead = readSet.has(idx);
                    return (
                      <label
                        key={idx}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl p-2.5 text-xs leading-relaxed transition-colors ${
                          isRead
                            ? 'bg-emerald-50/70 text-slate-700 dark:bg-emerald-950/30 dark:text-slate-300'
                            : 'bg-slate-50/60 dark:bg-slate-800/40'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isRead}
                          onChange={() =>
                            setState((prev) =>
                              toggleDevotionParagraphRead(
                                prev,
                                devotionDate,
                                idx,
                                devotionData.paragraphs.length,
                                {
                                  passageRef: devotionData.passageRef,
                                  title: devotionData.title
                                }
                              )
                            )
                          }
                          className="mt-1 h-4 w-4 shrink-0 accent-emerald-600"
                        />
                        <span className="flex-1 text-[13px] leading-relaxed text-slate-800 dark:text-slate-100">
                          {para}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-white">
                      Yang Didapat dari Renungan
                    </label>
                    <textarea
                      rows={2}
                      value={devotionLearned}
                      onChange={(e) => setDevotionLearned(e.target.value)}
                      placeholder="Kebenaran atau pesan firman yang Anda tangkap..."
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-800 dark:text-white">
                      Komitmen Hari Ini
                    </label>
                    <textarea
                      rows={2}
                      value={devotionCommitment}
                      onChange={(e) => setDevotionCommitment(e.target.value)}
                      placeholder="Langkah ketaatan / aplikasi nyata yang mau dilakukan..."
                      className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const combined = [
                          devotionLearned.trim() ? `Yang Didapat: ${devotionLearned.trim()}` : '',
                          devotionCommitment.trim()
                            ? `Komitmen: ${devotionCommitment.trim()}`
                            : ''
                        ]
                          .filter(Boolean)
                          .join('\n') || devotionReflection.trim();

                        if (!combined) {
                          setToast('Isi minimal Yang Didapat atau Komitmen terlebih dahulu.');
                          return;
                        }

                        setDevotionReflection(combined);
                        setState((prev) =>
                          saveDevotionReflection(prev, devotionDate, combined, {
                            passageRef: devotionData.passageRef,
                            title: devotionData.title
                          })
                        );

                        // Otomatis masuk ke Lesson Learnt kategori "Renungan"
                        const llState = loadLessonLearntState();
                        const renunganCat = llState.categories.find(
                          (c) => c.name.toLowerCase() === 'renungan'
                        );
                        const llRes = addLessonLearntItem(llState, {
                          content: combined,
                          categoryId: renunganCat?.id,
                          newCategoryName: renunganCat ? undefined : 'Renungan',
                          date: devotionDate,
                          source: 'Renungan Harian',
                          situation: `${devotionData.title}${
                            devotionData.passageRef ? ` (${devotionData.passageRef})` : ''
                          }`,
                          actionPlan: devotionCommitment.trim() || undefined,
                          notes: devotionData.sourceUrl
                            ? `Sumber renungan: ${devotionData.sourceUrl}`
                            : undefined
                        });
                        if (llRes.ok) {
                          saveLessonLearntState(llRes.state);
                          setToast('Tersimpan di Renungan & otomatis masuk ke Lesson Learnt (Kategori Renungan)!');
                        } else {
                          setToast('Refleksi renungan tersimpan!');
                        }
                      }}
                      className="min-h-[40px] flex-1 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white"
                    >
                      Simpan &amp; Masuk Lesson Learnt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const combined = [
                          devotionLearned.trim() ? `Yang Didapat: ${devotionLearned.trim()}` : '',
                          devotionCommitment.trim()
                            ? `Komitmen: ${devotionCommitment.trim()}`
                            : ''
                        ]
                          .filter(Boolean)
                          .join('\n') || devotionReflection;
                        setState((prev) =>
                          saveDevotionOffline(prev, devotionDate, {
                            passageRef: devotionData.passageRef,
                            title: devotionData.title,
                            paragraphs: devotionData.paragraphs,
                            reflection: combined
                          })
                        );
                        setToast('Isi renungan disimpan untuk dibaca offline!');
                      }}
                      className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-amber-600 px-3 text-xs font-bold text-white"
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>Simpan Offline</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const shareText = [
                          'Yuk luangkan waktu sejenak membaca renungan hari ini!',
                          '',
                          `*${devotionData.title}* (${devotionData.dateLabel || devotionDate})`,
                          devotionData.passageRef ? `Bacaan: ${devotionData.passageRef}` : '',
                          '',
                          'Baca renungan lengkapnya di sini:',
                          devotionData.sourceUrl || buildSabdaDevotionUrl(devotionDate)
                        ]
                          .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
                          .join('\n');

                        if (typeof navigator !== 'undefined' && navigator.share) {
                          try {
                            await navigator.share({
                              title: devotionData.title,
                              text: shareText
                            });
                            return;
                          } catch {
                            // fallback ke copy clipboard
                          }
                        }
                        const ok = await copyTextToClipboard(shareText);
                        setToast(
                          ok
                            ? 'Ajakan & link sumber renungan tersalin! Siap dibagikan.'
                            : 'Gagal menyalin teks ajakan.'
                        );
                      }}
                      className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl border border-indigo-300 bg-indigo-50 px-3 text-xs font-bold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span>Share Renungan</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              !devotionLoading &&
              !devotionError && (
                <EmptyState
                  icon={<Sparkles className="h-6 w-6" />}
                  title="Renungan Harian (e-Santapan Harian SABDA)"
                  description="Ketuk 'Muat Renungan' untuk membaca renungan hari ini (tidak tersimpan otomatis kecuali Anda menekan Simpan Renungan)."
                />
              )
            )}

            {/* Daftar Renungan yang Disimpan Offline oleh User */}
            {(state.devotionLogs ?? []).filter((d) => d.savedParagraphs && d.savedParagraphs.length > 0).length > 0 && (
              <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Renungan Tersimpan Offline
                </h3>
                {(state.devotionLogs ?? [])
                  .filter((d) => d.savedParagraphs && d.savedParagraphs.length > 0)
                  .map((savedDev) => (
                    <div
                      key={savedDev.date}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 text-xs dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setDevotionDate(savedDev.date);
                          setDevotionData({
                            dateLabel: formatDisplayDate(savedDev.date),
                            passageRef: savedDev.passageRef,
                            title: savedDev.title,
                            paragraphs: savedDev.savedParagraphs ?? [],
                            sourceUrl: buildSabdaDevotionUrl(savedDev.date)
                          });
                          setDevotionReflection(savedDev.personalReflection ?? '');
                          setDevotionError(null);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate font-bold text-slate-900 dark:text-white">
                          {savedDev.title}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {formatDisplayDate(savedDev.date)} • {savedDev.passageRef}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => deleteSavedDevotion(prev, savedDev.date))
                        }
                        className="text-rose-600"
                        aria-label="Hapus renungan tersimpan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
              </section>
            )}
          </div>
        );
      })()}

      {/* TAB 3: PANDUAN DETERMINISTIK */}
      {activeTab === 'guide' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">
                Panduan Baca Alkitab (Deterministik)
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              Isi form singkat di bawah untuk mendapatkan urutan kitab yang cocok
              sesuai pengalaman Anda.
            </p>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                1. Pengalaman Membaca Alkitab
              </label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value as ReaderExperience)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="new">Baru pertama kali / pemula</option>
                <option value="occasional">Sudah pernah, tapi jarang / terputus</option>
                <option value="regular">Sudah rutin membaca</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                2. Fokus / Tujuan Saat Ini
              </label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as ReadingGoal)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
              >
                <option value="know_jesus">Mengenal pribadi & karya Yesus</option>
                <option value="daily_wisdom">Hikmat praktis sehari-hari</option>
                <option value="big_picture">Gambaran besar sejarah Alkitab</option>
                <option value="church_life">Pertumbuhan karakter & jemaat</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 p-4 text-white space-y-3">
            <h3 className="text-base font-bold text-amber-300">{guide.title}</h3>
            <p className="text-xs leading-relaxed text-slate-200">{guide.overview}</p>

            <div className="space-y-2.5 pt-1">
              {guide.steps.map((step, idx) => (
                <div
                  key={step.bookId}
                  className="rounded-xl bg-slate-800/90 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">
                      {idx + 1}. Kitab {step.bookName} (Pasal {step.suggestedStartChapter})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        openAddForm(step.bookId, step.suggestedStartChapter)
                      }
                      className="min-h-[34px] shrink-0 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 active:bg-amber-400"
                    >
                      Catat Kitab Ini
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {step.reason}
                  </p>
                </div>
              ))}
            </div>

            <ul className="list-disc space-y-1 pl-4 text-xs text-slate-300">
              {guide.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* TAB: ARGUMEN & BUKTI KEBENARAN ALKITAB */}
      {activeTab === 'evidence' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1 sm:grid-cols-4 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setEvidenceTopic('gospel')}
              className={`min-h-[38px] rounded-xl px-1.5 text-[10px] font-bold transition-colors ${
                evidenceTopic === 'gospel'
                  ? 'bg-white text-amber-800 shadow-2xs dark:bg-slate-900 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              1. Bukti Injil
            </button>
            <button
              type="button"
              onClick={() => setEvidenceTopic('comparison')}
              className={`min-h-[38px] rounded-xl px-1.5 text-[10px] font-bold transition-colors ${
                evidenceTopic === 'comparison'
                  ? 'bg-white text-amber-800 shadow-2xs dark:bg-slate-900 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              2. Injil vs Quran
            </button>
            <button
              type="button"
              onClick={() => setEvidenceTopic('doctrine')}
              className={`min-h-[38px] rounded-xl px-1.5 text-[10px] font-bold transition-colors ${
                evidenceTopic === 'doctrine'
                  ? 'bg-white text-amber-800 shadow-2xs dark:bg-slate-900 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              3. Aliran Doktrin
            </button>
            <button
              type="button"
              onClick={() => setEvidenceTopic('canon')}
              className={`min-h-[38px] rounded-xl px-1.5 text-[10px] font-bold transition-colors ${
                evidenceTopic === 'canon'
                  ? 'bg-white text-amber-800 shadow-2xs dark:bg-slate-900 dark:text-amber-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              4. Kanonisasi
            </button>
          </div>

          {(() => {
            const title =
              evidenceTopic === 'comparison'
                ? QURAN_GOSPEL_COMPARISON_TITLE
                : evidenceTopic === 'doctrine'
                  ? CHURCH_DOCTRINES_TITLE
                  : evidenceTopic === 'canon'
                    ? CANONIZATION_TITLE
                    : GOSPEL_EVIDENCE_TITLE;
            const intro =
              evidenceTopic === 'comparison'
                ? QURAN_GOSPEL_COMPARISON_INTRO
                : evidenceTopic === 'doctrine'
                  ? CHURCH_DOCTRINES_INTRO
                  : evidenceTopic === 'canon'
                    ? CANONIZATION_INTRO
                    : GOSPEL_EVIDENCE_INTRO;
            const summaryPoints =
              evidenceTopic === 'comparison'
                ? QURAN_GOSPEL_COMPARISON_SUMMARY
                : evidenceTopic === 'doctrine'
                  ? CHURCH_DOCTRINES_SUMMARY
                  : evidenceTopic === 'canon'
                    ? CANONIZATION_SUMMARY
                    : GOSPEL_EVIDENCE_SUMMARY;
            const sections =
              evidenceTopic === 'comparison'
                ? QURAN_GOSPEL_COMPARISON_SECTIONS
                : evidenceTopic === 'doctrine'
                  ? CHURCH_DOCTRINES_SECTIONS
                  : evidenceTopic === 'canon'
                    ? CANONIZATION_SECTIONS
                    : GOSPEL_EVIDENCE_SECTIONS;

            return (
              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {title}
                    </h2>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {intro}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    TERREFERENSI
                  </span>
                </div>

                {evidenceTopic === 'comparison' &&
                  activeQuranGrant &&
                  !authSession?.isAdmin &&
                  !authSession?.canGenerateQuranQr && (
                    <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-[11px] font-bold text-indigo-900 dark:border-indigo-900/50 dark:bg-indigo-950/30 dark:text-indigo-200">
                      <span>Akses QR 1 Jam Aktif</span>
                      <span className="font-mono">
                        ⏱ {formatRemainingCountdown(activeQuranGrant.expiresAtMs, qrNowMs)}
                      </span>
                    </div>
                  )}

                {evidenceTopic === 'comparison' && !hasQuranQrAccess ? (
                  <QuranComparisonLockCard
                    onUnlocked={() => setQrNowMs(Date.now())}
                  />
                ) : (
                  <>
                {/* Pemberitahuan Konten Sensitif & Hak Pembaca (Opt-In) */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200">
                  {SENSITIVE_CONTENT_NOTICE}
                </div>

                {/* Ringkasan Inti (TL;DR 4 Poin) */}
                <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
                  <p className="text-[11px] font-extrabold text-amber-900 dark:text-amber-200">
                    Ringkasan Inti (Baca Cepat):
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-800 dark:text-slate-100">
                    {summaryPoints.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </div>

                <ChristianReadingDisclaimer
                  sourceLabel="Standar Kebenaran: Alkitab · Referensi Sejarah, Manuskrip, & Arkeologi Terverifikasi"
                  showEvidenceButton={false}
                />

                <div className="space-y-2.5">
                  <details className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/25">
                    <summary className="cursor-pointer text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                      {CHURCH_TEACHING_CONTRAST.heading} (Ketuk untuk baca)
                    </summary>
                    <div className="mt-2">
                      <SimpleMarkdown content={CHURCH_TEACHING_CONTRAST.body} />
                    </div>
                  </details>

                  <details className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 dark:border-rose-900/50 dark:bg-rose-950/25">
                    <summary className="cursor-pointer text-xs font-extrabold text-rose-800 dark:text-rose-300">
                      {CREDIBLE_SOURCE_WARNING.heading} (Ketuk untuk baca)
                    </summary>
                    <div className="mt-2">
                      <SimpleMarkdown content={CREDIBLE_SOURCE_WARNING.body} />
                    </div>
                  </details>

                  {sections.map((sec) => (
                    <details
                      key={sec.heading}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <summary className="cursor-pointer text-xs font-extrabold text-amber-800 dark:text-amber-300">
                        {sec.heading}
                      </summary>
                      <div className="mt-2 space-y-2">
                        <SimpleMarkdown content={sec.body} />
                        {sec.references && sec.references.length > 0 && (
                          <div className="border-t border-slate-200/80 pt-2 dark:border-slate-700/70">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                              Sumber / Referensi:
                            </p>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-slate-600 dark:text-slate-300">
                              {sec.references.map((ref) => (
                                <li key={ref}>{ref}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </details>
                  ))}

                  {evidenceTopic === 'canon' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEvidenceTopic('gospel');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 text-xs font-bold text-white active:bg-amber-700"
                    >
                      <span>Buka Bagian 1. Bukti Injil →</span>
                    </button>
                  )}
                </div>
                  </>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB: INFO GEREJA (DIREKTORI KURASI + FILTER KOTA) */}
      {activeTab === 'churches' && (() => {
        const allChurches = state.churches ?? [];
        const cities = Array.from(
          new Set(allChurches.map((c) => c.city).filter((x): x is string => Boolean(x)))
        ).sort();
        const q = churchSearch.trim().toLowerCase();
        const churches = allChurches.filter((c) => {
          if (churchCityFilter !== 'all' && c.city !== churchCityFilter) return false;
          if (!q) return true;
          return (
            c.name.toLowerCase().includes(q) ||
            (c.denomination ?? '').toLowerCase().includes(q) ||
            (c.city ?? '').toLowerCase().includes(q) ||
            (c.location ?? '').toLowerCase().includes(q) ||
            c.schedules.some(
              (s) =>
                s.label.toLowerCase().includes(q) ||
                s.day.toLowerCase().includes(q) ||
                s.time.toLowerCase().includes(q)
            )
          );
        });

        return (
          <div className="space-y-3 pb-16">
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Direktori Gereja (Website, Instagram, Alamat &amp; Jadwal)
                </h2>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Daftar gereja lintas denominasi (saat ini tersedia wilayah Bandung: GRII, GKI, GII, HKBP, GBI). Jadwal dapat berubah sewaktu-waktu sesuai warta resmi masing-masing gereja.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  value={churchCityFilter}
                  onChange={(e) => setChurchCityFilter(e.target.value)}
                  className="min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  aria-label="Filter Kota Gereja"
                >
                  <option value="all">Semua Kota ({allChurches.length})</option>
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      Kota {city}
                    </option>
                  ))}
                </select>
                <div className="relative sm:col-span-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={churchSearch}
                    onChange={(e) => setChurchSearch(e.target.value)}
                    placeholder="Cari nama gereja, aliran (HKBP/GKI/GRII/GII/GBI), atau alamat..."
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {churches.length === 0 ? (
              <EmptyState
                icon={<BookOpen className="h-6 w-6" />}
                title="Tidak ada gereja yang cocok"
                description="Ubah filter kota atau kata kunci pencarian Anda."
              />
            ) : (
              <div className="space-y-2.5">
                {churches.map((c) => (
                  <div
                    key={c.id}
                    className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {c.city && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              {c.city}
                            </span>
                          )}
                          {c.denomination && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {c.denomination}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                          {c.name}
                        </h3>
                        {c.location && (
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              `${c.name} ${c.location}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-0.5 inline-flex items-start gap-1 text-[11px] font-medium text-emerald-700 underline decoration-emerald-300 dark:text-emerald-300"
                          >
                            <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            <span>{c.location} (Buka Google Maps)</span>
                            <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                          </a>
                        )}
                      </div>
                      {!c.isBuiltIn && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditChurch(c)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            aria-label={`Edit ${c.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setState((prev) => deleteChurchInfo(prev, c.id));
                              setToast('Info gereja dihapus.');
                            }}
                            className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            aria-label={`Hapus ${c.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {(c.instagramUrl || c.websiteUrl) && (
                      <div className="flex flex-wrap gap-1.5">
                        {c.instagramUrl && (
                          <a
                            href={c.instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-pink-50 px-2.5 py-1 text-[11px] font-bold text-pink-700 dark:bg-pink-950/40 dark:text-pink-300"
                          >
                            <span>Instagram</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {c.websiteUrl && (
                          <a
                            href={c.websiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                          >
                            <span>Website</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    )}

                    {c.schedules.length > 0 && (
                      <div className="space-y-1 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                          Jadwal Ibadah:
                        </p>
                        {c.schedules.map((s) => (
                          <div
                            key={s.id}
                            className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-700 dark:text-slate-200"
                          >
                            <span className="font-semibold">{s.label}</span>
                            <span className="text-slate-600 dark:text-slate-300">
                              {s.day} · {s.time}
                              {s.note ? ` (${s.note})` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {c.notes && (
                      <p className="text-[11px] italic text-slate-600 dark:text-slate-300">
                        {c.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <BottomSheet
              open={churchSheetOpen}
              onClose={() => setChurchSheetOpen(false)}
              title={editingChurch ? 'Edit Info Gereja' : 'Tambah Info Gereja'}
            >
              <form onSubmit={handleSaveChurch} className="space-y-2.5 text-xs">
                {churchError && (
                  <p className="rounded-xl bg-rose-50 p-2 text-rose-700">{churchError}</p>
                )}
                <input
                  type="text"
                  value={churchName}
                  onChange={(e) => setChurchName(e.target.value)}
                  placeholder="Nama Gereja (wajib)"
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={churchDenom}
                    onChange={(e) => setChurchDenom(e.target.value)}
                    placeholder="Sinode / Aliran (opsional)"
                    className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={churchLoc}
                    onChange={(e) => setChurchLoc(e.target.value)}
                    placeholder="Kota / Lokasi (opsional)"
                    className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={churchIg}
                    onChange={(e) => setChurchIg(e.target.value)}
                    placeholder="Instagram (@akun atau URL)"
                    className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={churchWeb}
                    onChange={(e) => setChurchWeb(e.target.value)}
                    placeholder="Website (opsional)"
                    className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="space-y-1.5 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      Jadwal Ibadah
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setChurchSchedules((prev) => [
                          ...prev,
                          { label: 'Kebaktian Umum', day: 'Minggu', time: '', note: '' }
                        ])
                      }
                      className="text-[11px] font-bold text-amber-600"
                    >
                      + Tambah Jadwal
                    </button>
                  </div>
                  {churchSchedules.map((sch, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        value={sch.label}
                        onChange={(e) =>
                          setChurchSchedules((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Jenis (KU 1)"
                        className="min-h-[34px] rounded-lg border border-slate-200 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <input
                        type="text"
                        value={sch.day}
                        onChange={(e) =>
                          setChurchSchedules((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, day: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Hari"
                        className="min-h-[34px] rounded-lg border border-slate-200 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <div className="flex gap-1">
                        <input
                          type="text"
                          value={sch.time}
                          onChange={(e) =>
                            setChurchSchedules((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, time: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Jam"
                          className="min-h-[34px] w-full rounded-lg border border-slate-200 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        {churchSchedules.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setChurchSchedules((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="px-1 text-rose-500"
                            aria-label="Hapus baris jadwal"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={churchNotes}
                  onChange={(e) => setChurchNotes(e.target.value)}
                  placeholder="Catatan tambahan (opsional)"
                  className="w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />

                <button
                  type="submit"
                  className="min-h-[44px] w-full rounded-xl bg-amber-600 font-bold text-white"
                >
                  Simpan Info Gereja
                </button>
              </form>
            </BottomSheet>
          </div>
        );
      })()}

      {/* Floating Add Button */}
      <button
        type="button"
        onClick={() => openAddForm()}
        className="fixed bottom-20 right-4 z-20 flex h-14 items-center gap-2 rounded-full bg-amber-600 px-5 text-sm font-semibold text-white shadow-lg active:scale-95 active:bg-amber-700 sm:right-[calc(50%-15rem)]"
        aria-label="Catat Baca Alkitab"
      >
        <Plus className="h-5 w-5" />
        <span>Catat</span>
      </button>

      {/* FORM CATAT BACAAN BOTTOM SHEET */}
      <BottomSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Form Catatan Baca Alkitab"
      >
        <form onSubmit={handleSubmitForm} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Tanggal Baca
            </label>
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Pilih Kitab */}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Kitab
            </label>
            <select
              value={bookId}
              onChange={(e) => handleBookChange(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900"
            >
              <optgroup label="Perjanjian Baru (27 Kitab)">
                {BIBLE_BOOKS.filter((b) => b.testament === 'PB').map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.chapters} pasal)
                  </option>
                ))}
              </optgroup>
              <optgroup label="Perjanjian Lama (39 Kitab)">
                {BIBLE_BOOKS.filter((b) => b.testament === 'PL').map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.chapters} pasal)
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Info Otomatis Kitab + Hyperlink */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1.5 text-xs text-slate-700 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-slate-200">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-amber-900 dark:text-amber-300">
                Info Kitab {selectedBook.name}
              </span>
              <a
                href={previewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-sky-700 underline dark:text-sky-400"
              >
                <span>Buka di Alkitab SABDA</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p>
              <span className="font-semibold">Penulis:</span> {selectedBook.author}
            </p>
            <p>
              <span className="font-semibold">Perkiraan Tahun:</span>{' '}
              {selectedBook.writtenYear}
            </p>
            <p>
              <span className="font-semibold">Konteks Sejarah:</span>{' '}
              {selectedBook.historicalContext}
            </p>
            <p>
              <span className="font-semibold">Posisi Geografis:</span>{' '}
              {selectedBook.geographicalContext}
            </p>
          </div>

          {/* Pasal & Ayat */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Pasal Awal
              </label>
              <input
                type="number"
                min={1}
                max={selectedBook.chapters}
                value={chapterStart}
                onChange={(e) => {
                  const val = Math.max(1, Number(e.target.value) || 1);
                  setChapterStart(val);
                  if (chapterEnd < val) setChapterEnd(val);
                }}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Pasal Akhir
              </label>
              <input
                type="number"
                min={chapterStart}
                max={selectedBook.chapters}
                value={chapterEnd}
                onChange={(e) =>
                  setChapterEnd(Math.max(chapterStart, Number(e.target.value) || chapterStart))
                }
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">
                Ayat (Opsional)
              </label>
              <input
                type="text"
                value={verseRange}
                onChange={(e) => setVerseRange(e.target.value)}
                placeholder="mis. 1-14"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>

          {/* Terjemahan & Judul Perikop */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Terjemahan (Opsional)
              </label>
              <input
                type="text"
                value={translation}
                onChange={(e) => setTranslation(e.target.value)}
                placeholder="Mis. TB, TB2, NIV, ESV"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Topik / Kategori
              </label>
              <select
                value={selectedCatId}
                onChange={(e) => setSelectedCatId(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {state.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value={NEW_CATEGORY_OPTION}>+ Topik Baru...</option>
              </select>
            </div>
          </div>

          {selectedCatId === NEW_CATEGORY_OPTION && (
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nama topik baru..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Judul Perikop
            </label>
            <input
              type="text"
              value={pericopeTitle}
              onChange={(e) => setPericopeTitle(e.target.value)}
              placeholder="Mis. Pemberitahuan tentang Kelahiran Yesus"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Ayat Berkesan (Opsional)
            </label>
            <textarea
              rows={2}
              value={verseText}
              onChange={(e) => setVerseText(e.target.value)}
              placeholder="Salin atau tulis ayat yang paling berkesan..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Ringkasan / Renungan
            </label>
            <textarea
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Apa yang dipelajari dari bacaan ini?"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          {/* Sumber Link Eksternal (IG, YouTube, Artikel) */}
          <div className="space-y-2 rounded-xl border border-slate-200 p-3">
            <label className="block text-xs font-semibold text-slate-700">
              Link Sumber Terkait (IG / YouTube / Artikel — Opsional)
            </label>
            {links.map((l, idx) => (
              <div
                key={`${l.url}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs"
              >
                <span className="truncate font-medium text-slate-700">
                  {l.label}: {l.url}
                </span>
                <button
                  type="button"
                  onClick={() => setLinks((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={linkLabelInput}
                onChange={(e) => setLinkLabelInput(e.target.value)}
                placeholder="Label (mis. Reels IG / Khotbah)"
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs"
              />
              <input
                type="url"
                value={linkUrlInput}
                onChange={(e) => setLinkUrlInput(e.target.value)}
                placeholder="https://..."
                className="min-h-[40px] rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleAddExternalLink}
              className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 active:bg-slate-100"
            >
              + Tambah Link Lain
            </button>
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white active:bg-amber-700"
          >
            Simpan Catatan Bacaan
          </button>
        </form>
      </BottomSheet>

      {/* BOOK DETAIL BOTTOM SHEET */}
      <BottomSheet
        open={Boolean(inspectBook)}
        onClose={() => setInspectBook(null)}
        title={inspectBook ? `Kitab ${inspectBook.name}` : 'Info Kitab'}
      >
        {inspectBook && (
          <div className="space-y-3 text-sm text-slate-700">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold">
                {inspectBook.testament === 'PL'
                  ? 'Perjanjian Lama'
                  : 'Perjanjian Baru'}
              </span>
              <span className="rounded-md bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
                {inspectBook.chapters} Pasal
              </span>
            </div>

            <div className="space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed">
              <p>
                <span className="font-bold text-slate-900">Penulis:</span>{' '}
                {inspectBook.author}
              </p>
              <p>
                <span className="font-bold text-slate-900">Perkiraan Tahun:</span>{' '}
                {inspectBook.writtenYear}
              </p>
              <p>
                <span className="font-bold text-slate-900">Konteks Sejarah:</span>{' '}
                {inspectBook.historicalContext}
              </p>
              <p className="flex items-start gap-1.5">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  <span className="font-bold text-slate-900">Posisi Geografis:</span>{' '}
                  {inspectBook.geographicalContext}
                </span>
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <a
                href={buildBiblePassageUrl(inspectBook.name, 1)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800"
              >
                <span>Baca di SABDA</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => {
                  const target = inspectBook.id;
                  setInspectBook(null);
                  openAddForm(target, 1);
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-amber-600 text-xs font-semibold text-white active:bg-amber-700"
              >
                Catat Kitab Ini
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* CATEGORY MANAGER SHEET */}
      <BottomSheet
        open={catManagerOpen}
        onClose={() => setCatManagerOpen(false)}
        title="Kelola Topik Renungan"
      >
        <div className="space-y-4">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={catInputName}
              onChange={(e) => setCatInputName(e.target.value)}
              placeholder="Tambah topik baru..."
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-3.5 text-sm"
            />
            <button
              type="submit"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white"
            >
              <FolderPlus className="h-4 w-4" />
              <span>Tambah</span>
            </button>
          </form>

          {catError && (
            <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {catError}
            </div>
          )}

          <div className="space-y-2">
            {state.categories.map((cat) => {
              const count = categoryCounts.get(cat.id) ?? 0;
              return (
                <div
                  key={cat.id}
                  className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{cat.name}</p>
                    <p className="text-xs text-slate-500">{count} catatan</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-rose-600 active:bg-rose-50"
                    aria-label={`Hapus topik ${cat.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={Boolean(actionEntry)}
        onClose={() => setActionEntry(null)}
        title={
          actionEntry
            ? `${getBibleBookById(actionEntry.bookId)?.name ?? actionEntry.bookId} ${actionEntry.chapterStart}${
                actionEntry.chapterEnd > actionEntry.chapterStart ? `–${actionEntry.chapterEnd}` : ''
              }${actionEntry.verseRange ? `:${actionEntry.verseRange}` : ''}`
            : 'Detail Bacaan'
        }
      >
        {actionEntry && (() => {
          const book = getBibleBookById(actionEntry.bookId);
          return (
            <div className="space-y-3">
              {actionEntry.pericopeTitle && (
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {actionEntry.pericopeTitle}
                </h3>
              )}
              {actionEntry.verseText && (
                <blockquote className="border-l-2 border-amber-400 pl-3 text-xs italic leading-relaxed text-slate-600 dark:text-slate-300">
                  “{actionEntry.verseText}”
                </blockquote>
              )}
              {actionEntry.summary && (
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {actionEntry.summary}
                </p>
              )}
              {actionEntry.externalLinks.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {actionEntry.externalLinks.map((lnk) => (
                    <a
                      key={lnk.id}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-sky-700 dark:border-slate-700 dark:bg-slate-800 dark:text-sky-300"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span className="max-w-[200px] truncate">{lnk.label}</span>
                    </a>
                  ))}
                </div>
              )}
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  {book && (
                    <button
                      type="button"
                      onClick={() => {
                        setInspectBook(book);
                        setActionEntry(null);
                      }}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Info className="h-3.5 w-3.5 text-amber-600" />
                      <span>Info Kitab</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const target = actionEntry;
                      setActionEntry(null);
                      openEditForm(target);
                    }}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                  >
                    <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Edit</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDeletingEntry(actionEntry);
                    setActionEntry(null);
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-rose-50 px-3 text-xs font-semibold text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          );
        })()}
      </BottomSheet>

      {/* QUICK NOTE FROM HOLD/TAP VERSE */}
      <BottomSheet
        open={Boolean(quickNoteTarget)}
        onClose={() => setQuickNoteTarget(null)}
        title="Catatan Cepat Ayat"
      >
        {quickNoteTarget && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickNoteText.trim()) {
                setToast('Tulis catatan Anda terlebih dahulu.');
                return;
              }
              const res = addBibleEntry(state, {
                bookId: quickNoteTarget.bookId,
                chapterStart: quickNoteTarget.chapter,
                chapterEnd: quickNoteTarget.chapter,
                verseRange: String(quickNoteTarget.verse),
                pericopeTitle: quickNoteTarget.heading ?? '',
                verseText: quickNoteTarget.text,
                summary: quickNoteText,
                translation: 'TB',
                categoryId: quickNoteCatId || state.categories[0]?.id
              });
              if (res.ok) {
                setState(res.state);
                setQuickNoteTarget(null);
                setToast('Catatan cepat ayat tersimpan!');
              }
            }}
            className="space-y-3"
          >
            <div className="rounded-xl bg-amber-50/70 p-2.5 text-xs dark:bg-amber-950/30">
              <p className="font-bold text-amber-800 dark:text-amber-300">
                {getBibleBookById(quickNoteTarget.bookId)?.name} {quickNoteTarget.chapter}:
                {quickNoteTarget.verse}
                {quickNoteTarget.heading ? ` — ${quickNoteTarget.heading}` : ''}
              </p>
              <p className="mt-1 line-clamp-3 text-[11px] italic text-slate-600 dark:text-slate-300">
                &ldquo;{quickNoteTarget.text}&rdquo;
              </p>
            </div>
            <select
              value={quickNoteCatId}
              onChange={(e) => setQuickNoteCatId(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <textarea
              rows={3}
              value={quickNoteText}
              onChange={(e) => setQuickNoteText(e.target.value)}
              placeholder="Tulis catatan / renungan singkat Anda untuk ayat ini..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
              autoFocus
            />
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-xl bg-amber-600 text-xs font-bold text-white"
            >
              Simpan Catatan Cepat
            </button>
          </form>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deletingEntry)}
        title="Hapus Catatan Baca Alkitab?"
        message="Catatan yang dihapus tidak dapat dikembalikan."
        confirmLabel="Hapus"
        destructive
        onConfirm={() => {
          if (deletingEntry) {
            setState((prev) => deleteBibleEntry(prev, deletingEntry.id));
            setDeletingEntry(null);
            setToast('Catatan dihapus.');
          }
        }}
        onCancel={() => setDeletingEntry(null)}
      />
    </div>
  );
}
