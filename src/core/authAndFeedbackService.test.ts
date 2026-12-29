import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  addAllowedUserEmail,
  computeSha256Hex,
  deleteFeedbackItem,
  isAdminEmail,
  isEmailWhitelisted,
  loadAdminFeedbacks,
  loadAllowedUsers,
  removeAllowedUserEmail,
  submitPublicFeedback,
  updateFeedbackStatus
} from './authAndFeedbackService';

describe('authAndFeedbackService', () => {
  it('membedakan Admin via env/hash dan mengelola whitelist email pengguna khusus', async () => {
    const adminEmail = 'admin@example.com';
    const hash = await computeSha256Hex(adminEmail);

    expect(await isAdminEmail('ADMIN@example.com', adminEmail, undefined)).toBe(true);
    expect(await isAdminEmail('admin@example.com', undefined, hash)).toBe(true);
    expect(await isAdminEmail('other@example.com', adminEmail, hash)).toBe(false);

    const storage = new MemoryStorageAdapter();
    expect(await isEmailWhitelisted('teman@example.com', storage)).toBe(false);

    const added = await addAllowedUserEmail('Teman@Example.com', 'Teman Dekat', storage);
    expect(added.ok).toBe(true);
    expect(await isEmailWhitelisted('teman@example.com', storage)).toBe(true);
    expect(await loadAllowedUsers(storage)).toHaveLength(1);

    await removeAllowedUserEmail(added.item!.id, storage);
    expect(await isEmailWhitelisted('teman@example.com', storage)).toBe(false);
  });

  it('mengizinkan siapa saja mengirim saran tanpa login/email dengan nama opsional', async () => {
    const storage = new MemoryStorageAdapter();

    const anon = await submitPublicFeedback(
      { category: 'feature', title: 'Tambah Filter', message: 'Mohon tambah filter baru.' },
      storage
    );
    expect(anon.ok).toBe(true);
    expect(anon.item?.senderName).toBe('Anonim');

    const named = await submitPublicFeedback(
      {
        senderName: 'Budi',
        category: 'bug',
        title: 'Bug Tampilan',
        message: 'Teks terpotong.'
      },
      storage
    );
    expect(named.ok).toBe(true);
    expect(named.item?.senderName).toBe('Budi');

    const list = await loadAdminFeedbacks(storage);
    expect(list).toHaveLength(2);

    await updateFeedbackStatus(anon.item!.id, 'reviewed', storage);
    expect((await loadAdminFeedbacks(storage)).find((x) => x.id === anon.item!.id)?.status).toBe(
      'reviewed'
    );

    await deleteFeedbackItem(anon.item!.id, storage);
    expect(await loadAdminFeedbacks(storage)).toHaveLength(1);
  });
});
