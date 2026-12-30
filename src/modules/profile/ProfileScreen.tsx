import { useEffect, useState } from 'react';
import {
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  FolderOpen,
  Info,
  KeyRound,
  RefreshCw,
  Trash2,
  UserCheck
} from 'lucide-react';
import { getTodayIsoDate } from '@shared/date/dateUtils';
import {
  addDailyCheckRecord,
  addMonthlyEvalRecord,
  calculateAgeFromBirthDate,
  loadSharedProfileState,
  saveSharedProfileState,
  updateSchedulePreference,
  updateSharedProfileCore,
  type NutritionConditionTag,
  type SharedFitnessLevel,
  type SharedGender,
  type SharedGoal,
  type SharedProfileState
} from '@shared/profile/profileService';
import { BottomSheet } from '@shared/ui/BottomSheet';
import {
  loadPlannerState,
  savePlannerState,
  syncMandatoryProfileSchedules
} from '@modules/planner/plannerService';
import type { ProgressPhotoEntry } from '@modules/workout/types';
import { INJURY_OPTIONS } from '@modules/workout/workoutCatalog';
import {
  deleteMonthlyProgressPhoto,
  getMonthKey,
  loadWorkoutState,
  saveMonthlyProgressPhoto,
  saveWorkoutState
} from '@modules/workout/workoutService';

function nowHHmm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

async function compressProfilePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format tidak didukung.'));
      img.onload = () => {
        const maxW = 640;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type ProfileSubTab = 'core' | 'logs' | 'schedules';

const NUTRITION_CONDITIONS: Array<{ id: NutritionConditionTag; label: string }> = [
  { id: 'maag_gerd', label: 'Maag / GERD' },
  { id: 'hipertensi', label: 'Hipertensi (Darah Tinggi)' },
  { id: 'gula_darah', label: 'Gula Darah / Diabetes' },
  { id: 'kolesterol', label: 'Kolesterol Tinggi' },
  { id: 'alergi', label: 'Alergi Makanan' }
];

export function ProfileScreen() {
  const [state, setState] = useState<SharedProfileState>(() =>
    loadSharedProfileState()
  );
  const [activeTab, setActiveTab] = useState<ProfileSubTab>(() => {
    if (typeof window !== 'undefined') {
      const target = window.sessionStorage.getItem('wellbeing_profile_target_tab');
      if (target === 'logs' || target === 'schedules' || target === 'core') {
        window.sessionStorage.removeItem('wellbeing_profile_target_tab');
        return target;
      }
    }
    return 'core';
  });
  const [toast, setToast] = useState<string | null>(null);
  const [workoutState, setWorkoutState] = useState(() => loadWorkoutState());

  useEffect(() => {
    saveSharedProfileState(state);
  }, [state]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Core profile form
  const [fullName, setFullName] = useState(state.core?.fullName ?? '');
  const [birthDate, setBirthDate] = useState(
    state.core?.birthDate ?? '2000-01-01'
  );
  const computedAge = calculateAgeFromBirthDate(birthDate);
  const [gender, setGender] = useState<SharedGender>(state.core?.gender ?? 'male');
  const [heightCm, setHeightCm] = useState(state.core?.heightCm ?? 170);
  const [weightKg, setWeightKg] = useState(state.core?.weightKg ?? 65);
  const [geminiApiKey, setGeminiApiKey] = useState(state.core?.geminiApiKey ?? '');
  const [personalDriveFolderUrl, setPersonalDriveFolderUrl] = useState(
    state.core?.personalDriveFolderUrl ?? ''
  );
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKeyInfoOpen, setApiKeyInfoOpen] = useState(false);
  const [fitnessLevel, setFitnessLevel] = useState<SharedFitnessLevel>(
    state.core?.fitnessLevel ?? 'beginner'
  );
  const [primaryGoal, setPrimaryGoal] = useState<SharedGoal>(
    state.core?.primaryGoal ?? 'hypertrophy'
  );
  const [injuries, setInjuries] = useState<string[]>(state.core?.injuries ?? []);
  const [healthConditions, setHealthConditions] = useState<NutritionConditionTag[]>(
    state.core?.healthConditions ?? []
  );
  const [medicalNotes, setMedicalNotes] = useState(state.core?.medicalNotes ?? '');
  const [coreUpdateDate, setCoreUpdateDate] = useState(() => getTodayIsoDate());

  // Daily check form (default dari pengisian sebelumnya)
  const latestDaily = state.dailyLogs[0];
  const [dailyDate, setDailyDate] = useState(() => getTodayIsoDate());
  const [dailyTime, setDailyTime] = useState(() => nowHHmm());
  const [dailyWeight, setDailyWeight] = useState(
    latestDaily?.weightKg !== undefined
      ? String(latestDaily.weightKg)
      : state.core?.weightKg !== undefined
        ? String(state.core.weightKg)
        : ''
  );
  const [dailySleep, setDailySleep] = useState(
    latestDaily?.sleepHours !== undefined ? String(latestDaily.sleepHours) : ''
  );
  const [dailyEnergy, setDailyEnergy] = useState(latestDaily?.energyLevel ?? 4);
  const [dailyNote, setDailyNote] = useState('');

  // Monthly check form (default dari pengisian sebelumnya)
  const latestMonthly = state.monthlyLogs[0];
  const [monthlyDate, setMonthlyDate] = useState(() => getTodayIsoDate());
  const [monthlyTime, setMonthlyTime] = useState(() => nowHHmm());
  const [monthlyWeight, setMonthlyWeight] = useState(
    latestMonthly?.weightKg !== undefined
      ? String(latestMonthly.weightKg)
      : latestDaily?.weightKg !== undefined
        ? String(latestDaily.weightKg)
        : state.core?.weightKg !== undefined
          ? String(state.core.weightKg)
          : ''
  );
  const [monthlyWaist, setMonthlyWaist] = useState(
    latestMonthly?.waistCm !== undefined ? String(latestMonthly.waistCm) : ''
  );
  const [monthlyNote, setMonthlyNote] = useState('');
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState<string | null>(null);
  const [pendingPhotoNote, setPendingPhotoNote] = useState('');
  const [inspectPhoto, setInspectPhoto] = useState<ProgressPhotoEntry | null>(null);

  const markMandatoryScheduleDone = (
    type: 'daily_checkin' | 'monthly_checkin',
    summaryNote: string
  ) => {
    let planner = loadPlannerState();
    let changed = false;
    const nowIso = new Date().toISOString();
    planner = {
      ...planner,
      schedules: planner.schedules.map((sch) => {
        if (sch.status === 'scheduled' && sch.mandatoryType === type) {
          changed = true;
          return {
            ...sch,
            status: 'completed' as const,
            note: summaryNote,
            updatedAt: nowIso
          };
        }
        return sch;
      })
    };
    if (changed) savePlannerState(planner);
    return changed;
  };

  const handleSaveCore = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateSharedProfileCore(state, {
      fullName: fullName.trim() || undefined,
      birthDate,
      age: computedAge,
      gender,
      heightCm: Number(heightCm),
      weightKg: Number(weightKg),
      fitnessLevel,
      primaryGoal,
      injuries,
      healthConditions,
      medicalNotes,
      geminiApiKey: geminiApiKey.trim() || undefined,
      personalDriveFolderUrl: personalDriveFolderUrl.trim() || undefined
    });
    if (!res.ok) {
      setToast(res.error ?? 'Periksa data diri.');
      return;
    }
    setState(res.state);
    setToast(`Data diri bersama diperbarui (${coreUpdateDate}).`);
  };

  const handleAddDaily = (e: React.FormEvent) => {
    e.preventDefault();
    const next = addDailyCheckRecord(state, {
      date: dailyDate,
      time: dailyTime,
      weightKg: dailyWeight ? Number(dailyWeight) : undefined,
      sleepHours: dailySleep ? Number(dailySleep) : undefined,
      energyLevel: dailyEnergy,
      notes: dailyNote
    });
    setState(next);
    if (dailyWeight) setWeightKg(Number(dailyWeight));
    setDailyNote('');
    setDailyTime(nowHHmm());
    const summary = [
      `Tgl ${dailyDate}`,
      dailyWeight ? `${dailyWeight} kg` : '',
      dailySleep ? `Tidur ${dailySleep}j` : '',
      `Energi ${dailyEnergy}/5`,
      dailyNote ? `(${dailyNote})` : ''
    ]
      .filter(Boolean)
      .join(' · ');
    const completedSch = markMandatoryScheduleDone('daily_checkin', summary);
    setToast(
      completedSch
        ? 'Data harian disimpan & jadwal wajib harian otomatis selesai!'
        : 'Data harian disimpan.'
    );
  };

  const handleAddMonthly = (e: React.FormEvent) => {
    e.preventDefault();
    const next = addMonthlyEvalRecord(state, {
      date: monthlyDate,
      time: monthlyTime,
      weightKg: monthlyWeight ? Number(monthlyWeight) : undefined,
      waistCm: monthlyWaist ? Number(monthlyWaist) : undefined,
      evaluationNote: monthlyNote
    });
    setState(next);
    setMonthlyNote('');
    setMonthlyTime(nowHHmm());
    const summary = [
      `Bulan ${getMonthKey(monthlyDate)}`,
      monthlyWeight ? `${monthlyWeight} kg` : '',
      monthlyWaist ? `Lingkar ${monthlyWaist} cm` : '',
      monthlyNote ? `(${monthlyNote})` : ''
    ]
      .filter(Boolean)
      .join(' · ');
    const completedSch = markMandatoryScheduleDone('monthly_checkin', summary);
    setToast(
      completedSch
        ? 'Evaluasi bulanan disimpan & jadwal wajib bulanan otomatis selesai!'
        : 'Evaluasi bulanan disimpan.'
    );
  };

  const handleMonthlyPhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressProfilePhoto(file);
      setPendingPhotoUrl(compressed);
      setPendingPhotoNote(monthlyNote || '');
    } catch {
      setToast('Gagal memproses gambar.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitMonthlyPhoto = () => {
    if (!pendingPhotoUrl) return;
    const res = saveMonthlyProgressPhoto(workoutState, {
      date: monthlyDate,
      imageDataUrl: pendingPhotoUrl,
      note: pendingPhotoNote || 'Foto evaluasi bulanan'
    });
    if (!res.ok) return;
    saveWorkoutState(res.state);
    setWorkoutState(res.state);
    setPendingPhotoUrl(null);
    setPendingPhotoNote('');
    const mKey = getMonthKey(monthlyDate);
    setToast(
      res.replaced
        ? `Foto progres bulan ${mKey} diperbarui (maks 1/bulan).`
        : `Foto progres bulan ${mKey} tersimpan!`
    );
  };

  const handleSyncToPlanner = () => {
    const planner = loadPlannerState();
    const synced = syncMandatoryProfileSchedules(planner, state.schedulePreferences);
    savePlannerState(synced);
    setToast('Jadwal wajib pengisian data disinkronkan ke modul Jadwal & Todo!');
  };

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
            { id: 'core', label: 'Data Diri' },
            { id: 'logs', label: 'Harian & Bulanan' },
            { id: 'schedules', label: 'Jadwal Wajib' }
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] rounded-xl text-[11px] font-semibold transition-colors ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DATA DIRI TERPUSAT */}
      {activeTab === 'core' && (
        <form
          onSubmit={handleSaveCore}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <UserCheck className="h-4 w-4 text-sky-600" />
            <span>Data Diri & Kondisi Kesehatan (Terpusat)</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Data ini dipakai bersama oleh modul <strong>Olahraga</strong>,{' '}
            <strong>Makanan & Minuman</strong>, <strong>Keuangan</strong> (nama penulis
            diskusi), dan <strong>Jadwal</strong>.
          </p>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Nama / Nama Panggilan (untuk Penulis Opsi &amp; Diskusi)
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Mis. Andi / Ibu / Budi"
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Tanggal Lahir ({computedAge} th)
              </label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Jenis Kelamin
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as SharedGender)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="male">Laki-laki</option>
                <option value="female">Perempuan</option>
                <option value="other">Lainnya</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Tinggi (cm)
              </label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Berat Badan (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Tingkat Aktivitas
              </label>
              <select
                value={fitnessLevel}
                onChange={(e) => setFitnessLevel(e.target.value as SharedFitnessLevel)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="beginner">Pemula</option>
                <option value="intermediate">Menengah</option>
                <option value="advanced">Lanjut</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Target Utama
              </label>
              <select
                value={primaryGoal}
                onChange={(e) => setPrimaryGoal(e.target.value as SharedGoal)}
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="hypertrophy">Membesarkan Otot</option>
                <option value="fat_loss">Turun Lemak</option>
                <option value="stamina">Stamina / Kardio</option>
                <option value="recovery">Pemulihan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Kondisi Kesehatan & Gizi
            </label>
            <div className="flex flex-wrap gap-1.5">
              {NUTRITION_CONDITIONS.map((c) => {
                const active = healthConditions.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      setHealthConditions((prev) =>
                        active ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                      active
                        ? 'bg-amber-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Riwayat Cedera / Fisik
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INJURY_OPTIONS.map((opt) => {
                const active = injuries.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setInjuries((prev) =>
                        active ? prev.filter((i) => i !== opt.id) : [...prev, opt.id]
                      )
                    }
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                      active
                        ? 'bg-rose-600 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Catatan Medis / Alergi Tambahan
            </label>
            <input
              type="text"
              value={medicalNotes}
              onChange={(e) => setMedicalNotes(e.target.value)}
              placeholder="Mis. Alergi udang, hindari kopi malam"
              className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              Tanggal Pengisian
            </label>
            <input
              type="date"
              value={coreUpdateDate}
              onChange={(e) => setCoreUpdateDate(e.target.value)}
              className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Link Folder Google Drive Pribadi (Opsional) */}
          <div className="space-y-1.5 rounded-xl border border-sky-200 bg-sky-50/50 p-3 dark:border-sky-900/50 dark:bg-sky-950/20">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-sky-950 dark:text-sky-200">
                <FolderOpen className="h-3.5 w-3.5 text-sky-600" />
                <span>Link Folder Google Drive Pribadi (Opsional)</span>
              </label>
              {personalDriveFolderUrl.trim() && /^https?:\/\//i.test(personalDriveFolderUrl.trim()) && (
                <a
                  href={personalDriveFolderUrl.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white"
                >
                  <span>Buka Drive</span>
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              )}
            </div>
            <input
              type="url"
              value={personalDriveFolderUrl}
              onChange={(e) => setPersonalDriveFolderUrl(e.target.value)}
              placeholder="https://drive.google.com/drive/folders/..."
              className="min-h-[38px] w-full rounded-xl border border-sky-200 bg-white px-3 text-xs dark:border-sky-800/60 dark:bg-slate-900 dark:text-white"
            />
            <p className="text-[10px] leading-relaxed text-sky-900/80 dark:text-sky-300/80">
              1 link untuk 1 pengguna sebagai tempat simpan backup JSON saat pindah perangkat. Tersimpan 100% lokal (tidak dikirim ke server) dan hanya dapat diakses oleh akun Google Anda sendiri.
            </p>
          </div>

          {/* API Key Gemini Pribadi (Opsional) */}
          <div className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/50 p-3 dark:border-violet-900/50 dark:bg-violet-950/20">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-violet-950 dark:text-violet-200">
                <KeyRound className="h-3.5 w-3.5 text-violet-600" />
                <span>API Key Gemini Pribadi (Opsional)</span>
              </label>
              <button
                type="button"
                onClick={() => setApiKeyInfoOpen((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800 dark:bg-violet-900/60 dark:text-violet-200"
              >
                <Info className="h-3 w-3" />
                <span>Cara Dapat Key</span>
              </button>
            </div>

            {apiKeyInfoOpen && (
              <div className="space-y-1.5 rounded-lg bg-white p-2.5 text-[11px] leading-relaxed text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <p className="font-bold text-slate-900 dark:text-white">
                  Cara Lengkap Mendapatkan API Key Gemini Gratis:
                </p>
                <ol className="list-decimal space-y-1 pl-4">
                  <li>
                    Buka <strong>aistudio.google.com</strong> di browser lalu login dengan akun
                    Google Anda.
                  </li>
                  <li>
                    Ketuk menu <strong>Get API key</strong> &rarr; <strong>Create API key</strong>{' '}
                    (gratis tanpa kartu kredit).
                  </li>
                  <li>
                    Jika muncul <em>&ldquo;Choose an imported project&rdquo;</em>: cukup klik{' '}
                    <strong>Create project</strong> langsung di AI Studio tersebut (tidak perlu
                    buka Google Cloud Console), beri nama bebas (mis. <code>wellbeing-ai</code>),
                    lalu pilih project itu.
                  </li>
                  <li>
                    Klik <strong>Create key</strong>, salin kuncinya (diawali <code>AIza...</code>),
                    lalu tempel di kolom di bawah.
                  </li>
                </ol>
                <p className="pt-1 text-[10px] text-slate-500">
                  Tanpa API key, seluruh aplikasi tetap berjalan normal memakai tombol{' '}
                  <em>Salin Prompt &amp; Paste Manual</em>. Setiap panggilan API berjalan terisolasi
                  (tidak tercampur konteks pribadi/riwayat chat akun Google Anda).
                </p>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={geminiApiKey}
                onChange={(e) => setGeminiApiKey(e.target.value)}
                placeholder="AIza... (kosongkan jika pakai salin-tempel manual)"
                className="min-h-[38px] flex-1 rounded-xl border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                aria-label={showApiKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
              >
                {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              Pemilihan model (<code>gemini-3.5-flash-lite</code>) diatur otomatis oleh sistem.
            </p>
          </div>

          <button
            type="submit"
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 text-xs font-bold text-white active:bg-sky-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Simpan Data Diri Terpusat</span>
          </button>
        </form>
      )}

      {/* TAB 2: DATA HARIAN & DATA BULANAN */}
      {activeTab === 'logs' && (
        <div className="space-y-3">
          {/* Form Harian */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <ClipboardList className="h-4 w-4 text-emerald-600" />
              <span>Data Harian (Berat, Tidur, Energi)</span>
            </h3>
            <form onSubmit={handleAddDaily} className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  value={dailyDate}
                  onChange={(e) => setDailyDate(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="time"
                  value={dailyTime}
                  onChange={(e) => setDailyTime(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  value={dailyWeight}
                  onChange={(e) => setDailyWeight(e.target.value)}
                  placeholder="Berat (kg)"
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="number"
                  step="0.5"
                  value={dailySleep}
                  onChange={(e) => setDailySleep(e.target.value)}
                  placeholder="Tidur (jam)"
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="flex gap-1.5">
                <select
                  value={dailyEnergy}
                  onChange={(e) => setDailyEnergy(Number(e.target.value))}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      Energi {n}/5
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={dailyNote}
                  onChange={(e) => setDailyNote(e.target.value)}
                  placeholder="Kondisi hari ini (opsional)"
                  className="min-h-[36px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white"
                >
                  Simpan
                </button>
              </div>
            </form>

            {state.dailyLogs.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 text-[11px] dark:divide-slate-800 dark:border-slate-800">
                {state.dailyLogs.slice(0, 7).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => {
                      setDailyDate(d.date);
                      setDailyTime(d.time ?? nowHHmm());
                      setDailyWeight(d.weightKg !== undefined ? String(d.weightKg) : '');
                      setDailySleep(d.sleepHours !== undefined ? String(d.sleepHours) : '');
                      setDailyEnergy(d.energyLevel);
                      setDailyNote(d.notes);
                      setToast(`Muat data harian ${d.date} untuk diedit.`);
                    }}
                    className="flex w-full items-center justify-between px-2.5 py-1.5 text-left active:bg-slate-50 dark:active:bg-slate-800"
                  >
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {d.date} {d.time ? `(${d.time})` : ''}
                    </span>
                    <span className="truncate px-2 text-slate-700 dark:text-slate-200">
                      {d.weightKg ? `${d.weightKg}kg · ` : ''}
                      {d.sleepHours ? `${d.sleepHours}j tidur · ` : ''}
                      Energi {d.energyLevel}/5 {d.notes ? `· ${d.notes}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Form Bulanan */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">
              Data Bulanan (Evaluasi Fisik & Target)
            </h3>
            <form onSubmit={handleAddMonthly} className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="date"
                  value={monthlyDate}
                  onChange={(e) => setMonthlyDate(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="time"
                  value={monthlyTime}
                  onChange={(e) => setMonthlyTime(e.target.value)}
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  value={monthlyWeight}
                  onChange={(e) => setMonthlyWeight(e.target.value)}
                  placeholder="Berat (kg)"
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="number"
                  step="0.5"
                  value={monthlyWaist}
                  onChange={(e) => setMonthlyWaist(e.target.value)}
                  placeholder="Lingkar (cm)"
                  className="min-h-[36px] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={monthlyNote}
                  onChange={(e) => setMonthlyNote(e.target.value)}
                  placeholder="Catatan evaluasi bulan ini..."
                  className="min-h-[36px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white"
                >
                  Simpan
                </button>
              </div>
            </form>

            {/* Upload Foto Progres Bulanan di Data Diri (Maks 1/Bulan) dengan Preview & Submit */}
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/70">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-900 dark:text-white">
                    Foto Progres Tubuh ({getMonthKey(monthlyDate)})
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Opsional, maks 1 foto/bulan. Pilih foto lalu tekan Simpan Foto.
                  </p>
                </div>
                <label className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-bold text-white">
                  <Camera className="h-3.5 w-3.5" />
                  <span>
                    {workoutState.progressPhotos.some((p) => p.monthKey === getMonthKey(monthlyDate))
                      ? 'Pilih Baru'
                      : 'Pilih Foto'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleMonthlyPhotoSelect}
                    className="hidden"
                  />
                </label>
              </div>

              {pendingPhotoUrl && (
                <div className="space-y-2 rounded-xl border border-indigo-200 bg-white p-2 dark:border-indigo-800 dark:bg-slate-900">
                  <img
                    src={pendingPhotoUrl}
                    alt="Preview foto progres"
                    className="h-44 w-full rounded-lg object-cover"
                  />
                  <input
                    type="text"
                    value={pendingPhotoNote}
                    onChange={(e) => setPendingPhotoNote(e.target.value)}
                    placeholder="Catatan foto progres (opsional)..."
                    className="min-h-[34px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPendingPhotoUrl(null);
                        setPendingPhotoNote('');
                      }}
                      className="min-h-[36px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitMonthlyPhoto}
                      className="min-h-[36px] flex-1 rounded-lg bg-emerald-600 text-xs font-bold text-white"
                    >
                      Simpan Foto Progres
                    </button>
                  </div>
                </div>
              )}
            </div>

            {workoutState.progressPhotos.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Riwayat Foto Progres Tubuh ({workoutState.progressPhotos.length} bulan — ketuk untuk lihat)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {workoutState.progressPhotos.map((ph) => (
                    <div
                      key={ph.id}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => setInspectPhoto(ph)}
                        className="block w-full text-left"
                      >
                        <img
                          src={ph.imageDataUrl}
                          alt={`Progres ${ph.monthKey}`}
                          className="h-28 w-full object-cover"
                        />
                      </button>
                      <div className="flex items-center justify-between p-1.5 text-[10px]">
                        <button
                          type="button"
                          onClick={() => setInspectPhoto(ph)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <p className="font-bold">{ph.monthKey}</p>
                          {ph.note && (
                            <p className="truncate text-slate-500 dark:text-slate-400">{ph.note}</p>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const nextW = deleteMonthlyProgressPhoto(workoutState, ph.id);
                            saveWorkoutState(nextW);
                            setWorkoutState(nextW);
                            setToast('Foto dihapus.');
                          }}
                          className="p-0.5 text-rose-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {state.monthlyLogs.length > 0 && (
              <div className="space-y-1">
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                  Riwayat Evaluasi Bulanan (ketuk untuk lihat/edit)
                </p>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 text-[11px] dark:divide-slate-800 dark:border-slate-800">
                  {state.monthlyLogs.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMonthlyDate(m.date);
                        setMonthlyTime(m.time ?? nowHHmm());
                        setMonthlyWeight(m.weightKg !== undefined ? String(m.weightKg) : '');
                        setMonthlyWaist(m.waistCm !== undefined ? String(m.waistCm) : '');
                        setMonthlyNote(m.evaluationNote);
                        setToast(`Muat evaluasi ${m.monthKey} untuk dilihat/diedit.`);
                      }}
                      className="flex w-full items-center justify-between px-2.5 py-1.5 text-left active:bg-slate-50 dark:active:bg-slate-800"
                    >
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">
                        {m.monthKey}
                      </span>
                      <span className="truncate px-2 text-slate-700 dark:text-slate-200">
                        {m.weightKg ? `${m.weightKg}kg ` : ''}
                        {m.waistCm ? `· Lingkar ${m.waistCm}cm ` : ''}
                        {m.evaluationNote}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: PREFERENSI JADWAL WAJIB ISI DATA */}
      {activeTab === 'schedules' && (
        <div className="space-y-3">
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
              <CalendarClock className="h-4 w-4 text-indigo-600" />
              <span>Preferensi Jadwal Wajib Isi Data Aplikasi</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              Jadwal ini otomatis masuk ke modul <strong>Jadwal & Todo</strong>. Jika terlewat:
              jadwal <strong>Harian</strong> otomatis bergeser ke <strong>jam berikutnya</strong>,
              sedangkan jadwal <strong>Bulanan</strong> bergeser ke <strong>hari berikutnya</strong>.
            </p>

            <div className="space-y-2.5">
              {state.schedulePreferences.map((pref) => (
                <div
                  key={pref.id}
                  className="space-y-2 rounded-xl border border-slate-200 p-2.5 dark:border-slate-700"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {pref.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={pref.enabled}
                      onChange={(e) =>
                        setState((prev) =>
                          updateSchedulePreference(prev, pref.id, {
                            enabled: e.target.checked
                          })
                        )
                      }
                      className="h-4 w-4 accent-indigo-600"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <div>
                      <label className="block text-[10px] text-slate-500">Jam</label>
                      <input
                        type="time"
                        value={pref.preferredTime}
                        onChange={(e) =>
                          setState((prev) =>
                            updateSchedulePreference(prev, pref.id, {
                              preferredTime: e.target.value
                            })
                          )
                        }
                        className="min-h-[34px] w-full rounded-lg border border-slate-200 px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-500">Durasi (mnt)</label>
                      <input
                        type="number"
                        value={pref.durationMinutes}
                        onChange={(e) =>
                          setState((prev) =>
                            updateSchedulePreference(prev, pref.id, {
                              durationMinutes: Math.max(5, Number(e.target.value))
                            })
                          )
                        }
                        className="min-h-[34px] w-full rounded-lg border border-slate-200 px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                    </div>
                    {pref.frequency === 'monthly' ? (
                      <div>
                        <label className="block text-[10px] text-slate-500">Tgl (1–28)</label>
                        <input
                          type="number"
                          min={1}
                          max={28}
                          value={pref.dayOfMonth ?? 1}
                          onChange={(e) =>
                            setState((prev) =>
                              updateSchedulePreference(prev, pref.id, {
                                dayOfMonth: Math.min(28, Math.max(1, Number(e.target.value)))
                              })
                            )
                          }
                          className="min-h-[34px] w-full rounded-lg border border-slate-200 px-2 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    ) : (
                      <div className="flex items-end">
                        <span className="rounded-lg bg-slate-100 px-2 py-1.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          Setiap Hari
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSyncToPlanner}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-bold text-white active:bg-indigo-700"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Sinkronkan ke Jadwal & Todo Sekarang</span>
            </button>
          </section>
        </div>
      )}

      {/* SHEET DETAIL FOTO PROGRES TUBUH */}
      <BottomSheet
        open={Boolean(inspectPhoto)}
        onClose={() => setInspectPhoto(null)}
        title={`Foto Progres ${inspectPhoto?.monthKey ?? ''}`}
      >
        {inspectPhoto && (() => {
          const matchingEval = state.monthlyLogs.find(
            (m) => m.monthKey === inspectPhoto.monthKey
          );
          return (
            <div className="space-y-3 text-xs">
              <img
                src={inspectPhoto.imageDataUrl}
                alt={`Progres ${inspectPhoto.monthKey}`}
                className="max-h-[55dvh] w-full rounded-xl object-contain bg-slate-100 dark:bg-slate-800"
              />
              <div className="rounded-xl bg-slate-50 p-2.5 space-y-1 dark:bg-slate-800">
                <p className="font-bold text-slate-900 dark:text-white">
                  Tanggal Foto: {inspectPhoto.date}
                </p>
                {matchingEval && (
                  <p className="text-slate-600 dark:text-slate-300">
                    Data Bulan {matchingEval.monthKey}:{' '}
                    {matchingEval.weightKg ? `${matchingEval.weightKg} kg` : '-'}{' '}
                    {matchingEval.waistCm ? `· Lingkar ${matchingEval.waistCm} cm` : ''}
                  </p>
                )}
                {inspectPhoto.note && (
                  <p className="text-slate-700 dark:text-slate-200">{inspectPhoto.note}</p>
                )}
              </div>
            </div>
          );
        })()}
      </BottomSheet>
    </div>
  );
}
