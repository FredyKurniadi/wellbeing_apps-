import type { SharedProfileCore } from '@shared/profile/profileService';
import type { DailyNutritionTargets } from './nutritionCatalog';
import type { FoodLogEntry } from './types';

export function generateNutritionAiPrompt(params: {
  date: string;
  profile: SharedProfileCore | null;
  targets: DailyNutritionTargets;
  todayLogs: FoodLogEntry[];
  todayWorkoutMinutes: number;
  waterMl: number;
  extraComplaintOrQuestion: string;
}): string {
  const {
    date,
    profile,
    targets,
    todayLogs,
    todayWorkoutMinutes,
    waterMl,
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

[3. ASUPAN HARI INI]
- Sudah masuk: ${consumedCal} kcal | Protein: ${consumedPro} g | Gula: ${consumedSugar} g | Air: ${waterMl} ml
${logSummary}

[4. KELUHAN / PERTANYAAN PENGGUNA]
- ${extraComplaintOrQuestion.trim() || 'Minta rekomendasi menu makan/minum berikutnya yang seimbang.'}

[FORMAT BALASAN WAJIB — HANYA 1 BLOK JSON]
Balas HANYA dengan 1 blok JSON persis mengikuti skema berikut agar dapat langsung di-import ke aplikasi:
{
  "recommendations": [
    {
      "title": "Contoh: Makan malam Dada Ayam + Sayur Bening + Nasi Secukupnya",
      "reason": "Menutup kekurangan 35g protein pasca olahraga tanpa memicu maag/gula berlebih"
    }
  ]
}`;
}

export interface ParsedNutritionAiAdvice {
  ok: boolean;
  items?: Array<{ title: string; reason: string }>;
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
      .filter((r): r is { title?: unknown; reason?: unknown } => Boolean(r && typeof r === 'object'))
      .map((r) => ({
        title: typeof r.title === 'string' ? r.title.trim() : '',
        reason: typeof r.reason === 'string' ? r.reason.trim() : 'Rekomendasi AI'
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
