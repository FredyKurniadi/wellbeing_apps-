import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  computeSha256Hex,
  deleteFeedbackItem,
  isAdminEmail,
  loadFeedbacksForSession,
  submitFeedbackItem,
  updateFeedbackStatus,
  type AuthUserSession
} from './authAndFeedbackService';

describe('authAndFeedbackService', () => {
  it('membedakan Admin dan Pengguna biasa tanpa hardcode email di kode', async () => {
    const adminEmail = 'admin@example.com';
    const hash = await computeSha256Hex(adminEmail);

    expect(await isAdminEmail('ADMIN@example.com', adminEmail, undefined)).toBe(true);
    expect(await isAdminEmail('admin@example.com', undefined, hash)).toBe(true);
    expect(await isAdminEmail('other@example.com', adminEmail, hash)).toBe(false);
    expect(await isAdminEmail('', adminEmail, hash)).toBe(false);
  });

  it('mengelola kotak saran pengguna ke admin pada mode lokal', async () => {
    const storage = new MemoryStorageAdapter();
    const userA: AuthUserSession = {
      uid: 'u1',
      displayName: 'Pengguna A',
      email: 'a@example.com',
      isAdmin: false,
      mode: 'demo'
    };
    const userB: AuthUserSession = {
      uid: 'u2',
      displayName: 'Pengguna B',
      email: 'b@example.com',
      isAdmin: false,
      mode: 'demo'
    };
    const admin: AuthUserSession = {
      uid: 'admin',
      displayName: 'Admin',
      email: 'admin@example.com',
      isAdmin: true,
      mode: 'demo'
    };

    const resA = await submitFeedbackItem(
      userA,
      { category: 'feature', title: 'Tambah Filter', message: 'Mohon tambah filter baru.' },
      storage
    );
    expect(resA.ok).toBe(true);

    await submitFeedbackItem(
      userB,
      { category: 'bug', title: 'Bug Tampilan', message: 'Teks terpotong di layar kecil.' },
      storage
    );

    expect(await loadFeedbacksForSession(userA, storage)).toHaveLength(1);
    expect(await loadFeedbacksForSession(admin, storage)).toHaveLength(2);

    await updateFeedbackStatus(resA.item!.id, 'reviewed', 'demo', storage);
    const adminList = await loadFeedbacksForSession(admin, storage);
    expect(adminList.find((x) => x.id === resA.item!.id)?.status).toBe('reviewed');

    await deleteFeedbackItem(resA.item!.id, 'demo', storage);
    expect(await loadFeedbacksForSession(admin, storage)).toHaveLength(1);
  });
});
