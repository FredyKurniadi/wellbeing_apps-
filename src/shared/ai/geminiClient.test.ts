import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import { loadSharedProfileState, saveSharedProfileState } from '@shared/profile/profileService';
import {
  buildGeminiRequestBody,
  callGeminiStateless,
  extractGeminiResponseText,
  GEMINI_SESSION_RULES,
  hasGeminiApiKey,
  pickAvailableGeminiModels
} from './geminiClient';

describe('geminiClient', () => {
  it('mendeteksi keberadaan API key dan tetap aman saat key kosong', async () => {
    const storage = new MemoryStorageAdapter();
    expect(hasGeminiApiKey(storage)).toBe(false);

    const res = await callGeminiStateless('Halo', storage);
    expect(res.ok).toBe(false);
    expect(res.error).toContain('API Key Gemini belum diisi');

    const profile = loadSharedProfileState(storage);
    profile.core = {
      age: 25,
      gender: 'male',
      heightCm: 170,
      weightKg: 65,
      fitnessLevel: 'beginner',
      primaryGoal: 'stamina',
      injuries: [],
      healthConditions: [],
      medicalNotes: '',
      geminiApiKey: 'AIzaTestKey123',
      updatedAt: '2026-12-29T00:00:00.000Z'
    };
    saveSharedProfileState(profile, storage);
    expect(hasGeminiApiKey(storage)).toBe(true);
  });

  it('membentuk payload terisolasi non-personalisasi dan mengekstrak teks respons', () => {
    const body = buildGeminiRequestBody([
      { role: 'user', text: 'Prompt A' },
      { role: 'model', text: 'Jawaban A' },
      { role: 'user', text: 'Perbaikan dari Session B' }
    ]);

    expect(Array.isArray(body.contents)).toBe(true);
    expect((body.contents as unknown[]).length).toBe(3);
    expect(GEMINI_SESSION_RULES.length).toBeGreaterThanOrEqual(5);

    const extracted = extractGeminiResponseText({
      candidates: [{ content: { parts: [{ text: 'Hasil ' }, { text: 'Gemini' }] } }]
    });
    expect(extracted).toBe('Hasil Gemini');
  });

  it('memilih model teks terbaik yang mendukung generateContent dari daftar /v1beta/models', () => {
    const picked = pickAvailableGeminiModels({
      models: [
        { name: 'models/embedding-001', supportedGenerationMethods: ['embedContent'] },
        { name: 'models/gemini-2.0-flash', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-3.5-flash-lite', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-2.5-pro', supportedGenerationMethods: ['generateContent'] }
      ]
    });
    expect(picked[0]).toBe('gemini-3.5-flash-lite');
    expect(picked).not.toContain('embedding-001');
  });
});
