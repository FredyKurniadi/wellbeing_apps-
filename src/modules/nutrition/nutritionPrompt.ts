import { generateId } from '@shared/categories/categoryService';
import type { SharedProfileCore } from '@shared/profile/profileService';
import type { DailyNutritionTargets } from './nutritionCatalog';
import type { FoodCatalogItem, FoodLogEntry, FoodQualityTag } from './types';

export function generateNutritionAiPrompt(params: {
  date: string;
  profile: SharedProfileCore | null;
  targets: DailyNutritionTargets;
  todayLogs: FoodLogEntry[];
  todayWorkoutMinutes: number;
  recentWorkoutsSummary?: string[];
  recentFoodSummary?: string[];
  waterMl: number;
  complaints?: string[];
  mealPreference?: string;
  budgetOrIngredients?: string;
  extraComplaintOrQuestion: string;
}): string {
  const {
    date,
    profile,
    targets,
    todayLogs,
    todayWorkoutMinutes,
    recentWorkoutsSummary = [],
    recentFoodSummary = [],
    waterMl,
    complaints = [],
    mealPreference = '',
    budgetOrIngredients = '',
    extraComplaintOrQuestion
  } = params;

  const profileLines = profile
    ? [
        `- Usia/Gender: ${profile.age} th / ${profile.gender}`,
        `- Tinggi/Berat: ${profile.heightCm} cm / ${profile.weightKg} kg`,
        `- Target Utama: ${profile.primaryGoal} (Tingkat aktivitas: ${profile.fitnessLevel})`,
        `- Kondisi Kesehatan/Gizi: ${
          profile.healthConditions.length > 0
            ? profile.healthConditions.join(', ')
            : 'Tidak ada catatan khusus'
        }`,
        profile.medicalNotes ? `- Catatan Medis: ${profile.medicalNotes}` : ''
      ]
        .filter(Boolean)
        .join('\n')
    : '- Profil belum diisi lengkap (anggap dewasa sehat 65 kg).';

  const consumedCal = todayLogs.reduce((s, l) => s + l.calories, 0);
  const consumedPro = Math.round(todayLogs.reduce((s, l) => s + l.proteinGrams, 0));
  const consumedSugar = Math.round(todayLogs.reduce((s, l) => s + l.sugarGrams, 0));

  const logSummary =
    todayLogs.length > 0
      ? todayLogs
          .map(
            (l) =>
              `  • [${l.time}] ${l.name} (${l.calories} kcal, P:${l.proteinGrams}g, Gula:${l.sugarGrams}g)`
          )
          .join('\n')
      : '  • Belum ada makanan/minuman yang dicatat hari ini.';

  return `Anda adalah ahli gizi klinis & nutrisi olahraga.
Berdasarkan data pengguna di bawah ini, berikan rekomendasi makanan/minuman berikutnya yang aman, realistis di Indonesia, dan sesuai sisa kebutuhan hari ini.

[1. PROFIL & KONDISI KESEHATAN]
${profileLines}

[2. TARGET HARIAN & AKTIVITAS HARI INI (${date})]
- Target Kalori: ${targets.calories} kcal (sudah termasuk bonus olahraga ${todayWorkoutMinutes} menit = +${targets.exerciseBonusCalories} kcal)
- Target Protein: ${targets.proteinGrams} g | Serat: ${targets.fiberGrams} g | Air: ${targets.waterMl} ml
- Batas Maksimal Harian: Gula ≤ ${targets.maxSugarGrams} g | Natrium ≤ ${targets.maxSodiumMg} mg

[3. ASUPAN HARI INI & RIWAYAT OLAHRAGA / MAKAN BEBERAPA HARI TERAKHIR]
- Sudah masuk hari ini: ${consumedCal} kcal | Protein: ${consumedPro} g | Gula: ${consumedSugar} g | Air: ${waterMl} ml
${logSummary}
- Riwayat Olahraga 4 Hari Terakhir:
${recentWorkoutsSummary.length > 0 ? recentWorkoutsSummary.join('\n') : '  • Tidak ada sesi olahraga tercatat dalam 4 hari terakhir.'}
${recentFoodSummary.length > 0 ? `- Ringkasan Asupan Kemarin:\n${recentFoodSummary.join('\n')}` : ''}

[4. FORM KELUHAN, PREFERENSI & KONDISI PENGGUNA]
- Keluhan / Kondisi Saat Ini: ${complaints.length > 0 ? complaints.join(', ') : 'Tidak ada keluhan khusus'}
- Preferensi Jenis Makanan: ${mealPreference.trim() || 'Fleksibel / seimbang'}
- Bahan / Anggaran Tersedia: ${budgetOrIngredients.trim() || 'Bebas (mudah ditemukan di Indonesia)'}
- Pertanyaan / Catatan Tambahan: ${extraComplaintOrQuestion.trim() || 'Minta rekomendasi menu makan/minum berikutnya yang seimbang.'}

[FORMAT BALASAN WAJIB — HANYA 1 BLOK JSON]
Balas HANYA dengan 1 blok JSON persis mengikuti skema berikut agar dapat langsung di-import ke aplikasi:
{
  "recommendations": [
    {
      "title": "Contoh: Makan malam Dada Ayam + Sayur Bening + Nasi Secukupnya",
      "reason": "Menutup kekurangan 35g protein pasca olahraga tanpa memicu maag/gula berlebih",
      "estimatedCalories": 420,
      "estimatedProteinGrams": 35,
      "estimatedSugarGrams": 3,
      "estimatedSodiumMg": 350
    }
  ]
}`;
}

export interface ParsedNutritionAiAdvice {
  ok: boolean;
  items?: Array<{
    title: string;
    reason: string;
    estimatedCalories?: number;
    estimatedProteinGrams?: number;
    estimatedSugarGrams?: number;
    estimatedSodiumMg?: number;
  }>;
  error?: string;
}

export function parseNutritionAiJson(rawInput: string): ParsedNutritionAiAdvice {
  if (!rawInput.trim()) {
    return { ok: false, error: 'Tempelkan balasan JSON dari AI terlebih dahulu.' };
  }

  let cleaned = rawInput.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    cleaned = fenceMatch[1].trim();
  } else {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) cleaned = cleaned.slice(start, end + 1);
  }

  try {
    const parsed = JSON.parse(cleaned) as { recommendations?: unknown };
    if (!parsed || !Array.isArray(parsed.recommendations)) {
      return { ok: false, error: 'JSON tidak memiliki array "recommendations".' };
    }
    const items = parsed.recommendations
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r) => ({
        title: typeof r.title === 'string' ? r.title.trim() : '',
        reason: typeof r.reason === 'string' ? r.reason.trim() : 'Rekomendasi AI',
        estimatedCalories:
          typeof r.estimatedCalories === 'number' ? Math.max(0, Math.round(r.estimatedCalories)) : undefined,
        estimatedProteinGrams:
          typeof r.estimatedProteinGrams === 'number' ? Math.max(0, Math.round(r.estimatedProteinGrams)) : undefined,
        estimatedSugarGrams:
          typeof r.estimatedSugarGrams === 'number' ? Math.max(0, Math.round(r.estimatedSugarGrams)) : undefined,
        estimatedSodiumMg:
          typeof r.estimatedSodiumMg === 'number' ? Math.max(0, Math.round(r.estimatedSodiumMg)) : undefined
      }))
      .filter((r) => r.title.length > 0);

    if (items.length === 0) {
      return { ok: false, error: 'Daftar rekomendasi di dalam JSON kosong.' };
    }
    return { ok: true, items };
  } catch {
    return { ok: false, error: 'Format JSON tidak valid.' };
  }
}

export function generateUnknownFoodEstimationPrompt(input: {
  foodName?: string;
  portionDesc?: string;
  cookingMethod?: string;
  ingredients?: string;
  notes?: string;
}): string {
  return `Anda adalah ahli gizi & database TKPI Indonesia.
Perkirakan kandungan nutrisi realistis untuk makanan/minuman tidak bermerek berikut ini:
- Nama Makanan/Minuman: ${input.foodName?.trim() || '(Tidak disebutkan, perkirakan dari bahan)'}
- Ukuran Porsi: ${input.portionDesc?.trim() || '1 porsi standar'}
- Cara Masak: ${input.cookingMethod?.trim() || 'Standar'}
- Komponen / Bahan Terlihat: ${input.ingredients?.trim() || 'Umum sesuai nama makanan'}
- Catatan Tambahan: ${input.notes?.trim() || '-'}

[FORMAT BALASAN WAJIB — HANYA 1 BLOK JSON]
Balas HANYA dengan 1 blok JSON berikut agar dapat langsung di-import sebagai daftar nutrisi ke aplikasi:
{
  "items": [
    {
      "name": "Nama Makanan (1 porsi)",
      "defaultUnit": "1 porsi",
      "calories": 350,
      "proteinGrams": 20,
      "carbsGrams": 35,
      "fatGrams": 14,
      "saturatedFatGrams": 4.5,
      "fiberGrams": 3,
      "sugarGrams": 5,
      "sodiumMg": 600,
      "potassiumMg": 320,
      "calciumMg": 45,
      "ironMg": 2.1,
      "vitaminCMg": 8,
      "quality": "moderate",
      "cautionImpact": "Opsional: catatan dampak jika ada gula/garam/minyak tinggi"
    }
  ]
}`;
}

export function parseUnknownFoodEstimationJson(rawInput: string): {
  ok: boolean;
  items?: FoodCatalogItem[];
  error?: string;
} {
  if (!rawInput.trim()) {
    return { ok: false, error: 'Tempelkan balasan JSON estimasi nutrisi dari AI terlebih dahulu.' };
  }
  let cleaned = rawInput.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) cleaned = fenceMatch[1].trim();
  else {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) cleaned = cleaned.slice(start, end + 1);
  }

  try {
    const parsed = JSON.parse(cleaned) as { items?: unknown };
    if (!parsed || !Array.isArray(parsed.items)) {
      return { ok: false, error: 'JSON tidak memiliki array "items".' };
    }
    const items: FoodCatalogItem[] = parsed.items
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r) => {
        const q = r.quality === 'healthy' || r.quality === 'limit' ? r.quality : 'moderate';
        const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
        const optNum = (v: unknown) =>
          typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined;
        return {
          id: generateId('aifood'),
          name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : 'Makanan Estimasi AI',
          defaultUnit: typeof r.defaultUnit === 'string' && r.defaultUnit.trim() ? r.defaultUnit.trim() : '1 porsi',
          calories: Math.round(num(r.calories)),
          proteinGrams: Math.round(num(r.proteinGrams) * 10) / 10,
          carbsGrams: Math.round(num(r.carbsGrams) * 10) / 10,
          fatGrams: Math.round(num(r.fatGrams) * 10) / 10,
          fiberGrams: Math.round(num(r.fiberGrams) * 10) / 10,
          sugarGrams: Math.round(num(r.sugarGrams) * 10) / 10,
          sodiumMg: Math.round(num(r.sodiumMg)),
          caffeineMg: Math.round(num(r.caffeineMg)),
          saturatedFatGrams: optNum(r.saturatedFatGrams),
          cholesterolMg: optNum(r.cholesterolMg),
          potassiumMg: optNum(r.potassiumMg),
          calciumMg: optNum(r.calciumMg),
          ironMg: optNum(r.ironMg),
          vitaminCMg: optNum(r.vitaminCMg),
          quality: q as FoodQualityTag,
          cautionImpact:
            typeof r.cautionImpact === 'string' && r.cautionImpact.trim()
              ? r.cautionImpact.trim()
              : undefined
        };
      });

    if (items.length === 0) {
      return { ok: false, error: 'Daftar "items" di JSON kosong.' };
    }
    return { ok: true, items };
  } catch {
    return { ok: false, error: 'Format JSON tidak valid.' };
  }
}
