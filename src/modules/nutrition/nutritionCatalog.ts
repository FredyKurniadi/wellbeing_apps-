import type { SharedProfileCore } from '@shared/profile/profileService';
import type {
  FoodCatalogItem,
  FoodLogEntry,
  NutritionAdviceItem
} from './types';

export const INDONESIAN_FOOD_CATALOG: FoodCatalogItem[] = [
  {
    id: 'food_nasi_putih',
    name: 'Nasi Putih (1 porsi / 150g)',
    defaultUnit: '1 porsi',
    calories: 204,
    proteinGrams: 4,
    carbsGrams: 44,
    fatGrams: 0.4,
    fiberGrams: 0.6,
    sugarGrams: 0,
    sodiumMg: 2,
    caffeineMg: 0,
    quality: 'moderate'
  },
  {
    id: 'food_dada_ayam',
    name: 'Dada Ayam Panggang / Rebus (100g)',
    defaultUnit: '1 potong',
    calories: 165,
    proteinGrams: 31,
    carbsGrams: 0,
    fatGrams: 3.6,
    fiberGrams: 0,
    sugarGrams: 0,
    sodiumMg: 74,
    caffeineMg: 0,
    quality: 'healthy'
  },
  {
    id: 'food_telur_rebus',
    name: 'Telur Rebus / Dadar Minim Minyak (2 butir)',
    defaultUnit: '2 butir',
    calories: 155,
    proteinGrams: 13,
    carbsGrams: 1.1,
    fatGrams: 11,
    fiberGrams: 0,
    sugarGrams: 1,
    sodiumMg: 124,
    caffeineMg: 0,
    quality: 'healthy'
  },
  {
    id: 'food_tempe_tahu',
    name: 'Tempe / Tahu Kukus atau Bacem (2 potong)',
    defaultUnit: '2 potong',
    calories: 160,
    proteinGrams: 14,
    carbsGrams: 8,
    fatGrams: 8,
    fiberGrams: 3,
    sugarGrams: 1,
    sodiumMg: 90,
    caffeineMg: 0,
    quality: 'healthy'
  },
  {
    id: 'food_sayur_bening',
    name: 'Sayur Bening / Tumis Sayur Hijau (1 mangkuk)',
    defaultUnit: '1 mangkuk',
    calories: 75,
    proteinGrams: 3,
    carbsGrams: 10,
    fatGrams: 2.5,
    fiberGrams: 4.5,
    sugarGrams: 2,
    sodiumMg: 180,
    caffeineMg: 0,
    quality: 'healthy'
  },
  {
    id: 'food_pisang',
    name: 'Buah Pisang / Pepaya / Apel (1 porsi)',
    defaultUnit: '1 porsi',
    calories: 95,
    proteinGrams: 1.2,
    carbsGrams: 24,
    fatGrams: 0.3,
    fiberGrams: 3.2,
    sugarGrams: 14,
    sodiumMg: 2,
    caffeineMg: 0,
    quality: 'healthy'
  },
  {
    id: 'food_gorengan',
    name: 'Gorengan (Bakwan / Tahu Isi / Pisang Goreng, 2 buah)',
    defaultUnit: '2 buah',
    calories: 280,
    proteinGrams: 4,
    carbsGrams: 28,
    fatGrams: 17,
    fiberGrams: 1,
    sugarGrams: 3,
    sodiumMg: 310,
    caffeineMg: 0,
    isFriedOrHighSatFat: true,
    quality: 'limit',
    cautionImpact: 'Tinggi lemak jenuh & kalori padat; memperlambat pemulihan dan memicu kolesterol/radang.'
  },
  {
    id: 'food_mie_instan',
    name: 'Mie Instan Kuah / Goreng (1 bungkus)',
    defaultUnit: '1 bungkus',
    calories: 390,
    proteinGrams: 8,
    carbsGrams: 56,
    fatGrams: 15,
    fiberGrams: 2,
    sugarGrams: 4,
    sodiumMg: 1250,
    caffeineMg: 0,
    isFriedOrHighSatFat: true,
    quality: 'limit',
    cautionImpact: 'Natrium sangat tinggi (>50% batas harian dalam 1 porsi) & rendah protein/serat.'
  },
  {
    id: 'food_kopi_gula',
    name: 'Es Kopi Susu Gula Aren / Minuman Manis (1 gelas)',
    defaultUnit: '1 gelas',
    calories: 230,
    proteinGrams: 3,
    carbsGrams: 34,
    fatGrams: 8,
    fiberGrams: 0,
    sugarGrams: 26,
    sodiumMg: 85,
    caffeineMg: 95,
    quality: 'limit',
    cautionImpact: 'Gula tambahan tinggi (~100% batas harian WHO dalam 1 gelas) + kafein yang bisa memicu maag/kurang tidur.'
  },
  {
    id: 'food_kopi_hitam',
    name: 'Kopi Hitam Tanpa Gula / Teh Tawar (1 gelas)',
    defaultUnit: '1 gelas',
    calories: 5,
    proteinGrams: 0,
    carbsGrams: 1,
    fatGrams: 0,
    fiberGrams: 0,
    sugarGrams: 0,
    sodiumMg: 5,
    caffeineMg: 85,
    quality: 'moderate',
    cautionImpact: 'Aman dari kalori/gula, namun perhatikan kafein bila memiliki maag/GERD atau diminum sore-malam.'
  }
];

export interface DailyNutritionTargets {
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams: number;
  waterMl: number;
  maxSugarGrams: number;
  maxSodiumMg: number;
  maxCaffeineMg: number;
  maxLimitServings: number;
  exerciseBonusCalories: number;
}

/**
 * Menghitung target nutrisi harian & batas aman konsumsi (Safety Caps) secara deterministik
 * menggunakan rumus Mifflin-St Jeor + penyesuaian berat badan, kondisi kesehatan, & olahraga hari ini.
 */
export function calculateDailyNutritionTargets(
  profile: SharedProfileCore | null,
  todayWorkoutMinutes: number = 0
): DailyNutritionTargets {
  const weight = profile?.weightKg ?? 65;
  const height = profile?.heightCm ?? 170;
  const age = profile?.age ?? 26;
  const genderOffset = profile?.gender === 'female' ? -161 : 5;

  const bmr = 10 * weight + 6.25 * height - 5 * age + genderOffset;
  const activityFactor =
    profile?.fitnessLevel === 'advanced'
      ? 1.55
      : profile?.fitnessLevel === 'intermediate'
        ? 1.4
        : 1.25;

  let goalOffset = 0;
  if (profile?.primaryGoal === 'fat_loss') goalOffset = -350;
  else if (profile?.primaryGoal === 'hypertrophy') goalOffset = 250;

  // Tambahan energi ~6 kcal per menit olahraga aktif hari ini
  const exerciseBonusCalories = Math.round(Math.max(0, todayWorkoutMinutes) * 6);
  const calories = Math.max(1200, Math.round(bmr * activityFactor + goalOffset + exerciseBonusCalories));

  const proteinFactor =
    profile?.primaryGoal === 'hypertrophy' || profile?.primaryGoal === 'fat_loss' ? 1.7 : 1.3;
  const proteinGrams = Math.round(weight * proteinFactor);
  const fatGrams = Math.round((calories * 0.25) / 9);
  const carbsGrams = Math.max(
    60,
    Math.round((calories - proteinGrams * 4 - fatGrams * 9) / 4)
  );

  const hasHypertension = profile?.healthConditions.includes('hipertensi') ?? false;
  const hasBloodSugar = profile?.healthConditions.includes('gula_darah') ?? false;
  const hasGerd = profile?.healthConditions.includes('maag_gerd') ?? false;

  return {
    calories,
    proteinGrams,
    carbsGrams,
    fatGrams,
    fiberGrams: 28,
    waterMl: Math.round(weight * 35 + Math.max(0, todayWorkoutMinutes) * 10),
    maxSugarGrams: hasBloodSugar ? 20 : 30,
    maxSodiumMg: hasHypertension ? 1500 : 2000,
    maxCaffeineMg: hasGerd ? 100 : 300,
    maxLimitServings: 1,
    exerciseBonusCalories
  };
}

export interface UnhealthyRiskSummary {
  sugarGrams: number;
  sugarPercent: number;
  sodiumMg: number;
  sodiumPercent: number;
  caffeineMg: number;
  caffeinePercent: number;
  limitItemCount: number;
  limitPercent: number;
  impacts: string[];
}

export function analyzeUnhealthyIntake(
  logs: FoodLogEntry[],
  targets: DailyNutritionTargets,
  profile: SharedProfileCore | null
): UnhealthyRiskSummary {
  const sugarGrams = Math.round(logs.reduce((s, l) => s + l.sugarGrams, 0));
  const sodiumMg = Math.round(logs.reduce((s, l) => s + l.sodiumMg, 0));
  const caffeineMg = Math.round(logs.reduce((s, l) => s + l.caffeineMg, 0));
  const limitItemCount = logs
    .filter((l) => l.quality === 'limit')
    .reduce((s, l) => s + l.portionMultiplier, 0);

  const sugarPercent = Math.round((sugarGrams / Math.max(1, targets.maxSugarGrams)) * 100);
  const sodiumPercent = Math.round((sodiumMg / Math.max(1, targets.maxSodiumMg)) * 100);
  const caffeinePercent = Math.round((caffeineMg / Math.max(1, targets.maxCaffeineMg)) * 100);
  const limitPercent = Math.round((limitItemCount / Math.max(1, targets.maxLimitServings)) * 100);

  const impacts: string[] = [];
  if (sugarPercent >= 100) {
    impacts.push(
      `Gula mencapai ${sugarPercent}% batas harian (${sugarGrams}g/${targets.maxSugarGrams}g) — berisiko memicu lonjakan gula darah & rasa cepat lelah.`
    );
  }
  if (sodiumPercent >= 85) {
    impacts.push(
      `Natrium/garam mencapai ${sodiumPercent}% batas harian (${sodiumMg}mg/${targets.maxSodiumMg}mg)${
        profile?.healthConditions.includes('hipertensi')
          ? ' — PERHATIAN: Anda memiliki catatan hipertensi, hindari makanan tinggi garam berikutnya.'
          : ' — dapat memicu retensi cairan.'
      }`
    );
  }
  if (caffeinePercent >= 90) {
    impacts.push(
      `Kafein mencapai ${caffeinePercent}% batas aman (${caffeineMg}mg/${targets.maxCaffeineMg}mg)${
        profile?.healthConditions.includes('maag_gerd')
          ? ' — dapat mengiritasi lambung/GERD.'
          : ' — hindari minum di sore/malam agar tidur tidak terganggu.'
      }`
    );
  }
  if (limitItemCount > targets.maxLimitServings) {
    impacts.push(
      `Konsumsi makanan/minuman kategori "Perlu Dibatasi" sudah ${limitItemCount}× (${limitPercent}% dari batas ideal harian).`
    );
  }

  for (const log of logs) {
    if (log.cautionImpact && !impacts.includes(log.cautionImpact)) {
      impacts.push(`${log.name}: ${log.cautionImpact}`);
    }
  }

  return {
    sugarGrams,
    sugarPercent,
    sodiumMg,
    sodiumPercent,
    caffeineMg,
    caffeinePercent,
    limitItemCount,
    limitPercent,
    impacts
  };
}

export interface AdherenceEvaluation {
  fulfilledCount: number;
  totalCount: number;
  percent: number;
  items: Array<{ id: string; title: string; reason: string; fulfilled: boolean }>;
}

export function generateContextualRecommendationsAndAdherence(
  date: string,
  logs: FoodLogEntry[],
  waterMl: number,
  targets: DailyNutritionTargets,
  profile: SharedProfileCore | null,
  todayWorkoutMinutes: number,
  aiAdvices: NutritionAdviceItem[]
): AdherenceEvaluation {
  const totalProtein = logs.reduce((s, l) => s + l.proteinGrams, 0);
  const totalFiber = logs.reduce((s, l) => s + l.fiberGrams, 0);
  const totalSugar = logs.reduce((s, l) => s + l.sugarGrams, 0);
  const limitCount = logs.filter((l) => l.quality === 'limit').length;

  const baseRecommendations: Array<{
    id: string;
    title: string;
    reason: string;
    fulfilled: boolean;
  }> = [
    {
      id: 'rec_protein',
      title: `Penuhi minimal ${Math.round(targets.proteinGrams * 0.8)}g protein (target ${targets.proteinGrams}g)`,
      reason:
        todayWorkoutMinutes > 0
          ? `Anda berolahraga ${todayWorkoutMinutes} menit hari ini; protein penting untuk pemulihan otot.`
          : `Disesuaikan dengan berat badan ${profile?.weightKg ?? 65} kg.`,
      fulfilled: totalProtein >= targets.proteinGrams * 0.8
    },
    {
      id: 'rec_water',
      title: `Minum air minimal ${(targets.waterMl / 1000).toFixed(1)} liter`,
      reason:
        todayWorkoutMinutes > 0
          ? 'Termasuk penggantian cairan selama sesi olahraga hari ini.'
          : 'Menjaga hidrasi & metabolisme harian.',
      fulfilled: waterMl >= targets.waterMl * 0.8
    },
    {
      id: 'rec_fiber',
      title: 'Konsumsi minimal 15g serat dari sayur & buah',
      reason:
        profile?.healthConditions.includes('maag_gerd')
          ? 'Pilih buah tidak asam (pisang/pepaya) dan sayur matang ramah lambung.'
          : 'Membantu pencernaan & menstabilkan gula darah.',
      fulfilled: totalFiber >= 15
    },
    {
      id: 'rec_limit',
      title: `Jaga gula ≤ ${targets.maxSugarGrams}g & maks 1 porsi makanan "Perlu Dibatasi"`,
      reason: 'Mencegah penumpukan lemak & lonjakan natrium/gula.',
      fulfilled: totalSugar <= targets.maxSugarGrams && limitCount <= targets.maxLimitServings
    }
  ];

  const todayAi = aiAdvices
    .filter((a) => a.date === date)
    .map((a) => ({
      id: a.id,
      title: a.title,
      reason: a.reason,
      fulfilled: Boolean(a.completedManually)
    }));

  const combined = [...baseRecommendations, ...todayAi];
  const fulfilledCount = combined.filter((i) => i.fulfilled).length;
  const totalCount = combined.length;
  const percent = totalCount > 0 ? Math.round((fulfilledCount / totalCount) * 100) : 0;

  return { fulfilledCount, totalCount, percent, items: combined };
}
