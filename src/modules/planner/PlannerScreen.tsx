import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRightLeft,
  ArrowUp,
  Ban,
  Bell,
  BellOff,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  FolderPlus,
  ListTodo,
  MoreHorizontal,
  Plus,
  Search,
  SlidersHorizontal,
  Tags,
  Trash2,
  X
} from 'lucide-react';
import { addCategory, type Category } from '@shared/categories/categoryService';
import { formatDisplayDate, getTodayIsoDate } from '@shared/date/dateUtils';
import {
  getNotificationPermission,
  loadNotificationPrefs,
  requestBrowserNotificationPermission,
  saveNotificationPrefs,
  showLocalNotification,
  triggerDuePlannerNotifications,
  type NotificationPrefs,
  type ReminderLeadMinutes
} from '@shared/notifications/localNotificationService';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { ChristianReadingDisclaimer } from '@shared/ui/ChristianReadingDisclaimer';
import { ConfirmDialog } from '@shared/ui/ConfirmDialog';
import { EmptyState } from '@shared/ui/EmptyState';
import { FilterChips, type FilterChipOption } from '@shared/ui/FilterChips';
import { loadSharedProfileState } from '@shared/profile/profileService';
import { BUILTIN_TIME_TRACT_BOOK } from '@modules/books/booksService';
import {
  addMinutesToHHmm,
  addTodoItem,
  createScheduleItems,
  deletePlannerCategory,
  deleteScheduleItem,
  deleteTodoItem,
  demoteScheduleToTodo,
  getOrderedPrinciples,
  isScheduleOverdue,
  loadPlannerState,
  movePrincipleOrder,
  promoteTodoToSchedule,
  querySchedules,
  queryTodos,
  rescheduleItem,
  resetPrinciplePrefs,
  savePlannerState,
  setScheduleStatus,
  setTodoStatus,
  shiftScheduleItem,
  syncMandatoryProfileSchedules,
  togglePrincipleEnabled,
  toggleTodoSubTask
} from './plannerService';
import type {
  PlannerState,
  RecurrenceType,
  ScheduleItem,
  ScheduleRangePreset,
  TodoDuration,
  TodoItem,
  TodoPriority
} from './types';

type MainTab = 'time_wisdom' | 'schedule' | 'todo';
type SubView = 'active' | 'history';
const NEW_CAT = '__new__';

const RANGE_OPTIONS: readonly FilterChipOption<ScheduleRangePreset>[] = [
  { value: 'today', label: 'Hari Ini' },
  { value: '7d', label: '7 Hari' },
  { value: '30d', label: '30 Hari' },
  { value: 'custom', label: 'Rentang Tanggal' }
];

const PRIORITY_BADGE: Record<TodoPriority, { label: string; cls: string }> = {
  high: { label: 'Tinggi', cls: 'bg-rose-50 text-rose-700' },
  medium: { label: 'Sedang', cls: 'bg-amber-50 text-amber-700' },
  low: { label: 'Rendah', cls: 'bg-slate-100 text-slate-600' }
};

export function PlannerScreen() {
  const [state, setState] = useState<PlannerState>(() => {
    const base = loadPlannerState();
    const prof = loadSharedProfileState();
    return syncMandatoryProfileSchedules(base, prof.schedulePreferences);
  });
  const [mainTab, setMainTab] = useState<MainTab>('schedule');
  const [scheduleSubView, setScheduleSubView] = useState<SubView>('active');
  const [todoSubView, setTodoSubView] = useState<SubView>('active');
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() =>
    loadNotificationPrefs()
  );
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() => getNotificationPermission());
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionSchedule, setActionSchedule] = useState<ScheduleItem | null>(null);
  const [actionTodo, setActionTodo] = useState<TodoItem | null>(null);
  const [conflictPending, setConflictPending] = useState<{
    overlaps: ScheduleItem[];
    nextState: PlannerState;
    createdCount: number;
  } | null>(null);

  // Filters
  const [rangePreset, setRangePreset] = useState<ScheduleRangePreset>('7d');
  const [customStart, setCustomStart] = useState(() => getTodayIsoDate());
  const [customEnd, setCustomEnd] = useState(() => getTodayIsoDate());
  const [categoryFilterId, setCategoryFilterId] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<TodoPriority | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Schedule Add Sheet
  const [schFormOpen, setSchFormOpen] = useState(false);
  const [schTitle, setSchTitle] = useState('');
  const [schCatId, setSchCatId] = useState(state.categories[0]?.id ?? NEW_CAT);
  const [schNewCat, setSchNewCat] = useState('');
  const [schStartDate, setSchStartDate] = useState(() => getTodayIsoDate());
  const [schEndDate, setSchEndDate] = useState(() => getTodayIsoDate());
  const [schStartTime, setSchStartTime] = useState('09:00');
  const [schEndTime, setSchEndTime] = useState('10:00');
  const [schRecurrence, setSchRecurrence] = useState<RecurrenceType>('once');
  const [schNote, setSchNote] = useState('');
  const [schError, setSchError] = useState<string | null>(null);

  // Reschedule / Promote Sheet
  const [rescheduleTarget, setRescheduleTarget] = useState<ScheduleItem | null>(null);
  const [promoteTarget, setPromoteTarget] = useState<TodoItem | null>(null);
  const [targetDate, setTargetDate] = useState(() => getTodayIsoDate());
  const [targetStartTime, setTargetStartTime] = useState('09:00');
  const [targetEndTime, setTargetEndTime] = useState('10:00');
  const [timeActionError, setTimeActionError] = useState<string | null>(null);

  // Todo Add Sheet
  const [principlesSheetOpen, setPrinciplesSheetOpen] = useState(false);
  const [todoFormOpen, setTodoFormOpen] = useState(false);
  const [todoTitle, setTodoTitle] = useState('');
  const [todoCatId, setTodoCatId] = useState(state.categories[0]?.id ?? NEW_CAT);
  const [todoNewCat, setTodoNewCat] = useState('');
  const [todoPriority, setTodoPriority] = useState<TodoPriority>('medium');
  const [todoDuration, setTodoDuration] = useState<TodoDuration>('30m');
  const [todoNote, setTodoNote] = useState('');
  const [todoSubTasksText, setTodoSubTasksText] = useState('');
  const [todoError, setTodoError] = useState<string | null>(null);

  // Category Manager
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [catInputName, setCatInputName] = useState('');
  const [catError, setCatError] = useState<string | null>(null);

  // Confirm Delete
  const [deleteConfirm, setDeleteConfirm] = useState<{
    type: 'schedule' | 'todo';
    id: string;
    title: string;
  } | null>(null);

  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    savePlannerState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of state.categories) map.set(c.id, c);
    return map;
  }, [state.categories]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of state.schedules) {
      counts.set(s.categoryId, (counts.get(s.categoryId) ?? 0) + 1);
    }
    for (const t of state.todos) {
      counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [state.schedules, state.todos]);

  const scheduleLists = useMemo(
    () =>
      querySchedules(state, {
        preset: rangePreset,
        customStartDate: customStart,
        customEndDate: customEnd,
        categoryFilterId,
        searchQuery
      }),
    [state, rangePreset, customStart, customEnd, categoryFilterId, searchQuery]
  );

  const todoLists = useMemo(
    () =>
      queryTodos(state, {
        categoryFilterId,
        priorityFilter,
        searchQuery
      }),
    [state, categoryFilterId, priorityFilter, searchQuery]
  );

  const openAddSchedule = () => {
    const today = getTodayIsoDate();
    setSchTitle('');
    setSchCatId(state.categories[0]?.id ?? NEW_CAT);
    setSchNewCat('');
    setSchStartDate(today);
    setSchEndDate(today);
    setSchStartTime('09:00');
    setSchEndTime('10:00');
    setSchRecurrence('once');
    setSchNote('');
    setSchError(null);
    setSchFormOpen(true);
  };

  const openAddTodo = () => {
    setTodoTitle('');
    setTodoCatId(state.categories[0]?.id ?? NEW_CAT);
    setTodoNewCat('');
    setTodoPriority('medium');
    setTodoDuration('30m');
    setTodoNote('');
    setTodoSubTasksText('');
    setTodoError(null);
    setTodoFormOpen(true);
  };

  const handleSaveSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    setSchError(null);
    const res = createScheduleItems(state, {
      title: schTitle,
      categoryId: schCatId === NEW_CAT ? undefined : schCatId,
      newCategoryName: schCatId === NEW_CAT ? schNewCat : undefined,
      startDate: schStartDate,
      endDate: schRecurrence === 'once' ? schStartDate : schEndDate,
      startTime: schStartTime,
      endTime: schEndTime,
      note: schNote,
      recurrence: schRecurrence
    });

    if (!res.ok) {
      setSchError(res.error ?? 'Gagal menyimpan jadwal.');
      return;
    }

    if (res.overlaps.length > 0) {
      setConflictPending({
        overlaps: res.overlaps,
        nextState: res.state,
        createdCount: res.created.length
      });
      return;
    }

    setState(res.state);
    setSchFormOpen(false);
    setScheduleSubView('active');
    setToast(`${res.created.length} jadwal ditambahkan ke agenda.`);
  };

  const handleSaveTodo = (e: React.FormEvent) => {
    e.preventDefault();
    setTodoError(null);
    const subTaskTitles = todoSubTasksText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = addTodoItem(state, {
      title: todoTitle,
      categoryId: todoCatId === NEW_CAT ? undefined : todoCatId,
      newCategoryName: todoCatId === NEW_CAT ? todoNewCat : undefined,
      note: todoNote,
      priority: todoPriority,
      duration: todoDuration,
      subTaskTitles
    });

    if (!res.ok) {
      setTodoError(res.error ?? 'Gagal menyimpan todo.');
      return;
    }

    setState(res.state);
    setTodoFormOpen(false);
    setTodoSubView('active');
    setToast('Todo ditambahkan ke backlog.');
  };

  const handleConfirmTimeAction = (e: React.FormEvent) => {
    e.preventDefault();
    setTimeActionError(null);

    if (rescheduleTarget) {
      const res = rescheduleItem(state, rescheduleTarget.id, {
        date: targetDate,
        startTime: targetStartTime,
        endTime: targetEndTime
      });
      if (!res.ok) {
        setTimeActionError(res.error ?? 'Gagal menjadwalkan ulang.');
        return;
      }
      setState(res.state);
      setRescheduleTarget(null);
      setToast('Jadwal berhasil diperbarui.');
      return;
    }

    if (promoteTarget) {
      const res = promoteTodoToSchedule(state, promoteTarget.id, {
        date: targetDate,
        startTime: targetStartTime,
        endTime: targetEndTime
      });
      if (!res.ok) {
        setTimeActionError(res.error ?? 'Gagal menjadwalkan todo.');
        return;
      }
      setState(res.state);
      setPromoteTarget(null);
      setMainTab('schedule');
      setScheduleSubView('active');
      setToast(
        res.overlaps.length > 0
          ? 'Todo dijadwalkan (ada bentrok jam dengan jadwal lain).'
          : 'Todo dipindahkan ke Penjadwalan.'
      );
    }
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
    const res = deletePlannerCategory(state, catId);
    if (!res.ok) {
      setCatError(res.error ?? 'Kategori tidak dapat dihapus.');
      return;
    }
    setState(res.state);
    if (categoryFilterId === catId) setCategoryFilterId('all');
  };

  const now = new Date();

  useEffect(() => {
    saveNotificationPrefs(notifPrefs);
    if (notifPrefs.enabled && notifPermission === 'granted') {
      void triggerDuePlannerNotifications(state);
    }
  }, [notifPrefs, notifPermission, state]);

  const handleEnableNotifications = async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      setNotifPrefs((prev) => ({ ...prev, enabled: true }));
      void showLocalNotification(
        'Notifikasi Jadwal & Todo Aktif',
        `Pengingat akan muncul ${notifPrefs.leadMinutes === 0 ? 'tepat waktu' : `${notifPrefs.leadMinutes} menit sebelum jadwal`}.`,
        'wellbeing_notif_enabled'
      );
      setToast('Notifikasi Jadwal & Todo diaktifkan!');
    } else if (perm === 'denied') {
      setNotifPrefs((prev) => ({ ...prev, enabled: false }));
      setToast('Izin notifikasi ditolak browser. Aktifkan di Pengaturan Situs Chrome.');
    } else {
      setToast('Browser/perangkat ini belum mendukung Web Notification.');
    }
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 max-w-xs -translate-x-1/2 rounded-2xl bg-slate-900 px-4 py-2.5 text-center text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Pengaturan Notifikasi Jadwal & Todo */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            {notifPrefs.enabled && notifPermission === 'granted' ? (
              <Bell className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <BellOff className="h-4 w-4 shrink-0 text-slate-400" />
            )}
            <div className="min-w-0">
              <p className="font-bold text-slate-900 dark:text-white">
                Notifikasi Jadwal &amp; Todo
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {notifPermission === 'unsupported'
                  ? 'Perangkat/browser belum mendukung notifikasi web.'
                  : notifPermission === 'denied'
                    ? 'Izin notifikasi diblokir. Izinkan di Pengaturan Situs Chrome.'
                    : notifPrefs.enabled && notifPermission === 'granted'
                      ? `Aktif (${notifPrefs.leadMinutes === 0 ? 'tepat waktu' : `${notifPrefs.leadMinutes} mnt sebelum jadwal`})`
                      : 'Nonaktif — aktifkan untuk pengingat jadwal & todo saat aplikasi terbuka.'}
              </p>
            </div>
          </div>
          {notifPrefs.enabled && notifPermission === 'granted' ? (
            <button
              type="button"
              onClick={() => setNotifPrefs((prev) => ({ ...prev, enabled: false }))}
              className="shrink-0 rounded-xl border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Matikan
            </button>
          ) : (
            <button
              type="button"
              disabled={notifPermission === 'unsupported'}
              onClick={() => void handleEnableNotifications()}
              className="shrink-0 rounded-xl bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-40"
            >
              Aktifkan
            </button>
          )}
        </div>

        {notifPrefs.enabled && notifPermission === 'granted' && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
            <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
              <span>Ingatkan:</span>
              <select
                value={notifPrefs.leadMinutes}
                onChange={(e) =>
                  setNotifPrefs((prev) => ({
                    ...prev,
                    leadMinutes: Number(e.target.value) as ReminderLeadMinutes
                  }))
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                <option value={0}>Tepat waktu</option>
                <option value={5}>5 mnt sebelum</option>
                <option value={10}>10 mnt sebelum</option>
                <option value={15}>15 mnt sebelum</option>
                <option value={30}>30 mnt sebelum</option>
              </select>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
              <input
                type="checkbox"
                checked={notifPrefs.todoDailyReminder}
                onChange={(e) =>
                  setNotifPrefs((prev) => ({
                    ...prev,
                    todoDailyReminder: e.target.checked
                  }))
                }
                className="h-3.5 w-3.5 accent-sky-600"
              />
              <span>Pengingat Todo Harian</span>
            </label>
          </div>
        )}
      </div>

      {/* Main 3-Tab Switcher: Apa Itu Waktu? | Jadwal | Todo */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
        <button
          type="button"
          onClick={() => setMainTab('time_wisdom')}
          className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold transition-colors ${
            mainTab === 'time_wisdom'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <span>Apa Itu Waktu?</span>
        </button>
        <button
          type="button"
          onClick={() => setMainTab('schedule')}
          className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold transition-colors ${
            mainTab === 'schedule'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <CalendarClock className="h-3.5 w-3.5 shrink-0 text-sky-600" />
          <span>Jadwal ({scheduleLists.upcoming.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setMainTab('todo')}
          className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-bold transition-colors ${
            mainTab === 'todo'
              ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          <ListTodo className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>Todo ({todoLists.active.length})</span>
        </button>
      </div>

      {/* TAB 1: BUKU "APA ITU WAKTU?" (STEMI) */}
      {mainTab === 'time_wisdom' && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 pb-3 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                STEMI
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                Traktat Pengantar Penjadwalan
              </span>
            </div>
            <h2 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
              {BUILTIN_TIME_TRACT_BOOK.title}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {BUILTIN_TIME_TRACT_BOOK.author}
            </p>
          </div>

          <ChristianReadingDisclaimer sourceLabel="GRII / STEMI (Stephen Tong Evangelistic Ministries International)" />

          <div className="whitespace-pre-line text-xs leading-relaxed text-slate-800 dark:text-slate-100">
            {BUILTIN_TIME_TRACT_BOOK.pages[0]?.content}
          </div>

          {BUILTIN_TIME_TRACT_BOOK.pages[0]?.footer && (
            <p className="rounded-xl bg-slate-50 p-2.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              {BUILTIN_TIME_TRACT_BOOK.pages[0].footer}
            </p>
          )}

          {BUILTIN_TIME_TRACT_BOOK.pages[1] && (
            <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
              <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900 dark:bg-amber-900/50 dark:text-amber-200">
                {BUILTIN_TIME_TRACT_BOOK.pages[1].header}
              </span>
              {BUILTIN_TIME_TRACT_BOOK.pages[1].title && (
                <h3 className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {BUILTIN_TIME_TRACT_BOOK.pages[1].title}
                </h3>
              )}
              <p className="whitespace-pre-line text-xs leading-relaxed text-slate-800 dark:text-slate-100">
                {BUILTIN_TIME_TRACT_BOOK.pages[1].content}
              </p>
              {BUILTIN_TIME_TRACT_BOOK.pages[1].footer && (
                <p className="text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                  {BUILTIN_TIME_TRACT_BOOK.pages[1].footer}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMainTab('schedule')}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 text-xs font-bold text-white active:bg-sky-700"
          >
            <CalendarClock className="h-4 w-4" />
            <span>Mulai Buat Jadwal Sekarang &rarr;</span>
          </button>
        </section>
      )}

      {/* Compact Filter Toggle & Category Button */}
      {mainTab !== 'time_wisdom' && (
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => setFiltersOpen((o) => !o)}
          className={`flex min-h-[38px] flex-1 items-center justify-between rounded-xl border px-3 text-xs font-medium ${
            filtersOpen || searchQuery || categoryFilterId !== 'all' || rangePreset === 'custom'
              ? 'border-sky-500 bg-sky-50/50 text-sky-700 dark:border-sky-700 dark:bg-sky-950/30 dark:text-sky-300'
              : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          <span className="flex items-center gap-1.5 truncate">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {searchQuery
                ? `Cari: "${searchQuery}"`
                : mainTab === 'schedule'
                  ? `Filter (${RANGE_OPTIONS.find((r) => r.value === rangePreset)?.label})`
                  : 'Filter & Cari'}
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
          <Tags className="h-3.5 w-3.5 text-sky-600" />
          <span>Kategori</span>
        </button>
      </div>
      )}

      {filtersOpen && (
        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={mainTab === 'schedule' ? 'Cari jadwal...' : 'Cari todo...'}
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

          <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
            <button
              type="button"
              onClick={() => setCategoryFilterId('all')}
              className={`min-h-[30px] shrink-0 rounded-md px-2.5 text-[11px] font-medium ${
                categoryFilterId === 'all'
                  ? 'bg-slate-900 text-white'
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
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 text-slate-600'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {mainTab === 'schedule' && (
            <>
              <FilterChips
                options={RANGE_OPTIONS}
                selected={rangePreset}
                onChange={setRangePreset}
              />
              {rangePreset === 'custom' && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs"
                  />
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="min-h-[36px] rounded-lg border border-slate-200 px-2 text-xs"
                  />
                </div>
              )}
            </>
          )}

          {mainTab === 'todo' && (
            <div className="flex gap-1 overflow-x-auto no-scrollbar">
              {(['all', 'high', 'medium', 'low'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={`min-h-[30px] shrink-0 rounded-md px-2.5 text-[11px] font-medium ${
                    priorityFilter === p
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 text-slate-600'
                  }`}
                >
                  {p === 'all' ? 'Semua Prioritas' : PRIORITY_BADGE[p].label}
                </button>
              ))}
            </div>
          )}

          {/* Prinsip Manajemen Waktu & Todo (Abu-abu Miring, Prioritas & Visibilitas Custom) */}
          {(() => {
            const ordered = getOrderedPrinciples(state);
            const activePrinciples = ordered.filter((p) => p.enabled);
            return (
              <section className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold italic text-slate-500 dark:text-slate-400">
                    Prinsip Todo &amp; Waktu ({activePrinciples.length}/{ordered.length} aktif)
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrinciplesSheetOpen(true)}
                    className="text-[11px] font-semibold text-indigo-600 underline dark:text-indigo-400"
                  >
                    Atur Prioritas / Sembunyikan
                  </button>
                </div>
                {activePrinciples.length === 0 ? (
                  <p className="mt-1.5 text-[11px] italic text-slate-400 dark:text-slate-500">
                    Semua prinsip disembunyikan. Ketuk Atur Prioritas untuk menampilkan kembali.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-[11px] italic leading-relaxed text-slate-500 dark:text-slate-400">
                    {activePrinciples.map((p) => (
                      <li key={p.id}>
                        <span className="font-semibold not-italic text-slate-600 dark:text-slate-300">
                          {p.title}:
                        </span>{' '}
                        {p.summary}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })()}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 1: PENJADWALAN (COMPACT TABLE VIEW) */}
      {/* ======================================================= */}
      {mainTab === 'schedule' && (
        <div className="space-y-2.5">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setScheduleSubView('active')}
              className={`min-h-[36px] flex-1 rounded-lg text-xs font-semibold ${
                scheduleSubView === 'active'
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              Selanjutnya ({scheduleLists.upcoming.length})
            </button>
            <button
              type="button"
              onClick={() => setScheduleSubView('history')}
              className={`min-h-[36px] flex-1 rounded-lg text-xs font-semibold ${
                scheduleSubView === 'history'
                  ? 'bg-slate-800 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              Selesai / Batal ({scheduleLists.history.length})
            </button>
          </div>

          {scheduleSubView === 'active' ? (
            scheduleLists.upcoming.length === 0 ? (
              <EmptyState
                icon={<CalendarClock className="h-5 w-5" />}
                title="Tidak ada kegiatan terjadwal"
                description="Ketuk + Jadwal di bawah atau jadwalkan tugas dari tab Todo."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="grid grid-cols-[74px_1fr_auto] gap-2 border-b border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <span>Waktu</span>
                  <span>Kegiatan</span>
                  <span>Aksi</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {scheduleLists.upcoming.map((item) => {
                    const overdue = isScheduleOverdue(item, now);
                    const catName = categoryMap.get(item.categoryId)?.name ?? 'Umum';
                    return (
                      <div
                        key={item.id}
                        className={`grid grid-cols-[74px_1fr_auto] items-center gap-2 px-2.5 py-2 ${
                          overdue ? 'bg-amber-50/70 dark:bg-amber-950/30' : ''
                        }`}
                      >
                        <div className="text-[10px] leading-tight">
                          <p className="font-bold text-slate-700">
                            {item.date.slice(5)}
                          </p>
                          <p className="font-mono text-sky-700 dark:text-sky-400">
                            {item.startTime}–{item.endTime}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActionSchedule(item)}
                          className="min-w-0 text-left"
                        >
                          <div className="flex items-center gap-1">
                            {overdue && (
                              <AlertTriangle className="h-3 w-3 shrink-0 text-amber-600" />
                            )}
                            <span className="truncate text-xs font-semibold text-slate-900">
                              {item.title}
                            </span>
                          </div>
                          <p className="truncate text-[10px] text-slate-500">
                            {catName}
                            {overdue ? ' • Lewat waktu (validasi)' : ''}
                          </p>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          {item.mandatoryType ? (
                            <button
                              type="button"
                              onClick={() => {
                                window.sessionStorage.setItem(
                                  'wellbeing_profile_target_tab',
                                  'logs'
                                );
                                window.dispatchEvent(
                                  new CustomEvent('wellbeing:open-module', {
                                    detail: { moduleId: 'profile' }
                                  })
                                );
                              }}
                              className="flex h-8 items-center justify-center rounded-lg bg-indigo-600 px-2 text-[10px] font-bold text-white active:bg-indigo-700"
                              title="Isi form Data Diri untuk menyelesaikan"
                            >
                              Selesaikan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setState((prev) =>
                                  setScheduleStatus(prev, item.id, 'completed')
                                );
                                setToast('Jadwal selesai.');
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white active:bg-emerald-700"
                              aria-label="Selesai"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setActionSchedule(item)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
                            aria-label="Opsi Jadwal"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ) : scheduleLists.history.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Belum ada riwayat jadwal"
              description="Jadwal selesai atau dibatalkan akan tampil ringkas di sini."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {scheduleLists.history.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-700 line-through">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {item.date.slice(5)} • {item.startTime}–{item.endTime} •{' '}
                      {item.status === 'completed' ? 'Selesai' : 'Dibatalkan'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) =>
                          setScheduleStatus(prev, item.id, 'scheduled')
                        )
                      }
                      className="font-semibold text-sky-600"
                    >
                      Aktifkan
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          type: 'schedule',
                          id: item.id,
                          title: item.title
                        })
                      }
                      className="font-semibold text-rose-600"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Prinsip Manajemen Waktu & Todo (Abu-abu Miring, Prioritas & Visibilitas Custom) */}
          {(() => {
            const ordered = getOrderedPrinciples(state);
            const activePrinciples = ordered.filter((p) => p.enabled);
            return (
              <section className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold italic text-slate-500 dark:text-slate-400">
                    Prinsip Todo &amp; Waktu ({activePrinciples.length}/{ordered.length} aktif)
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrinciplesSheetOpen(true)}
                    className="text-[11px] font-semibold text-indigo-600 underline dark:text-indigo-400"
                  >
                    Atur Prioritas / Sembunyikan
                  </button>
                </div>
                {activePrinciples.length === 0 ? (
                  <p className="mt-1.5 text-[11px] italic text-slate-400 dark:text-slate-500">
                    Semua prinsip disembunyikan. Ketuk Atur Prioritas untuk menampilkan kembali.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-[11px] italic leading-relaxed text-slate-500 dark:text-slate-400">
                    {activePrinciples.map((p) => (
                      <li key={p.id}>
                        <span className="font-semibold not-italic text-slate-600 dark:text-slate-300">
                          {p.title}:
                        </span>{' '}
                        {p.summary}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })()}
        </div>
      )}

      {/* ======================================================= */}
      {/* TAB 2: LIST TODO TIDAK TERJADWALKAN (COMPACT TABLE VIEW) */}
      {/* ======================================================= */}
      {mainTab === 'todo' && (
        <div className="space-y-2.5">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setTodoSubView('active')}
              className={`min-h-[36px] flex-1 rounded-lg text-xs font-semibold ${
                todoSubView === 'active'
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              Belum Selesai ({todoLists.active.length})
            </button>
            <button
              type="button"
              onClick={() => setTodoSubView('history')}
              className={`min-h-[36px] flex-1 rounded-lg text-xs font-semibold ${
                todoSubView === 'history'
                  ? 'bg-slate-800 text-white'
                  : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              Selesai / Batal ({todoLists.history.length})
            </button>
          </div>

          {todoSubView === 'active' ? (
            todoLists.active.length === 0 ? (
              <EmptyState
                icon={<ListTodo className="h-5 w-5" />}
                title="Todo backlog kosong"
                description="Ketuk + Todo di bawah untuk menambah tugas baru."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="grid grid-cols-[44px_1fr_auto] gap-2 border-b border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <span>Prio</span>
                  <span>Tugas</span>
                  <span>Aksi</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {todoLists.active.map((todo) => {
                    const catName = categoryMap.get(todo.categoryId)?.name ?? 'Umum';
                    const badge = PRIORITY_BADGE[todo.priority];
                    const doneSub = todo.subTasks.filter((s) => s.done).length;
                    return (
                      <div
                        key={todo.id}
                        className="grid grid-cols-[44px_1fr_auto] items-center gap-2 px-2.5 py-2"
                      >
                        <span
                          className={`rounded px-1.5 py-0.5 text-center text-[10px] font-bold ${badge.cls}`}
                        >
                          {badge.label.slice(0, 3)}
                        </span>

                        <button
                          type="button"
                          onClick={() => setActionTodo(todo)}
                          className="min-w-0 text-left"
                        >
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {todo.title}
                          </p>
                          <p className="truncate text-[10px] text-slate-500">
                            {catName} • {todo.duration}
                            {todo.subTasks.length > 0
                              ? ` • Sub ${doneSub}/${todo.subTasks.length}`
                              : ''}
                          </p>
                        </button>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setPromoteTarget(todo);
                              setTargetDate(getTodayIsoDate());
                              setTargetStartTime('09:00');
                              setTargetEndTime('10:00');
                              setTimeActionError(null);
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white active:bg-sky-700"
                            aria-label="Jadwalkan"
                            title="Jadwalkan"
                          >
                            <CalendarPlus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setState((prev) =>
                                setTodoStatus(prev, todo.id, 'completed')
                              );
                              setToast('Todo selesai!');
                            }}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white active:bg-emerald-700"
                            aria-label="Selesai"
                            title="Selesai"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setActionTodo(todo)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
                            aria-label="Detail & Aksi Todo"
                          >
                            <MoreHorizontal className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ) : todoLists.history.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="h-5 w-5" />}
              title="Belum ada riwayat todo"
              description="Todo yang selesai atau dibatalkan tampil di sini."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
              {todoLists.history.map((todo) => (
                <div
                  key={todo.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-slate-700 line-through">
                      {todo.title}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {todo.status === 'completed' ? 'Selesai' : 'Dibatalkan'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        setState((prev) => setTodoStatus(prev, todo.id, 'active'))
                      }
                      className="font-semibold text-emerald-600"
                    >
                      Aktifkan
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteConfirm({
                          type: 'todo',
                          id: todo.id,
                          title: todo.title
                        })
                      }
                      className="font-semibold text-rose-600"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Prinsip Manajemen Waktu & Todo (Abu-abu Miring, Prioritas & Visibilitas Custom) */}
          {(() => {
            const ordered = getOrderedPrinciples(state);
            const activePrinciples = ordered.filter((p) => p.enabled);
            return (
              <section className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold italic text-slate-500 dark:text-slate-400">
                    Prinsip Todo &amp; Waktu ({activePrinciples.length}/{ordered.length} aktif)
                  </span>
                  <button
                    type="button"
                    onClick={() => setPrinciplesSheetOpen(true)}
                    className="text-[11px] font-semibold text-indigo-600 underline dark:text-indigo-400"
                  >
                    Atur Prioritas / Sembunyikan
                  </button>
                </div>
                {activePrinciples.length === 0 ? (
                  <p className="mt-1.5 text-[11px] italic text-slate-400 dark:text-slate-500">
                    Semua prinsip disembunyikan. Ketuk Atur Prioritas untuk menampilkan kembali.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-[11px] italic leading-relaxed text-slate-500 dark:text-slate-400">
                    {activePrinciples.map((p) => (
                      <li key={p.id}>
                        <span className="font-semibold not-italic text-slate-600 dark:text-slate-300">
                          {p.title}:
                        </span>{' '}
                        {p.summary}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })()}
        </div>
      )}

      {/* Floating Add Button */}
      {mainTab !== 'time_wisdom' && (
        <button
          type="button"
          onClick={mainTab === 'schedule' ? openAddSchedule : openAddTodo}
          className={`fixed bottom-6 right-4 z-20 flex h-14 items-center gap-2 rounded-full px-5 text-sm font-semibold text-white shadow-lg active:scale-95 sm:right-[calc(50%-15rem)] ${
            mainTab === 'schedule' ? 'bg-sky-600' : 'bg-emerald-600'
          }`}
        >
          <Plus className="h-5 w-5" />
          <span>{mainTab === 'schedule' ? 'Jadwal' : 'Todo'}</span>
        </button>
      )}

      {/* ADD SCHEDULE SHEET */}
      <BottomSheet
        open={schFormOpen}
        onClose={() => setSchFormOpen(false)}
        title="Tambah Jadwal"
      >
        <form onSubmit={handleSaveSchedule} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Judul Kegiatan
            </label>
            <input
              type="text"
              value={schTitle}
              onChange={(e) => setSchTitle(e.target.value)}
              placeholder="Mis. Meeting proyek, Gym, Belajar..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Kategori
            </label>
            <select
              value={schCatId}
              onChange={(e) => setSchCatId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value={NEW_CAT}>+ Kategori Baru...</option>
            </select>
          </div>

          {schCatId === NEW_CAT && (
            <input
              type="text"
              value={schNewCat}
              onChange={(e) => setSchNewCat(e.target.value)}
              placeholder="Nama kategori baru..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Pengulangan
            </label>
            <select
              value={schRecurrence}
              onChange={(e) => setSchRecurrence(e.target.value as RecurrenceType)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="once">Sekali saja</option>
              <option value="daily">Harian (Generate ke agenda)</option>
              <option value="weekly">Mingguan (Generate ke agenda)</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                {schRecurrence === 'once' ? 'Tanggal' : 'Tanggal Mulai'}
              </label>
              <input
                type="date"
                value={schStartDate}
                onChange={(e) => {
                  setSchStartDate(e.target.value);
                  if (schEndDate < e.target.value) setSchEndDate(e.target.value);
                }}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>

            {schRecurrence !== 'once' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Tanggal Berakhir
                </label>
                <input
                  type="date"
                  min={schStartDate}
                  value={schEndDate}
                  onChange={(e) => setSchEndDate(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Jam Mulai
              </label>
              <input
                type="time"
                value={schStartTime}
                onChange={(e) => setSchStartTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Jam Selesai
              </label>
              <input
                type="time"
                value={schEndTime}
                onChange={(e) => setSchEndTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              value={schNote}
              onChange={(e) => setSchNote(e.target.value)}
              placeholder="Detail lokasi atau hal yang perlu disiapkan..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          {schError && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {schError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white active:bg-sky-700"
          >
            Simpan Jadwal
          </button>
        </form>
      </BottomSheet>

      {/* ADD TODO SHEET */}
      <BottomSheet
        open={todoFormOpen}
        onClose={() => setTodoFormOpen(false)}
        title="Tambah Todo Tidak Terjadwalkan"
      >
        <form onSubmit={handleSaveTodo} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Judul Tugas
            </label>
            <input
              type="text"
              value={todoTitle}
              onChange={(e) => setTodoTitle(e.target.value)}
              placeholder="Apa yang perlu dikerjakan nanti?"
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Prioritas
              </label>
              <select
                value={todoPriority}
                onChange={(e) => setTodoPriority(e.target.value as TodoPriority)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="high">Tinggi</option>
                <option value="medium">Sedang</option>
                <option value="low">Rendah</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Estimasi Durasi
              </label>
              <select
                value={todoDuration}
                onChange={(e) => setTodoDuration(e.target.value as TodoDuration)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="<15m">&lt; 15 menit</option>
                <option value="30m">± 30 menit</option>
                <option value="1h+">1 jam+</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Kategori
            </label>
            <select
              value={todoCatId}
              onChange={(e) => setTodoCatId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              {state.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
              <option value={NEW_CAT}>+ Kategori Baru...</option>
            </select>
          </div>

          {todoCatId === NEW_CAT && (
            <input
              type="text"
              value={todoNewCat}
              onChange={(e) => setTodoNewCat(e.target.value)}
              placeholder="Nama kategori baru..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3.5 text-sm"
            />
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Sub-langkah / Checklist (1 baris = 1 langkah, Opsional)
            </label>
            <textarea
              rows={3}
              value={todoSubTasksText}
              onChange={(e) => setTodoSubTasksText(e.target.value)}
              placeholder={'Mis.\nBeli bahan\nSiapkan dokumen'}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Catatan (Opsional)
            </label>
            <textarea
              rows={2}
              value={todoNote}
              onChange={(e) => setTodoNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          {todoError && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {todoError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white active:bg-emerald-700"
          >
            Simpan Todo
          </button>

          {(() => {
            const topActive = getOrderedPrinciples(state)
              .filter((p) => p.enabled)
              .slice(0, 3);
            if (topActive.length === 0) return null;
            return (
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-[11px] italic text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
                <div className="mb-1 flex items-center justify-between gap-2 not-italic">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Pengingat Prinsip Prioritas:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setTodoFormOpen(false);
                      setPrinciplesSheetOpen(true);
                    }}
                    className="font-semibold text-indigo-600 underline dark:text-indigo-400"
                  >
                    Atur
                  </button>
                </div>
                <ul className="space-y-1">
                  {topActive.map((p) => (
                    <li key={p.id}>
                      • {p.title} — {p.summary}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })()}
        </form>
      </BottomSheet>

      {/* CUSTOMIZE PRINCIPLES PRIORITY SHEET */}
      <BottomSheet
        open={principlesSheetOpen}
        onClose={() => setPrinciplesSheetOpen(false)}
        title="Atur Prioritas Prinsip Todo & Waktu"
      >
        <div className="space-y-3">
          <p className="text-xs italic text-slate-500 dark:text-slate-400">
            Urutkan kriteria yang paling penting bagi Anda ke atas, dan hilangkan centang pada
            kriteria yang tidak perlu dibaca/dicek.
          </p>
          <div className="space-y-2">
            {getOrderedPrinciples(state).map((p, idx, arr) => (
              <div
                key={p.id}
                className="flex items-start gap-2 rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-700"
              >
                <input
                  type="checkbox"
                  checked={p.enabled}
                  onChange={() =>
                    setState((prev) => togglePrincipleEnabled(prev, p.id))
                  }
                  className="mt-0.5 h-4 w-4 accent-indigo-600"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-bold ${
                      p.enabled
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-400 line-through dark:text-slate-500'
                    }`}
                  >
                    {p.title}
                  </p>
                  <p className="mt-0.5 text-[11px] italic text-slate-500 dark:text-slate-400">
                    {p.summary}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() =>
                      setState((prev) => movePrincipleOrder(prev, p.id, 'up'))
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-30 dark:border-slate-700"
                    aria-label="Naikkan prioritas"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === arr.length - 1}
                    onClick={() =>
                      setState((prev) => movePrincipleOrder(prev, p.id, 'down'))
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-30 dark:border-slate-700"
                    aria-label="Turunkan prioritas"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-100 p-3 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <p className="font-bold text-slate-800 dark:text-white">
              Resep Mulai Minimalis (80% Manfaat):
            </p>
            <p className="mt-0.5 italic">
              1) Satu inbox (tangkap semua) • 2) Harian: pilih top 3 &amp; timebox • 3) Mingguan:
              evaluasi 30 menit untuk membersihkan &amp; menata ulang prioritas.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setState((prev) => resetPrinciplePrefs(prev));
              setToast('Urutan & visibilitas prinsip dikembalikan ke default.');
            }}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
          >
            Reset Urutan Default
          </button>
        </div>
      </BottomSheet>

      {/* RESCHEDULE OR PROMOTE TODO SHEET */}
      <BottomSheet
        open={Boolean(rescheduleTarget || promoteTarget)}
        onClose={() => {
          setRescheduleTarget(null);
          setPromoteTarget(null);
        }}
        title={rescheduleTarget ? 'Jadwalkan Ulang' : 'Jadwalkan Todo'}
      >
        <form onSubmit={handleConfirmTimeAction} className="space-y-4">
          <p className="text-sm font-semibold text-slate-800">
            {rescheduleTarget?.title ?? promoteTarget?.title}
          </p>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Tanggal
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Jam Mulai
              </label>
              <input
                type="time"
                value={targetStartTime}
                onChange={(e) => setTargetStartTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Jam Selesai
              </label>
              <input
                type="time"
                value={targetEndTime}
                onChange={(e) => setTargetEndTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>
          </div>

          {timeActionError && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
              {timeActionError}
            </p>
          )}

          <button
            type="submit"
            className="min-h-[48px] w-full rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white"
          >
            Simpan ke Jadwal
          </button>
        </form>
      </BottomSheet>

      {/* CATEGORY MANAGER SHEET */}
      <BottomSheet
        open={catManagerOpen}
        onClose={() => setCatManagerOpen(false)}
        title="Kelola Kategori"
      >
        <div className="space-y-4">
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={catInputName}
              onChange={(e) => setCatInputName(e.target.value)}
              placeholder="Tambah kategori baru..."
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
                    <p className="text-xs text-slate-500">{count} item</p>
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

      {/* SHEET RESOLUSI BENTROK JADWAL */}
      <BottomSheet
        open={Boolean(conflictPending)}
        onClose={() => setConflictPending(null)}
        title="Jadwal Bentrok Ditemukan"
      >
        {conflictPending && (
          <div className="space-y-3 text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              Jadwal baru bertumpukan dengan kegiatan berikut:
            </p>
            <div className="divide-y divide-amber-200 rounded-xl border border-amber-200 bg-amber-50 dark:divide-amber-900/60 dark:border-amber-800 dark:bg-amber-950/40">
              {conflictPending.overlaps.map((ov) => (
                <div key={ov.id} className="flex items-center justify-between gap-2 p-2.5">
                  <div className="min-w-0">
                    <p className="truncate font-bold text-amber-900 dark:text-amber-200">
                      {ov.title}
                    </p>
                    <p className="text-[11px] text-amber-800 dark:text-amber-300">
                      {ov.date} • {ov.startTime}–{ov.endTime}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const shiftedStart = addMinutesToHHmm(ov.startTime, 60);
                      const shiftedEnd = addMinutesToHHmm(ov.endTime, 60);
                      const updated = shiftScheduleItem(
                        conflictPending.nextState,
                        ov.id,
                        ov.date,
                        shiftedStart,
                        shiftedEnd
                      );
                      setState(updated);
                      setConflictPending(null);
                      setSchFormOpen(false);
                      setScheduleSubView('active');
                      setToast(`"${ov.title}" digeser ke ${shiftedStart}–${shiftedEnd} & jadwal baru disimpan.`);
                    }}
                    className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    Geser +1 Jam
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const firstConflict = conflictPending.overlaps[0];
                  if (firstConflict) {
                    setSchStartTime(firstConflict.endTime);
                    setSchEndTime(addMinutesToHHmm(firstConflict.endTime, 30));
                  }
                  setConflictPending(null);
                }}
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                Geser Jadwal Baru
              </button>
              <button
                type="button"
                onClick={() => {
                  setState(conflictPending.nextState);
                  setConflictPending(null);
                  setSchFormOpen(false);
                  setScheduleSubView('active');
                  setToast(`${conflictPending.createdCount} jadwal disimpan (paralel).`);
                }}
                className="min-h-[42px] rounded-xl bg-indigo-600 px-3 font-bold text-white"
              >
                Tetap Simpan (Paralel)
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      {/* ACTION / DETAIL SHEET UNTUK JADWAL */}
      <BottomSheet
        open={Boolean(actionSchedule)}
        onClose={() => setActionSchedule(null)}
        title="Detail & Aksi Jadwal"
      >
        {actionSchedule && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 space-y-1">
              <p className="font-bold text-sm text-slate-900">{actionSchedule.title}</p>
              <p className="text-slate-600">
                {formatDisplayDate(actionSchedule.date)} • {actionSchedule.startTime}–
                {actionSchedule.endTime}
              </p>
              <p className="text-slate-500">
                Kategori: {categoryMap.get(actionSchedule.categoryId)?.name ?? 'Umum'}
              </p>
              {actionSchedule.note && (
                <p className="pt-1 font-medium text-emerald-700">{actionSchedule.note}</p>
              )}
              {actionSchedule.mandatoryType && (
                <button
                  type="button"
                  onClick={() => {
                    setActionSchedule(null);
                    window.sessionStorage.setItem('wellbeing_profile_target_tab', 'logs');
                    window.dispatchEvent(
                      new CustomEvent('wellbeing:open-module', {
                        detail: { moduleId: 'profile' }
                      })
                    );
                  }}
                  className="mt-2 min-h-[38px] w-full rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white"
                >
                  Lihat &amp; Edit Isian di Data Diri
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  const item = actionSchedule;
                  setActionSchedule(null);
                  setRescheduleTarget(item);
                  setTargetDate(item.date);
                  setTargetStartTime(item.startTime);
                  setTargetEndTime(item.endTime);
                  setTimeActionError(null);
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 font-semibold text-slate-800"
              >
                <CalendarClock className="h-4 w-4 text-sky-600" />
                <span>Jadwal Ulang</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = demoteScheduleToTodo(state, actionSchedule.id);
                  if (res.ok) {
                    setState(res.state);
                    setToast('Dikembalikan ke Todo.');
                  }
                  setActionSchedule(null);
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 font-semibold text-slate-800"
              >
                <ArrowRightLeft className="h-4 w-4 text-indigo-600" />
                <span>Ke Todo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setState((prev) =>
                    setScheduleStatus(prev, actionSchedule.id, 'cancelled')
                  );
                  setActionSchedule(null);
                  setToast('Jadwal dibatalkan.');
                }}
                className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 font-semibold text-amber-800"
              >
                <Ban className="h-4 w-4" />
                <span>Batalkan</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const item = actionSchedule;
                  setActionSchedule(null);
                  setDeleteConfirm({ type: 'schedule', id: item.id, title: item.title });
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

      {/* ACTION / DETAIL SHEET UNTUK TODO */}
      <BottomSheet
        open={Boolean(actionTodo)}
        onClose={() => setActionTodo(null)}
        title="Detail & Aksi Todo"
      >
        {actionTodo && (() => {
          const liveTodo = state.todos.find((t) => t.id === actionTodo.id) ?? actionTodo;
          return (
            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-slate-50 p-3 space-y-1">
                <p className="font-bold text-sm text-slate-900">{liveTodo.title}</p>
                <p className="text-slate-500">
                  {categoryMap.get(liveTodo.categoryId)?.name ?? 'Umum'} • Prioritas{' '}
                  {PRIORITY_BADGE[liveTodo.priority].label} • {liveTodo.duration}
                </p>
                {liveTodo.note && (
                  <p className="pt-1 text-slate-700">{liveTodo.note}</p>
                )}
              </div>

              {liveTodo.subTasks.length > 0 && (
                <div className="space-y-1.5 rounded-xl border border-slate-200 p-3">
                  <p className="font-bold text-slate-700">Sub-langkah:</p>
                  {liveTodo.subTasks.map((sub) => (
                    <label
                      key={sub.id}
                      className="flex min-h-[30px] cursor-pointer items-center gap-2"
                    >
                      <input
                        type="checkbox"
                        checked={sub.done}
                        onChange={() =>
                          setState((prev) =>
                            toggleTodoSubTask(prev, liveTodo.id, sub.id)
                          )
                        }
                        className="h-4 w-4 rounded accent-emerald-600"
                      />
                      <span className={sub.done ? 'line-through text-slate-400' : ''}>
                        {sub.title}
                      </span>
                    </label>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) =>
                      setTodoStatus(prev, liveTodo.id, 'cancelled')
                    );
                    setActionTodo(null);
                    setToast('Todo dibatalkan.');
                  }}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 font-semibold text-amber-800"
                >
                  <Ban className="h-4 w-4" />
                  <span>Batalkan</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActionTodo(null);
                    setDeleteConfirm({
                      type: 'todo',
                      id: liveTodo.id,
                      title: liveTodo.title
                    });
                  }}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 font-semibold text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          );
        })()}
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title="Hapus Item?"
        message={`"${deleteConfirm?.title ?? ''}" akan dihapus permanen.`}
        confirmLabel="Hapus"
        destructive
        onConfirm={() => {
          if (!deleteConfirm) return;
          if (deleteConfirm.type === 'schedule') {
            setState((prev) => deleteScheduleItem(prev, deleteConfirm.id));
          } else {
            setState((prev) => deleteTodoItem(prev, deleteConfirm.id));
          }
          setDeleteConfirm(null);
          setToast('Item dihapus.');
        }}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
