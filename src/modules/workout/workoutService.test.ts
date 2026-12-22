import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  calculateNutritionAndRecoveryGuide,
  getDeterministicWorkoutPackages
} from './workoutCatalog';
import { generateWorkoutAiPrompt, parseWorkoutAiJson } from './workoutPrompt';
import {
  addWorkoutComplaint,
  addWorkoutPackage,
  addWorkoutTodo,
  calculateWorkoutStats,
  createEmptyWorkoutState,
  ensureMonthlyPhotoTodo,
  logWorkoutSession,
  postponeMonthlyPhotoTodo,
  saveHealthProfile,
  saveMonthlyProgressPhoto,
  savePreWorkoutCheckIn,
  sendWorkoutTodoToPlanner,
  summarizeWorkoutHistory
} from './workoutService';

const fixedNow = new Date('2026-12-18T10:00:00.000Z');

describe('workoutService & deterministic catalog', () => {
  it('menyimpan profil kesehatan dan menyesuaikan paket deterministik saat ada cedera lutut', () => {
    let state = createEmptyWorkoutState();
    const res = saveHealthProfile(
      state,
      {
        age: 28,
        gender: 'male',
        heightCm: 172,
        weightKg: 70,
        fitnessLevel: 'beginner',
        primaryGoal: 'hypertrophy',
        injuries: ['lutut'],
        medicalNotes: 'Pernah keseleo lutut kiri'
      },
      fixedNow
    );
    expect(res.ok).toBe(true);
    state = res.state;

    const packages = getDeterministicWorkoutPackages(state.profile);
    expect(packages).toHaveLength(2);
    const lowerPkg = packages.find((p) => p.id === 'builtin_lower_cardio');
    expect(lowerPkg?.title).toContain('Ramah Lutut');
    expect(lowerPkg?.exercises[0].name).toBe('Glute Bridge');
  });

  it('menghitung panduan jeda makan & nutrisi deterministik berdasarkan berat badan dan check-in', () => {
    let state = createEmptyWorkoutState();
    state = saveHealthProfile(
      state,
      {
        age: 30,
        gender: 'female',
        heightCm: 162,
        weightKg: 60,
        fitnessLevel: 'intermediate',
        primaryGoal: 'hypertrophy',
        injuries: [],
        medicalNotes: ''
      },
      fixedNow
    ).state;

    state = savePreWorkoutCheckIn(
      state,
      {
        lastMealTiming: 'lt_30m',
        lastMealType: 'heavy',
        sleepAdequate: false,
        sleepHours: 5,
        soreAreas: ['Kaki'],
        activeInjuryNote: '',
        smartBand: { spo2: 98, restingHr: 68 },
        sessionPreference: 'Latihan kaki berat'
      },
      fixedNow
    );

    const guide = calculateNutritionAndRecoveryGuide(state.profile, state.latestCheckIn);
    expect(guide.canStartNow).toBe(false);
    expect(guide.dailyProteinGrams).toContain('96–120 gram/hari');
    expect(guide.dailyWaterLiters).toContain('2.1 liter/hari');
    expect(guide.sleepRecommendation).toContain('kurang optimal');
  });

  it('mencatat sesi dengan tanggal default/backfill, keluhan, dan meringkas histori ke prompt AI', () => {
    let state = createEmptyWorkoutState();
    state = saveHealthProfile(
      state,
      {
        age: 27,
        gender: 'male',
        heightCm: 175,
        weightKg: 72,
        fitnessLevel: 'intermediate',
        primaryGoal: 'stamina',
        injuries: ['bahu'],
        medicalNotes: ''
      },
      fixedNow
    ).state;

    state = logWorkoutSession(
      state,
      {
        date: '2026-12-16',
        title: 'Upper Body Ringan',
        muscleFocus: 'Dada & Core',
        startTime: '07:00',
        endTime: '07:25',
        activeDurationSeconds: 1200,
        restDurationSeconds: 300,
        completedSets: 6,
        totalSets: 6,
        progressNote: 'Lancar'
      },
      fixedNow
    ).state;

    state = addWorkoutComplaint(
      state,
      {
        date: '2026-12-17',
        bodyArea: 'Bahu kanan',
        painScale: 4,
        description: 'Agak nyut saat push-up'
      },
      fixedNow
    ).state;

    const summary = summarizeWorkoutHistory(state, fixedNow);
    expect(summary).toContain('Upper Body Ringan');
    expect(summary).toContain('Bahu kanan');

    state = savePreWorkoutCheckIn(
      state,
      {
        lastMealTiming: '1_2h',
        lastMealType: 'light',
        sleepAdequate: true,
        soreAreas: [],
        activeInjuryNote: 'Bahu kanan masih agak sensitif',
        smartBand: { spo2: 99, steps: 4500 },
        sessionPreference: 'Ingin melatih otot atas'
      },
      fixedNow
    );

    const prompt = generateWorkoutAiPrompt(state, state.latestCheckIn, fixedNow);
    expect(prompt).toContain('SpO2 99%');
    expect(prompt).toContain('Bahu kanan');
    expect(prompt).toContain('"exercises"');
  });

  it('mem-parse keluaran JSON dari AI (termasuk code fence markdown) menjadi paket latihan', () => {
    const rawAi = `\`\`\`json
    {
      "title": "Latihan Aman Bahu",
      "targetGoal": "Core & Kaki",
      "estimatedMinutes": 20,
      "preWorkoutNutritionNote": "Makan pisang 30 menit sebelum mulai",
      "postWorkoutNutritionNote": "25g protein setelah selesai",
      "safetyAlternativeNote": "Menghindari push-up karena bahu sensitif",
      "exercises": [
        {
          "name": "Glute Bridge",
          "muscleGroup": "legs",
          "sets": 3,
          "repsOrDuration": "12 rep",
          "restSeconds": 60,
          "transitionRestSeconds": 90
        }
      ]
    }
    \`\`\``;

    const parsed = parseWorkoutAiJson(rawAi);
    expect(parsed.ok).toBe(true);
    expect(parsed.pkg?.title).toBe('Latihan Aman Bahu');
    expect(parsed.pkg?.exercises).toHaveLength(1);

    const state = createEmptyWorkoutState();
    const saved = addWorkoutPackage(state, parsed.pkg!, fixedNow);
    expect(saved.ok).toBe(true);
    expect(saved.state.packages).toHaveLength(1);
  });

  it('mengirim todo olahraga ke modul Jadwal & Todo umum secara terisolasi', () => {
    const storage = new MemoryStorageAdapter();
    let state = createEmptyWorkoutState();
    const added = addWorkoutTodo(
      state,
      { title: 'Latihan Kaki 25 Menit', categoryId: 'wcat_strength' },
      fixedNow
    );
    expect(added.ok).toBe(true);
    state = added.state;

    const bridged = sendWorkoutTodoToPlanner(
      state,
      added.todo!.id,
      { mode: 'todo' },
      storage,
      fixedNow
    );
    expect(bridged.ok).toBe(true);
    expect(bridged.workoutState.todos[0].linkedToPlanner).toBe('todo');
  });

  it('menghitung statistik rekap olahraga, membatasi 1 foto per bulan, dan menunda/menyelesaikan todo foto bulanan', () => {
    let state = createEmptyWorkoutState();
    state = logWorkoutSession(
      state,
      {
        date: '2026-12-18',
        title: 'Upper Body',
        muscleFocus: 'Dada & Core',
        completedExercises: ['Incline Push-Up (3/3 set)', 'Dead Bug (3/3 set)'],
        startTime: '07:00',
        endTime: '07:20',
        activeDurationSeconds: 900,
        restDurationSeconds: 300,
        completedSets: 6,
        totalSets: 6
      },
      fixedNow
    ).state;

    const stats = calculateWorkoutStats(state, fixedNow);
    expect(stats.totalSessions).toBe(1);
    expect(stats.totalActiveMinutes).toBe(15);
    expect(stats.totalCompletedSets).toBe(6);
    expect(stats.topFocus).toBe('Dada & Core');

    // Auto-create todo foto bulanan di awal bulan / saat belum ada foto
    state = ensureMonthlyPhotoTodo(state, fixedNow);
    expect(state.todos).toHaveLength(1);
    expect(state.todos[0].monthlyPhotoKey).toBe('2026-12');
    expect(state.todos[0].dueDate).toBe('2026-12-18');

    // Tunda ke hari berikutnya
    state = postponeMonthlyPhotoTodo(state, state.todos[0].id, fixedNow);
    expect(state.todos[0].dueDate).toBe('2026-12-19');

    // Upload foto bulan 2026-12 (lalu upload lagi di bulan sama -> tetap 1 foto)
    const firstPhoto = saveMonthlyProgressPhoto(
      state,
      { date: '2026-12-18', imageDataUrl: 'data:image/jpeg;base64,AAA', note: 'Foto 1' },
      fixedNow
    );
    expect(firstPhoto.ok).toBe(true);
    expect(firstPhoto.replaced).toBe(false);
    expect(firstPhoto.state.todos[0].status).toBe('completed');

    const secondSameMonth = saveMonthlyProgressPhoto(
      firstPhoto.state,
      { date: '2026-12-20', imageDataUrl: 'data:image/jpeg;base64,BBB', note: 'Foto Revisi' },
      fixedNow
    );
    expect(secondSameMonth.ok).toBe(true);
    expect(secondSameMonth.replaced).toBe(true);
    expect(secondSameMonth.state.progressPhotos).toHaveLength(1);
    expect(secondSameMonth.state.progressPhotos[0].note).toBe('Foto Revisi');
  });
});
