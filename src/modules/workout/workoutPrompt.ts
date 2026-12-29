import { generateId } from '@shared/categories/categoryService';
import { INJURY_OPTIONS } from './workoutCatalog';
import { summarizeWorkoutHistory } from './workoutService';
import type {
  ExerciseStep,
  MuscleGroupId,
  PreWorkoutCheckIn,
  WorkoutPackage,
  WorkoutState
} from './types';

const MEAL_TIMING_LABELS: Record<PreWorkoutCheckIn['lastMealTiming'], string> = {
  lt_30m: 'Kurang dari 30 menit lalu',
  '30_60m': '30–60 menit lalu',
  '1_2h': '1–2 jam lalu',
  gt_2h: 'Lebih dari 2 jam lalu',
  fasted: 'Belum makan / perut kosong'
};

const MEAL_TYPE_LABELS: Record<PreWorkoutCheckIn['lastMealType'], string> = {
  none: 'Tidak ada',
  light: 'Camilan / makanan ringan',
  heavy: 'Makanan berat'
};

const EQUIPMENT_LABELS: Record<
  NonNullable<PreWorkoutCheckIn['equipmentAccess']>,
  string
> = {
  no_equipment: 'Di rumah tanpa alat (Bodyweight saja)',
  home_dumbbell: 'Di rumah dengan Dumbbell / Resistance Band',
  full_gym: 'Di tempat gym (Alat lengkap)'
};

const VALID_MUSCLE_GROUPS = new Set<MuscleGroupId>([
  'chest',
  'back',
  'shoulders',
  'arms',
  'core',
  'legs',
  'cardio'
]);

export function generateWorkoutAiPrompt(
  state: WorkoutState,
  checkIn: PreWorkoutCheckIn | null,
  now: Date = new Date()
): string {
  const profile = state.profile;
  const injuryLabels = (profile?.injuries ?? []).map(
    (id) => INJURY_OPTIONS.find((opt) => opt.id === id)?.label ?? id
  );

  const profileBlock = profile
    ? [
        `- Usia: ${profile.age} tahun | Gender: ${profile.gender}`,
        `- Tinggi/Berat: ${profile.heightCm} cm / ${profile.weightKg} kg`,
        `- Tingkat Kebugaran: ${profile.fitnessLevel}`,
        `- Target Utama: ${profile.primaryGoal}`,
        `- Riwayat Cedera/Kesehatan: ${
          injuryLabels.length > 0 ? injuryLabels.join(', ') : 'Tidak ada'
        }`,
        profile.medicalNotes ? `- Catatan Medis Tambahan: ${profile.medicalNotes}` : ''
      ]
        .filter(Boolean)
        .join('\n')
    : '- Profil kesehatan belum diisi lengkap (anggap pemula, jaga keamanan sendi).';

  const checkInBlock = checkIn
    ? [
        `- Makan Terakhir: ${MEAL_TIMING_LABELS[checkIn.lastMealTiming]} (${
          MEAL_TYPE_LABELS[checkIn.lastMealType]
        })`,
        `- Tidur: ${checkIn.sleepAdequate ? 'Cukup' : 'Kurang tidur'}${
          checkIn.sleepHours ? ` (${checkIn.sleepHours} jam)` : ''
        }`,
        `- Bagian Masih Pegal (DOMS): ${
          checkIn.soreAreas.length > 0 ? checkIn.soreAreas.join(', ') : 'Tidak ada'
        }`,
        `- Keluhan/Cedera Hari Ini: ${checkIn.activeInjuryNote || 'Tidak ada'}`,
        `- Akses Alat Olahraga: ${
          EQUIPMENT_LABELS[checkIn.equipmentAccess ?? 'no_equipment']
        }`,
        checkIn.smartBand &&
        (checkIn.smartBand.spo2 ||
          checkIn.smartBand.restingHr ||
          checkIn.smartBand.sleepScore ||
          checkIn.smartBand.steps)
          ? `- Data Smart Band: ${[
              checkIn.smartBand.spo2 ? `SpO2 ${checkIn.smartBand.spo2}%` : '',
              checkIn.smartBand.restingHr ? `Resting HR ${checkIn.smartBand.restingHr} bpm` : '',
              checkIn.smartBand.sleepScore ? `Sleep Score ${checkIn.smartBand.sleepScore}` : '',
              checkIn.smartBand.steps ? `Langkah ${checkIn.smartBand.steps}` : ''
            ]
              .filter(Boolean)
              .join(', ')}`
          : '- Data Smart Band: Tidak ada data smart band',
        `- Preferensi / Target Sesi yang Diinginkan: ${
          checkIn.sessionPreference || 'Sesuaikan terbaik dengan kondisi tubuh saat ini'
        }`
      ]
        .filter(Boolean)
        .join('\n')
    : '- Belum mengisi check-in pra-latihan hari ini.';

  const historySummary = summarizeWorkoutHistory(state, now);

  return `Anda adalah pelatih kebugaran & ahli fisiologi olahraga profesional.
Berdasarkan data pengguna di bawah ini, buatkan 1 paket sesi olahraga yang aman, efektif, dan realistis.

[1. PROFIL KESEHATAN & KEBUGARAN]
${profileBlock}

[2. KONDISI SAAT INI (PRE-WORKOUT CHECK-IN)]
${checkInBlock}

[3. RINGKASAN HISTORI OLAHRAGA & KELUHAN SISTEM]
${historySummary}

[ATURAN PENTING]
1. Jika preferensi pengguna bertabrakan dengan kondisi tubuh (mis. ada cedera, masih pegal berat di otot tersebut, baru makan berat < 30 menit, atau kurang tidur / SpO2 rendah), WAJIB berikan alternatif yang lebih aman dan jelaskan alasannya di "safetyAlternativeNote".
2. Sertakan panduan nutrisi spesifik berdasarkan berat badan & waktu makan terakhir pengguna (harus makan apa, jeda berapa lama sebelum mulai, dan makan apa sesudah latihan).
3. Balas HANYA dengan 1 blok JSON valid (tanpa teks tambahan di luar JSON) mengikuti skema persis berikut:

{
  "title": "Nama Paket Latihan",
  "targetGoal": "Target sesi ini",
  "estimatedMinutes": 25,
  "preWorkoutNutritionNote": "Saran makan & jeda waktu sebelum mulai",
  "postWorkoutNutritionNote": "Saran makan/minum sesudah latihan",
  "safetyAlternativeNote": "Penjelasan alternatif aman jika ada cedera/kelelahan (atau kosongkan jika aman)",
  "coachNotes": "Catatan teknik, pemanasan, & pendinginan singkat",
  "exercises": [
    {
      "name": "Nama Gerakan",
      "muscleGroup": "chest | back | shoulders | arms | core | legs | cardio",
      "sets": 3,
      "repsOrDuration": "10-12 rep atau 45 detik",
      "restSeconds": 60,
      "transitionRestSeconds": 90,
      "notes": "Tips teknik singkat"
    }
  ]
}`;
}

export interface ParseWorkoutAiResult {
  ok: boolean;
  pkg?: Omit<WorkoutPackage, 'id' | 'createdAt'>;
  error?: string;
}

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch && fenceMatch[1]) {
    return fenceMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

export function parseWorkoutAiJson(rawInput: string): ParseWorkoutAiResult {
  if (!rawInput.trim()) {
    return { ok: false, error: 'Tempelkan JSON hasil AI terlebih dahulu.' };
  }

  let parsed: Record<string, unknown>;
  try {
    const cleaned = stripCodeFences(rawInput);
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      error: 'Format JSON tidak valid. Pastikan Anda menyalin seluruh blok JSON dari AI.'
    };
  }

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.exercises)) {
    return {
      ok: false,
      error: 'JSON tidak memiliki daftar "exercises" yang valid.'
    };
  }

  const exercises: ExerciseStep[] = [];
  for (const rawEx of parsed.exercises) {
    if (!rawEx || typeof rawEx !== 'object') continue;
    const item = rawEx as Record<string, unknown>;
    const name = typeof item.name === 'string' ? item.name.trim() : '';
    if (!name) continue;

    const rawMuscle = typeof item.muscleGroup === 'string' ? item.muscleGroup.trim() : 'core';
    const muscleGroup: MuscleGroupId = VALID_MUSCLE_GROUPS.has(rawMuscle as MuscleGroupId)
      ? (rawMuscle as MuscleGroupId)
      : 'core';

    const sets = typeof item.sets === 'number' && item.sets > 0 ? Math.round(item.sets) : 3;
    const restSeconds =
      typeof item.restSeconds === 'number' && item.restSeconds >= 0
        ? Math.round(item.restSeconds)
        : 60;
    const transitionRestSeconds =
      typeof item.transitionRestSeconds === 'number' && item.transitionRestSeconds >= 0
        ? Math.round(item.transitionRestSeconds)
        : 90;

    exercises.push({
      id: generateId('ex'),
      name,
      muscleGroup,
      sets,
      repsOrDuration:
        typeof item.repsOrDuration === 'string' && item.repsOrDuration.trim()
          ? item.repsOrDuration.trim()
          : '10-12 rep',
      restSeconds,
      transitionRestSeconds,
      notes: typeof item.notes === 'string' ? item.notes.trim() || undefined : undefined
    });
  }

  if (exercises.length === 0) {
    return {
      ok: false,
      error: 'Daftar gerakan di dalam JSON kosong atau tidak terbaca.'
    };
  }

  const title =
    typeof parsed.title === 'string' && parsed.title.trim()
      ? parsed.title.trim()
      : 'Paket Latihan AI';

  return {
    ok: true,
    pkg: {
      title,
      source: 'ai_json',
      targetGoal:
        typeof parsed.targetGoal === 'string' && parsed.targetGoal.trim()
          ? parsed.targetGoal.trim()
          : 'Kebugaran Umum',
      estimatedMinutes:
        typeof parsed.estimatedMinutes === 'number' && parsed.estimatedMinutes > 0
          ? Math.round(parsed.estimatedMinutes)
          : 25,
      exercises,
      preWorkoutNutritionNote:
        typeof parsed.preWorkoutNutritionNote === 'string'
          ? parsed.preWorkoutNutritionNote.trim() || undefined
          : undefined,
      postWorkoutNutritionNote:
        typeof parsed.postWorkoutNutritionNote === 'string'
          ? parsed.postWorkoutNutritionNote.trim() || undefined
          : undefined,
      safetyAlternativeNote:
        typeof parsed.safetyAlternativeNote === 'string'
          ? parsed.safetyAlternativeNote.trim() || undefined
          : undefined,
      coachNotes:
        typeof parsed.coachNotes === 'string'
          ? parsed.coachNotes.trim() || undefined
          : undefined
    }
  };
}
