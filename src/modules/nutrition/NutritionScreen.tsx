import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Camera,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Droplets,
  Dumbbell,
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
import { callGeminiStateless, hasGeminiApiKey } from '@shared/ai/geminiClient';
import { BottomSheet } from '@shared/ui/BottomSheet';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import { EmptyState } from '@shared/ui/EmptyState';
import { FilterChips } from '@shared/ui/FilterChips';
import {
  analyzeNutritionStatusAndDeficits,
  analyzeUnhealthyIntake,
  calculateDailyNutritionTargets,
  generateContextualRecommendationsAndAdherence,
  INDONESIAN_FOOD_CATALOG
} from './nutritionCatalog';
import {
  generateNutritionAiPrompt,
  generateUnknownFoodEstimationPrompt,
  parseNutritionAiJson,
  parseUnknownFoodEstimationJson
} from './nutritionPrompt';
import {
  addAiNutritionAdvices,
  addCustomFoodPreset,
  addWaterIntake,
  deleteFoodLog,
  deleteWaterIntake,
  getTodayWorkoutMinutesFromStorage,
  getWaterIntakeForDate,
  loadNutritionState,
  logFoodFromCatalog,
  logMultipleFoodsFromCatalog,
  queryFoodLogs,
  queryWaterLogs,
  saveNutritionState,
  toggleAiNutritionAdvice
} from './nutritionService';
import {
  lookupOpenFoodFactsByBarcode,
  searchOpenFoodFactsByName,
  type OpenFoodFactsSearchResult
} from './openFoodFactsService';
import type {
  FoodCatalogItem,
  FoodLogEntry,
  FoodQualityTag,
  MealSlot,
  NutritionState
} from './types';

type NutritionSubTab = 'log' | 'impact_rec' | 'ai_formula';

const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Sarapan',
  lunch: 'Makan Siang',
  dinner: 'Makan Malam',
  snack: 'Camilan',
  drink: 'Minuman'
};

const COMPLAINT_OPTIONS = [
  'Perut begah / asam lambung',
  'Masih lapar padahal sudah makan',
  'Lemas / kurang energi setelah olahraga',
  'Mengantuk setelah makan',
  'Ingin makan makanan pinggir jalan / warung'
];

function getNowHHmm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function NutritionScreen() {
  const [state, setState] = useState<NutritionState>(() => loadNutritionState());
  const [activeTab, setActiveTab] = useState<NutritionSubTab>('log');
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveNutritionState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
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

  const deficitAnalysis = useMemo(
    () => analyzeNutritionStatusAndDeficits(todayLogs, todayWaterMl, targets, sharedProfile),
    [todayLogs, todayWaterMl, targets, sharedProfile]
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
  // TAB 1: CATAT (OPEN FOOD FACTS API + LOKAL CHECKLIST + MANUAL)
  // ==========================
  const allCatalog = useMemo(
    () => [...state.customFoods, ...INDONESIAN_FOOD_CATALOG],
    [state.customFoods]
  );

  const [mealDate, setMealDate] = useState(() => getTodayIsoDate());
  const [mealTime, setMealTime] = useState(() => getNowHHmm());
  const [mealSlot, setMealSlot] = useState<MealSlot>('lunch');
  const [mealNote, setMealNote] = useState('');

  // Open Food Facts API state
  const [offQuery, setOffQuery] = useState('');
  const [offBarcode, setOffBarcode] = useState('');
  const [offLoading, setOffLoading] = useState(false);
  const [offError, setOffError] = useState<string | null>(null);
  const [offResults, setOffResults] = useState<OpenFoodFactsSearchResult[]>([]);
  const [selectedOffIds, setSelectedOffIds] = useState<Record<string, number>>({});

  // Katalog Lokal Tanpa Merk Checklist state
  const [localFilter, setLocalFilter] = useState('');
  const [selectedLocalIds, setSelectedLocalIds] = useState<Record<string, number>>({});

  // Manual Custom Food sheet & AI Food Estimation sheet
  const [customSheetOpen, setCustomSheetOpen] = useState(false);
  const [allNutrientsOpen, setAllNutrientsOpen] = useState(false);
  const [aiEstimateSheetOpen, setAiEstimateSheetOpen] = useState(false);
  const [estFoodName, setEstFoodName] = useState('');
  const [estPortion, setEstPortion] = useState('');
  const [estCooking, setEstCooking] = useState('');
  const [estIngredients, setEstIngredients] = useState('');
  const [estNotes, setEstNotes] = useState('');
  const [estJsonInput, setEstJsonInput] = useState('');
  const [estError, setEstError] = useState<string | null>(null);
  const [estParsedItems, setEstParsedItems] = useState<FoodCatalogItem[]>([]);
  const [estSelectedIds, setEstSelectedIds] = useState<Record<string, boolean>>({});
  const [cfName, setCfName] = useState('');
  const [cfCal, setCfCal] = useState(250);
  const [cfPro, setCfPro] = useState(10);
  const [cfSugar, setCfSugar] = useState(5);
  const [cfSodium, setCfSodium] = useState(200);
  const [cfQuality, setCfQuality] = useState<FoodQualityTag>('moderate');

  // Histori Filter & Detail
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('1d');
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [actionLog, setActionLog] = useState<FoodLogEntry | null>(null);
  const [customWaterMl, setCustomWaterMl] = useState(200);

  const filteredLocalCatalog = useMemo(() => {
    const q = localFilter.trim().toLowerCase();
    if (!q) return allCatalog;
    return allCatalog.filter((f) => f.name.toLowerCase().includes(q));
  }, [allCatalog, localFilter]);

  const filteredLogs = useMemo(
    () => queryFoodLogs(state, { timeFilter, searchQuery }),
    [state, timeFilter, searchQuery]
  );
  const filteredWaters = useMemo(
    () => (searchQuery.trim() ? [] : queryWaterLogs(state, { timeFilter })),
    [state, timeFilter, searchQuery]
  );

  const handleSearchOffByName = async () => {
    setOffError(null);
    setOffLoading(true);
    try {
      const results = await searchOpenFoodFactsByName(offQuery);
      setOffResults(results);
      if (results.length === 0) {
        setOffError('Produk tidak ditemukan di Open Food Facts. Coba kata kunci lain atau pakai Katalog Lokal di bawah.');
      }
    } catch (err) {
      setOffError(err instanceof Error ? err.message : 'Gagal menghubungi Open Food Facts.');
    } finally {
      setOffLoading(false);
    }
  };

  const handleLookupOffBarcode = async (codeOverride?: string) => {
    const code = (codeOverride ?? offBarcode).trim();
    setOffError(null);
    setOffLoading(true);
    try {
      const result = await lookupOpenFoodFactsByBarcode(code);
      if (!result) {
        setOffResults([]);
        setOffError(`Barcode ${code} belum terdaftar di Open Food Facts.`);
      } else {
        setOffResults([result]);
        setSelectedOffIds((prev) => ({ ...prev, [result.item.id]: 1 }));
      }
    } catch (err) {
      setOffError(err instanceof Error ? err.message : 'Gagal memeriksa barcode.');
    } finally {
      setOffLoading(false);
    }
  };

  const handleScanBarcodeImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const Detector = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (img: ImageBitmap) => Promise<Array<{ rawValue?: string }>>;
        };
      }
    ).BarcodeDetector;

    if (!Detector) {
      setOffError(
        'Browser/WebView perangkat ini belum mendukung pembacaan barcode otomatis dari kamera. Silakan ketik angka barcode di bawah kemasan lalu tekan Cek Kode.'
      );
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const detector = new Detector({
        formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128']
      });
      const detected = await detector.detect(bitmap);
      const rawCode = detected[0]?.rawValue?.trim();
      if (!rawCode) {
        setOffError('Barcode tidak terbaca dari foto. Coba foto lebih jelas atau ketik kodenya.');
        return;
      }
      setOffBarcode(rawCode);
      await handleLookupOffBarcode(rawCode);
    } catch {
      setOffError('Gagal membaca barcode dari gambar. Silakan masukkan kode barcode secara manual.');
    }
  };

  const toggleOffSelection = (itemId: string) => {
    setSelectedOffIds((prev) => {
      const next = { ...prev };
      if (next[itemId]) delete next[itemId];
      else next[itemId] = 1;
      return next;
    });
  };

  const toggleLocalSelection = (itemId: string) => {
    setSelectedLocalIds((prev) => {
      const next = { ...prev };
      if (next[itemId]) delete next[itemId];
      else next[itemId] = 1;
      return next;
    });
  };

  const handleLogSelectedFoods = (source: 'off' | 'local') => {
    const selections: Array<{ item: FoodCatalogItem; portionMultiplier: number }> = [];
    if (source === 'off') {
      for (const r of offResults) {
        const mult = selectedOffIds[r.item.id];
        if (mult) selections.push({ item: r.item, portionMultiplier: mult });
      }
    } else {
      for (const item of allCatalog) {
        const mult = selectedLocalIds[item.id];
        if (mult) selections.push({ item, portionMultiplier: mult });
      }
    }

    const res = logMultipleFoodsFromCatalog(state, {
      date: mealDate,
      time: mealTime,
      slot: mealSlot,
      selections,
      note: mealNote
    });
    if (!res.ok) {
      setToast(res.error ?? 'Pilih makanan terlebih dahulu.');
      return;
    }
    setState(res.state);
    if (source === 'off') setSelectedOffIds({});
    else setSelectedLocalIds({});
    setMealNote('');
    setToast(`${res.count} makanan dicatat pada pukul ${mealTime}.`);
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
    setSelectedLocalIds((prev) => ({ ...prev, [res.item!.id]: 1 }));
    setCustomSheetOpen(false);
    setCfName('');
    setToast('Menu manual tersimpan & dicentang di Katalog Lokal.');
  };

  // ==========================
  // TAB 3: AI PROMPT FORM & IMPORT JSON
  // ==========================
  const [selectedComplaints, setSelectedComplaints] = useState<string[]>([]);
  const [mealPreference, setMealPreference] = useState('');
  const [budgetOrIngredients, setBudgetOrIngredients] = useState('');
  const [extraQuestion, setExtraQuestion] = useState('');
  const [aiJsonInput, setAiJsonInput] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const geminiEnabled = hasGeminiApiKey();

  const toggleComplaint = (label: string) => {
    setSelectedComplaints((prev) =>
      prev.includes(label) ? prev.filter((c) => c !== label) : [...prev, label]
    );
  };

  const handleCopyPrompt = async () => {
    const prompt = generateNutritionAiPrompt({
      date: todayIso,
      profile: sharedProfile,
      targets,
      todayLogs,
      todayWorkoutMinutes,
      waterMl: todayWaterMl,
      complaints: selectedComplaints,
      mealPreference,
      budgetOrIngredients,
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
    setActiveTab('impact_rec');
    setToast(`${parsed.items.length} rekomendasi AI ditambahkan ke Dampak & Saran!`);
  };

  const selectedOffCount = Object.keys(selectedOffIds).length;
  const selectedLocalCount = Object.keys(selectedLocalIds).length;

  return (
    <div className="space-y-3 pb-6">
      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* 3 Sub-tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-200/80 p-1 dark:bg-slate-800">
        {(
          [
            { id: 'log', label: 'Catat (API & Lokal)' },
            { id: 'impact_rec', label: 'Dampak & Saran' },
            { id: 'ai_formula', label: 'AI & Rumus' }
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

      {/* TAB 1: CATAT ASUPAN */}
      {activeTab === 'log' && (
        <div className="space-y-3">
          {/* Ringkasan Target & Selisih Hari Ini */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Kalori</p>
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  {todayCalories}/{targets.calories}
                </p>
                <p className="text-[9px] text-slate-500">
                  {targets.calories - todayCalories >= 0
                    ? `Kurang ${targets.calories - todayCalories}`
                    : `Lebih +${todayCalories - targets.calories}`}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Protein</p>
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {todayProtein}/{targets.proteinGrams}g
                </p>
                <p className="text-[9px] text-slate-500">
                  {targets.proteinGrams - todayProtein >= 0
                    ? `Kurang ${targets.proteinGrams - todayProtein}g`
                    : `Cukup (+${todayProtein - targets.proteinGrams}g)`}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-2 dark:bg-slate-800/70">
                <p className="text-[10px] text-slate-500">Air Minum</p>
                <p className="text-xs font-bold text-sky-600 dark:text-sky-400">
                  {(todayWaterMl / 1000).toFixed(1)}/{(targets.waterMl / 1000).toFixed(1)}L
                </p>
                <p className="text-[9px] text-slate-500">
                  {targets.waterMl - todayWaterMl > 0
                    ? `Kurang ${targets.waterMl - todayWaterMl}ml`
                    : 'Terpenuhi'}
                </p>
              </div>
            </div>

            {todayWorkoutMinutes > 0 && (
              <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
                ✓ Termasuk bonus +{targets.exerciseBonusCalories} kcal dari olahraga {todayWorkoutMinutes} menit hari ini.
              </p>
            )}

            {/* Jam, Tanggal & Slot Makan */}
            <div className="grid grid-cols-3 gap-1.5">
              <input
                type="date"
                value={mealDate}
                onChange={(e) => setMealDate(e.target.value)}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 dark:border-slate-700 dark:bg-slate-800">
                <Clock className="h-3 w-3 shrink-0 text-slate-400" />
                <input
                  type="time"
                  value={mealTime}
                  onChange={(e) => setMealTime(e.target.value)}
                  className="min-h-[36px] w-full bg-transparent text-[11px] dark:text-white"
                />
              </div>
              <select
                value={mealSlot}
                onChange={(e) => setMealSlot(e.target.value as MealSlot)}
                className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {(Object.keys(SLOT_LABELS) as MealSlot[]).map((s) => (
                  <option key={s} value={s}>
                    {SLOT_LABELS[s]}
                  </option>
                ))}
              </select>
            </div>

            {/* Input Air Minum (Stepper kelipatan 100ml agar tidak salah tekan) */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-sky-200/80 bg-sky-50/50 p-2 dark:border-sky-900/50 dark:bg-sky-950/20">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCustomWaterMl((v) => Math.max(100, (Number(v) || 100) - 100))}
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-sky-200 bg-white text-sm font-bold text-sky-700 active:bg-sky-100 dark:border-sky-800 dark:bg-slate-800 dark:text-sky-300"
                  aria-label="Kurangi 100 ml"
                >
                  −
                </button>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="100"
                    min="100"
                    max="3000"
                    value={customWaterMl}
                    onChange={(e) => setCustomWaterMl(Math.max(0, Number(e.target.value)))}
                    className="min-h-[38px] w-16 rounded-xl border border-sky-200 bg-white px-1.5 text-center text-xs font-bold dark:border-sky-800 dark:bg-slate-800 dark:text-white"
                  />
                  <span className="text-[11px] font-semibold text-sky-800 dark:text-sky-200">ml</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomWaterMl((v) => Math.min(3000, (Number(v) || 0) + 100))}
                  className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-sky-200 bg-white text-sm font-bold text-sky-700 active:bg-sky-100 dark:border-sky-800 dark:bg-slate-800 dark:text-sky-300"
                  aria-label="Tambah 100 ml"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const ml = Number(customWaterMl);
                  if (ml <= 0) return;
                  setState((prev) => addWaterIntake(prev, ml, mealDate, new Date(), mealTime));
                  setToast(`+${ml} ml air dicatat (${mealTime}).`);
                }}
                className="flex min-h-[38px] items-center gap-1 rounded-xl bg-sky-600 px-3 text-[11px] font-bold text-white active:bg-sky-700"
              >
                <Droplets className="h-3.5 w-3.5" />
                <span>Catat Air</span>
              </button>
            </div>

            {/* Detail Semua Kandungan Nutrisi Hari Ini */}
            <button
              type="button"
              onClick={() => setAllNutrientsOpen((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800/60 dark:text-slate-300"
            >
              <span>Lihat Semua Kandungan Nutrisi Hari Ini (14 Nutrisi)</span>
              <span>{allNutrientsOpen ? 'Tutup' : 'Buka'}</span>
            </button>
            {allNutrientsOpen && (
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-50 p-2 text-[10px] dark:bg-slate-800/60">
                <div><strong>Karbo:</strong> {Math.round(todayLogs.reduce((s, l) => s + l.carbsGrams, 0))}g</div>
                <div><strong>Lemak:</strong> {Math.round(todayLogs.reduce((s, l) => s + l.fatGrams, 0))}g</div>
                <div><strong>L. Jenuh:</strong> {Math.round(todayLogs.reduce((s, l) => s + (l.saturatedFatGrams ?? 0), 0) * 10) / 10}g</div>
                <div><strong>Serat:</strong> {Math.round(todayLogs.reduce((s, l) => s + l.fiberGrams, 0))}g</div>
                <div><strong>Gula:</strong> {Math.round(todayLogs.reduce((s, l) => s + l.sugarGrams, 0))}g</div>
                <div><strong>Natrium:</strong> {Math.round(todayLogs.reduce((s, l) => s + l.sodiumMg, 0))}mg</div>
                <div><strong>Kalium:</strong> {Math.round(todayLogs.reduce((s, l) => s + (l.potassiumMg ?? 0), 0))}mg</div>
                <div><strong>Kalsium:</strong> {Math.round(todayLogs.reduce((s, l) => s + (l.calciumMg ?? 0), 0))}mg</div>
                <div><strong>Zat Besi:</strong> {Math.round(todayLogs.reduce((s, l) => s + (l.ironMg ?? 0), 0) * 10) / 10}mg</div>
                <div><strong>Vit C:</strong> {Math.round(todayLogs.reduce((s, l) => s + (l.vitaminCMg ?? 0), 0) * 10) / 10}mg</div>
                <div><strong>Kolesterol:</strong> {Math.round(todayLogs.reduce((s, l) => s + (l.cholesterolMg ?? 0), 0))}mg</div>
                <div><strong>Kafein:</strong> {Math.round(todayLogs.reduce((s, l) => s + l.caffeineMg, 0))}mg</div>
              </div>
            )}
          </section>

          {/* 1. CARI VIA OPEN FOOD FACTS API (PALING ATAS) */}
          <section className="space-y-2.5 rounded-2xl border border-emerald-200 bg-white p-3 dark:border-emerald-900/50 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <Barcode className="h-4 w-4 text-emerald-600" />
                  <span>Cari Makanan (Open Food Facts API)</span>
                </h3>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Gratis tanpa perlu buat akun atau API key. Scan, ketik barcode, atau cari nama produk.
                </p>
              </div>
            </div>

            {/* Scan / Input Barcode */}
            <div className="flex items-center gap-1.5">
              <label className="flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                <Camera className="h-3.5 w-3.5" />
                <span>Scan</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleScanBarcodeImage}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={offBarcode}
                onChange={(e) => setOffBarcode(e.target.value)}
                placeholder="Kode barcode (mis. 8991002...)"
                className="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                disabled={offLoading}
                onClick={() => handleLookupOffBarcode()}
                className="min-h-[38px] shrink-0 rounded-xl bg-slate-900 px-3 text-[11px] font-bold text-white disabled:opacity-50 dark:bg-slate-700"
              >
                Cek Kode
              </button>
            </div>

            {/* Cari Nama Produk */}
            <div className="flex items-center gap-1.5">
              <input
                type="search"
                value={offQuery}
                onChange={(e) => setOffQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearchOffByName();
                  }
                }}
                placeholder="Cari nama produk / makanan (mis. susu kedelai, indomie)..."
                className="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                disabled={offLoading}
                onClick={handleSearchOffByName}
                className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 text-[11px] font-bold text-white disabled:opacity-50"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{offLoading ? '...' : 'Cari'}</span>
              </button>
            </div>

            {offError && (
              <p className="rounded-xl bg-amber-50 p-2 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                {offError}
              </p>
            )}

            {offResults.length > 0 && (
              <div className="space-y-2">
                <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {offResults.map((res) => {
                    const checked = Boolean(selectedOffIds[res.item.id]);
                    const mult = selectedOffIds[res.item.id] ?? 1;
                    return (
                      <div
                        key={res.item.id}
                        className={`flex items-center justify-between gap-2 p-2 text-xs ${
                          checked ? 'bg-emerald-50/60 dark:bg-emerald-950/20' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleOffSelection(res.item.id)}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5" />}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-white">
                              {res.item.name}
                            </p>
                            <p className="truncate text-[10px] text-slate-500">
                              {res.item.calories} kcal · P:{res.item.proteinGrams}g · Gula:{res.item.sugarGrams}g · Na:{res.item.sodiumMg}mg
                            </p>
                          </div>
                        </button>
                        {checked && (
                          <select
                            value={mult}
                            onChange={(e) =>
                              setSelectedOffIds((prev) => ({
                                ...prev,
                                [res.item.id]: Number(e.target.value)
                              }))
                            }
                            className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-800"
                          >
                            {[0.5, 1, 1.5, 2].map((m) => (
                              <option key={m} value={m}>
                                {m}×
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleLogSelectedFoods('off')}
                  disabled={selectedOffCount === 0}
                  className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white disabled:opacity-45"
                >
                  <Plus className="h-4 w-4" />
                  <span>Catat {selectedOffCount} Makanan API Terpilih ({mealTime})</span>
                </button>
              </div>
            )}
          </section>

          {/* 2. MAKANAN LOKAL TANPA MERK & INPUT MANUAL (DI BAWAH API) */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Makanan Lokal Tanpa Merk (Sate, Warteg) &amp; Manual
                </h3>
                <p className="text-[10px] text-slate-500">
                  Data lokal offline (estimasi TKPI) — centang beberapa makanan sekaligus.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAiEstimateSheetOpen(true)}
                  className="min-h-[34px] rounded-xl bg-violet-600 px-2.5 text-[11px] font-bold text-white"
                >
                  + Estimasi AI
                </button>
                <button
                  type="button"
                  onClick={() => setCustomSheetOpen(true)}
                  className="min-h-[34px] rounded-xl border border-slate-200 px-2.5 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                >
                  + Manual
                </button>
              </div>
            </div>

            <input
              type="search"
              value={localFilter}
              onChange={(e) => setLocalFilter(e.target.value)}
              placeholder="Saring menu lokal (mis. sate, soto, nasi, ayam)..."
              className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
              {filteredLocalCatalog.map((item) => {
                const checked = Boolean(selectedLocalIds[item.id]);
                const mult = selectedLocalIds[item.id] ?? 1;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 text-xs ${
                      checked ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleLocalSelection(item.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {checked && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {item.name}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {item.calories} kcal · P:{item.proteinGrams}g · Gula:{item.sugarGrams}g
                        </p>
                      </div>
                    </button>
                    {checked && (
                      <select
                        value={mult}
                        onChange={(e) =>
                          setSelectedLocalIds((prev) => ({
                            ...prev,
                            [item.id]: Number(e.target.value)
                          }))
                        }
                        className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[11px] font-bold dark:border-slate-700 dark:bg-slate-800"
                      >
                        {[0.5, 1, 1.5, 2].map((m) => (
                          <option key={m} value={m}>
                            {m}×
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                );
              })}
            </div>

            {selectedLocalCount > 0 && (
              <button
                type="button"
                onClick={() => handleLogSelectedFoods('local')}
                className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" />
                <span>Catat {selectedLocalCount} Makanan Lokal Terpilih ({mealTime})</span>
              </button>
            )}
          </section>

          {/* Filter Lipat Histori */}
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
              description="Cari via Open Food Facts di atas atau pilih makanan lokal."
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

      {/* TAB 2: DAMPAK KURANG & LEBIH + REKOMENDASI MAKAN & OLAHRAGA */}
      {activeTab === 'impact_rec' && (
        <div className="space-y-3">
          {/* Tracker Target & Selisih Kekurangan */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Target Harian &amp; Selisih (Kurang / Terpenuhi)
            </h3>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {deficitAnalysis.targetMetrics.map((m) => (
                <div key={m.key} className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                  <p className="text-slate-500">{m.label}</p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {m.consumed}/{m.target} {m.unit} ({m.percent}%)
                  </p>
                  <p
                    className={`mt-0.5 text-[10px] font-semibold ${
                      m.deficit > 0
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {m.deficit > 0
                      ? `Kurang ${m.deficit} ${m.unit}`
                      : `Terpenuhi (+${Math.abs(m.deficit)} ${m.unit})`}
                  </p>
                </div>
              ))}
            </div>

            {deficitAnalysis.deficiencyImpacts.length > 0 && (
              <div className="space-y-1 rounded-xl bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <p className="font-bold">Dampak Jika Nutrisi Masih Kurang:</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {deficitAnalysis.deficiencyImpacts.map((imp, idx) => (
                    <li key={idx}>{imp}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Tracker Batas Konsumsi & Selisih Sisa Kuota */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>Batas Konsumsi, Sisa Kuota &amp; Dampak Kelebihan</span>
            </h3>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              {deficitAnalysis.limitMetrics.map((m) => (
                <div key={m.key} className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-800/70">
                  <p className="text-slate-500">{m.label}</p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {m.consumed}/{m.limit} {m.unit} ({m.percent}%)
                  </p>
                  <p
                    className={`mt-0.5 text-[10px] font-semibold ${
                      m.remaining < 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {m.remaining >= 0
                      ? `Masih boleh ${m.remaining} ${m.unit}`
                      : `Berlebih +${Math.abs(m.remaining)} ${m.unit}`}
                  </p>
                </div>
              ))}
            </div>

            {riskSummary.impacts.length > 0 ? (
              <div className="space-y-1 rounded-xl bg-rose-50 p-2.5 text-[11px] text-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                <p className="font-bold">Perkiraan Dampak Kelebihan Terdeteksi:</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {riskSummary.impacts.map((imp, i) => (
                    <li key={i}>{imp}</li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="rounded-xl bg-emerald-50 p-2.5 text-[11px] text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
                ✓ Konsumsi gula, garam, dan kafein hari ini masih dalam batas aman.
              </p>
            )}
          </section>

          {/* Rekomendasi Makan & Penyesuaian Olahraga */}
          <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Rekomendasi Makan (Perlu Ditambah vs Dihindari)
            </h3>

            {deficitAnalysis.eatMoreRecommendations.map((rec, idx) => {
              const foodItem = allCatalog.find((f) => f.id === rec.suggestedFoodId);
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-2.5 text-[11px] dark:border-emerald-900/50 dark:bg-emerald-950/20"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-emerald-900 dark:text-emerald-200">+ {rec.title}</p>
                    <p className="text-[10px] text-slate-600 dark:text-slate-300">{rec.reason}</p>
                  </div>
                  {foodItem && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = logFoodFromCatalog(state, {
                          date: todayIso,
                          time: getNowHHmm(),
                          slot: mealSlot,
                          item: foodItem,
                          portionMultiplier: 1
                        });
                        if (res.ok) {
                          setState(res.state);
                          setToast(`${foodItem.name} dicatat & batas konsumsi terupdate.`);
                        }
                      }}
                      className="shrink-0 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[10px] font-bold text-white"
                    >
                      Sudah Makan
                    </button>
                  )}
                </div>
              );
            })}

            {deficitAnalysis.avoidRecommendations.map((rec, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-rose-200 bg-rose-50/60 p-2.5 text-[11px] dark:border-rose-900/50 dark:bg-rose-950/20"
              >
                <p className="font-bold text-rose-800 dark:text-rose-200">✕ {rec.title}</p>
                <p className="text-[10px] text-slate-600 dark:text-slate-300">{rec.reason}</p>
              </div>
            ))}

            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-2.5 text-[11px] dark:border-indigo-900/50 dark:bg-indigo-950/20">
              <p className="flex items-center gap-1 font-bold text-indigo-900 dark:text-indigo-200">
                <Dumbbell className="h-3.5 w-3.5" />
                <span>Saran Olahraga Berdasarkan Nutrisi Saat Ini:</span>
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-700 dark:text-slate-300">
                {deficitAnalysis.exerciseAdjustments.map((adj, i) => (
                  <li key={i}>{adj}</li>
                ))}
              </ul>
            </div>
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
                        onClick={() => {
                          setState((prev) => toggleAiNutritionAdvice(prev, item.id));
                          setToast(
                            item.fulfilled
                              ? 'Saran AI dibatalkan & dihapus dari catatan hari ini.'
                              : 'Saran AI dicatat ke asupan hari ini & batas konsumsi diperbarui!'
                          );
                        }}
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

      {/* TAB 3: FORM GENERATOR PROMPT AI & RUMUS */}
      {activeTab === 'ai_formula' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-violet-200 bg-violet-50/70 p-3 text-[11px] leading-relaxed text-violet-950 dark:border-violet-900/60 dark:bg-violet-950/30 dark:text-violet-200">
            <p className="font-bold">Tujuan Tab AI &amp; Rumus Ini:</p>
            <p className="mt-0.5">
              1) Meminta <strong>rekomendasi menu makan/minum berikutnya</strong> dari AI sesuai berat
              badan, kondisi kesehatan, olahraga, &amp; sisa target harian Anda; 2) Mengimpor saran
              AI agar bisa dicentang di Tab <strong>Dampak &amp; Saran</strong>; 3) Melihat rumus
              deterministik target &amp; jeda makan-olahraga. (Untuk memperkirakan gizi makanan tak
              bermerek, gunakan tombol <strong>+ Estimasi AI</strong> di Tab Catat).
            </p>
          </div>
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <Sparkles className="h-4 w-4 text-violet-600" />
              <span>Form Generator Prompt Gizi AI</span>
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Otomatis membawa Data Diri ({sharedProfile?.weightKg ?? 65} kg), kondisi kesehatan,
              olahraga hari ini ({todayWorkoutMinutes} mnt), &amp; seluruh makanan yang dicatat.
            </p>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                Keluhan / Kondisi Saat Ini (opsional, pilih satu atau lebih):
              </p>
              <div className="flex flex-wrap gap-1.5">
                {COMPLAINT_OPTIONS.map((opt) => {
                  const active = selectedComplaints.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleComplaint(opt)}
                      className={`rounded-lg border px-2 py-1 text-[10px] font-semibold ${
                        active
                          ? 'border-violet-600 bg-violet-50 text-violet-800 dark:border-violet-500 dark:bg-violet-950/40 dark:text-violet-200'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={mealPreference}
                onChange={(e) => setMealPreference(e.target.value)}
                placeholder="Preferensi jenis makanan (mis. Tinggi protein, rendah gula)..."
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={budgetOrIngredients}
                onChange={(e) => setBudgetOrIngredients(e.target.value)}
                placeholder="Bahan di kulkas / kisaran budget (opsional)..."
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <textarea
              rows={2}
              value={extraQuestion}
              onChange={(e) => setExtraQuestion(e.target.value)}
              placeholder="Pertanyaan atau catatan tambahan untuk AI (opsional)..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <button
              type="button"
              onClick={handleCopyPrompt}
              className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 text-xs font-bold text-white"
            >
              <ClipboardCopy className="h-4 w-4" />
              <span>Salin Prompt Rekomendasi Makanan</span>
            </button>

            {geminiEnabled && (
              <button
                type="button"
                disabled={geminiLoading}
                onClick={async () => {
                  setAiError(null);
                  setGeminiLoading(true);
                  const prompt = generateNutritionAiPrompt({
                    date: todayIso,
                    profile: sharedProfile,
                    targets,
                    todayLogs,
                    todayWorkoutMinutes,
                    waterMl: todayWaterMl,
                    complaints: selectedComplaints,
                    mealPreference,
                    budgetOrIngredients,
                    extraComplaintOrQuestion: extraQuestion
                  });
                  const res = await callGeminiStateless(prompt);
                  setGeminiLoading(false);
                  if (!res.ok || !res.text) {
                    setAiError(res.error ?? 'Gagal menghubungi Gemini.');
                    return;
                  }
                  const parsed = parseNutritionAiJson(res.text);
                  if (!parsed.ok || !parsed.items) {
                    setAiJsonInput(res.text);
                    setAiError(parsed.error ?? 'JSON dari Gemini tidak sesuai skema.');
                    return;
                  }
                  setState((prev) => addAiNutritionAdvices(prev, parsed.items!, todayIso));
                  setActiveTab('impact_rec');
                  setToast(`${parsed.items.length} rekomendasi Gemini ditambahkan!`);
                }}
                className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 text-xs font-bold text-white disabled:opacity-50 dark:bg-emerald-600"
              >
                <Sparkles className="h-4 w-4" />
                <span>
                  {geminiLoading ? 'Meminta Gemini...' : 'Minta Rekomendasi Gemini Langsung'}
                </span>
              </button>
            )}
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

          <section className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Ringkasan Rumus Target Harian &amp; Jeda Olahraga
            </h3>
            <p>
              <strong>Kalori (Mifflin-St Jeor):</strong> (10×BB + 6.25×TB − 5×Usia + koreksi gender) × faktor aktivitas + bonus olahraga (~6 kcal/menit).
            </p>
            <p>
              <strong>Batas Aman:</strong> Gula ≤ {targets.maxSugarGrams}g, Natrium ≤ {targets.maxSodiumMg}mg, Kafein ≤ {targets.maxCaffeineMg}mg (menyesuaikan riwayat kesehatan di Data Diri).
            </p>
            <p>
              <strong>Jeda Makan → Olahraga:</strong> Makan berat (≥300 kcal): tunggu 60 menit (beban) / 90 menit (kardio/HIIT). Makan ringan (&lt;300 kcal): tunggu 30–40 menit.
            </p>
            <p className="rounded-lg bg-slate-100 p-2 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Todo Makan &amp; Meal Prep: <em>Coming Soon</em> (sementara dinonaktifkan agar fokus pada pencatatan &amp; dampak nutrisi).
            </p>
          </section>
        </div>
      )}

      {/* SHEET MENU CUSTOM / MANUAL */}
      <BottomSheet
        open={customSheetOpen}
        onClose={() => setCustomSheetOpen(false)}
        title="Tambah Menu Manual"
      >
        <form onSubmit={handleSaveCustomFood} className="space-y-3">
          <input
            type="text"
            value={cfName}
            onChange={(e) => setCfName(e.target.value)}
            placeholder="Nama makanan/minuman (mis. Ketoprak 1 porsi)"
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
            Simpan ke Katalog Lokal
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
            {(actionLog.saturatedFatGrams || actionLog.potassiumMg || actionLog.calciumMg || actionLog.ironMg || actionLog.vitaminCMg || actionLog.cholesterolMg) && (
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                L. Jenuh: {actionLog.saturatedFatGrams ?? 0}g · Kalium: {actionLog.potassiumMg ?? 0}mg · Kalsium: {actionLog.calciumMg ?? 0}mg · Besi: {actionLog.ironMg ?? 0}mg · Vit C: {actionLog.vitaminCMg ?? 0}mg · Kolesterol: {actionLog.cholesterolMg ?? 0}mg
              </p>
            )}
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

      {/* SHEET ESTIMASI NUTRISI MAKANAN TIDAK DIKETAHUI VIA AI */}
      <BottomSheet
        open={aiEstimateSheetOpen}
        onClose={() => setAiEstimateSheetOpen(false)}
        title="Estimasi Nutrisi Makanan via AI (Opsional)"
      >
        <div className="space-y-3 text-xs">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Cocok untuk makanan tidak bermerek (warteg, sate, jajanan). Semua kolom opsional —
            salin prompt ke AI lalu tempelkan balasan JSON-nya di bawah.
          </p>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={estFoodName}
              onChange={(e) => setEstFoodName(e.target.value)}
              placeholder="Nama makanan (opsional, mis. Sate Padang)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={estPortion}
              onChange={(e) => setEstPortion(e.target.value)}
              placeholder="Porsi/ukuran (opsional, mis. 10 tusuk + ketupat)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={estCooking}
              onChange={(e) => setEstCooking(e.target.value)}
              placeholder="Cara masak (opsional, mis. Dibakar/Digoreng)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={estIngredients}
              onChange={(e) => setEstIngredients(e.target.value)}
              placeholder="Komponen terlihat (opsional, mis. daging, kuah)"
              className="min-h-[38px] rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <input
            type="text"
            value={estNotes}
            onChange={(e) => setEstNotes(e.target.value)}
            placeholder="Catatan lain (opsional)"
            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />

          <button
            type="button"
            onClick={async () => {
              const p = generateUnknownFoodEstimationPrompt({
                foodName: estFoodName,
                portionDesc: estPortion,
                cookingMethod: estCooking,
                ingredients: estIngredients,
                notes: estNotes
              });
              const ok = await copyTextToClipboard(p);
              setToast(ok ? 'Prompt estimasi nutrisi tersalin!' : 'Salin manual jika clipboard diblokir.');
            }}
            className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-violet-600 font-bold text-white"
          >
            <ClipboardCopy className="h-4 w-4" />
            <span>Salin Prompt Estimasi Nutrisi</span>
          </button>

          {geminiEnabled && (
            <button
              type="button"
              disabled={geminiLoading}
              onClick={async () => {
                setEstError(null);
                setGeminiLoading(true);
                const p = generateUnknownFoodEstimationPrompt({
                  foodName: estFoodName,
                  portionDesc: estPortion,
                  cookingMethod: estCooking,
                  ingredients: estIngredients,
                  notes: estNotes
                });
                const res = await callGeminiStateless(p);
                setGeminiLoading(false);
                if (!res.ok || !res.text) {
                  setEstError(res.error ?? 'Gagal menghubungi Gemini.');
                  return;
                }
                const parsed = parseUnknownFoodEstimationJson(res.text);
                if (!parsed.ok || !parsed.items) {
                  setEstJsonInput(res.text);
                  setEstError(parsed.error ?? 'JSON dari Gemini tidak sesuai skema.');
                  return;
                }
                setEstParsedItems(parsed.items);
                const sel: Record<string, boolean> = {};
                parsed.items.forEach((it) => {
                  sel[it.id] = true;
                });
                setEstSelectedIds(sel);
              }}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 font-bold text-white disabled:opacity-50 dark:bg-emerald-600"
            >
              <Sparkles className="h-4 w-4" />
              <span>{geminiLoading ? 'Menghitung via Gemini...' : 'Estimasi Langsung via Gemini'}</span>
            </button>
          )}

          <textarea
            rows={4}
            value={estJsonInput}
            onChange={(e) => setEstJsonInput(e.target.value)}
            placeholder="Tempelkan JSON balasan AI di sini..."
            className="w-full rounded-xl border border-slate-200 p-2 font-mono text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          {estError && (
            <p className="rounded-lg bg-rose-50 p-2 text-[11px] text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {estError}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setEstError(null);
              const res = parseUnknownFoodEstimationJson(estJsonInput);
              if (!res.ok || !res.items) {
                setEstError(res.error ?? 'Gagal memproses JSON.');
                return;
              }
              setEstParsedItems(res.items);
              const sel: Record<string, boolean> = {};
              res.items.forEach((it) => {
                sel[it.id] = true;
              });
              setEstSelectedIds(sel);
            }}
            className="min-h-[38px] w-full rounded-xl bg-slate-900 font-bold text-white dark:bg-slate-700"
          >
            Pratinjau Daftar Nutrisi AI
          </button>

          {estParsedItems.length > 0 && (
            <div className="space-y-2 rounded-xl border border-emerald-200 p-2 dark:border-emerald-900/50">
              <p className="text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                Pilih hasil yang ingin disimpan &amp; dicatat:
              </p>
              {estParsedItems.map((it) => (
                <label
                  key={it.id}
                  className="flex items-start gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(estSelectedIds[it.id])}
                    onChange={(e) =>
                      setEstSelectedIds((prev) => ({ ...prev, [it.id]: e.target.checked }))
                    }
                    className="mt-0.5"
                  />
                  <div className="min-w-0 flex-1 text-[11px]">
                    <p className="font-bold text-slate-900 dark:text-white">{it.name}</p>
                    <p className="text-slate-500">
                      {it.calories} kcal · P:{it.proteinGrams}g · K:{it.carbsGrams}g · L:{it.fatGrams}g · Gula:{it.sugarGrams}g · Na:{it.sodiumMg}mg
                    </p>
                  </div>
                </label>
              ))}
              <button
                type="button"
                onClick={() => {
                  const chosen = estParsedItems.filter((it) => estSelectedIds[it.id]);
                  if (chosen.length === 0) return;
                  let nextState = state;
                  for (const it of chosen) {
                    const addRes = addCustomFoodPreset(nextState, it);
                    if (addRes.ok) nextState = addRes.state;
                  }
                  const logRes = logMultipleFoodsFromCatalog(nextState, {
                    date: mealDate,
                    time: mealTime,
                    slot: mealSlot,
                    selections: chosen.map((item) => ({ item, portionMultiplier: 1 }))
                  });
                  if (logRes.ok) nextState = logRes.state;
                  setState(nextState);
                  setEstParsedItems([]);
                  setEstJsonInput('');
                  setAiEstimateSheetOpen(false);
                  setToast(`${chosen.length} makanan estimasi AI disimpan & dicatat!`);
                }}
                className="min-h-[42px] w-full rounded-xl bg-emerald-600 font-bold text-white"
              >
                Simpan ke Katalog &amp; Catat Asupan
              </button>
            </div>
          )}
        </div>
      </BottomSheet>
    </div>
  );
}
