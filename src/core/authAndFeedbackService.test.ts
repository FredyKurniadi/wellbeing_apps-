import { describe, expect, it } from 'vitest';
import { MemoryStorageAdapter } from '@shared/storage/storageAdapter';
import {
  addAllowedUserEmail,
  computeSha256Hex,
  deleteFeedbackItem,
  grantOrEnableUserGameAccess,
  grantOrEnableUserQrAccess,
  hideReplyForUser,
  isAdminEmail,
  isEmailWhitelisted,
  isReferralEmailAuthorized,
  loadAdminFeedbacks,
  loadAllowedUsers,
  loadRepliesForEmail,
  removeAllowedUserEmail,
  replyToFeedback,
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

  it('mendukung request daftar akun dengan email, balasan admin, dan hapus histori balasan oleh pengguna', async () => {
    const storage = new MemoryStorageAdapter();

    const missingEmail = await submitPublicFeedback(
      {
        category: 'account_request',
        title: 'Minta Akses Buku',
        message: 'Saya ingin akses buku terkunci.'
      },
      storage
    );
    expect(missingEmail.ok).toBe(false);

    const req = await submitPublicFeedback(
      {
        senderName: 'Sari',
        senderEmail: 'sari@example.com',
        category: 'account_request',
        title: 'Request Akses Buku',
        message: 'Mohon daftarkan email saya.'
      },
      storage
    );
    expect(req.ok).toBe(true);

    const rep = await replyToFeedback(req.item!.id, 'Sudah didaftarkan, silakan login!', storage);
    expect(rep.ok).toBe(true);

    const replies = await loadRepliesForEmail('sari@example.com', storage);
    expect(replies).toHaveLength(1);
    expect(replies[0].adminReply).toContain('Sudah didaftarkan');

    await hideReplyForUser(req.item!.id, storage);
    expect(await loadRepliesForEmail('sari@example.com', storage)).toHaveLength(0);

    const missingGameEmail = await submitPublicFeedback(
      {
        category: 'game_access_request',
        title: 'Minta Akses Game',
        message: 'Mau main Game Dito'
      },
      storage
    );
    expect(missingGameEmail.ok).toBe(false);

    const gameGrant = await grantOrEnableUserGameAccess('pemain@example.com', 'Pemain', storage);
    expect(gameGrant.ok).toBe(true);
    const listAfterGame = await loadAllowedUsers(storage);
    expect(listAfterGame.find((u) => u.email === 'pemain@example.com')?.canPlayGames).toBe(true);
  });

  it('mewajibkan username LinkedIn/Instagram publik untuk kategori kolaborasi atau request buat aplikasi', async () => {
    const storage = new MemoryStorageAdapter();

    const missingSocial = await submitPublicFeedback(
      {
        category: 'collab_or_project',
        title: 'Ajakan Kolaborasi Web',
        message: 'Ingin ajak buat web.'
      },
      storage
    );
    expect(missingSocial.ok).toBe(false);

    const validCollab = await submitPublicFeedback(
      {
        senderName: 'Raka',
        category: 'collab_or_project',
        socialPlatform: 'instagram',
        socialUsername: 'https://www.instagram.com/@raka.dev/',
        title: 'Request Buat Website',
        message: 'Mari diskusi.'
      },
      storage
    );
    expect(validCollab.ok).toBe(true);
    expect(validCollab.item?.socialPlatform).toBe('instagram');
    expect(validCollab.item?.socialUsername).toBe('raka.dev');
  });

  it('mendukung request akses Generate QR dengan email diri sendiri + email referral opsional dan verifikasi referral otomatis', async () => {
    const storage = new MemoryStorageAdapter();

    const missingSelfEmail = await submitPublicFeedback(
      {
        category: 'quran_qr_request',
        title: 'Minta Akses QR',
        message: 'Saya mau bagikan QR perbandingan Injil & Al-Quran.'
      },
      storage
    );
    expect(missingSelfEmail.ok).toBe(false);

    await grantOrEnableUserQrAccess('pemilik.qr@example.com', 'Pemilik QR', storage);
    const allowed = await loadAllowedUsers(storage);

    expect(isReferralEmailAuthorized('pemilik.qr@example.com', allowed).valid).toBe(true);
    expect(isReferralEmailAuthorized('orang.lain@example.com', allowed).valid).toBe(false);

    const reqWithRef = await submitPublicFeedback(
      {
        senderName: 'Andi',
        senderEmail: 'andi@example.com',
        referralEmail: 'pemilik.qr@example.com',
        category: 'quran_qr_request',
        title: 'Request QR',
        message: 'Direferensikan oleh pemilik QR.'
      },
      storage
    );
    expect(reqWithRef.ok).toBe(true);
    expect(reqWithRef.item?.referralEmail).toBe('pemilik.qr@example.com');
  });
});
