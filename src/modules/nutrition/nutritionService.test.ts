import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import type { SharedProfileCore } from '@shared/profile/profileService';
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
  addNutritionTodo,
  addWaterIntake,
  adjustWaterIntake,
  calculateNutritionPeriodSummary,
  createEmptyNutritionState,
  deleteWaterIntake,
  getLastMealWorkoutGap,
  getWaterIntakeForDate,
  logFoodFromCatalog,
  logMultipleFoodsFromCatalog,
  saveNutritionState,
  sendNutritionTodoToPlanner,
  toggleAiNutritionAdvice
} from './nutritionService';

const fixedNow = new Date('2026-12-19T12:00:00.000Z');
const sampleProfile: SharedProfileCore = {
  age: 28,
  gender: 'male',
  heightCm: 173,
  weightKg: 70,
  fitnessLevel: 'intermediate',
  primaryGoal: 'hypertrophy',
  injuries: [],
  healthConditions: ['hipertensi', 'maag_gerd'],
  medicalNotes: '',
  updatedAt: fixedNow.toISOString()
};

describe('nutritionService & deterministic analyzer', () => {
  it('menghitung target harian, bonus olahraga, dan batas aman natrium/kafein sesuai kondisi kesehatan', () => {
    const targetsRest = calculateDailyNutritionTargets(sampleProfile, 0);
    const targetsWorkout = calculateDailyNutritionTargets(sampleProfile, 30);

    expect(targetsWorkout.calories).toBeGreaterThan(targetsRest.calories);
    expect(targetsWorkout.exerciseBonusCalories).toBe(180);
    // Hipertensi menurunkan batas natrium dari 2000 ke 1500mg
    expect(targetsWorkout.maxSodiumMg).toBe(1500);
    // Maag menurunkan batas kafein
    expect(targetsWorkout.maxCaffeineMg).toBe(100);
  });

  it('menganalisis dampak & persentase makanan tidak sehat terhadap batas harian', () => {
    let state = createEmptyNutritionState();
    const kopiGula = INDONESIAN_FOOD_CATALOG.find((f) => f.id === 'food_kopi_gula')!;
    const mie = INDONESIAN_FOOD_CATALOG.find((f) => f.id === 'food_mie_instan')!;

    state = logFoodFromCatalog(
      state,
      { date: '2026-12-19', time: '09:00', slot: 'drink', item: kopiGula, portionMultiplier: 1 },
      fixedNow
    ).state;
    state = logFoodFromCatalog(
      state,
      { date: '2026-12-19', time: '13:00', slot: 'lunch', item: mie, portionMultiplier: 1 },
      fixedNow
    ).state;

    const targets = calculateDailyNutritionTargets(sampleProfile, 0);
    const risk = analyzeUnhealthyIntake(state.foodLogs, targets, sampleProfile);

    expect(risk.sugarGrams).toBe(30); // 26 + 4
    expect(risk.sugarPercent).toBe(100);
    expect(risk.sodiumPercent).toBeGreaterThan(85);
    expect(risk.limitPercent).toBe(200); // 2 porsi vs maks 1
    expect(risk.impacts.length).toBeGreaterThan(0);
  });

  it('menghitung skor kepatuhan saran deterministik & AI JSON + kirim todo ke Planner', () => {
    const storage = new MemoryStorageAdapter();
    let state = createEmptyNutritionState();
    const ayam = INDONESIAN_FOOD_CATALOG.find((f) => f.id === 'food_dada_ayam')!;
    const sayur = INDONESIAN_FOOD_CATALOG.find((f) => f.id === 'food_sayur_bening')!;

    state = logFoodFromCatalog(
      state,
      { date: '2026-12-19', time: '12:00', slot: 'lunch', item: ayam, portionMultiplier: 3 },
      fixedNow
    ).state;
    state = logFoodFromCatalog(
      state,
      { date: '2026-12-19', time: '12:00', slot: 'lunch', item: sayur, portionMultiplier: 4 },
      fixedNow
    ).state;
    state = addWaterIntake(state, 2500, '2026-12-19', fixedNow);

    const targets = calculateDailyNutritionTargets(sampleProfile, 20);
    const prompt = generateNutritionAiPrompt({
      date: '2026-12-19',
      profile: sampleProfile,
      targets,
      todayLogs: state.foodLogs,
      todayWorkoutMinutes: 20,
      waterMl: getWaterIntakeForDate(state, '2026-12-19'),
      extraComplaintOrQuestion: 'Perut agak begah'
    });
    expect(prompt).toContain('hipertensi, maag_gerd');

    const parsed = parseNutritionAiJson(
      '```json\n{"recommendations":[{"title":"Minum air hangat","reason":"Bantu pencernaan"}]}\n```'
    );
    expect(parsed.ok).toBe(true);
    state = addAiNutritionAdvices(state, parsed.items!, '2026-12-19');
    state = toggleAiNutritionAdvice(state, state.aiAdviceItems[0].id);

    const adherence = generateContextualRecommendationsAndAdherence(
      '2026-12-19',
      state.foodLogs,
      getWaterIntakeForDate(state, '2026-12-19'),
      targets,
      sampleProfile,
      20,
      state.aiAdviceItems
    );
    expect(adherence.percent).toBe(100);

    const todoRes = addNutritionTodo(state, { title: 'Beli dada ayam', categoryId: 'ncat_grocery' });
    expect(todoRes.ok).toBe(true);
    const bridged = sendNutritionTodoToPlanner(todoRes.state, todoRes.todo!.id, { mode: 'todo' }, storage, fixedNow);
    expect(bridged.ok).toBe(true);

    // Rekap harian/mingguan/bulanan & hapus catatan minum
    const summary = calculateNutritionPeriodSummary(state, fixedNow);
    expect(summary.daily.waterMl).toBe(2500);
    const afterDelWater = deleteWaterIntake(state, state.waterLogs[0].id);
    expect(getWaterIntakeForDate(afterDelWater, '2026-12-19')).toBe(0);
  });

  it('mencatat multi-makanan checklist, menghitung defisit/selisih, jeda olahraga, & auto-log saran AI', () => {
    const storage = new MemoryStorageAdapter();
    let state = createEmptyNutritionState();
    const sate = INDONESIAN_FOOD_CATALOG.find((f) => f.id === 'food_sate_ayam')!;
    const nasi = INDONESIAN_FOOD_CATALOG.find((f) => f.id === 'food_nasi_putih')!;

    const multi = logMultipleFoodsFromCatalog(
      state,
      {
        date: '2026-12-19',
        time: '12:30',
        slot: 'lunch',
        selections: [
          { item: sate, portionMultiplier: 1 },
          { item: nasi, portionMultiplier: 1 }
        ]
      },
      fixedNow
    );
    expect(multi.ok).toBe(true);
    expect(multi.count).toBe(2);
    state = multi.state;
    saveNutritionState(state, storage);

    // Jeda olahraga saat jam 13:00 (30 menit setelah makan berat >= 300 kcal)
    const now13 = new Date(2026, 11, 19, 13, 0, 0);
    const gap = getLastMealWorkoutGap('2026-12-19', storage, now13);
    expect(gap.hasMealToday).toBe(true);
    expect(gap.isHeavyMeal).toBe(true);
    expect(gap.minutesSinceMeal).toBe(30);
    expect(gap.recommendedCardioWaitMin).toBe(90);

    // Analisis defisit & rekomendasi
    const targets = calculateDailyNutritionTargets(sampleProfile, 0);
    const analysis = analyzeNutritionStatusAndDeficits(state.foodLogs, 500, targets, sampleProfile);
    expect(analysis.deficiencyImpacts.length).toBeGreaterThan(0);
    expect(analysis.eatMoreRecommendations.length).toBeGreaterThan(0);

    // Saat tekan "Sudah" pada saran AI, otomatis masuk ke foodLogs sehingga batas/dampak terupdate
    const beforeCount = state.foodLogs.length;
    state = addAiNutritionAdvices(
      state,
      [{ title: 'Pisang 1 buah', reason: 'Tambah serat', estimatedCalories: 95, estimatedSugarGrams: 14 }],
      '2026-12-19'
    );
    state = toggleAiNutritionAdvice(state, state.aiAdviceItems[0].id, now13);
    expect(state.foodLogs.length).toBe(beforeCount + 1);

    // Estimasi nutrisi makanan tidak dikenal via prompt & JSON AI
    const estPrompt = generateUnknownFoodEstimationPrompt({ foodName: 'Sate Padang' });
    expect(estPrompt).toContain('Sate Padang');
    const estParsed = parseUnknownFoodEstimationJson(
      '{"items":[{"name":"Sate Padang (10 tusuk)","calories":410,"proteinGrams":26,"carbsGrams":30,"fatGrams":20,"potassiumMg":350,"quality":"moderate"}]}'
    );
    expect(estParsed.ok).toBe(true);
    expect(estParsed.items?.[0].potassiumMg).toBe(350);

    // Pengurangan air minum langsung memotong histori waterLogs
    state = adjustWaterIntake(state, 300, '2026-12-19', now13);
    expect(getWaterIntakeForDate(state, '2026-12-19')).toBe(300);
    state = adjustWaterIntake(state, -100, '2026-12-19', now13);
    expect(getWaterIntakeForDate(state, '2026-12-19')).toBe(200);
    state = adjustWaterIntake(state, -200, '2026-12-19', now13);
    expect(getWaterIntakeForDate(state, '2026-12-19')).toBe(0);
    expect(state.waterLogs.filter((w) => w.date === '2026-12-19')).toHaveLength(0);
  });
});
