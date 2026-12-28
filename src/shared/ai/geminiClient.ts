import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { loadSharedProfileState } from '@shared/profile/profileService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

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

export function getGeminiConfig(storage: StorageAdapter = defaultStorage): {
  apiKey: string;
  model: string;
} {
  const core = loadSharedProfileState(storage).core;
  return {
    apiKey: core?.geminiApiKey?.trim() ?? '',
    model: core?.geminiModel?.trim() || 'gemini-2.5-flash'
  };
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

async function postGeminiTurns(
  turns: GeminiTurn[],
  storage: StorageAdapter = defaultStorage
): Promise<GeminiCallResult> {
  const { apiKey, model } = getGeminiConfig(storage);
  if (!apiKey) {
    return {
      ok: false,
      error: 'API Key Gemini belum diisi di Data Diri. Anda tetap bisa memakai mode Salin & Paste manual.'
    };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      error: 'Tidak ada koneksi internet untuk menghubungi Gemini API.'
    };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body = buildGeminiRequestBody(turns);

  try {
    let data: Record<string, unknown>;
    if (Capacitor.isNativePlatform()) {
      const res = await CapacitorHttp.post({
        url,
        headers: { 'Content-Type': 'application/json' },
        data: body
      });
      data =
        typeof res.data === 'string'
          ? (JSON.parse(res.data) as Record<string, unknown>)
          : ((res.data ?? {}) as Record<string, unknown>);
      if (res.status < 200 || res.status >= 300) {
        const errMsg =
          (data.error as { message?: string } | undefined)?.message ??
          `Gemini API merespons status ${res.status}.`;
        return { ok: false, error: errMsg };
      }
    } else {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      data = (await res.json()) as Record<string, unknown>;
      if (!res.ok) {
        const errMsg =
          (data.error as { message?: string } | undefined)?.message ??
          `Gemini API merespons status ${res.status}.`;
        return { ok: false, error: errMsg };
      }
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
 * Menjalankan 1 panggilan terisolasi (session baru setiap kali, 0 riwayat sebelumnya).
 */
export async function callGeminiStateless(
  prompt: string,
  storage: StorageAdapter = defaultStorage
): Promise<GeminiCallResult> {
  return postGeminiTurns([{ role: 'user', text: prompt }], storage);
}

/**
 * Melanjutkan session terisolasi lokal (dipakai untuk Session A pada Prompt Studio
 * saat menerima hasil review/perbaikan dari Session B).
 */
export async function runGeminiChatTurn(
  history: GeminiTurn[],
  nextUserPrompt: string,
  storage: StorageAdapter = defaultStorage
): Promise<GeminiCallResult> {
  return postGeminiTurns([...history, { role: 'user', text: nextUserPrompt }], storage);
}
