import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  decideDriveSyncAction,
  loadDriveSyncMeta,
  saveDriveSyncMeta
} from '@shared/storage/googleDriveSyncService';

describe('googleDriveSyncService', () => {
  it('memutuskan pull_remote untuk perangkat baru yang masih kosong saat file Drive tersedia', () => {
    expect(
      decideDriveSyncAction({
        hasRemoteFile: true,
        remoteModifiedTime: '2026-12-30T10:00:00Z',
        hasLocalData: false
      })
    ).toBe('pull_remote');
  });

  it('memutuskan pull_remote untuk perangkat baru yang memiliki key bawaan tetapi belum ada edit pengguna', () => {
    expect(
      decideDriveSyncAction({
        hasRemoteFile: true,
        remoteModifiedTime: '2026-12-30T10:00:00Z',
        hasLocalData: true
      })
    ).toBe('pull_remote');
  });

  it('memutuskan push_local jika belum ada file di Drive', () => {
    expect(
      decideDriveSyncAction({
        hasRemoteFile: false,
        hasLocalData: true
      })
    ).toBe('push_local');
  });

  it('mendeteksi conflict jika lokal dan Drive sama-sama berubah sejak sinkron terakhir', () => {
    expect(
      decideDriveSyncAction({
        hasRemoteFile: true,
        remoteModifiedTime: '2026-12-30T11:00:00Z',
        lastRemoteModifiedTime: '2026-12-30T10:00:00Z',
        lastSyncedAt: '2026-12-30T10:00:00Z',
        lastLocalChangeAt: '2026-12-30T10:30:00Z',
        hasLocalData: true
      })
    ).toBe('conflict');
  });

  it('menyimpan dan memuat metadata sinkronisasi Drive lokal', () => {
    const storage = new MemoryStorageAdapter();
    saveDriveSyncMeta(
      {
        autoSyncEnabled: true,
        fileId: 'drv_123',
        lastSyncedAt: '2026-12-30T10:00:00Z'
      },
      storage
    );
    const loaded = loadDriveSyncMeta(storage);
    expect(loaded.autoSyncEnabled).toBe(true);
    expect(loaded.fileId).toBe('drv_123');
  });
});
