import type { SharedProfileCore } from '@shared/profile/profileService';
import {
  analyzeSmartBandReadiness,
  querySmartBandEntries
} from './smartBandService';
import type { SmartBandState } from './types';

export function generateSmartBandAiPrompt(params: {
  state: SmartBandState;
  profile: SharedProfileCore | null;
  workoutSummary: string;
  userQuestion: string;
  now?: Date;
}): string {
  const now = params.now ?? new Date();
  const recent = querySmartBandEntries(params.state, '1w', now);
  const readiness = analyzeSmartBandReadiness(params.state, now);

  const profileText = params.profile
    ? `- Usia: ${params.profile.age} th | Berat/Tinggi: ${params.profile.weightKg} kg / ${params.profile.heightCm} cm | Target: ${params.profile.primaryGoal}`
    : '- Data diri belum diisi lengkap.';

  const bandBlock =
    recent.length === 0
      ? '- Tidak ada data smart band yang tercatat.'
      : [
          `- Skor Kesiapan (Readiness): ${readiness.readinessScore ?? '-'}/100 (${readiness.statusLabel})`,
          `- Sleep Debt 7 hari: ${readiness.sleepDebtHours7d} jam | Rata-rata Resting HR: ${readiness.avgRestingHr7d ?? '-'} bpm`,
          ...recent.slice(0, 7).map(
            (e) =>
              `  • ${e.date}: Langkah ${e.steps ?? '-'}, Tidur ${e.sleepHours ?? '-'}j, RHR ${e.restingHr ?? '-'} bpm, SpO2 ${e.spo2 ?? '-'}%, Stres ${e.stressScore ?? '-'}`
          )
        ].join('\n');

  return `Anda adalah ahli pemulihan olahraga & kesehatan tidur.
Analisis data pengguna di bawah ini secara singkat, praktis, dan aman.

[1. DATA DIRI]
${profileText}

[2. DATA SMART BAND (7 HARI TERAKHIR)]
${bandBlock}

[3. RINGKASAN OLAHRAGA SISTEM]
${params.workoutSummary}

[4. PERTANYAAN / KELUHAN PENGGUNA]
${params.userQuestion.trim() || 'Evaluasi kualitas tidur, pemulihan, dan saran intensitas aktivitas saya hari ini.'}`;
}
