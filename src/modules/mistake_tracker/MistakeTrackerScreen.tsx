import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarPlus,
  CheckCircle2,
  Copy,
  HeartHandshake,
  Minus,
  Pencil,
  Plus,
  ShieldAlert,
  Sun,
  Trash2
} from 'lucide-react';
import { getTodayIsoDate } from '@shared/date/dateUtils';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ChristianReadingDisclaimer } from '@shared/ui/ChristianReadingDisclaimer';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { EmptyState } from '@shared/ui/EmptyState';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import { BUILTIN_SINNER_TRACT_BOOK } from '@modules/books/booksService';
import {
  addMistakeDefinition,
  computeMistakeStats,
  deleteMistakeDefinition,
  DEVOTION_SOURCE_OPTIONS,
  generateConfessionAndThanksPrayer,
  incrementMistakeCount,
  isEveningReminderDue,
  loadMistakeTrackerState,
  markEveningReviewDone,
  saveMistakeTrackerState,
  syncMistakeReminderToPlanner,
  updateMistakeDefinition,
  updateReminderSettings
} from './mistakeTrackerService';
import type { MistakeDefinition, MistakeTrackerState } from './types';

type TrackerTab = 'tract' | 'log' | 'stats' | 'settings';

export function MistakeTrackerScreen() {
  const [state, setState] = useState<MistakeTrackerState>(() =>
    loadMistakeTrackerState()
  );
  const [activeTab, setActiveTab] = useState<TrackerTab>('tract');
  const [selectedDate, setSelectedDate] = useState(() => getTodayIsoDate());
  const [toast, setToast] = useState<string | null>(null);

  // Add / Edit Definition Sheet
  const [defSheetOpen, setDefSheetOpen] = useState(false);
  const [editingDef, setEditingDef] = useState<MistakeDefinition | null>(null);
  const [defTitle, setDefTitle] = useState('');
  const [defCategory, setDefCategory] = useState('Umum');
  const [defNote, setDefNote] = useState('');
  const [defError, setDefError] = useState<string | null>(null);

  // Optional note per log & Prayer Sheet
  const [noteTargetId, setNoteTargetId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [prayerOpen, setPrayerOpen] = useState(false);
  const [prayerText, setPrayerText] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<MistakeDefinition | null>(null);

  useEffect(() => {
    saveMistakeTrackerState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const backRef = useRef({
    activeTab,
    defSheetOpen,
    noteTargetId,
    prayerOpen,
    deleteTarget
  });
  backRef.current = { activeTab, defSheetOpen, noteTargetId, prayerOpen, deleteTarget };

  useEffect(() => {
    const onBack = (ev: Event) => {
      const cur = backRef.current;
      if (cur.deleteTarget) {
        ev.preventDefault();
        setDeleteTarget(null);
        return;
      }
      if (cur.prayerOpen) {
        ev.preventDefault();
        setPrayerOpen(false);
        return;
      }
      if (cur.defSheetOpen) {
        ev.preventDefault();
        setDefSheetOpen(false);
        return;
      }
      if (cur.noteTargetId) {
        ev.preventDefault();
        setNoteTargetId(null);
        return;
      }
      if (cur.activeTab !== 'tract') {
        ev.preventDefault();
        setActiveTab('tract');
      }
    };
    window.addEventListener('wellbeing:back', onBack);
    return () => window.removeEventListener('wellbeing:back', onBack);
  }, []);

  const stats = useMemo(() => computeMistakeStats(state), [state]);
  const statById = useMemo(
    () => new Map(stats.map((s) => [s.definition.id, s])),
    [stats]
  );

  const dayTotal = useMemo(
    () =>
      state.logs
        .filter((l) => l.date === selectedDate)
        .reduce((sum, l) => sum + l.count, 0),
    [state.logs, selectedDate]
  );

  const reminderDue = isEveningReminderDue(state);

  const openAddDef = () => {
    setEditingDef(null);
    setDefTitle('');
    setDefCategory('Umum');
    setDefNote('');
    setDefError(null);
    setDefSheetOpen(true);
  };

  const openEditDef = (def: MistakeDefinition) => {
    setEditingDef(def);
    setDefTitle(def.title);
    setDefCategory(def.category);
    setDefNote(def.note ?? '');
    setDefError(null);
    setDefSheetOpen(true);
  };

  const handleSaveDef = (e: React.FormEvent) => {
    e.preventDefault();
    setDefError(null);
    if (editingDef) {
      const res = updateMistakeDefinition(state, editingDef.id, {
        title: defTitle,
        category: defCategory,
        note: defNote
      });
      if (!res.ok) {
        setDefError(res.error ?? 'Gagal memperbarui pilihan.');
        return;
      }
      setState(res.state);
      setDefSheetOpen(false);
      setToast('Pilihan diperbarui.');
      return;
    }

    const res = addMistakeDefinition(state, {
      title: defTitle,
      category: defCategory,
      note: defNote
    });
    if (!res.ok) {
      setDefError(res.error ?? 'Gagal menambah pilihan.');
      return;
    }
    setState(res.state);
    setDefSheetOpen(false);
    setToast('Pilihan kesalahan baru ditambahkan.');
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 max-w-xs -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg dark:bg-slate-800">
          {toast}
        </div>
      )}

      {/* Banner Pengingat Evaluasi Malam */}
      {reminderDue && (
        <div className="space-y-2 rounded-2xl border border-rose-300 bg-rose-50 p-3.5 text-xs dark:border-rose-800 dark:bg-rose-950/40">
          <div className="flex items-start gap-2">
            <Bell className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-rose-900 dark:text-rose-200">
                Waktunya Evaluasi Malam (≥ {state.reminder.reminderTime})
              </p>
              <p className="mt-0.5 text-[11px] text-rose-800 dark:text-rose-300">
                Periksa kembali hari ini apakah ada kesalahan/dosa yang terulang, lalu tandai
                selesai jika sudah dievaluasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setState((prev) => markEveningReviewDone(prev));
              setToast('Evaluasi malam hari ini ditandai selesai.');
            }}
            className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-bold text-white"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Tandai Evaluasi Malam Selesai</span>
          </button>
        </div>
      )}

      {/* Sub-navigation */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setActiveTab('tract')}
          className={`min-h-[40px] rounded-xl px-1 text-[10px] font-bold transition-colors ${
            activeTab === 'tract'
              ? 'bg-white text-rose-700 shadow-sm dark:bg-slate-900 dark:text-rose-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Bacaan Dosa
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('log')}
          className={`min-h-[40px] rounded-xl px-1 text-[10px] font-bold transition-colors ${
            activeTab === 'log'
              ? 'bg-white text-rose-700 shadow-sm dark:bg-slate-900 dark:text-rose-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Catat ({dayTotal})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stats')}
          className={`min-h-[40px] rounded-xl px-1 text-[10px] font-bold transition-colors ${
            activeTab === 'stats'
              ? 'bg-white text-rose-700 shadow-sm dark:bg-slate-900 dark:text-rose-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Rekap &amp; Ulang
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`min-h-[40px] rounded-xl px-1 text-[10px] font-bold transition-colors ${
            activeTab === 'settings'
              ? 'bg-white text-rose-700 shadow-sm dark:bg-slate-900 dark:text-rose-400'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Pengingat
        </button>
      </div>

      {/* TAB 1: BACAAN "SIAPA BILANG SAYA ORANG BERDOSA?" */}
      {activeTab === 'tract' && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                STEMI
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                Bacaan Pengantar Tracker Dosa
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
              {BUILTIN_SINNER_TRACT_BOOK.title}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {BUILTIN_SINNER_TRACT_BOOK.author}
            </p>
          </div>

          <ChristianReadingDisclaimer sourceLabel="GRII / STEMI (Khotbah Pdt. Dr. Stephen Tong)" />

          <div className="whitespace-pre-line text-xs leading-relaxed text-slate-800 dark:text-slate-100">
            {BUILTIN_SINNER_TRACT_BOOK.pages[0]?.content}
          </div>

          {BUILTIN_SINNER_TRACT_BOOK.pages[0]?.footer && (
            <p className="rounded-xl bg-slate-50 p-2.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              {BUILTIN_SINNER_TRACT_BOOK.pages[0].footer}
            </p>
          )}

          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-bold text-white active:bg-rose-700"
          >
            <ShieldAlert className="h-4 w-4" />
            <span>Mulai Catat &amp; Evaluasi Hari Ini &rarr;</span>
          </button>
        </section>
      )}

      {/* TAB 2: CATAT HARIAN */}
      {activeTab === 'log' && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="button"
              onClick={openAddDef}
              className="flex min-h-[42px] items-center gap-1 rounded-xl bg-rose-600 px-3 text-xs font-bold text-white"
            >
              <Plus className="h-4 w-4" />
              <span>Pilihan Baru</span>
            </button>
          </div>

          {state.definitions.length === 0 ? (
            <EmptyState
              icon={<ShieldAlert className="h-6 w-6" />}
              title="Belum ada daftar kesalahan"
              description="Ketuk '+ Pilihan Baru' untuk menambahkan hal yang ingin Anda evaluasi setiap hari."
            />
          ) : (
            <div className="space-y-2">
              {state.definitions.map((def) => {
                const dayLog = state.logs.find(
                  (l) => l.mistakeId === def.id && l.date === selectedDate
                );
                const count = dayLog?.count ?? 0;
                const totalAll = statById.get(def.id)?.totalCount ?? 0;
                return (
                  <div
                    key={def.id}
                    className={`rounded-2xl border p-3.5 transition-colors ${
                      count > 0
                        ? 'border-rose-300 bg-rose-50/40 dark:border-rose-800 dark:bg-rose-950/20'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {def.category}
                          </span>
                          <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                            Total terulang: {totalAll}×
                          </span>
                        </div>
                        <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                          {def.title}
                        </h3>
                        {dayLog?.note && (
                          <p className="mt-0.5 text-[11px] italic text-slate-500">
                            {dayLog.note}
                          </p>
                        )}
                      </div>

                      {/* Quick Counter - / +1 */}
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={count === 0}
                          onClick={() =>
                            setState((prev) =>
                              incrementMistakeCount(prev, def.id, -1, selectedDate)
                            )
                          }
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          aria-label={`Kurangi hitungan ${def.title}`}
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="min-w-[28px] text-center text-sm font-extrabold text-slate-900 dark:text-white">
                          {count}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setState((prev) =>
                              incrementMistakeCount(prev, def.id, 1, selectedDate)
                            )
                          }
                          className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600 text-white active:bg-rose-700"
                          aria-label={`Tambah hitungan ${def.title}`}
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setNoteTargetId(def.id);
                          setNoteDraft(dayLog?.note ?? '');
                        }}
                        className="text-[11px] font-semibold text-slate-500 underline dark:text-slate-400"
                      >
                        {dayLog?.note ? 'Edit Catatan' : '+ Catatan Kejadian'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Tombol Generate Doa Pengakuan Dosa & Ucapan Syukur */}
          <button
            type="button"
            onClick={() => {
              setPrayerText(generateConfessionAndThanksPrayer(state, selectedDate));
              setPrayerOpen(true);
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 text-xs font-bold text-indigo-800 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"
          >
            <HeartHandshake className="h-4 w-4" />
            <span>Buat Doa Pengakuan Dosa &amp; Ucapan Syukur</span>
          </button>

          {/* Catatan Tujuan (Abu-abu Miring seperti di Todo) */}
          <p className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-[11px] italic leading-relaxed text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
            Tujuan: sebagai sarana evaluasi diri, pengingat agar kesalahan tidak terulang kembali,
            serta ruang pengakuan dosa, memohon pengampunan, dan mengucap syukur atas penebusan
            Kristus.
          </p>
        </div>
      )}

      {/* TAB 2: REKAP & PENGULANGAN */}
      {activeTab === 'stats' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[10px] font-semibold text-slate-500">Hari Ini</p>
              <p className="mt-0.5 text-lg font-extrabold text-rose-600">
                {stats.reduce((s, r) => s + r.todayCount, 0)}×
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[10px] font-semibold text-slate-500">7 Hari</p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {stats.reduce((s, r) => s + r.weekCount, 0)}×
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[10px] font-semibold text-slate-500">30 Hari</p>
              <p className="mt-0.5 text-lg font-extrabold text-slate-900 dark:text-white">
                {stats.reduce((s, r) => s + r.monthCount, 0)}×
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <BarChart3 className="h-4 w-4 text-rose-600" />
              <span>Frekuensi Pengulangan per Pilihan</span>
            </div>
            {stats.map((row) => (
              <div
                key={row.definition.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-900 dark:text-white">
                    {row.definition.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {row.definition.category} • Hari ini: {row.todayCount}× • 7h:{' '}
                    {row.weekCount}× • 30h: {row.monthCount}×
                  </p>
                </div>
                <span className="shrink-0 rounded-xl bg-rose-50 px-2.5 py-1 text-xs font-extrabold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {row.totalCount}×
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PENGINGAT MALAM & KELOLA PILIHAN */}
      {activeTab === 'settings' && (
        <div className="space-y-4">
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Bell className="h-4 w-4 text-rose-600" />
                <h2 className="text-xs font-bold text-slate-900 dark:text-white">
                  Pengingat Evaluasi Malam Hari
                </h2>
              </div>
              <input
                type="checkbox"
                checked={state.reminder.enabled}
                onChange={(e) =>
                  setState((prev) =>
                    updateReminderSettings(prev, { enabled: e.target.checked })
                  )
                }
                className="h-4 w-4 accent-rose-600"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Jam Doa Malam &amp; Pengakuan Dosa (Custom)
              </label>
              <input
                type="time"
                value={state.reminder.reminderTime}
                onChange={(e) =>
                  setState((prev) =>
                    updateReminderSettings(prev, { reminderTime: e.target.value })
                  )
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            <div className="space-y-2.5 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sun className="h-4 w-4 text-amber-500" />
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Jadwal Doa &amp; Renungan Pagi
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={state.reminder.morningEnabled !== false}
                  onChange={(e) =>
                    setState((prev) =>
                      updateReminderSettings(prev, { morningEnabled: e.target.checked })
                    )
                  }
                  className="h-4 w-4 accent-amber-500"
                />
              </div>
              <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
                Alur kegiatan pagi: Doa Pagi → Baca Renungan → Baca evaluasi Lesson Learnt &amp;
                kesalahan (agar tidak diulangi) → Doa Penutup.
              </p>
              <input
                type="time"
                value={state.reminder.morningTime ?? '06:00'}
                onChange={(e) =>
                  setState((prev) =>
                    updateReminderSettings(prev, { morningTime: e.target.value })
                  )
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
              />
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  Pilihan Sumber Renungan Pagi
                </label>
                <select
                  value={state.reminder.devotionSource ?? DEVOTION_SOURCE_OPTIONS[0]}
                  onChange={(e) =>
                    setState((prev) =>
                      updateReminderSettings(prev, { devotionSource: e.target.value })
                    )
                  }
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  {DEVOTION_SOURCE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              {state.reminder.devotionSource === 'Lainnya (Kustom)' && (
                <input
                  type="text"
                  value={state.reminder.customDevotionSource ?? ''}
                  onChange={(e) =>
                    setState((prev) =>
                      updateReminderSettings(prev, {
                        customDevotionSource: e.target.value
                      })
                    )
                  }
                  placeholder="Tulis sumber renungan Anda..."
                  className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const res = syncMistakeReminderToPlanner(state);
                setToast(
                  res.ok
                    ? `Jadwal Doa Pagi (${state.reminder.morningTime ?? '06:00'}) & Malam (${state.reminder.reminderTime}) disinkronkan ke Jadwal & Todo!`
                    : (res.error ?? 'Gagal menyinkronkan jadwal.')
                );
              }}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-rose-600"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Sinkronkan Doa Pagi &amp; Malam ke Jadwal (30 Hari)</span>
            </button>
          </section>

          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Daftar Pilihan Kesalahan ({state.definitions.length})
              </h2>
              <button
                type="button"
                onClick={openAddDef}
                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
              >
                + Tambah
              </button>
            </div>
            {state.definitions.map((def) => (
              <div
                key={def.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 dark:text-white">{def.title}</p>
                  <p className="text-[11px] text-slate-500">{def.category}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditDef(def)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(def)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* ADD / EDIT MISTAKE DEFINITION SHEET */}
      <BottomSheet
        open={defSheetOpen}
        onClose={() => setDefSheetOpen(false)}
        title={editingDef ? 'Edit Pilihan Kesalahan' : 'Tambah Pilihan Kesalahan'}
      >
        <form onSubmit={handleSaveDef} className="space-y-3">
          <input
            type="text"
            value={defTitle}
            onChange={(e) => setDefTitle(e.target.value)}
            placeholder="Mis. Menunda Ibadah / Mengeluh Berlebihan"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            value={defCategory}
            onChange={(e) => setDefCategory(e.target.value)}
            placeholder="Kategori (mis. Integritas, Relasi, Disiplin)"
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <textarea
            rows={2}
            value={defNote}
            onChange={(e) => setDefNote(e.target.value)}
            placeholder="Komitmen perbaikan (opsional)"
            className="w-full rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          {defError && <p className="text-xs text-rose-600">{defError}</p>}
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-rose-600 text-xs font-bold text-white"
          >
            {editingDef ? 'Simpan Perubahan' : 'Tambah Pilihan'}
          </button>
        </form>
      </BottomSheet>

      {/* NOTE SHEET */}
      <BottomSheet
        open={Boolean(noteTargetId)}
        onClose={() => setNoteTargetId(null)}
        title="Catatan Kejadian"
      >
        <div className="space-y-3">
          <textarea
            rows={3}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Tulis pemicu atau refleksi singkat..."
            className="w-full rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={() => {
              if (!noteTargetId) return;
              setState((prev) =>
                incrementMistakeCount(prev, noteTargetId, 0, selectedDate, noteDraft)
              );
              setNoteTargetId(null);
              setToast('Catatan disimpan.');
            }}
            className="min-h-[44px] w-full rounded-xl bg-rose-600 text-xs font-bold text-white"
          >
            Simpan Catatan
          </button>
        </div>
      </BottomSheet>

      {/* PRAYER SHEET (STRUKTUR DOA BAPA KAMI) */}
      <BottomSheet
        open={prayerOpen}
        onClose={() => setPrayerOpen(false)}
        title="Doa Pengakuan Dosa & Ucapan Syukur"
      >
        <div className="space-y-3">
          <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
            Disusun mengikuti struktur Doa Bapa Kami (Pengagungan → Penyerahan Kehendak →
            Pengakuan Dosa → Syukur Penebusan → Kekuatan &amp; Perlindungan → Doksologi).
          </p>
          <textarea
            readOnly
            rows={12}
            value={prayerText}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed dark:border-slate-700 dark:bg-slate-800"
          />
          <button
            type="button"
            onClick={async () => {
              const ok = await copyTextToClipboard(prayerText);
              setToast(ok ? 'Doa tersalin ke clipboard.' : 'Gagal menyalin otomatis.');
            }}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-bold text-white"
          >
            <Copy className="h-4 w-4" />
            <span>Salin Doa</span>
          </button>
        </div>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Pilihan?"
        message={`"${deleteTarget?.title ?? ''}" beserta riwayat hitungannya akan dihapus.`}
        confirmLabel="Hapus"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          setState((prev) => deleteMistakeDefinition(prev, deleteTarget.id));
          setDeleteTarget(null);
          setToast('Pilihan dihapus.');
        }}
      />
    </div>
  );
}
