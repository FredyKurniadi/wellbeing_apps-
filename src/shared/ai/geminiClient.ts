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

export const GEMINI_WORKING_MODEL_KEY = 'gemini_working_model_v1';

const FALLBACK_MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash'
];

export function selectDeterministicGeminiModel(
  tier: GeminiTaskTier = 'standard',
  storage: StorageAdapter = defaultStorage
): string {
  const cached = storage.getItem<string>(GEMINI_WORKING_MODEL_KEY, '');
  if (cached && cached.trim()) return cached.trim();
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
    model: selectDeterministicGeminiModel(tier, storage)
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

/**
 * Memilih daftar model Gemini yang mendukung `generateContent` dari respons `/v1beta/models`,
 * diurutkan dari yang paling cocok (flash-lite / flash versi terbaru, menghindari model non-teks).
 */
export function pickAvailableGeminiModels(modelsPayload: Record<string, unknown>): string[] {
  const rawModels = Array.isArray(modelsPayload.models) ? modelsPayload.models : [];
  const validNames: string[] = [];

  for (const item of rawModels) {
    if (!item || typeof item !== 'object') continue;
    const m = item as Record<string, unknown>;
    const rawName = typeof m.name === 'string' ? m.name : '';
    const methods = Array.isArray(m.supportedGenerationMethods)
      ? m.supportedGenerationMethods
      : [];
    if (!methods.includes('generateContent')) continue;

    const shortName = rawName.replace(/^models\//, '').trim();
    if (!shortName) continue;
    const lower = shortName.toLowerCase();
    // Skip model khusus non-teks/embedding/tts/image/video
    if (
      !lower.includes('gemini') ||
      lower.includes('embedding') ||
      lower.includes('imagen') ||
      lower.includes('veo') ||
      lower.includes('tts') ||
      lower.includes('audio') ||
      lower.includes('robotics') ||
      lower.includes('computer-use')
    ) {
      continue;
    }
    validNames.push(shortName);
  }

  // Prioritaskan flash-lite / flash terbaru
  const score = (name: string): number => {
    const l = name.toLowerCase();
    let s = 0;
    if (l.includes('flash-lite')) s += 40;
    else if (l.includes('flash')) s += 30;
    else if (l.includes('pro')) s += 10;
    if (l.includes('3.5')) s += 35;
    else if (l.includes('3.0') || l.includes('3-')) s += 30;
    else if (l.includes('2.5')) s += 25;
    else if (l.includes('2.0')) s += 15;
    if (l.includes('exp') || l.includes('preview')) s -= 5;
    return s;
  };

  return Array.from(new Set(validNames)).sort((a, b) => score(b) - score(a));
}

async function fetchLiveAvailableGeminiModels(apiKey: string): Promise<string[]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    apiKey
  )}`;
  try {
    let data: Record<string, unknown>;
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.get({ url });
      if (res.status < 200 || res.status >= 300) return [];
      data =
        typeof res.data === 'string'
          ? (JSON.parse(res.data) as Record<string, unknown>)
          : ((res.data ?? {}) as Record<string, unknown>);
    } else {
      const res = await fetch(url);
      if (!res.ok) return [];
      data = (await res.json()) as Record<string, unknown>;
    }
    return pickAvailableGeminiModels(data);
  } catch {
    return [];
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
  if (first.ok) return first;

  // Jika gagal karena model tidak tersedia / deprecated / rate-limit (400/403/404/429),
  // cari otomatis model yang tersedia dari daftar resmi API lalu simpan model yang berhasil.
  const isModelOrQuotaError =
    first.status === 400 ||
    first.status === 403 ||
    first.status === 404 ||
    first.status === 429;

  if (isModelOrQuotaError) {
    const liveModels = await fetchLiveAvailableGeminiModels(apiKey);
    const tryQueue = Array.from(
      new Set([...liveModels, ...FALLBACK_MODEL_CANDIDATES])
    ).filter((m) => m !== model);

    for (const candidate of tryQueue.slice(0, 4)) {
      const retry = await postGeminiWithModel(turns, apiKey, candidate);
      if (retry.ok) {
        storage.setItem(GEMINI_WORKING_MODEL_KEY, candidate);
        return retry;
      }
    }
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
