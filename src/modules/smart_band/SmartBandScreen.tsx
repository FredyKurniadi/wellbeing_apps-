import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarPlus,
  ClipboardCopy,
  Download,
  HeartPulse,
  Moon,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import {
  getTodayIsoDate,
  STANDARD_TIME_FILTERS,
  type TimeFilter
} from '@shared/date/dateUtils';
import { loadSharedProfileState } from '@shared/profile/profileService';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import { EmptyState } from '@shared/ui/EmptyState';
import { FilterChips } from '@shared/ui/FilterChips';
import {
  createScheduleItems,
  loadPlannerState,
  savePlannerState
} from '@modules/planner/plannerService';
import { addMinutesToHHmm } from '@modules/planner/plannerService';
import { loadWorkoutState, summarizeWorkoutHistory } from '@modules/workout/workoutService';
import { generateSmartBandAiPrompt } from './smartBandPrompt';
import {
  analyzeSmartBandReadiness,
  calculateSmartBandPeriodAverages,
  deleteSmartBandEntry,
  importSmartBandCsv,
  loadSmartBandState,
  querySmartBandEntries,
  saveSmartBandGoals,
  saveSmartBandState,
  SMART_BAND_CSV_TEMPLATE,
  upsertSmartBandEntry
} from './smartBandService';
import type { SmartBandState } from './types';

type SmartBandSubTab = 'log' | 'recovery' | 'trend_ai' | 'guide_csv';

export function downloadSmartBandCsvTemplate(): void {
  const blob = new Blob([SMART_BAND_CSV_TEMPLATE], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'template-smartband.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function SmartBandScreen() {
  const [state, setState] = useState<SmartBandState>(() => loadSmartBandState());
  const [activeTab, setActiveTab] = useState<SmartBandSubTab>('log');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveSmartBandState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const sharedProfile = useMemo(() => loadSharedProfileState().core, []);
  const readiness = useMemo(() => analyzeSmartBandReadiness(state), [state]);
  const periodAvgs = useMemo(() => calculateSmartBandPeriodAverages(state), [state]);

  // Tab 1: Manual entry & CSV import
  const [formOpen, setFormOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvInput, setCsvInput] = useState('');
  const [csvError, setCsvError] = useState<string | null>(null);

  const [entryDate, setEntryDate] = useState(() => getTodayIsoDate());
  const [steps, setSteps] = useState('');
  const [activeCal, setActiveCal] = useState('');
  const [sleepHours, setSleepHours] = useState('');
  const [deepSleep, setDeepSleep] = useState('');
  const [sleepScore, setSleepScore] = useState('');
  const [restingHr, setRestingHr] = useState('');
  const [spo2, setSpo2] = useState('');
  const [stressScore, setStressScore] = useState('');
  const [note, setNote] = useState('');

  const [timeFilter, setTimeFilter] = useState<TimeFilter>('1w');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filteredEntries = useMemo(
    () => querySmartBandEntries(state, timeFilter),
    [state, timeFilter]
  );

  const latest = state.entries[0] ?? null;

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const res = upsertSmartBandEntry(state, {
      date: entryDate,
      steps: steps ? Number(steps) : undefined,
      activeCalories: activeCal ? Number(activeCal) : undefined,
      sleepHours: sleepHours ? Number(sleepHours) : undefined,
      deepSleepHours: deepSleep ? Number(deepSleep) : undefined,
      sleepScore: sleepScore ? Number(sleepScore) : undefined,
      restingHr: restingHr ? Number(restingHr) : undefined,
      spo2: spo2 ? Number(spo2) : undefined,
      stressScore: stressScore ? Number(stressScore) : undefined,
      note
    });
    if (!res.ok) {
      setToast(res.error ?? 'Isi minimal 1 data.');
      return;
    }
    setState(res.state);
    setFormOpen(false);
    setNote('');
    setToast('Data smart band tersimpan.');
  };

  const handleImportCsvText = () => {
    setCsvError(null);
    const res = importSmartBandCsv(state, csvInput);
    if (!res.ok) {
      setCsvError(res.error ?? 'Gagal import CSV.');
      return;
    }
    setState(res.state);
    setCsvInput('');
    setCsvOpen(false);
    setToast(`${res.importedCount} baris data smart band berhasil diimpor!`);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const res = importSmartBandCsv(state, text);
      if (!res.ok) {
        setCsvError(res.error ?? 'File CSV tidak valid.');
        return;
      }
      setState(res.state);
      setCsvOpen(false);
      setToast(`${res.importedCount} baris dari file CSV berhasil diimpor!`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Tab 2: Goals & bedtime reminder
  const [stepsTarget, setStepsTarget] = useState(state.goals.dailyStepsTarget);
  const [sleepTarget, setSleepTarget] = useState(state.goals.dailySleepHoursTarget);
  const [bedtimeHHmm, setBedtimeHHmm] = useState(state.goals.bedtimeReminderHHmm);

  const handleSendBedtimeToPlanner = () => {
    const planner = loadPlannerState();
    const res = createScheduleItems(planner, {
      title: 'Waktu Tidur / Wind-down',
      newCategoryName: 'Kesehatan & Tidur',
      startDate: getTodayIsoDate(),
      startTime: bedtimeHHmm,
      endTime: addMinutesToHHmm(bedtimeHHmm, 30),
      note: `Target tidur ${sleepTarget} jam/malam.`,
      recurrence: 'daily',
      endDate: getTodayIsoDate(new Date(Date.now() + 6 * 86400000))
    });
    if (res.ok) {
      savePlannerState(res.state);
      setToast('Pengingat waktu tidur 7 hari dikirim ke Jadwal!');
    }
  };

  // Tab 3: AI prompt
  const [aiQuestion, setAiQuestion] = useState('');
  const handleCopyAiPrompt = async () => {
    const workoutSummary = summarizeWorkoutHistory(loadWorkoutState());
    const prompt = generateSmartBandAiPrompt({
      state,
      profile: sharedProfile,
      workoutSummary,
      userQuestion: aiQuestion
    });
    const ok = await copyTextToClipboard(prompt);
    setToast(ok ? 'Prompt Smart Band tersalin!' : 'Salin manual jika clipboard diblokir.');
  };

  return (
    <div className="space-y-3 pb-6">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* 4 Sub-tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-800">
        {(
          [
            { id: 'log', label: 'Catat' },
            { id: 'recovery', label: 'Pemulihan' },
            { id: 'trend_ai', label: 'Tren & AI' },
            { id: 'guide_csv', label: 'Panduan' }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] rounded-xl px-1 text-[11px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: CATAT & RIWAYAT RINGKAS */}
      {activeTab === 'log' && (
        <div className="space-y-3">
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Langkah</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {latest?.steps ?? '-'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Tidur</p>
                <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {latest?.sleepHours !== undefined ? `${latest.sleepHours}j` : '-'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">RHR</p>
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  {latest?.restingHr !== undefined ? `${latest.restingHr}` : '-'}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">SpO2</p>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {latest?.spo2 !== undefined ? `${latest.spo2}%` : '-'}
                </p>
              </div>
            </div>

            {!latest && (
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Tidak ada data smart band. Semua metrik bersifat manual &amp; opsional.
              </p>
            )}

            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEntryDate(getTodayIsoDate());
                  setFormOpen(true);
                }}
                className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Catat Manual</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setCsvError(null);
                  setCsvOpen(true);
                }}
                className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import CSV</span>
              </button>
            </div>
          </section>

          <button
            type="button"
            onClick={() => setFiltersOpen((p) => !p)}
            className="flex min-h-[36px] w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Riwayat Smart Band ({filteredEntries.length}) · Filter</span>
            </span>
            <span className="text-[11px] opacity-75">{filtersOpen ? 'Tutup' : 'Buka'}</span>
          </button>

          {filtersOpen && (
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <FilterChips
                options={STANDARD_TIME_FILTERS}
                selected={timeFilter}
                onChange={setTimeFilter}
              />
            </div>
          )}

          {filteredEntries.length === 0 ? (
            <EmptyState
              icon={<Activity className="h-6 w-6" />}
              title="Belum ada data Smart Band"
              description="Jika punya smart band, catat manual atau import CSV. Jika tidak punya, modul lain tetap berjalan normal."
            />
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {filteredEntries.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-[64px_1fr_auto] items-center gap-2 px-2.5 py-2 text-[11px]"
                >
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    {item.date.slice(5)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-white">
                      {item.steps !== undefined ? `${item.steps} lkh` : '-'} ·{' '}
                      {item.sleepHours !== undefined ? `${item.sleepHours}j tdr` : '-'}
                    </p>
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      RHR: {item.restingHr ?? '-'} · SpO2: {item.spo2 ?? '-'}% · Stres:{' '}
                      {item.stressScore ?? '-'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setState((prev) => deleteSmartBandEntry(prev, item.id));
                      setToast('Data dihapus.');
                    }}
                    className="p-1 text-rose-500"
                    aria-label="Hapus entri"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PEMULIHAN (READINESS & SLEEP DEBT) */}
      {activeTab === 'recovery' && (
        <div className="space-y-3">
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <HeartPulse className="h-4 w-4 text-rose-500" />
                <span>Skor Kesiapan Pemulihan</span>
              </h3>
              <span className="rounded-lg bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200">
                {readiness.readinessScore !== null ? `${readiness.readinessScore}/100` : 'N/A'}
              </span>
            </div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              {readiness.statusLabel}
            </p>
            {readiness.hasData && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Sleep Debt 7 hari: <strong>{readiness.sleepDebtHours7d} jam</strong> · Rata-rata
                RHR 7 hari: <strong>{readiness.avgRestingHr7d ?? '-'} bpm</strong>
              </p>
            )}
            {readiness.warnings.length > 0 && (
              <div className="space-y-1 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                {readiness.warnings.map((w, i) => (
                  <p key={i} className="flex items-start gap-1.5">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Moon className="h-4 w-4 text-indigo-500" />
              <span>Target & Jadwal Tidur</span>
            </h3>
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div>
                <label className="block text-[10px] text-slate-500">Target Langkah</label>
                <input
                  type="number"
                  value={stepsTarget}
                  onChange={(e) => setStepsTarget(Number(e.target.value))}
                  className="min-h-[36px] w-full rounded-xl border border-slate-200 px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Target Tidur (j)</label>
                <input
                  type="number"
                  step="0.5"
                  value={sleepTarget}
                  onChange={(e) => setSleepTarget(Number(e.target.value))}
                  className="min-h-[36px] w-full rounded-xl border border-slate-200 px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500">Jam Tidur</label>
                <input
                  type="time"
                  value={bedtimeHHmm}
                  onChange={(e) => setBedtimeHHmm(e.target.value)}
                  className="min-h-[36px] w-full rounded-xl border border-slate-200 px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setState((prev) =>
                    saveSmartBandGoals(prev, {
                      dailyStepsTarget: stepsTarget,
                      dailySleepHoursTarget: sleepTarget,
                      bedtimeReminderHHmm: bedtimeHHmm
                    })
                  );
                  setToast('Target smart band disimpan.');
                }}
                className="min-h-[40px] flex-1 rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-indigo-600"
              >
                Simpan Target
              </button>
              <button
                type="button"
                onClick={handleSendBedtimeToPlanner}
                className="flex min-h-[40px] items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-3 text-xs font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                <span>Jadwalkan Tidur</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: TREN & PROMPT AI */}
      {activeTab === 'trend_ai' && (
        <div className="space-y-3">
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Rata-Rata Harian, Mingguan & Bulanan
            </h3>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100 text-[11px] dark:divide-slate-800 dark:border-slate-800">
              <div className="grid grid-cols-5 bg-slate-50 px-2 py-1.5 font-bold text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
                <span>Periode</span>
                <span className="text-right">Langkah</span>
                <span className="text-right">Tidur</span>
                <span className="text-right">RHR</span>
                <span className="text-right">SpO2</span>
              </div>
              {(
                [
                  { label: 'Hari Ini', data: periodAvgs.daily },
                  { label: '7 Hari', data: periodAvgs.weekly },
                  { label: '30 Hari', data: periodAvgs.monthly }
                ] as const
              ).map((row) => (
                <div key={row.label} className="grid grid-cols-5 px-2 py-2 font-medium">
                  <span className="font-bold text-slate-800 dark:text-white">{row.label}</span>
                  <span className="text-right">{row.data.avgSteps ?? '-'}</span>
                  <span className="text-right">
                    {row.data.avgSleepHours !== null ? `${row.data.avgSleepHours}j` : '-'}
                  </span>
                  <span className="text-right">{row.data.avgRestingHr ?? '-'}</span>
                  <span className="text-right">
                    {row.data.avgSpo2 !== null ? `${row.data.avgSpo2}%` : '-'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-violet-600" />
              <span>Prompt Konsultasi Tidur & Pemulihan AI</span>
            </h3>
            <input
              type="text"
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="Pertanyaan/keluhan (mis. Kenapa sering bangun lelah?)..."
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              onClick={handleCopyAiPrompt}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 text-xs font-bold text-white"
            >
              <ClipboardCopy className="h-4 w-4" />
              <span>Salin Prompt AI</span>
            </button>
          </section>
        </div>
      )}

      {/* TAB 4: PANDUAN, CONTOH CSV & RUMUS TRANSPARAN */}
      {activeTab === 'guide_csv' && (
        <div className="space-y-3 text-[11px] leading-relaxed text-slate-700 dark:text-slate-300">
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Format & Template CSV Smart Band
            </h3>
            <p>
              Semua kolom selain <code>date</code> bersifat opsional. Unduh contoh template CSV di
              bawah ini agar formatnya sesuai saat import:
            </p>
            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-2.5 font-mono text-[10px] text-slate-100">
              {SMART_BAND_CSV_TEMPLATE}
            </pre>
            <button
              type="button"
              onClick={downloadSmartBandCsvTemplate}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white"
            >
              <Download className="h-4 w-4" />
              <span>Download Template CSV (template-smartband.csv)</span>
            </button>
          </section>

          <section className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Rumus & Ambang Batas Perhitungan
            </h3>
            <p>
              <strong>1. Skor Kesiapan (0–100):</strong> Dimulai dari skor dasar <strong>75</strong>.
              Selisih durasi tidur terhadap target menambah/mengurangi hingga ±15 poin{' '}
              <code>round((tidur - target) × 8)</code>. Jika Resting HR naik ≥ 5 bpm dari rata-rata 7
              hari dikurangi <strong>10 poin</strong>. Jika SpO2 &lt; 95% dikurangi{' '}
              <strong>15 poin</strong>. Jika skor stres &gt; 60 dikurangi 10 poin, atau &lt; 30
              ditambah 5 poin.
            </p>
            <p>
              <strong>2. Sleep Debt (7 Hari):</strong>{' '}
              <code>Σ max(0, TargetTidur - TidurAktual)</code> selama 7 hari terakhir.
            </p>
            <p>
              <strong>3. Ambang Batas Umum:</strong> SpO2 normal 95–100%, Resting HR dewasa umumnya
              60–100 bpm, dan kebutuhan tidur dewasa 7–9 jam/malam. Jika data smart band tidak
              diisi, modul lain tetap berjalan normal.
            </p>
          </section>
        </div>
      )}

      {/* SHEET INPUT MANUAL */}
      <BottomSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title="Catat Data Smart Band (Opsional)"
      >
        <form onSubmit={handleSaveEntry} className="space-y-2.5">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Tanggal Pengisian
            </label>
            <input
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder="Langkah (mis. 8000)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              value={activeCal}
              onChange={(e) => setActiveCal(e.target.value)}
              placeholder="Kalori Aktif (kcal)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              step="0.1"
              value={sleepHours}
              onChange={(e) => setSleepHours(e.target.value)}
              placeholder="Durasi Tidur (jam)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              step="0.1"
              value={deepSleep}
              onChange={(e) => setDeepSleep(e.target.value)}
              placeholder="Deep Sleep (jam)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              value={sleepScore}
              onChange={(e) => setSleepScore(e.target.value)}
              placeholder="Skor Tidur (0-100)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              value={restingHr}
              onChange={(e) => setRestingHr(e.target.value)}
              placeholder="Resting HR (bpm)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              value={spo2}
              onChange={(e) => setSpo2(e.target.value)}
              placeholder="SpO2 (%)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              value={stressScore}
              onChange={(e) => setStressScore(e.target.value)}
              placeholder="Skor Stres (0-100)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan (opsional)"
            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-indigo-600 text-sm font-bold text-white"
          >
            Simpan Data
          </button>
        </form>
      </BottomSheet>

      {/* SHEET IMPORT CSV */}
      <BottomSheet
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title="Import CSV Smart Band"
      >
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <label className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-slate-900 px-3 font-semibold text-white dark:bg-indigo-600">
              <Upload className="h-3.5 w-3.5" />
              <span>Pilih File .CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={downloadSmartBandCsvTemplate}
              className="flex min-h-[38px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Template CSV</span>
            </button>
          </div>
          <textarea
            rows={4}
            value={csvInput}
            onChange={(e) => setCsvInput(e.target.value)}
            placeholder="Atau tempelkan isi teks CSV di sini..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          {csvError && (
            <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {csvError}
            </p>
          )}
          <button
            type="button"
            onClick={handleImportCsvText}
            className="min-h-[42px] w-full rounded-xl bg-indigo-600 font-bold text-white"
          >
            Import Teks CSV
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
