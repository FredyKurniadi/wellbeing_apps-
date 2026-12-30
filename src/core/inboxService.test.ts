import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  countUnreadInbox,
  loadInboxState,
  markAllInboxRead,
  markInboxMessageRead,
  mergeRemoteReleases,
  saveInboxState
} from './inboxService';

describe('inboxService', () => {
  it('membuat pesan update awal dan mendeteksi kenaikan versi baru', () => {
    const storage = new MemoryStorageAdapter();
    let state = loadInboxState(storage, '1.6.22');
    expect(state.messages).toHaveLength(1);
    expect(countUnreadInbox(state)).toBe(1);

    state = markAllInboxRead(state);
    expect(countUnreadInbox(state)).toBe(0);
    saveInboxState(state, storage);

    const upgraded = loadInboxState(storage, '1.7.0');
    expect(upgraded.messages).toHaveLength(2);
    expect(countUnreadInbox(upgraded)).toBe(1);
  });

  it('menggabungkan feed rilis eksternal tanpa duplikasi dan menandai terbaca', () => {
    const storage = new MemoryStorageAdapter();
    let state = loadInboxState(storage, '1.7.0');

    const res = mergeRemoteReleases(state, {
      latestVersion: '1.7.1',
      releases: [
        {
          id: 'rel_1_7_1',
          version: '1.7.1',
          date: '2026-12-30',
          title: 'Konten Buku Baru',
          summary: 'Tambahan buku tanpa perlu download APK.',
          type: 'content_update'
        }
      ]
    });
    expect(res.addedCount).toBe(1);
    state = res.state;
    expect(countUnreadInbox(state)).toBe(2);

    // Duplikasi diabaikan
    const dup = mergeRemoteReleases(state, {
      releases: [{ id: 'rel_1_7_1', title: 'Konten Buku Baru' }]
    });
    expect(dup.addedCount).toBe(0);

    state = markInboxMessageRead(state, 'rel_1_7_1');
    expect(countUnreadInbox(state)).toBe(1);
  });

  it('membersihkan pesan inbox lama yang belum memiliki epoch rilis terbaru', () => {
    const storage = new MemoryStorageAdapter();
    storage.setItem('wellbeing_inbox_v1', {
      lastSeenVersion: '1.7.0',
      messages: [
        {
          id: 'rel_1_7_0',
          version: '1.7.0',
          date: '2026-12-29',
          title: 'Pesan Lama',
          summary: 'Detail lama',
          type: 'app_update',
          read: true
        }
      ]
    });

    const reset = loadInboxState(storage, '1.10.30');
    expect(reset.messages).toHaveLength(1);
    expect(reset.messages[0].id).toBe('local_v_1.10.30');
  });
});
