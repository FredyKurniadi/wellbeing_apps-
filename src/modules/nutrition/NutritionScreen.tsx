import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ClipboardCopy,
  Droplets,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Utensils,
  X
} from 'lucide-react';
import {
  formatDisplayDate,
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
  analyzeUnhealthyIntake,
  calculateDailyNutritionTargets,
  generateContextualRecommendationsAndAdherence,
  INDONESIAN_FOOD_CATALOG
} from './nutritionCatalog';
import { generateNutritionAiPrompt, parseNutritionAiJson } from './nutritionPrompt';
import {
  addAiNutritionAdvices,
  addCustomFoodPreset,
  addNutritionTodo,
  addWaterIntake,
  calculateNutritionPeriodSummary,
  deleteFoodLog,
  deleteNutritionTodo,
  deleteWaterIntake,
  getTodayWorkoutMinutesFromStorage,
  getWaterIntakeForDate,
  loadNutritionState,
  logFoodFromCatalog,
  queryFoodLogs,
  queryWaterLogs,
  saveNutritionState,
  sendNutritionTodoToPlanner,
  setNutritionTodoStatus,
  toggleAiNutritionAdvice
} from './nutritionService';
import type { FoodLogEntry, FoodQualityTag, MealSlot, NutritionState } from './types';

type NutritionSubTab = 'log' | 'risk_adherence' | 'ai_rec' | 'trend_todo';

const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Sarapan',
  lunch: 'Makan Siang',
  dinner: 'Makan Malam',
  snack: 'Camilan',
  drink: 'Minuman'
};

export function NutritionScreen() {
  const [state, setState] = useState<NutritionState>(() => loadNutritionState());
  const [activeTab, setActiveTab] = useState<NutritionSubTab>('log');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveNutritionState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const sharedProfile = useMemo(() => loadSharedProfileState().core, []);
  const todayIso = getTodayIsoDate();
  const todayWorkoutMinutes = useMemo(
    () => getTodayWorkoutMinutesFromStorage(todayIso),
    [todayIso]
  );

  const targets = useMemo(
    () => calculateDailyNutritionTargets(sharedProfile, todayWorkoutMinutes),
    [sharedProfile, todayWorkoutMinutes]
  );

  const todayLogs = useMemo(
    () => state.foodLogs.filter((l) => l.date === todayIso),
    [state.foodLogs, todayIso]
  );
  const todayWaterMl = useMemo(
    () => getWaterIntakeForDate(state, todayIso),
    [state, todayIso]
  );

  const todayCalories = todayLogs.reduce((s, l) => s + l.calories, 0);
  const todayProtein = Math.round(todayLogs.reduce((s, l) => s + l.proteinGrams, 0));

  const riskSummary = useMemo(
    () => analyzeUnhealthyIntake(todayLogs, targets, sharedProfile),
    [todayLogs, targets, sharedProfile]
  );

  const adherence = useMemo(
    () =>
      generateContextualRecommendationsAndAdherence(
        todayIso,
        todayLogs,
        todayWaterMl,
        targets,
        sharedProfile,
        todayWorkoutMinutes,
        state.aiAdviceItems
      ),
    [todayIso, todayLogs, todayWaterMl, targets, sharedProfile, todayWorkoutMinutes, state.aiAdviceItems]
  );

  // ==========================
  // TAB 1: LOG MAKANAN
  // ==========================
  const allCatalog = useMemo(
    () => [...state.customFoods, ...INDONESIAN_FOOD_CATALOG],
    [state.customFoods]
  );
  const [addSheetOpen, setAddSheetOpen] = useState(false);
  const [customSheetOpen, setCustomSheetOpen] = useState(false);
  const [logDate, setLogDate] = useState(() => getTodayIsoDate());
  const [logTime, setLogTime] = useState('12:00');
  const [logSlot, setLogSlot] = useState<MealSlot>('lunch');
  const [selectedFoodId, setSelectedFoodId] = useState(allCatalog[0]?.id ?? 'food_nasi_putih');
  const [portionMult, setPortionMult] = useState(1);
  const [logNote, setLogNote] = useState('');

  // Custom food fields
  const [cfName, setCfName] = useState('');
  const [cfCal, setCfCal] = useState(250);
  const [cfPro, setCfPro] = useState(10);
  const [cfSugar, setCfSugar] = useState(5);
  const [cfSodium, setCfSodium] = useState(200);
  const [cfQuality, setCfQuality] = useState<FoodQualityTag>('moderate');

  // Filter & detail
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('1d');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionLog, setActionLog] = useState<FoodLogEntry | null>(null);

  const filteredLogs = useMemo(
    () => queryFoodLogs(state, { timeFilter, searchQuery }),
    [state, timeFilter, searchQuery]
  );

  const filteredWaters = useMemo(
    () => (searchQuery.trim() ? [] : queryWaterLogs(state, { timeFilter })),
    [state, timeFilter, searchQuery]
  );

  const periodSummary = useMemo(
    () => calculateNutritionPeriodSummary(state),
    [state]
  );

  const [customWaterMl, setCustomWaterMl] = useState(200);

  const handleSaveFoodLog = (e: React.FormEvent) => {
    e.preventDefault();
    const item = allCatalog.find((f) => f.id === selectedFoodId) ?? allCatalog[0];
    if (!item) return;
    const res = logFoodFromCatalog(state, {
      date: logDate,
      time: logTime,
      slot: logSlot,
      item,
      portionMultiplier: portionMult,
      note: logNote
    });
    if (!res.ok) return;
    setState(res.state);
    setAddSheetOpen(false);
    setLogNote('');
    setToast('Asupan dicatat.');
  };

  const handleSaveCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addCustomFoodPreset(state, {
      name: cfName,
      defaultUnit: '1 porsi',
      calories: Number(cfCal),
      proteinGrams: Number(cfPro),
      carbsGrams: Math.round(Number(cfCal) * 0.1),
      fatGrams: Math.round(Number(cfCal) * 0.03),
      fiberGrams: 2,
      sugarGrams: Number(cfSugar),
      sodiumMg: Number(cfSodium),
      caffeineMg: 0,
      quality: cfQuality
    });
    if (!res.ok || !res.item) {
      setToast(res.error ?? 'Gagal menambah menu.');
      return;
    }
    setState(res.state);
    setSelectedFoodId(res.item.id);
    setCustomSheetOpen(false);
    setCfName('');
    setToast('Menu custom tersimpan.');
  };

  // ==========================
  // TAB 3: AI PROMPT & IMPORT JSON
  // ==========================
  const [extraQuestion, setExtraQuestion] = useState('');
  const [aiJsonInput, setAiJsonInput] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);

  const handleCopyPrompt = async () => {
    const prompt = generateNutritionAiPrompt({
      date: todayIso,
      profile: sharedProfile,
      targets,
      todayLogs,
      todayWorkoutMinutes,
      waterMl: todayWaterMl,
      extraComplaintOrQuestion: extraQuestion
    });
    const ok = await copyTextToClipboard(prompt);
    setToast(ok ? 'Prompt gizi AI tersalin!' : 'Salin manual jika clipboard diblokir.');
  };

  const handleImportAi = () => {
    setAiError(null);
    const parsed = parseNutritionAiJson(aiJsonInput);
    if (!parsed.ok || !parsed.items) {
      setAiError(parsed.error ?? 'Gagal memproses JSON.');
      return;
    }
    setState((prev) => addAiNutritionAdvices(prev, parsed.items!, todayIso));
    setAiJsonInput('');
    setActiveTab('risk_adherence');
    setToast(`${parsed.items.length} rekomendasi AI ditambahkan ke daftar saran!`);
  };

  // ==========================
  // TAB 4: TODO MEAL PREP
  // ==========================
  const [todoTitle, setTodoTitle] = useState('');
  const [scheduleTodoId, setScheduleTodoId] = useState<string | null>(null);
  const [schDate, setSchDate] = useState(() => getTodayIsoDate());
  const [schStart, setSchStart] = useState('08:00');
  const [schEnd, setSchEnd] = useState('08:30');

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
            { id: 'risk_adherence', label: 'Dampak' },
            { id: 'ai_rec', label: 'Saran & AI' },
            { id: 'trend_todo', label: 'Tren & Todo' }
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

      {/* TAB 1: CATAT ASUPAN & AIR */}
      {activeTab === 'log' && (
        <div className="space-y-3">
          {/* Ringkasan Target Harian */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Kalori</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {todayCalories}/{targets.calories}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Protein</p>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {todayProtein}/{targets.proteinGrams}g
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Air Minum</p>
                <p className="text-xs font-bold text-sky-600 dark:text-sky-400">
                  {(todayWaterMl / 1000).toFixed(1)}/{(targets.waterMl / 1000).toFixed(1)}L
                </p>
              </div>
            </div>

            {todayWorkoutMinutes > 0 && (
              <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
                ✓ Termasuk bonus +{targets.exerciseBonusCalories} kcal dari olahraga {todayWorkoutMinutes} menit hari ini.
              </p>
            )}

            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setLogDate(getTodayIsoDate());
                  setAddSheetOpen(true);
                }}
                className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white active:bg-emerald-700"
              >
                <Plus className="h-4 w-4" />
                <span>Catat Makan / Minuman</span>
              </button>

              {/* Minum per gelas / kelipatan kecil */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => addWaterIntake(prev, 100, todayIso));
                    setToast('+½ gelas (100 ml) air dicatat.');
                  }}
                  className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2 text-[11px] font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                >
                  <Droplets className="h-3 w-3" />
                  <span>+½ Gelas</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => addWaterIntake(prev, 200, todayIso));
                    setToast('+1 gelas (200 ml) air dicatat.');
                  }}
                  className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2 text-[11px] font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300"
                >
                  <Droplets className="h-3 w-3" />
                  <span>+1 Gelas</span>
                </button>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="50"
                    min="50"
                    max="1000"
                    value={customWaterMl}
                    onChange={(e) => setCustomWaterMl(Number(e.target.value))}
                    className="min-h-[36px] w-14 rounded-xl border border-slate-200 bg-slate-50 px-1.5 text-center text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customWaterMl <= 0) return;
                      setState((prev) => addWaterIntake(prev, customWaterMl, todayIso));
                      setToast(`+${customWaterMl} ml air dicatat.`);
                    }}
                    className="min-h-[36px] rounded-xl bg-sky-600 px-2.5 text-[11px] font-bold text-white"
                  >
                    +ml
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Filter Lipat */}
          <button
            type="button"
            onClick={() => setFiltersOpen((p) => !p)}
            className="flex min-h-[36px] w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <span className="flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>
                Histori Asupan ({filteredLogs.length + filteredWaters.length}) · Filter & Cari
              </span>
            </span>
            <span className="text-[11px] opacity-75">{filtersOpen ? 'Tutup' : 'Buka'}</span>
          </button>

          {filtersOpen && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-900">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari makanan atau minuman..."
                  className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
              <FilterChips
                options={STANDARD_TIME_FILTERS}
                selected={timeFilter}
                onChange={setTimeFilter}
              />
            </div>
          )}

          {/* Tabel Ringkas Asupan (Makanan & Air Minum) */}
          {filteredLogs.length === 0 && filteredWaters.length === 0 ? (
            <EmptyState
              icon={<Utensils className="h-6 w-6" />}
              title="Belum ada catatan makan/minum"
              description="Catat makanan/minuman atau air putih hari ini maupun tanggal sebelumnya."
            />
          ) : (
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="grid grid-cols-[54px_1fr_auto] items-center gap-2 px-2.5 py-2"
                >
                  <button
                    type="button"
                    onClick={() => setActionLog(log)}
                    className="text-left text-[10px] font-semibold text-slate-500 dark:text-slate-400"
                  >
                    {log.date.slice(5)}
                    <br />
                    {log.time}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionLog(log)}
                    className="min-w-0 text-left"
                  >
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {log.name} {log.portionMultiplier !== 1 ? `(${log.portionMultiplier}×)` : ''}
                    </p>
                    <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {SLOT_LABELS[log.slot]} · P:{log.proteinGrams}g · Gula:{log.sugarGrams}g
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        log.quality === 'limit'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          : log.quality === 'healthy'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {log.calories}k
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => deleteFoodLog(prev, log.id));
                        setToast('Catatan makanan dihapus.');
                      }}
                      className="p-1 text-rose-500"
                      aria-label="Hapus catatan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {filteredWaters.map((w) => (
                <div
                  key={w.id}
                  className="grid grid-cols-[54px_1fr_auto] items-center gap-2 bg-sky-50/30 px-2.5 py-2 dark:bg-sky-950/10"
                >
                  <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                    {w.date.slice(5)}
                    <br />
                    {w.time ?? '--:--'}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-sky-800 dark:text-sky-300">
                      Air Putih ({w.ml} ml)
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Hidrasi ({(w.ml / 200).toFixed(1)} gelas)
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300">
                      +{w.ml}ml
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setState((prev) => deleteWaterIntake(prev, w.id));
                        setToast('Catatan minum dihapus.');
                      }}
                      className="p-1 text-rose-500"
                      aria-label="Hapus catatan minum"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DAMPAK MAKANAN KURANG SEHAT & KEPATUHAN SARAN */}
      {activeTab === 'risk_adherence' && (
        <div className="space-y-3">
          {/* Monitor Batas Makanan Kurang Sehat */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>Batas Konsumsi & Dampak Hari Ini</span>
            </h3>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <p className="text-slate-500">Gula Tambahan</p>
                <p className="font-bold text-slate-900 dark:text-white">
                  {riskSummary.sugarGrams}g / {targets.maxSugarGrams}g ({riskSummary.sugarPercent}%)
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <p className="text-slate-500">Natrium / Garam</p>
                <p className="font-bold text-slate-900 dark:text-white">
                  {riskSummary.sodiumMg}mg / {targets.maxSodiumMg}mg ({riskSummary.sodiumPercent}%)
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <p className="text-slate-500">Kafein</p>
                <p className="font-bold text-slate-900 dark:text-white">
                  {riskSummary.caffeineMg}mg / {targets.maxCaffeineMg}mg ({riskSummary.caffeinePercent}%)
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                <p className="text-slate-500">Menu "Perlu Dibatasi"</p>
                <p className="font-bold text-slate-900 dark:text-white">
                  {riskSummary.limitItemCount}× ({riskSummary.limitPercent}%)
                </p>
              </div>
            </div>

            {riskSummary.impacts.length > 0 ? (
              <div className="space-y-1 rounded-xl bg-rose-50 p-2.5 text-[11px] text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                <p className="font-bold">Perkiraan Dampak Terdeteksi:</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {riskSummary.impacts.map((imp, i) => (
                    <li key={i}>{imp}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="rounded-xl bg-emerald-50 p-2.5 text-[11px] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                ✓ Konsumsi hari ini masih dalam batas aman.
              </p>
            )}
          </section>

          {/* Kepatuhan Saran */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Kepatuhan Saran Harian</span>
              </h3>
              <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                {adherence.fulfilledCount}/{adherence.totalCount} ({adherence.percent}%)
              </span>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {adherence.items.map((item) => {
                const isAiItem = state.aiAdviceItems.some((a) => a.id === item.id);
                return (
                  <div key={item.id} className="flex items-start justify-between gap-2 p-2.5 text-[11px]">
                    <div className="min-w-0">
                      <p
                        className={`font-semibold ${
                          item.fulfilled
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {item.fulfilled ? '✓ ' : '○ '}
                        {item.title}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {item.reason}
                      </p>
                    </div>
                    {isAiItem && (
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => toggleAiNutritionAdvice(prev, item.id))
                        }
                        className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold dark:border-slate-700"
                      >
                        {item.fulfilled ? 'Batal' : 'Sudah'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: REKOMENDASI KONTEKSTUAL & PROMPT AI */}
      {activeTab === 'ai_rec' && (
        <div className="space-y-3">
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-violet-600" />
              <span>Generator Prompt Gizi AI (Kontekstual)</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Otomatis membawa Data Diri ({sharedProfile?.weightKg ?? 65} kg), kondisi kesehatan,
              olahraga hari ini ({todayWorkoutMinutes} mnt), & seluruh makanan yang sudah dicatat.
            </p>
            <input
              type="text"
              value={extraQuestion}
              onChange={(e) => setExtraQuestion(e.target.value)}
              placeholder="Keluhan/tujuan khusus (mis. Perut begah, ingin menu makan malam)..."
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 text-xs font-bold text-white"
            >
              <ClipboardCopy className="h-4 w-4" />
              <span>Salin Prompt Rekomendasi Makanan</span>
            </button>
          </section>

          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Import JSON Rekomendasi dari AI
            </h3>
            <textarea
              rows={4}
              value={aiJsonInput}
              onChange={(e) => setAiJsonInput(e.target.value)}
              placeholder="Tempelkan JSON balasan AI di sini..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            {aiError && (
              <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {aiError}
              </p>
            )}
            <button
              type="button"
              onClick={handleImportAi}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-bold text-white dark:bg-emerald-600"
            >
              <Plus className="h-4 w-4" />
              <span>Tambahkan ke Daftar Saran</span>
            </button>
          </section>
        </div>
      )}

      {/* TAB 4: TREN & TODO MEAL PREP */}
      {activeTab === 'trend_todo' && (
        <div className="space-y-3">
          {/* Rekap Harian, Mingguan, Bulanan */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Rekap Harian, Mingguan & Bulanan
            </h3>
            <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100 text-[11px] dark:divide-slate-800 dark:border-slate-800">
              <div className="grid grid-cols-5 bg-slate-50 px-2 py-1.5 font-bold text-slate-500 dark:bg-slate-800/70 dark:text-slate-300">
                <span>Periode</span>
                <span className="text-right">Kalori</span>
                <span className="text-right">Protein</span>
                <span className="text-right">Gula</span>
                <span className="text-right">Air</span>
              </div>
              {(
                [
                  { label: 'Hari Ini', data: periodSummary.daily },
                  { label: '7 Hari', data: periodSummary.weekly },
                  { label: '30 Hari', data: periodSummary.monthly }
                ] as const
              ).map((row) => (
                <div key={row.label} className="grid grid-cols-5 px-2 py-2 font-medium">
                  <span className="font-bold text-slate-800 dark:text-white">{row.label}</span>
                  <span className="text-right">{row.data.calories}k</span>
                  <span className="text-right text-emerald-600 dark:text-emerald-400">
                    {row.data.proteinGrams}g
                  </span>
                  <span className="text-right text-amber-600 dark:text-amber-400">
                    {row.data.sugarGrams}g
                  </span>
                  <span className="text-right text-sky-600 dark:text-sky-400">
                    {(row.data.waterMl / 1000).toFixed(1)}L
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Todo Belanja Sehat & Meal Prep
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const res = addNutritionTodo(state, {
                  title: todoTitle,
                  categoryId: state.categories[0]?.id ?? 'ncat_mealprep'
                });
                if (!res.ok) return;
                setState(res.state);
                setTodoTitle('');
                setToast('Todo ditambahkan.');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={todoTitle}
                onChange={(e) => setTodoTitle(e.target.value)}
                placeholder="Mis. Beli dada ayam & pisang"
                className="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[38px] rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white"
              >
                Tambah
              </button>
            </form>

            {state.todos.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {state.todos.map((todo) => (
                  <div key={todo.id} className="flex items-center justify-between gap-2 px-2.5 py-2">
                    <span
                      className={`truncate text-xs font-semibold ${
                        todo.status === 'completed'
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {todo.title}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setScheduleTodoId(todo.id);
                          setSchDate(getTodayIsoDate());
                        }}
                        className="rounded-lg bg-sky-600 px-2 py-1 text-[10px] font-semibold text-white"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const res = sendNutritionTodoToPlanner(state, todo.id, { mode: 'todo' });
                          if (res.ok) {
                            setState(res.nutritionState);
                            setToast('Dikirim ke Todo Umum.');
                          }
                        }}
                        className="rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold dark:border-slate-700"
                      >
                        Ke Todo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) =>
                            setNutritionTodoStatus(
                              prev,
                              todo.id,
                              todo.status === 'completed' ? 'active' : 'completed'
                            )
                          )
                        }
                        className="rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setState((prev) => deleteNutritionTodo(prev, todo.id))
                        }
                        className="p-1 text-rose-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Ringkasan Rumus Target Harian
            </h3>
            <p>
              <strong>Kalori (Mifflin-St Jeor):</strong> (10×BB + 6.25×TB − 5×Usia + koreksi gender) × faktor aktivitas + bonus olahraga (~6 kcal/menit).
            </p>
            <p>
              <strong>Batas Aman:</strong> Gula ≤ {targets.maxSugarGrams}g, Natrium ≤ {targets.maxSodiumMg}mg, Kafein ≤ {targets.maxCaffeineMg}mg (menyesuaikan riwayat kesehatan di Data Diri).
            </p>
          </section>
        </div>
      )}

      {/* SHEET CATAT MAKAN/MINUM */}
      <BottomSheet
        open={addSheetOpen}
        onClose={() => setAddSheetOpen(false)}
        title="Catat Makanan / Minuman"
      >
        <form onSubmit={handleSaveFoodLog} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              value={logDate}
              onChange={(e) => setLogDate(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="time"
              value={logTime}
              onChange={(e) => setLogTime(e.target.value)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={logSlot}
              onChange={(e) => setLogSlot(e.target.value as MealSlot)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {(Object.keys(SLOT_LABELS) as MealSlot[]).map((s) => (
                <option key={s} value={s}>
                  {SLOT_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              value={selectedFoodId}
              onChange={(e) => setSelectedFoodId(e.target.value)}
              className="min-h-[42px] flex-1 rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {allCatalog.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.calories} kcal)
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setCustomSheetOpen(true)}
              className="min-h-[42px] shrink-0 rounded-xl border border-slate-200 px-2.5 text-xs font-semibold dark:border-slate-700"
            >
              + Menu
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Porsi:</span>
            {[0.5, 1, 1.5, 2].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setPortionMult(m)}
                className={`min-h-[34px] flex-1 rounded-lg text-xs font-bold ${
                  portionMult === m
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700'
                }`}
              >
                {m}×
              </button>
            ))}
          </div>

          <input
            type="text"
            value={logNote}
            onChange={(e) => setLogNote(e.target.value)}
            placeholder="Catatan tambahan (opsional)"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-emerald-600 text-sm font-bold text-white"
          >
            Simpan Asupan
          </button>
        </form>
      </BottomSheet>

      {/* SHEET MENU CUSTOM */}
      <BottomSheet
        open={customSheetOpen}
        onClose={() => setCustomSheetOpen(false)}
        title="Tambah Menu Custom"
      >
        <form onSubmit={handleSaveCustomFood} className="space-y-3">
          <input
            type="text"
            value={cfName}
            onChange={(e) => setCfName(e.target.value)}
            placeholder="Nama makanan/minuman (mis. Soto Ayam)"
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-500">Kalori (kcal)</label>
              <input
                type="number"
                value={cfCal}
                onChange={(e) => setCfCal(Number(e.target.value))}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500">Protein (g)</label>
              <input
                type="number"
                value={cfPro}
                onChange={(e) => setCfPro(Number(e.target.value))}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500">Gula (g)</label>
              <input
                type="number"
                value={cfSugar}
                onChange={(e) => setCfSugar(Number(e.target.value))}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="text-[10px] text-slate-500">Natrium (mg)</label>
              <input
                type="number"
                value={cfSodium}
                onChange={(e) => setCfSodium(Number(e.target.value))}
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
          <select
            value={cfQuality}
            onChange={(e) => setCfQuality(e.target.value as FoodQualityTag)}
            className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="healthy">Sehat / Seimbang</option>
            <option value="moderate">Sedang / Netral</option>
            <option value="limit">Perlu Dibatasi (Gorengan/Manis/Tinggi Garam)</option>
          </select>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-emerald-600 text-sm font-bold text-white"
          >
            Simpan ke Katalog
          </button>
        </form>
      </BottomSheet>

      {/* SHEET DETAIL ASUPAN */}
      <BottomSheet
        open={Boolean(actionLog)}
        onClose={() => setActionLog(null)}
        title={actionLog?.name ?? 'Detail Asupan'}
      >
        {actionLog && (
          <div className="space-y-2 text-xs">
            <p className="text-slate-500">
              {formatDisplayDate(actionLog.date)} · {actionLog.time} ({SLOT_LABELS[actionLog.slot]})
            </p>
            <p>
              <strong>Kalori:</strong> {actionLog.calories} kcal · <strong>Protein:</strong> {actionLog.proteinGrams}g · <strong>Karbo:</strong> {actionLog.carbsGrams}g · <strong>Lemak:</strong> {actionLog.fatGrams}g
            </p>
            <p>
              <strong>Serat:</strong> {actionLog.fiberGrams}g · <strong>Gula:</strong> {actionLog.sugarGrams}g · <strong>Natrium:</strong> {actionLog.sodiumMg}mg
            </p>
            {actionLog.cautionImpact && (
              <p className="rounded-xl bg-amber-50 p-2 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                {actionLog.cautionImpact}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setState((prev) => deleteFoodLog(prev, actionLog.id));
                setActionLog(null);
                setToast('Catatan dihapus.');
              }}
              className="min-h-[40px] w-full rounded-xl bg-rose-50 font-semibold text-rose-600 dark:bg-rose-950/40 dark:text-rose-300"
            >
              Hapus Catatan
            </button>
          </div>
        )}
      </BottomSheet>

      {/* SHEET KIRIM TODO KE JADWAL */}
      <BottomSheet
        open={Boolean(scheduleTodoId)}
        onClose={() => setScheduleTodoId(null)}
        title="Jadwalkan Todo Nutrisi"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!scheduleTodoId) return;
            const res = sendNutritionTodoToPlanner(state, scheduleTodoId, {
              mode: 'schedule',
              date: schDate,
              startTime: schStart,
              endTime: schEnd
            });
            if (res.ok) {
              setState(res.nutritionState);
              setScheduleTodoId(null);
              setToast('Dikirim ke Jadwal umum!');
            }
          }}
          className="space-y-3"
        >
          <input
            type="date"
            value={schDate}
            onChange={(e) => setSchDate(e.target.value)}
            className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="time"
              value={schStart}
              onChange={(e) => setSchStart(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="time"
              value={schEnd}
              onChange={(e) => setSchEnd(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            className="min-h-[44px] w-full rounded-xl bg-sky-600 text-sm font-bold text-white"
          >
            Kirim ke Jadwal Umum
          </button>
        </form>
      </BottomSheet>
    </div>
  );
}
