import { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  FileText,
  FolderPlus,
  Pin,
  Plus,
  Search,
  Tag,
  Trash2,
  X
} from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { EmptyState } from '@shared/ui/EmptyState';
import {
  addNote,
  countNoteWords,
  deleteNote,
  deleteNotesCategory,
  loadNotesState,
  queryNotes,
  saveNotesState,
  togglePinNote,
  updateNote
} from './notesService';
import type { NoteItem, NotesState } from './types';

function formatMetaTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function NotesScreen() {
  const [state, setState] = useState<NotesState>(() => loadNotesState());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilterId, setCategoryFilterId] = useState<string>('all');
  const [toast, setToast] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCatId, setFormCatId] = useState(state.categories[0]?.id ?? 'notecat_general');
  const [formNewCat, setFormNewCat] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formSource, setFormSource] = useState('');
  const [formPinned, setFormPinned] = useState(false);

  const [inspectNote, setInspectNote] = useState<NoteItem | null>(null);

  useEffect(() => {
    saveNotesState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const filteredNotes = useMemo(
    () => queryNotes(state, { categoryId: categoryFilterId, searchQuery }),
    [state, categoryFilterId, searchQuery]
  );

  const openCreateSheet = () => {
    setEditingNote(null);
    setFormTitle('');
    setFormContent('');
    setFormCatId(state.categories[0]?.id ?? 'notecat_general');
    setFormNewCat('');
    setFormTags('');
    setFormSource('');
    setFormPinned(false);
    setSheetOpen(true);
  };

  const openEditSheet = (note: NoteItem) => {
    setEditingNote(note);
    setFormTitle(note.title);
    setFormContent(note.content);
    setFormCatId(note.categoryId);
    setFormNewCat('');
    setFormTags(note.tags.join(', '));
    setFormSource(note.source ?? '');
    setFormPinned(note.pinned);
    setInspectNote(null);
    setSheetOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedTags = formTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editingNote) {
      const res = updateNote(state, editingNote.id, {
        title: formTitle,
        content: formContent,
        categoryId: formCatId,
        tags: parsedTags,
        source: formSource,
        pinned: formPinned
      });
      if (!res.ok) {
        setToast(res.error ?? 'Gagal memperbarui catatan.');
        return;
      }
      setState(res.state);
      setSheetOpen(false);
      setToast('Catatan diperbarui (Last Update tercatat).');
      return;
    }

    const res = addNote(state, {
      title: formTitle,
      content: formContent,
      categoryId: formCatId === '__new__' ? undefined : formCatId,
      newCategoryName: formCatId === '__new__' ? formNewCat : undefined,
      tags: parsedTags,
      source: formSource,
      pinned: formPinned
    });
    if (!res.ok) {
      setToast(res.error ?? 'Gagal menyimpan catatan.');
      return;
    }
    setState(res.state);
    setSheetOpen(false);
    setToast('Catatan disimpan.');
  };

  const getCategoryName = (catId: string) =>
    state.categories.find((c) => c.id === catId)?.name ?? 'Umum';

  return (
    <div className="space-y-3 pb-16">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Search & Filter Kategori */}
      <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, isi, tag, atau sumber..."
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
            onClick={openCreateSheet}
            className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-teal-600 px-3 text-xs font-bold text-white active:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            <span>Catatan</span>
          </button>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategoryFilterId('all')}
            className={`min-h-[32px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
              categoryFilterId === 'all'
                ? 'bg-slate-900 text-white dark:bg-teal-600'
                : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}
          >
            Semua ({state.items.length})
          </button>
          {state.categories.map((cat) => (
            <div key={cat.id} className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                onClick={() => setCategoryFilterId(cat.id)}
                className={`min-h-[32px] rounded-lg px-2.5 text-[11px] font-semibold ${
                  categoryFilterId === cat.id
                    ? 'bg-slate-900 text-white dark:bg-teal-600'
                    : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat.name}
              </button>
              {state.categories.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const res = deleteNotesCategory(state, cat.id);
                    if (!res.ok) setToast(res.error ?? 'Kategori masih terisi.');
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
      </div>

      {/* Daftar Notes */}
      {filteredNotes.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="Belum ada catatan"
          description="Ketuk + Catatan untuk menulis catatan biasa lengkap dengan metadata Last Update, kategori, tag, & sumber."
        />
      ) : (
        <div className="space-y-2">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setInspectNote(note)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-1.5">
                    {note.pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
                    <h3 className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {note.title}
                    </h3>
                  </div>
                  <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {note.content}
                  </p>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setState((prev) => togglePinNote(prev, note.id))}
                    className={`rounded-lg p-1.5 ${
                      note.pinned
                        ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'text-slate-400'
                    }`}
                    aria-label="Pin catatan"
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => deleteNote(prev, note.id));
                      setToast('Catatan dihapus.');
                    }}
                    className="rounded-lg p-1.5 text-rose-500"
                    aria-label="Hapus catatan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Metadata Ringkas */}
              <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-1.5 text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Clock className="h-3 w-3" />
                  Update: {formatMetaTimestamp(note.updatedAt)}
                </span>
                <span>·</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                  {getCategoryName(note.categoryId)}
                </span>
                <span>· {countNoteWords(note.content)} kata</span>
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-0.5 rounded bg-teal-50 px-1.5 py-0.5 font-medium text-teal-700 dark:bg-teal-950/40 dark:text-teal-300"
                  >
                    <Tag className="h-2.5 w-2.5" />
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Sheet Detail + Metadata Lengkap */}
      <BottomSheet
        open={Boolean(inspectNote)}
        onClose={() => setInspectNote(null)}
        title={inspectNote?.title ?? 'Detail Catatan'}
      >
        {inspectNote && (
          <div className="space-y-3 text-xs">
            <div className="whitespace-pre-line rounded-xl bg-slate-50 p-3 leading-relaxed text-slate-800 dark:bg-slate-800/70 dark:text-slate-100">
              {inspectNote.content}
            </div>
            <div className="space-y-1 rounded-xl border border-slate-200 p-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <p className="font-bold text-slate-800 dark:text-white">Metadata Catatan:</p>
              <p>
                <strong>Terakhir Diubah (Last Update):</strong>{' '}
                {formatMetaTimestamp(inspectNote.updatedAt)}
              </p>
              <p>
                <strong>Dibuat:</strong> {formatMetaTimestamp(inspectNote.createdAt)}
              </p>
              <p>
                <strong>Kategori:</strong> {getCategoryName(inspectNote.categoryId)}
              </p>
              <p>
                <strong>Panjang:</strong> {countNoteWords(inspectNote.content)} kata (
                {inspectNote.content.length} karakter)
              </p>
              {inspectNote.source && (
                <p>
                  <strong>Sumber / Konteks:</strong> {inspectNote.source}
                </p>
              )}
              {inspectNote.tags.length > 0 && (
                <p>
                  <strong>Tag:</strong> {inspectNote.tags.join(', ')}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => openEditSheet(inspectNote)}
                className="min-h-[42px] flex-1 rounded-xl bg-teal-600 font-bold text-white"
              >
                Edit Catatan
              </button>
              <button
                type="button"
                onClick={() => {
                  setState((prev) => deleteNote(prev, inspectNote.id));
                  setInspectNote(null);
                  setToast('Catatan dihapus.');
                }}
                className="min-h-[42px] rounded-xl bg-rose-50 px-4 font-bold text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
              >
                Hapus
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* Sheet Tambah / Edit Note */}
      <BottomSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title={editingNote ? 'Edit Catatan' : 'Catatan Baru'}
      >
        <form onSubmit={handleSaveNote} className="space-y-2.5 text-xs">
          <input
            type="text"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="Judul catatan"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <textarea
            rows={5}
            value={formContent}
            onChange={(e) => setFormContent(e.target.value)}
            placeholder="Tulis isi catatan bebas di sini..."
            className="w-full rounded-xl border border-slate-200 p-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={formCatId}
              onChange={(e) => setFormCatId(e.target.value)}
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              {!editingNote && <option value="__new__">+ Kategori Baru</option>}
            </select>
            <input
              type="text"
              value={formSource}
              onChange={(e) => setFormSource(e.target.value)}
              placeholder="Sumber / konteks (opsional)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          {formCatId === '__new__' && (
            <div className="flex items-center gap-1.5">
              <FolderPlus className="h-4 w-4 text-teal-600" />
              <input
                type="text"
                value={formNewCat}
                onChange={(e) => setFormNewCat(e.target.value)}
                placeholder="Nama kategori baru"
                className="min-h-[38px] flex-1 rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          )}
          <input
            type="text"
            value={formTags}
            onChange={(e) => setFormTags(e.target.value)}
            placeholder="Tag dipisah koma (opsional, mis. ide, penting)"
            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <label className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={formPinned}
              onChange={(e) => setFormPinned(e.target.checked)}
            />
            <span>Sematkan (Pin) di paling atas</span>
          </label>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-teal-600 text-sm font-bold text-white"
          >
            {editingNote ? 'Simpan Perubahan' : 'Simpan Catatan'}
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
