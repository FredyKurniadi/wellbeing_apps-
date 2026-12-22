import { describe, expect, it } from 'vitest';
import {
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
});
