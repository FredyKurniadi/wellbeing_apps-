import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
  loadSharedProfileState,
  saveSharedProfileState
} from '@shared/profile/profileService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export type GeminiTaskTier = 'standard' | 'lite';

export interface GeminiTurn {
  role: 'user' | 'model';
  text: string;
}

export interface GeminiCallResult {
  ok: boolean;
  text?: string;
  nextHistory?: GeminiTurn[];
  error?: string;
}

export const GEMINI_SESSION_RULES: Array<{
  module: string;
  mode: 'Session Baru Setiap Kali' | '2 Session Terisolasi (A & B)';
  rule: string;
}> = [
  {
    module: 'Baca Alkitab (Tafsir Pasal)',
    mode: 'Session Baru Setiap Kali',
    rule: 'Selalu mulai session baru per pasal agar konteks Lukas tidak mencemari Mazmur atau kitab lain.'
  },
  {
    module: 'Makanan & Minuman (Rekomendasi & Estimasi)',
    mode: 'Session Baru Setiap Kali',
    rule: 'Selalu mulai session baru karena seluruh data profil, olahraga, & sisa batas harian sudah diringkas deterministik ke dalam prompt.'
  },
  {
    module: 'Olahraga (Generator Paket Latihan)',
    mode: 'Session Baru Setiap Kali',
    rule: 'Selalu mulai session baru per sesi check-in agar kondisi cedera/kelelahan terbaru tidak tertukar dengan hari sebelumnya.'
  },
  {
    module: 'Belajar Mandiri (Mode 1, Tahap 1/2, Modul 25m)',
    mode: 'Session Baru Setiap Kali',
    rule: 'Selalu mulai session baru per topik/modul agar materi tidak saling tercampur.'
  },
  {
    module: 'Prompt Studio (Generator & Review AI)',
    mode: '2 Session Terisolasi (A & B)',
    rule: 'Session A menghasilkan jawaban awal. Review AI dijalankan di Session B yang terpisah agar objektif tanpa bias Session A, lalu hasil kritik & prompt perbaikan dari Session B dikirim kembali ke Session A untuk menyempurnakan jawaban.'
  }
];

export function selectDeterministicGeminiModel(tier: GeminiTaskTier = 'standard'): string {
  // Gunakan gemini-3.5-flash-lite sesuai ketentuan terbaru Google AI Studio untuk pengguna baru
  return tier === 'lite' ? 'gemini-3.5-flash-lite' : 'gemini-3.5-flash-lite';
}

export function getGeminiConfig(
  storage: StorageAdapter = defaultStorage,
  tier: GeminiTaskTier = 'standard'
): {
  apiKey: string;
  model: string;
} {
  const core = loadSharedProfileState(storage).core;
  return {
    apiKey: core?.geminiApiKey?.trim() ?? '',
    model: selectDeterministicGeminiModel(tier)
  };
}

export function saveGeminiApiKey(
  apiKey: string,
  storage: StorageAdapter = defaultStorage
): void {
  const state = loadSharedProfileState(storage);
  const cleanKey = apiKey.trim() || undefined;
  const baseCore = state.core ?? {
    age: 25,
    gender: 'male' as const,
    heightCm: 170,
    weightKg: 65,
    fitnessLevel: 'beginner' as const,
    primaryGoal: 'stamina' as const,
    injuries: [],
    healthConditions: [],
    medicalNotes: '',
    updatedAt: new Date().toISOString()
  };
  saveSharedProfileState(
    {
      ...state,
      core: {
        ...baseCore,
        geminiApiKey: cleanKey,
        updatedAt: new Date().toISOString()
      }
    },
    storage
  );
}

export function hasGeminiApiKey(storage: StorageAdapter = defaultStorage): boolean {
  return getGeminiConfig(storage).apiKey.length > 0;
}

export function buildGeminiRequestBody(turns: GeminiTurn[]): Record<string, unknown> {
  return {
    systemInstruction: {
      parts: [
        {
          text: 'Jalankan instruksi secara objektif, terstruktur, dan terisolasi hanya berdasarkan konteks di dalam percakapan ini tanpa mengasumsikan riwayat atau preferensi pribadi di luar prompt.'
        }
      ]
    },
    contents: turns.map((t) => ({
      role: t.role,
      parts: [{ text: t.text }]
    }))
  };
}

export function extractGeminiResponseText(data: Record<string, unknown>): string {
  const candidates = Array.isArray(data.candidates) ? data.candidates : [];
  const first = candidates[0] as Record<string, unknown> | undefined;
  const content = first?.content as Record<string, unknown> | undefined;
  const parts = Array.isArray(content?.parts) ? content.parts : [];
  return parts
    .map((p) => (p && typeof p === 'object' && typeof (p as { text?: unknown }).text === 'string' ? (p as { text: string }).text : ''))
    .join('')
    .trim();
}

async function postGeminiWithModel(
  turns: GeminiTurn[],
  apiKey: string,
  model: string
): Promise<GeminiCallResult & { status?: number }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = buildGeminiRequestBody(turns);

  try {
    let data: Record<string, unknown>;
    let status = 200;
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.post({
        url,
        headers: { 'Content-Type': 'application/json' },
        data: body
      });
      status = res.status;
      data =
        typeof res.data === 'string'
          ? (JSON.parse(res.data) as Record<string, unknown>)
          : ((res.data ?? {}) as Record<string, unknown>);
    } else {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      status = res.status;
      data = (await res.json()) as Record<string, unknown>;
    }

    if (status < 200 || status >= 300) {
      const errMsg =
        (data.error as { message?: string } | undefined)?.message ??
        `Gemini API merespons status ${status}.`;
      return { ok: false, status, error: errMsg };
    }

    const text = extractGeminiResponseText(data);
    if (!text) {
      return { ok: false, error: 'Gemini mengembalikan respons kosong.' };
    }
    return {
      ok: true,
      text,
      nextHistory: [...turns, { role: 'model', text }]
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghubungi Gemini API.'
    };
  }
}

async function postGeminiTurns(
  turns: GeminiTurn[],
  storage: StorageAdapter = defaultStorage,
  tier: GeminiTaskTier = 'standard'
): Promise<GeminiCallResult> {
  const { apiKey, model } = getGeminiConfig(storage, tier);
  if (!apiKey) {
    return {
      ok: false,
      error: 'API Key Gemini belum diisi. Klik tombol untuk mengaktifkan atau pakai mode Salin & Paste manual.'
    };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      error: 'Tidak ada koneksi internet untuk menghubungi Gemini API.'
    };
  }

  const first = await postGeminiWithModel(turns, apiKey, model);
  // Fallback deterministik jika kena rate limit (429) atau model deprecated (404/400)
  if (
    !first.ok &&
    (first.status === 429 || first.status === 404 || first.status === 400) &&
    model !== 'gemini-2.5-flash-lite'
  ) {
    const second = await postGeminiWithModel(turns, apiKey, 'gemini-2.5-flash-lite');
    if (second.ok) return second;
  }
  return first;
}

/**
 * Menjalankan 1 panggilan terisolasi (session baru setiap kali, 0 riwayat sebelumnya).
 */
export async function callGeminiStateless(
  prompt: string,
  storage: StorageAdapter = defaultStorage,
  tier: GeminiTaskTier = 'standard'
): Promise<GeminiCallResult> {
  return postGeminiTurns([{ role: 'user', text: prompt }], storage, tier);
}

/**
 * Melanjutkan session terisolasi lokal (dipakai untuk Session A pada Prompt Studio
 * saat menerima hasil review/perbaikan dari Session B).
 */
export async function runGeminiChatTurn(
  history: GeminiTurn[],
  nextUserPrompt: string,
  storage: StorageAdapter = defaultStorage,
  tier: GeminiTaskTier = 'standard'
): Promise<GeminiCallResult> {
  return postGeminiTurns([...history, { role: 'user', text: nextUserPrompt }], storage, tier);
}
