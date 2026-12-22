import type {
  HealthProfile,
  InjuryTag,
  MuscleGroupId,
  PreWorkoutCheckIn,
  WorkoutPackage
} from './types';

export interface InjuryOption {
  id: InjuryTag;
  label: string;
}

export const INJURY_OPTIONS: InjuryOption[] = [
  { id: 'lutut', label: 'Nyeri / Cedera Lutut' },
  { id: 'punggung_bawah', label: 'Punggung Bawah / HNP' },
  { id: 'bahu', label: 'Nyeri Bahu' },
  { id: 'pergelangan', label: 'Pergelangan Tangan / Kaki' },
  { id: 'hipertensi', label: 'Tekanan Darah Tinggi' },
  { id: 'asma', label: 'Asma / Napas Mudah Sesak' }
];

export interface MuscleExerciseRef {
  name: string;
  equipment: 'Tanpa Alat' | 'Dumbbell / Karet' | 'Gym / Bar';
  hypertrophyCue: string;
  cautionFor?: InjuryTag[];
  saferAlternative?: string;
}

export interface MuscleGuideItem {
  id: MuscleGroupId;
  name: string;
  focusSummary: string;
  hypertrophyRepRange: string;
  staminaRepRange: string;
  recoveryHours: number;
  exercises: MuscleExerciseRef[];
}

export const MUSCLE_GUIDES: MuscleGuideItem[] = [
  {
    id: 'chest',
    name: 'Dada (Chest)',
    focusSummary: 'Melatih otot dada atas, tengah, dan bahu depan.',
    hypertrophyRepRange: '3–4 set × 8–12 rep, rest 60–90 dtk',
    staminaRepRange: '2–3 set × 15–20 rep, rest 30–45 dtk',
    recoveryHours: 48,
    exercises: [
      {
        name: 'Incline Push-Up (Tangan di Meja/Kursi)',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Turunkan dada perlahan 2 detik, dorong penuh.',
        cautionFor: ['pergelangan'],
        saferAlternative: 'Push-Up dengan kepalan tangan / pegangan paralel'
      },
      {
        name: 'Standard Push-Up',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Siku membentuk sudut ~45° dari badan, core kencang.',
        cautionFor: ['bahu', 'pergelangan'],
        saferAlternative: 'Wall Push-Up atau Floor Dumbbell Press ringan'
      },
      {
        name: 'Dumbbell Floor Press',
        equipment: 'Dumbbell / Karet',
        hypertrophyCue: 'Siku menyentuh lantai lembut sebelum dorong ke atas.',
        cautionFor: ['bahu'],
        saferAlternative: 'Neutral-Grip Floor Press (telapak saling berhadapan)'
      }
    ]
  },
  {
    id: 'back',
    name: 'Punggung (Back)',
    focusSummary: 'Membentuk postur tegap, sayap (lats), dan punggung tengah.',
    hypertrophyRepRange: '3–4 set × 8–12 rep, rest 60–90 dtk',
    staminaRepRange: '3 set × 12–15 rep, rest 45 dtk',
    recoveryHours: 48,
    exercises: [
      {
        name: 'Superman Hold / Prone Y-T-W',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Tahan kontraksi punggung atas 2 detik tiap repetisi.',
        cautionFor: ['punggung_bawah'],
        saferAlternative: 'Wall Angels (berdiri menempel dinding)'
      },
      {
        name: 'One-Arm Dumbbell Row (Bertumpu Kursi)',
        equipment: 'Dumbbell / Karet',
        hypertrophyCue: 'Tarik siku ke arah pinggul, jaga punggung netral.',
        cautionFor: ['punggung_bawah'],
        saferAlternative: 'Chest-Supported Row di bangku miring'
      },
      {
        name: 'Resistance Band Pull-Apart',
        equipment: 'Dumbbell / Karet',
        hypertrophyCue: 'Tarik karet selebar dada, rapatkan tulang belikat.',
        cautionFor: [],
        saferAlternative: undefined
      }
    ]
  },
  {
    id: 'shoulders',
    name: 'Bahu (Shoulders)',
    focusSummary: 'Membentuk bahu samping & depan agar tampak proporsional.',
    hypertrophyRepRange: '3–4 set × 10–15 rep, rest 60 dtk',
    staminaRepRange: '3 set × 15–20 rep, rest 30–45 dtk',
    recoveryHours: 48,
    exercises: [
      {
        name: 'Dumbbell Lateral Raise',
        equipment: 'Dumbbell / Karet',
        hypertrophyCue: 'Angkat setinggi bahu dengan siku sedikit menekuk.',
        cautionFor: ['bahu'],
        saferAlternative: 'Scapular Plane Raise ringan (sudut 30° ke depan)'
      },
      {
        name: 'Pike Push-Up',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Bentuk huruf V terbalik, turunkan kepala ke depan tangan.',
        cautionFor: ['bahu', 'hipertensi', 'pergelangan'],
        saferAlternative: 'Seated Overhead Dumbbell Press ringan'
      }
    ]
  },
  {
    id: 'arms',
    name: 'Lengan (Biceps & Triceps)',
    focusSummary: 'Fokus pembesaran lengan atas depan dan belakang.',
    hypertrophyRepRange: '3 set × 10–15 rep, rest 45–60 dtk',
    staminaRepRange: '3 set × 15–20 rep, rest 30 dtk',
    recoveryHours: 36,
    exercises: [
      {
        name: 'Dumbbell Bicep Curl',
        equipment: 'Dumbbell / Karet',
        hypertrophyCue: 'Jaga siku tetap diam di sisi tubuh, jangan mengayun.'
      },
      {
        name: 'Chair Tricep Dip',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Turun secukupnya hingga siku 90°, jangan terlalu dalam.',
        cautionFor: ['bahu', 'pergelangan'],
        saferAlternative: 'Overhead Tricep Extension atau Close-Grip Push-Up'
      }
    ]
  },
  {
    id: 'core',
    name: 'Perut & Core',
    focusSummary: 'Menstabilkan tulang belakang dan menguatkan otot perut.',
    hypertrophyRepRange: '3 set × 12–15 rep atau 30–45 dtk, rest 45 dtk',
    staminaRepRange: '3 set × 45–60 dtk, rest 30 dtk',
    recoveryHours: 24,
    exercises: [
      {
        name: 'Dead Bug',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Tempelkan punggung bawah ke lantai sepanjang gerakan (ramah HNP).'
      },
      {
        name: 'Forearm Plank',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Kencangkan perut & bokong, jangan biarkan pinggang turun.',
        cautionFor: ['bahu', 'hipertensi'],
        saferAlternative: 'Bird-Dog perlahan'
      }
    ]
  },
  {
    id: 'legs',
    name: 'Kaki & Glutes',
    focusSummary: 'Otot terbesar tubuh; penting untuk metabolisme dan kekuatan.',
    hypertrophyRepRange: '3–4 set × 10–15 rep, rest 60–90 dtk',
    staminaRepRange: '3 set × 15–20 rep, rest 45 dtk',
    recoveryHours: 48,
    exercises: [
      {
        name: 'Bodyweight Squat',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Dorong pinggul ke belakang, lutut searah ujung jari kaki.',
        cautionFor: ['lutut', 'punggung_bawah'],
        saferAlternative: 'Glute Bridge atau Box Squat dangkal'
      },
      {
        name: 'Glute Bridge',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Angkat pinggul sambil kencangkan bokong 2 detik di puncak.'
      },
      {
        name: 'Reverse Lunge',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Langkah ke belakang agar beban lutut depan lebih terkontrol.',
        cautionFor: ['lutut'],
        saferAlternative: 'Wall Sit ringan atau Calf Raise'
      }
    ]
  },
  {
    id: 'cardio',
    name: 'Kardio & Stamina',
    focusSummary: 'Meningkatkan kapasitas jantung-paru dan pembakaran kalori.',
    hypertrophyRepRange: '15–25 menit intensitas ringan-sedang setelah beban',
    staminaRepRange: '20–35 menit zona nyaman-sedang (bisa bicara kalimat pendek)',
    recoveryHours: 24,
    exercises: [
      {
        name: 'Jalan Cepat / Brisk Walk',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Ramah sendi dan aman untuk hampir semua kondisi.'
      },
      {
        name: 'Jumping Jack / Low-Impact March',
        equipment: 'Tanpa Alat',
        hypertrophyCue: 'Jaga ritme napas teratur.',
        cautionFor: ['lutut', 'asma', 'hipertensi'],
        saferAlternative: 'Marching di tempat tanpa lompatan'
      }
    ]
  }
];

export function getDeterministicWorkoutPackages(
  profile: HealthProfile | null
): WorkoutPackage[] {
  const injuries = new Set(profile?.injuries ?? []);
  const isBeginner = !profile || profile.fitnessLevel === 'beginner';
  const goal = profile?.primaryGoal ?? 'hypertrophy';
  const defaultReps = goal === 'stamina' ? '15 rep' : isBeginner ? '8-10 rep' : '10-12 rep';
  const defaultRest = goal === 'stamina' ? 45 : 75;
  const sets = isBeginner ? 2 : 3;

  const hasKneeIssue = injuries.has('lutut');
  const hasBackIssue = injuries.has('punggung_bawah');
  const hasShoulderOrWrist = injuries.has('bahu') || injuries.has('pergelangan');

  const upperBodyPackage: WorkoutPackage = {
    id: 'builtin_upper_safe',
    title: hasShoulderOrWrist
      ? 'Upper Body Ramah Sendi (Deterministik)'
      : 'Upper Body Dasar (Deterministik)',
    source: 'builtin',
    targetGoal: goal === 'hypertrophy' ? 'Pembesaran Otot Atas' : 'Kekuatan Tubuh Atas',
    estimatedMinutes: isBeginner ? 20 : 30,
    preWorkoutNutritionNote: 'Makan besar 2 jam sebelum mulai, atau pisang/roti 30–45 menit sebelum latihan.',
    postWorkoutNutritionNote: 'Konsumsi 20–30g protein + air mineral dalam 1–2 jam setelah selesai.',
    coachNotes: hasShoulderOrWrist
      ? 'Gerakan disesuaikan agar beban pada bahu & pergelangan tetap aman.'
      : 'Fokus pada kontrol gerakan turun 2 detik dan dorong/tarik penuh.',
    createdAt: '2026-12-18T00:00:00.000Z',
    exercises: [
      {
        id: 'ex_u1',
        name: hasShoulderOrWrist ? 'Wall Push-Up (Tangan Netral)' : 'Incline Push-Up',
        muscleGroup: 'chest',
        sets,
        repsOrDuration: defaultReps,
        restSeconds: defaultRest,
        transitionRestSeconds: 90,
        notes: 'Jaga bahu turun menjauh dari telinga.'
      },
      {
        id: 'ex_u2',
        name: hasBackIssue ? 'Wall Angels (Postur Punggung)' : 'Superman Hold',
        muscleGroup: 'back',
        sets,
        repsOrDuration: hasBackIssue ? '12 rep' : '25 detik',
        restSeconds: 60,
        transitionRestSeconds: 90,
        notes: 'Rapatkan tulang belikat perlahan.'
      },
      {
        id: 'ex_u3',
        name: 'Dead Bug (Core Stabil)',
        muscleGroup: 'core',
        sets,
        repsOrDuration: '10 rep/sisi',
        restSeconds: 45,
        transitionRestSeconds: 60,
        notes: 'Punggung bawah menempel lantai.'
      }
    ]
  };

  const lowerAndCardioPackage: WorkoutPackage = {
    id: 'builtin_lower_cardio',
    title: hasKneeIssue
      ? 'Kaki & Kardio Ramah Lutut (Deterministik)'
      : 'Kaki, Glutes & Stamina (Deterministik)',
    source: 'builtin',
    targetGoal: goal === 'fat_loss' ? 'Pembakaran Kalori & Kaki' : 'Kekuatan Kaki & Stamina',
    estimatedMinutes: isBeginner ? 18 : 25,
    preWorkoutNutritionNote: 'Pastikan terhidrasi 250–350 ml air 20 menit sebelum sesi.',
    postWorkoutNutritionNote: 'Isi ulang cairan + karbohidrat kompleks & protein.',
    coachNotes: hasKneeIssue
      ? 'Menghindari squat dalam & lompatan agar sendi lutut aman.'
      : 'Pertahankan postur tegap dan napas teratur.',
    createdAt: '2026-12-18T00:00:00.000Z',
    exercises: [
      {
        id: 'ex_l1',
        name: hasKneeIssue ? 'Glute Bridge' : 'Bodyweight Squat',
        muscleGroup: 'legs',
        sets,
        repsOrDuration: defaultReps,
        restSeconds: defaultRest,
        transitionRestSeconds: 90,
        notes: hasKneeIssue ? 'Tahan 2 detik di puncak.' : 'Lutut searah jari kaki.'
      },
      {
        id: 'ex_l2',
        name: 'Calf Raise (Berdiri)',
        muscleGroup: 'legs',
        sets,
        repsOrDuration: '15 rep',
        restSeconds: 45,
        transitionRestSeconds: 75,
        notes: 'Naik perlahan di ujung jari kaki.'
      },
      {
        id: 'ex_l3',
        name: hasKneeIssue || injuries.has('asma') ? 'Low-Impact March di Tempat' : 'Brisk March / Shadow Boxing',
        muscleGroup: 'cardio',
        sets: 2,
        repsOrDuration: '60 detik',
        restSeconds: 45,
        transitionRestSeconds: 60,
        notes: 'Jaga ritme napas tetap nyaman.'
      }
    ]
  };

  return [upperBodyPackage, lowerAndCardioPackage];
}

export interface NutritionAndRecoveryGuide {
  mealTimingAdvice: string;
  canStartNow: boolean;
  preWorkoutFood: string;
  postWorkoutFood: string;
  dailyProteinGrams: string;
  dailyWaterLiters: string;
  sleepRecommendation: string;
}

export function calculateNutritionAndRecoveryGuide(
  profile: HealthProfile | null,
  checkIn: PreWorkoutCheckIn | null
): NutritionAndRecoveryGuide {
  const weight = profile?.weightKg && profile.weightKg > 0 ? profile.weightKg : 65;
  const goal = profile?.primaryGoal ?? 'hypertrophy';

  const proteinMin = Math.round(weight * (goal === 'hypertrophy' || goal === 'fat_loss' ? 1.6 : 1.2));
  const proteinMax = Math.round(weight * (goal === 'hypertrophy' || goal === 'fat_loss' ? 2.0 : 1.5));
  const waterLiters = ((weight * 35) / 1000).toFixed(1);

  let mealTimingAdvice = 'Jeda ideal: 1.5–2.5 jam setelah makan besar, atau 30–60 menit setelah camilan ringan.';
  let canStartNow = true;

  if (checkIn) {
    if (checkIn.lastMealTiming === 'lt_30m' && checkIn.lastMealType === 'heavy') {
      mealTimingAdvice =
        'Baru makan berat (< 30 menit). Tunda latihan intensitas tinggi minimal 60–90 menit lagi atau lakukan peregangan ringan saja.';
      canStartNow = false;
    } else if (checkIn.lastMealTiming === 'lt_30m' && checkIn.lastMealType === 'light') {
      mealTimingAdvice =
        'Baru makan camilan ringan (< 30 menit). Tunggu 15–30 menit lagi sebelum latihan berat agar perut nyaman.';
    } else if (checkIn.lastMealTiming === '30_60m' && checkIn.lastMealType === 'heavy') {
      mealTimingAdvice =
        'Makan berat 30–60 menit lalu: mulai dengan pemanasan bertahap atau tunggu 30 menit lagi sebelum set berat.';
    } else if (checkIn.lastMealTiming === 'fasted') {
      mealTimingAdvice =
        'Kondisi perut kosong: minum 250–300 ml air dulu; bila terasa pusing/lemas, konsumsi 1 pisang atau kurma 15–20 menit sebelum mulai.';
    } else {
      mealTimingAdvice = 'Jeda makan saat ini aman dan siap untuk memulai sesi latihan.';
    }
  }

  const sleepRecommendation =
    checkIn && !checkIn.sleepAdequate
      ? 'Tidur Anda tercatat kurang optimal. Kurangi volume/beban 20–30% hari ini dan targetkan tidur 7.5–9 jam malam ini untuk pemulihan.'
      : 'Targetkan tidur 7–9 jam per malam agar sintesis otot dan pemulihan saraf optimal.';

  return {
    mealTimingAdvice,
    canStartNow,
    preWorkoutFood:
      'Karbohidrat mudah cerna + sedikit protein (mis. 1–2 pisang, oatmeal, atau roti gandum + telur) 30–90 menit sebelum latihan.',
    postWorkoutFood:
      '20–35g protein berkualitas (dada ayam, telur, ikan, tempe/tahu, atau susu) + karbohidrat kompleks dalam 1–2 jam setelah selesai.',
    dailyProteinGrams: `${proteinMin}–${proteinMax} gram/hari (untuk berat ${weight} kg)`,
    dailyWaterLiters: `${waterLiters} liter/hari (+ 400–600 ml ekstra selama latihan)`,
    sleepRecommendation
  };
}
