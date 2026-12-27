import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Copy,
  FolderInput,
  FolderPlus,
  Info,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Tags,
  Trash2,
  X
} from 'lucide-react';
import {
  addCategory,
  type Category
} from '@shared/categories/categoryService';
import {
  formatDisplayDate,
  getTodayIsoDate,
  STANDARD_TIME_FILTERS,
  type TimeFilter
} from '@shared/date/dateUtils';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { EmptyState } from '@shared/ui/EmptyState';
import { FilterChips } from '@shared/ui/FilterChips';
import {
  addLessonLearntItem,
  DEFAULT_LESSON_EMOTIONS,
  DEFAULT_LESSON_SOURCES,
  deleteLessonLearntCategory,
  deleteLessonLearntItem,
  duplicateLessonLearntToday,
  loadLessonLearntState,
  moveLessonLearntToCategory,
  queryLessonLearntGroups,
  saveLessonLearntState,
  updateLessonLearntItem
} from './lessonLearntService';
import type { LessonLearntItem, LessonLearntState } from './types';

const NEW_CATEGORY_OPTION = '__new__';
const NEW_SOURCE_OPTION = '__new_src__';

export function LessonLearntScreen() {
  const [state, setState] = useState<LessonLearntState>(() => loadLessonLearntState());
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('1d');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilterId, setCategoryFilterId] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionItem, setActionItem] = useState<LessonLearntItem | null>(null);

  // Add / Edit BottomSheet state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LessonLearntItem | null>(null);
  const [draftContent, setDraftContent] = useState('');
  const [draftDate, setDraftDate] = useState(() => getTodayIsoDate());
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [selectedSource, setSelectedSource] = useState<string>(DEFAULT_LESSON_SOURCES[0]);
  const [newSourceName, setNewSourceName] = useState('');
  const [draftSourcePerson, setDraftSourcePerson] = useState('');
  const [draftLocation, setDraftLocation] = useState('');
  const [draftSituation, setDraftSituation] = useState('');
  const [draftEmotion, setDraftEmotion] = useState('');
  const [draftActionPlan, setDraftActionPlan] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [cueInfoOpen, setCueInfoOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Move Category Sheet state
  const [movingItem, setMovingItem] = useState<LessonLearntItem | null>(null);

  // Category Manager Sheet state
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [catInputName, setCatInputName] = useState('');
  const [catError, setCatError] = useState<string | null>(null);

  // Confirm Delete Dialog state
  const [deletingItem, setDeletingItem] = useState<LessonLearntItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    saveLessonLearntState(state);
  }, [state]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of state.categories) map.set(c.id, c);
    return map;
  }, [state.categories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of state.items) {
      counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [state.items]);

  const availableSources = useMemo(
    () =>
      state.sources && state.sources.length > 0
        ? state.sources
        : DEFAULT_LESSON_SOURCES,
    [state.sources]
  );

  const groups = useMemo(
    () =>
      queryLessonLearntGroups(state, {
        timeFilter,
        searchQuery,
        categoryFilterId,
        sourceFilter
      }),
    [state, timeFilter, searchQuery, categoryFilterId, sourceFilter]
  );

  const openAddSheet = () => {
    setEditingItem(null);
    setDraftContent('');
    setDraftDate(getTodayIsoDate());
    setSelectedCatId(state.categories[0]?.id ?? NEW_CATEGORY_OPTION);
    setNewCategoryName('');
    setSelectedSource(availableSources[0] ?? DEFAULT_LESSON_SOURCES[0]);
    setNewSourceName('');
    setDraftSourcePerson('');
    setDraftLocation('');
    setDraftSituation('');
    setDraftEmotion('');
    setDraftActionPlan('');
    setDraftNotes('');
    setCueInfoOpen(false);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditSheet = (item: LessonLearntItem) => {
    setEditingItem(item);
    setDraftContent(item.content);
    setDraftDate(item.date);
    setSelectedCatId(item.categoryId);
    setNewCategoryName('');
    setSelectedSource(item.source ?? DEFAULT_LESSON_SOURCES[0]);
    setNewSourceName('');
    setDraftSourcePerson(item.sourcePerson ?? '');
    setDraftLocation(item.location ?? '');
    setDraftSituation(item.situation ?? '');
    setDraftEmotion(item.emotion ?? '');
    setDraftActionPlan(item.actionPlan ?? '');
    setDraftNotes(item.notes ?? '');
    setCueInfoOpen(false);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (editingItem) {
      let targetCatId = selectedCatId;
      let nextState = state;

      if (selectedCatId === NEW_CATEGORY_OPTION) {
        const catRes = addCategory(state.categories, newCategoryName);
        if (!catRes.ok && catRes.category) {
          targetCatId = catRes.category.id;
        } else if (!catRes.ok || !catRes.category) {
          setFormError(catRes.error ?? 'Gagal membuat kategori baru.');
          return;
        } else {
          nextState = { ...state, categories: catRes.categories };
          targetCatId = catRes.category.id;
        }
      }

      const res = updateLessonLearntItem(nextState, editingItem.id, {
        content: draftContent,
        categoryId: targetCatId,
        source: selectedSource === NEW_SOURCE_OPTION ? undefined : selectedSource,
        newSourceName:
          selectedSource === NEW_SOURCE_OPTION ? newSourceName : undefined,
        sourcePerson: draftSourcePerson,
        location: draftLocation,
        situation: draftSituation,
        emotion: draftEmotion,
        actionPlan: draftActionPlan,
        notes: draftNotes,
        date: draftDate
      });
      if (!res.ok) {
        setFormError(res.error ?? 'Gagal memperbarui lesson learnt.');
        return;
      }
      setState(res.state);
      setEditorOpen(false);
      setToastMessage('Lesson learnt diperbarui.');
      return;
    }

    const res = addLessonLearntItem(state, {
      content: draftContent,
      date: draftDate,
      categoryId: selectedCatId === NEW_CATEGORY_OPTION ? undefined : selectedCatId,
      newCategoryName:
        selectedCatId === NEW_CATEGORY_OPTION ? newCategoryName : undefined,
      source: selectedSource === NEW_SOURCE_OPTION ? undefined : selectedSource,
      newSourceName:
        selectedSource === NEW_SOURCE_OPTION ? newSourceName : undefined,
      sourcePerson: draftSourcePerson,
      location: draftLocation,
      situation: draftSituation,
      emotion: draftEmotion,
      actionPlan: draftActionPlan,
      notes: draftNotes
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Gagal menambah lesson learnt.');
      return;
    }

    setState(res.state);
    setEditorOpen(false);
    setToastMessage('Lesson learnt tersimpan.');
  };

  const handleDuplicate = (item: LessonLearntItem) => {
    const res = duplicateLessonLearntToday(state, item.id);
    if (res.ok) {
      setState(res.state);
      setToastMessage('Diduplikasi ke hari ini.');
    }
  };

  const handleMoveCategory = (targetCategoryId: string) => {
    if (!movingItem) return;
    const res = moveLessonLearntToCategory(state, movingItem.id, targetCategoryId);
    if (res.ok) {
      setState(res.state);
      setToastMessage('Berhasil dipindahkan ke kategori baru.');
    }
    setMovingItem(null);
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    setState((prev) => deleteLessonLearntItem(prev, deletingItem.id));
    setDeletingItem(null);
    setToastMessage('Lesson learnt dihapus.');
  };

  const handleAddCategoryInManager = (e: React.FormEvent) => {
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

  const handleDeleteCategory = (categoryId: string) => {
    setCatError(null);
    const res = deleteLessonLearntCategory(state, categoryId);
    if (!res.ok) {
      setCatError(res.error ?? 'Kategori tidak dapat dihapus.');
      return;
    }
    setState(res.state);
    if (categoryFilterId === categoryId) {
      setCategoryFilterId('all');
    }
  };

  return (
    <div className="space-y-4">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Compact Filter Toggle & Category Button */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFiltersOpen((o) => !o)}
          className={`flex min-h-[38px] flex-1 items-center justify-between rounded-xl border px-3 text-xs font-medium ${
            filtersOpen ||
            searchQuery ||
            categoryFilterId !== 'all' ||
            sourceFilter !== 'all'
              ? 'border-indigo-500 bg-indigo-50/50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-300'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {searchQuery
                ? `Cari: "${searchQuery}"`
                : `Filter (${STANDARD_TIME_FILTERS.find((f) => f.value === timeFilter)?.label})`}
            </span>
          </span>
          <span className="text-[10px] font-bold">{filtersOpen ? '▲' : '▼'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setCatError(null);
            setCatManagerOpen(true);
          }}
          className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
        >
          <Tags className="h-3.5 w-3.5 text-indigo-600" />
          <span>Kategori</span>
        </button>
      </div>

      {filtersOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari lesson learnt lintas tanggal..."
              className="min-h-[36px] w-full rounded-lg border border-slate-200 pl-8 pr-8 text-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {!searchQuery.trim() && (
            <FilterChips
              options={STANDARD_TIME_FILTERS}
              selected={timeFilter}
              onChange={setTimeFilter}
            />
          )}

          <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setCategoryFilterId('all')}
              className={`min-h-[30px] shrink-0 rounded-md px-2.5 text-[11px] font-medium ${
                categoryFilterId === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 text-slate-600'
              }`}
            >
              Semua
            </button>
            {state.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilterId(cat.id)}
                className={`min-h-[30px] shrink-0 rounded-md px-2.5 text-[11px] font-medium ${
                  categoryFilterId === cat.id
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 text-slate-600'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setSourceFilter('all')}
              className={`min-h-[28px] shrink-0 rounded-md px-2.5 text-[11px] font-medium ${
                sourceFilter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 text-slate-600'
              }`}
            >
              Semua Sumber
            </button>
            {availableSources.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`min-h-[28px] shrink-0 rounded-md px-2.5 text-[11px] font-medium ${
                  sourceFilter === src
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-200 text-slate-600'
                }`}
              >
                {src}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Compact Grouped Lesson Learnt Table */}
      {groups.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="Belum ada lesson learnt"
          description={
            searchQuery.trim()
              ? 'Tidak ditemukan poin yang cocok.'
              : 'Ketuk + Add di bawah untuk mencatat poin hari ini.'
          }
        />
      ) : (
        <div className="space-y-3">
          {groups.map((group) => (
            <section
              key={group.date}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <div className="border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {formatDisplayDate(group.date)} ({group.items.length})
              </div>
              <div className="divide-y divide-slate-100">
                {group.items.map((item) => {
                  const categoryName =
                    categoryMap.get(item.categoryId)?.name ?? 'Tanpa Kategori';
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => setActionItem(item)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {categoryName}
                          </span>
                          {item.source && (
                            <span className="shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                              {item.source}
                              {item.sourcePerson ? ` (${item.sourcePerson})` : ''}
                            </span>
                          )}
                          <p className="truncate text-xs font-medium text-slate-900">
                            {item.content}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActionItem(item)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
                        aria-label="Opsi Lesson Learnt"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Catatan Tujuan (Abu-abu Miring) */}
      <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-[11px] italic leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
        Tujuan: sebagai sarana evaluasi diri dan refleksi harian (baik dari kesadaran pribadi
        maupun masukan orang lain) agar hikmat yang dipelajari dapat diterapkan dan kesalahan
        serupa tidak terulang.
      </p>

      {/* Floating Add Button (Thumb-Friendly) */}
      <button
        type="button"
        onClick={openAddSheet}
        className="fixed bottom-20 right-4 z-20 flex h-14 items-center gap-2 rounded-full bg-indigo-600 px-5 text-sm font-semibold text-white shadow-lg active:scale-95 active:bg-indigo-700 sm:right-[calc(50%-15rem)]"
        aria-label="Tambah Lesson Learnt"
      >
        <Plus className="h-5 w-5" />
        <span>Add</span>
      </button>

      {/* Add / Edit Bottom Sheet */}
      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingItem ? 'Edit Lesson Learnt' : 'Tambah Lesson Learnt'}
      >
        <form onSubmit={handleSaveEditor} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Tanggal
            </label>
            <input
              type="date"
              value={draftDate}
              onChange={(e) => setDraftDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Kategori
            </label>
            <select
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {state.categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
              <option value={NEW_CATEGORY_OPTION}>+ Kategori Baru...</option>
            </select>
          </div>

          {selectedCatId === NEW_CATEGORY_OPTION && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nama Kategori Baru
              </label>
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Mis. Keuangan, Relasi, Iman..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                autoFocus
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Sumber Lesson Learnt / Kritik
            </label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            >
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
              <option value={NEW_SOURCE_OPTION}>+ Sumber Baru...</option>
            </select>
          </div>

          {selectedSource === NEW_SOURCE_OPTION && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Nama Sumber Baru
              </label>
              <input
                type="text"
                value={newSourceName}
                onChange={(e) => setNewSourceName(e.target.value)}
                placeholder="Mis. Mentor / Buku / Khotbah..."
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          {selectedSource !== DEFAULT_LESSON_SOURCES[0] && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Dari Siapa? (Pemberi Kritik / Sumber, Opsional)
              </label>
              <input
                type="text"
                value={draftSourcePerson}
                onChange={(e) => setDraftSourcePerson(e.target.value)}
                placeholder="Mis. Ibu / Pak Budi / Rekan Kerja"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Isi Lesson Learnt (Pelajaran Utama)
            </label>
            <textarea
              rows={3}
              value={draftContent}
              onChange={(e) => setDraftContent(e.target.value)}
              placeholder="Tulis inti pelajaran yang Anda dapatkan..."
              className="w-full rounded-xl border border-slate-200 p-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Bagian 2: Metadata Terstruktur (Retrieval Cues) */}
          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Metadata (Opsional — Retrieval Cues)
              </span>
              <button
                type="button"
                onClick={() => setCueInfoOpen((v) => !v)}
                className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                aria-label="Penjelasan Retrieval Cues"
              >
                <Info className="h-3.5 w-3.5" />
                <span>Apa ini?</span>
              </button>
            </div>

            {cueInfoOpen && (
              <p className="rounded-lg bg-white p-2.5 text-[11px] leading-relaxed text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                <strong>Retrieval Cues (Pemicu Ingatan):</strong> Semakin lengkap konteks yang
                Anda catat (kapan, di mana, situasi, emosi, pemberi kritik), semakin mudah otak
                mengingat dan memanggil kembali pelajaran ini saat menghadapi situasi serupa di
                masa depan. Semua kolom metadata bersifat opsional.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={draftLocation}
                onChange={(e) => setDraftLocation(e.target.value)}
                placeholder="Tempat (mis. Kantor, Rumah)"
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <select
                value={draftEmotion}
                onChange={(e) => setDraftEmotion(e.target.value)}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="">Emosi Saat Itu (Opsional)</option>
                {DEFAULT_LESSON_EMOTIONS.map((em) => (
                  <option key={em} value={em}>
                    {em}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              value={draftSituation}
              onChange={(e) => setDraftSituation(e.target.value)}
              placeholder="Situasi / Pemicu (mis. Saat dikejar deadline / diskusi panas)"
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />

            <input
              type="text"
              value={draftActionPlan}
              onChange={(e) => setDraftActionPlan(e.target.value)}
              placeholder="Langkah Perbaikan ke Depan (mis. Tarik napas 5 detik dulu)"
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
          </div>

          {/* Bagian 3: Notes Bebas (Tidak Terstruktur) */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Notes Tambahan (Teks Bebas, Opsional)
            </label>
            <textarea
              rows={2}
              value={draftNotes}
              onChange={(e) => setDraftNotes(e.target.value)}
              placeholder="Catatan bebas / cerita lengkap tidak terstruktur (opsional)..."
              className="w-full rounded-xl border border-slate-200 p-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {formError && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white active:bg-indigo-700"
          >
            {editingItem ? 'Simpan Perubahan' : 'Simpan Lesson Learnt'}
          </button>
        </form>
      </BottomSheet>

      {/* Move Category Bottom Sheet */}
      <BottomSheet
        open={Boolean(movingItem)}
        onClose={() => setMovingItem(null)}
        title="Pindahkan ke Kategori"
      >
        <div className="space-y-2">
          {state.categories.map((cat) => {
            const isCurrent = movingItem?.categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                disabled={isCurrent}
                onClick={() => handleMoveCategory(cat.id)}
                className={`flex min-h-[48px] w-full items-center justify-between rounded-xl border px-4 text-sm font-medium ${
                  isCurrent
                    ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-800 active:bg-slate-100'
                }`}
              >
                <span>{cat.name}</span>
                {isCurrent && <span className="text-xs">Kategori Saat Ini</span>}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Category Manager Bottom Sheet */}
      <BottomSheet
        open={catManagerOpen}
        onClose={() => setCatManagerOpen(false)}
        title="Kelola Kategori"
      >
        <div className="space-y-4">
          <form onSubmit={handleAddCategoryInManager} className="flex gap-2">
            <input
              type="text"
              value={catInputName}
              onChange={(e) => setCatInputName(e.target.value)}
              placeholder="Tambah kategori baru..."
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white active:bg-slate-800"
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
                    <p className="text-xs text-slate-500">{count} lesson learnt</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-rose-600 active:bg-rose-50"
                    aria-label={`Hapus kategori ${cat.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </BottomSheet>

      {/* Detail & Action Sheet untuk Item */}
      <BottomSheet
        open={Boolean(actionItem)}
        onClose={() => setActionItem(null)}
        title="Detail & Aksi Lesson Learnt"
      >
        {actionItem && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 space-y-2 dark:bg-slate-800/60">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {categoryMap.get(actionItem.categoryId)?.name ?? 'Tanpa Kategori'}
                  </span>
                  {actionItem.source && (
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {actionItem.source}
                      {actionItem.sourcePerson ? ` (${actionItem.sourcePerson})` : ''}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500">
                  {formatDisplayDate(actionItem.date)}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                {actionItem.content}
              </p>
              {(actionItem.location ||
                actionItem.emotion ||
                actionItem.situation ||
                actionItem.actionPlan) && (
                <div className="space-y-1 border-t border-slate-200 pt-2 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  {actionItem.location && (
                    <p>
                      <strong>Tempat:</strong> {actionItem.location}
                    </p>
                  )}
                  {actionItem.emotion && (
                    <p>
                      <strong>Emosi:</strong> {actionItem.emotion}
                    </p>
                  )}
                  {actionItem.situation && (
                    <p>
                      <strong>Situasi:</strong> {actionItem.situation}
                    </p>
                  )}
                  {actionItem.actionPlan && (
                    <p>
                      <strong>Langkah Perbaikan:</strong> {actionItem.actionPlan}
                    </p>
                  )}
                </div>
              )}
              {actionItem.notes && (
                <div className="border-t border-slate-200 pt-2 text-[11px] italic text-slate-600 dark:border-slate-700 dark:text-slate-300">
                  <strong>Notes:</strong> {actionItem.notes}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const it = actionItem;
                  setActionItem(null);
                  openEditSheet(it);
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 font-semibold text-slate-800"
              >
                <Pencil className="h-4 w-4 text-indigo-600" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const it = actionItem;
                  setActionItem(null);
                  setMovingItem(it);
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 font-semibold text-slate-800"
              >
                <FolderInput className="h-4 w-4 text-sky-600" />
                <span>Pindah Kategori</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDuplicate(actionItem);
                  setActionItem(null);
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 font-semibold text-slate-800"
              >
                <Copy className="h-4 w-4 text-emerald-600" />
                <span>Duplikasi Hari Ini</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const it = actionItem;
                  setActionItem(null);
                  setDeletingItem(it);
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 font-semibold text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Confirm Delete Item */}
      <ConfirmDialog
        open={Boolean(deletingItem)}
        title="Hapus Lesson Learnt?"
        message="Poin lesson learnt yang dihapus tidak dapat dikembalikan."
        confirmLabel="Hapus"
        destructive
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingItem(null)}
      />
    </div>
  );
}
