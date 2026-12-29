import { describe, expect, it } from 'vitest';
import {
  clearAllAppData,
  exportAllAppData,
  importAllAppData,
  MemoryStorageAdapter
} from './storageAdapter';

describe('storageAdapter', () => {
  it('menyimpan, membaca, dan mengekspor/impor data dengan aman', () => {
    const storageA = new MemoryStorageAdapter();
    storageA.setItem('lesson_learnt', { items: [{ id: '1', text: 'Belajar modular' }] });

    const json = exportAllAppData(storageA);

    const storageB = new MemoryStorageAdapter();
    const restoredCount = importAllAppData(json, storageB);

    expect(restoredCount).toBe(1);
    expect(storageB.getItem('lesson_learnt', null)).toEqual({
      items: [{ id: '1', text: 'Belajar modular' }]
    });
  });

  it('melempar error jika JSON backup tidak valid', () => {
    const storage = new MemoryStorageAdapter();
    expect(() => importAllAppData('{"invalid": true}', storage)).toThrow();
  });

  it('menghapus seluruh data dengan clearAllAppData', () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem('a', 1);
    storage.setItem('b', 2);
    const removed = clearAllAppData(storage);
    expect(removed).toBe(2);
    expect(storage.listKeys()).toHaveLength(0);
  });

  it('memigrasikan backup versi 1 (workout_v1 tanpa shared_profile_v1) ke skema v2 saat import', () => {
    const legacyBackup = JSON.stringify({
      version: 1,
      data: {
        workout_v1: {
          profile: { age: 30, weightKg: 68, heightCm: 172, gender: 'male' },
          sessions: []
        }
      }
    });
    const storage = new MemoryStorageAdapter();
    const count = importAllAppData(legacyBackup, storage);
    expect(count).toBe(2);
    const shared = storage.getItem<{ core?: { weightKg?: number } }>('shared_profile_v1', {});
    expect(shared.core?.weightKg).toBe(68);
  });

  it('memigrasikan backup v2 ke v3, v4, dan v5 secara berantai', () => {
    const v2Backup = JSON.stringify({
      version: 2,
      data: {
        study_v1: { categories: [], sessions: [], todos: [], materials: [] },
        prompt_builder_v1: { components: [] },
        lesson_learnt_v1: { categories: [], items: [] }
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v2Backup, storage);
    const study = storage.getItem<{ tracks?: unknown[] }>('study_v1', {});
    expect(Array.isArray(study.tracks)).toBe(true);
    const pb = storage.getItem<{ templates?: unknown[]; history?: unknown[] }>('prompt_builder_v1', {});
    expect(Array.isArray(pb.templates)).toBe(true);
    expect(Array.isArray(pb.history)).toBe(true);
    const ll = storage.getItem<{ sources?: string[] }>('lesson_learnt_v1', {});
    expect(ll.sources).toEqual(['Kesadaran Sendiri', 'Kritik dari Orang Lain']);
  });

  it('memigrasikan backup v7 ke v8 (daily_routine_v1) dengan aman', () => {
    const v7Backup = JSON.stringify({
      version: 7,
      data: {
        daily_routine_v1: { morningTime: '06:00', eveningTime: '21:00' }
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v7Backup, storage);
    const routine = storage.getItem<{ completedByDate?: Record<string, string[]> }>(
      'daily_routine_v1',
      {}
    );
    expect(routine.completedByDate).toEqual({});
  });

  it('memigrasikan backup v8 ke v9 (shared_profile_v1 geminiModel default)', () => {
    const v8Backup = JSON.stringify({
      version: 8,
      data: {
        shared_profile_v1: {
          core: { age: 25, gender: 'male', heightCm: 170, weightKg: 65 }
        }
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v8Backup, storage);
    const profile = storage.getItem<{ core?: { geminiModel?: string } }>(
      'shared_profile_v1',
      {}
    );
    expect(profile.core?.geminiModel).toBe('gemini-3.5-flash-lite');
  });

  it('memigrasikan backup v9 ke v10 (notes_v1 & usage_tracker_v1) dengan aman', () => {
    const v9Backup = JSON.stringify({
      version: 9,
      data: {
        notes_v1: { items: [] },
        usage_tracker_v1: {}
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v9Backup, storage);
    const notes = storage.getItem<{ categories?: unknown[] }>('notes_v1', {});
    expect(Array.isArray(notes.categories)).toBe(true);
    const usage = storage.getItem<{ segments?: unknown[] }>('usage_tracker_v1', {});
    expect(Array.isArray(usage.segments)).toBe(true);
  });

  it('memigrasikan backup v10 ke v11 (books_v1) dengan aman', () => {
    const v10Backup = JSON.stringify({
      version: 10,
      data: {
        books_v1: {}
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v10Backup, storage);
    const books = storage.getItem<{ categories?: unknown[]; items?: unknown[] }>('books_v1', {});
    expect(Array.isArray(books.categories)).toBe(true);
    expect(Array.isArray(books.items)).toBe(true);
  });

  it('memigrasikan backup v11 ke v12 (tags pada books_v1) dengan aman', () => {
    const v11Backup = JSON.stringify({
      version: 11,
      data: {
        books_v1: {
          categories: [],
          items: [{ id: 'b1', title: 'Buku Uji' }]
        }
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v11Backup, storage);
    const books = storage.getItem<{ items?: Array<{ tags?: unknown[] }> }>('books_v1', {});
    expect(Array.isArray(books.items?.[0]?.tags)).toBe(true);
  });

  it('memigrasikan backup v12 ke v13 (churches pada bible_study_v1) dengan aman', () => {
    const v12Backup = JSON.stringify({
      version: 12,
      data: {
        bible_study_v1: { categories: [], entries: [] }
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v12Backup, storage);
    const bible = storage.getItem<{ churches?: unknown[] }>('bible_study_v1', {});
    expect(Array.isArray(bible.churches)).toBe(true);
  });

  it('memigrasikan backup v13 ke v14 (wellbeing_inbox_v1) dengan aman', () => {
    const v13Backup = JSON.stringify({
      version: 13,
      data: {
        wellbeing_inbox_v1: { lastSeenVersion: '1.6.22' }
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v13Backup, storage);
    const inbox = storage.getItem<{ messages?: unknown[] }>('wellbeing_inbox_v1', {});
    expect(Array.isArray(inbox.messages)).toBe(true);
  });

  it('memigrasikan backup v14 ke v15 (wellbeing_feedback_v1) dengan aman', () => {
    const v14Backup = JSON.stringify({
      version: 14,
      data: {
        wellbeing_feedback_v1: 'invalid'
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v14Backup, storage);
    const fb = storage.getItem<unknown[]>('wellbeing_feedback_v1', []);
    expect(Array.isArray(fb)).toBe(true);
  });

  it('memigrasikan backup v15 ke v16 (wellbeing_allowed_users_v1) dengan aman', () => {
    const v15Backup = JSON.stringify({
      version: 15,
      data: {
        wellbeing_allowed_users_v1: 'invalid'
      }
    });
    const storage = new MemoryStorageAdapter();
    importAllAppData(v15Backup, storage);
    const allowed = storage.getItem<unknown[]>('wellbeing_allowed_users_v1', []);
    expect(Array.isArray(allowed)).toBe(true);
  });
});
