import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
  type Firestore
} from 'firebase/firestore';
import { generateId } from '@shared/categories/categoryService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export const FEEDBACK_STORAGE_KEY = 'wellbeing_feedback_v1';
export const ALLOWED_USERS_STORAGE_KEY = 'wellbeing_allowed_users_v1';

export type FeedbackCategory =
  | 'account_request'
  | 'quran_qr_request'
  | 'game_access_request'
  | 'donation_confirmation'
  | 'collab_or_project'
  | 'feature'
  | 'improvement'
  | 'bug'
  | 'general';
export type SocialPlatform = 'linkedin' | 'instagram';
export type FeedbackStatus = 'new' | 'reviewed' | 'done' | 'rejected';

export interface FeedbackItem {
  id: string;
  senderName: string;
  senderEmail?: string;
  referralEmail?: string;
  socialPlatform?: SocialPlatform;
  socialUsername?: string;
  category: FeedbackCategory;
  title: string;
  message: string;
  status: FeedbackStatus;
  adminReply?: string;
  adminRepliedAt?: string;
  replyHiddenByUser?: boolean;
  createdAt: string;
}

export interface BookAccessGrant {
  bookId: string;
  grantedAt: string;
  expiresAt: string | null; // YYYY-MM-DD; null = akses selamanya
}

export interface AllowedUserEmail {
  id: string;
  email: string;
  note?: string;
  addedAt: string;
  canGenerateQuranQr?: boolean;
  canPlayGames?: boolean;
  bookGrants?: BookAccessGrant[];
}

export interface AuthUserSession {
  uid: string;
  displayName: string;
  email: string;
  isAdmin: boolean;
  isWhitelisted: boolean;
  canGenerateQuranQr?: boolean;
  canPlayGames?: boolean;
}

export function isFirebaseConfigured(): boolean {
  const apiKey = (import.meta.env.VITE_FIREBASE_API_KEY as string | undefined)?.trim();
  const projectId = (import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined)?.trim();
  return Boolean(apiKey && projectId);
}

let cachedApp: FirebaseApp | null = null;
function getFirebaseServices(): { auth: Auth; db: Firestore } | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedApp) {
    const existing = getApps()[0];
    cachedApp =
      existing ??
      initializeApp({
        apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
        authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string,
        projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string,
        appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined
      });
  }
  return {
    auth: getAuth(cachedApp),
    db: getFirestore(cachedApp)
  };
}

export function getFirestoreDb(): Firestore | null {
  return getFirebaseServices()?.db ?? null;
}

export async function computeSha256Hex(text: string): Promise<string> {
  const normalized = text.trim().toLowerCase();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const bytes = new TextEncoder().encode(normalized);
    const hashBuf = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hashBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return '';
}

export async function isAdminEmail(
  email?: string | null,
  configuredAdminEmail: string | undefined = import.meta.env.VITE_ADMIN_EMAIL as
    | string
    | undefined,
  configuredAdminHash: string | undefined = import.meta.env.VITE_ADMIN_EMAIL_HASH as
    | string
    | undefined
): Promise<boolean> {
  const normalized = (email ?? '').trim().toLowerCase();
  if (!normalized) return false;

  const targetEmail = (configuredAdminEmail ?? '').trim().toLowerCase();
  if (targetEmail && normalized === targetEmail) {
    return true;
  }

  const targetHash = (configuredAdminHash ?? '').trim().toLowerCase();
  if (targetHash) {
    const hash = await computeSha256Hex(normalized);
    return hash === targetHash;
  }

  return false;
}

export function loadLocalAllowedUsers(
  storage: StorageAdapter = defaultStorage
): AllowedUserEmail[] {
  const saved = storage.getItem<AllowedUserEmail[] | null>(
    ALLOWED_USERS_STORAGE_KEY,
    null
  );
  return Array.isArray(saved) ? saved : [];
}

export function saveLocalAllowedUsers(
  items: AllowedUserEmail[],
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(ALLOWED_USERS_STORAGE_KEY, items);
}

export async function loadAllowedUsers(
  storage: StorageAdapter = defaultStorage
): Promise<AllowedUserEmail[]> {
  const services = getFirebaseServices();
  if (services) {
    try {
      const snap = await getDocs(
        query(collection(services.db, 'allowed_users'), orderBy('addedAt', 'desc'))
      );
      const list = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          email: String(data.email ?? '').toLowerCase(),
          note: data.note ? String(data.note) : undefined,
          addedAt: String(data.addedAt ?? ''),
          canGenerateQuranQr: Boolean(data.canGenerateQuranQr),
          canPlayGames: Boolean(data.canPlayGames),
          bookGrants: Array.isArray(data.bookGrants)
            ? (data.bookGrants as BookAccessGrant[])
            : undefined
        };
      });
      saveLocalAllowedUsers(list, storage);
      return list;
    } catch {
      return loadLocalAllowedUsers(storage);
    }
  }
  return loadLocalAllowedUsers(storage);
}

export async function isEmailWhitelisted(
  email?: string | null,
  storage: StorageAdapter = defaultStorage
): Promise<boolean> {
  const normalized = (email ?? '').trim().toLowerCase();
  if (!normalized) return false;

  const services = getFirebaseServices();
  if (services) {
    try {
      const q = query(
        collection(services.db, 'allowed_users'),
        where('email', '==', normalized)
      );
      const snap = await getDocs(q);
      if (!snap.empty) return true;
    } catch {
      // Fallback ke cache lokal jika offline
    }
  }

  return loadLocalAllowedUsers(storage).some(
    (u) => u.email.trim().toLowerCase() === normalized
  );
}

export async function getAllowedUserRecord(
  email?: string | null,
  storage: StorageAdapter = defaultStorage
): Promise<AllowedUserEmail | null> {
  const normalized = (email ?? '').trim().toLowerCase();
  if (!normalized) return null;

  const services = getFirebaseServices();
  if (services) {
    try {
      const directSnap = await getDoc(doc(services.db, 'allowed_users', normalized));
      if (directSnap.exists()) {
        const data = directSnap.data();
        return {
          id: directSnap.id,
          email: String(data.email ?? normalized).toLowerCase(),
          note: data.note ? String(data.note) : undefined,
          addedAt: String(data.addedAt ?? ''),
          canGenerateQuranQr: Boolean(data.canGenerateQuranQr),
          canPlayGames: Boolean(data.canPlayGames),
          bookGrants: Array.isArray(data.bookGrants)
            ? (data.bookGrants as BookAccessGrant[])
            : undefined
        };
      }
      const q = query(
        collection(services.db, 'allowed_users'),
        where('email', '==', normalized)
      );
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        const data = d.data();
        return {
          id: d.id,
          email: String(data.email ?? normalized).toLowerCase(),
          note: data.note ? String(data.note) : undefined,
          addedAt: String(data.addedAt ?? ''),
          canGenerateQuranQr: Boolean(data.canGenerateQuranQr),
          canPlayGames: Boolean(data.canPlayGames),
          bookGrants: Array.isArray(data.bookGrants)
            ? (data.bookGrants as BookAccessGrant[])
            : undefined
        };
      }
    } catch {
      // Fallback ke cache lokal jika offline
    }
  }

  return (
    loadLocalAllowedUsers(storage).find(
      (u) => u.email.trim().toLowerCase() === normalized
    ) ?? null
  );
}

export async function addAllowedUserEmail(
  emailInput: string,
  note?: string,
  storage: StorageAdapter = defaultStorage,
  bookGrants?: BookAccessGrant[],
  canGenerateQuranQr?: boolean
): Promise<{ ok: boolean; item?: AllowedUserEmail; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Masukkan alamat email yang valid.' };
  }

  const existing = await loadAllowedUsers(storage);
  if (existing.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, error: 'Email tersebut sudah ada di daftar pengguna.' };
  }

  const addedAt = new Date().toISOString();
  const payload: Record<string, unknown> = {
    email,
    note: note?.trim() || '',
    addedAt,
    canGenerateQuranQr: Boolean(canGenerateQuranQr)
  };
  if (Array.isArray(bookGrants)) {
    payload.bookGrants = bookGrants;
  }

  const services = getFirebaseServices();
  if (services) {
    try {
      await setDoc(doc(services.db, 'allowed_users', email), payload);
      const item: AllowedUserEmail = {
        id: email,
        email,
        note: note?.trim() || undefined,
        addedAt,
        canGenerateQuranQr: Boolean(canGenerateQuranQr),
        bookGrants: Array.isArray(bookGrants) ? bookGrants : undefined
      };
      saveLocalAllowedUsers([item, ...existing], storage);
      return { ok: true, item };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menyimpan email pengguna.'
      };
    }
  }

  const item: AllowedUserEmail = {
    id: generateId('usr'),
    email,
    note: note?.trim() || undefined,
    addedAt,
    canGenerateQuranQr: Boolean(canGenerateQuranQr),
    bookGrants: Array.isArray(bookGrants) ? bookGrants : undefined
  };
  saveLocalAllowedUsers([item, ...existing], storage);
  return { ok: true, item };
}

export async function updateAllowedUserNote(
  id: string,
  note: string,
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  const cleanNote = note.trim();
  const services = getFirebaseServices();
  if (services) {
    try {
      await updateDoc(doc(services.db, 'allowed_users', id), {
        note: cleanNote
      });
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error ? err.message : 'Gagal memperbarui username pengguna.'
      };
    }
  }
  const next = loadLocalAllowedUsers(storage).map((u) =>
    u.id === id ? { ...u, note: cleanNote || undefined } : u
  );
  saveLocalAllowedUsers(next, storage);
  return { ok: true };
}

export async function updateAllowedUserFlag(
  id: string,
  field: 'canGenerateQuranQr' | 'canPlayGames',
  value: boolean,
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  const services = getFirebaseServices();
  if (services) {
    try {
      await updateDoc(doc(services.db, 'allowed_users', id), {
        [field]: value
      });
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Gagal memperbarui izin pengguna.'
      };
    }
  }
  const next = loadLocalAllowedUsers(storage).map((u) =>
    u.id === id ? { ...u, [field]: value } : u
  );
  saveLocalAllowedUsers(next, storage);
  return { ok: true };
}

export async function updateAllowedUserQrAccess(
  id: string,
  canGenerateQuranQr: boolean,
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  return updateAllowedUserFlag(id, 'canGenerateQuranQr', canGenerateQuranQr, storage);
}

export async function updateAllowedUserGameAccess(
  id: string,
  canPlayGames: boolean,
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  return updateAllowedUserFlag(id, 'canPlayGames', canPlayGames, storage);
}

export async function grantOrEnableUserQrAccess(
  emailInput: string,
  note?: string,
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Alamat email tidak valid.' };
  }
  const existing = await loadAllowedUsers(storage);
  const match = existing.find((u) => u.email.toLowerCase() === email);
  if (match) {
    return updateAllowedUserQrAccess(match.id, true, storage);
  }
  const added = await addAllowedUserEmail(email, note, storage, undefined, true);
  return { ok: added.ok, error: added.error };
}

export async function grantOrEnableUserGameAccess(
  emailInput: string,
  note?: string,
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    return { ok: false, error: 'Alamat email tidak valid.' };
  }
  const existing = await loadAllowedUsers(storage);
  const match = existing.find((u) => u.email.toLowerCase() === email);
  if (match) {
    return updateAllowedUserGameAccess(match.id, true, storage);
  }
  const added = await addAllowedUserEmail(email, note, storage);
  if (!added.ok || !added.item) {
    return { ok: false, error: added.error };
  }
  return updateAllowedUserGameAccess(added.item.id, true, storage);
}

export function isReferralEmailAuthorized(
  referralEmail: string | undefined,
  allowedUsers: AllowedUserEmail[]
): { hasReferral: boolean; valid: boolean; normalizedEmail: string } {
  const normalizedEmail = (referralEmail ?? '').trim().toLowerCase();
  if (!normalizedEmail) {
    return { hasReferral: false, valid: false, normalizedEmail: '' };
  }
  const matched = allowedUsers.find(
    (u) => u.email.trim().toLowerCase() === normalizedEmail
  );
  return {
    hasReferral: true,
    valid: Boolean(matched?.canGenerateQuranQr),
    normalizedEmail
  };
}

export async function updateAllowedUserGrants(
  id: string,
  bookGrants: BookAccessGrant[],
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  const services = getFirebaseServices();
  if (services) {
    try {
      await updateDoc(doc(services.db, 'allowed_users', id), { bookGrants });
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal memperbarui hak akses bab.'
      };
    }
  }
  const next = loadLocalAllowedUsers(storage).map((u) =>
    u.id === id ? { ...u, bookGrants } : u
  );
  saveLocalAllowedUsers(next, storage);
  return { ok: true };
}

export async function removeAllowedUserEmail(
  id: string,
  storage: StorageAdapter = defaultStorage
): Promise<void> {
  const services = getFirebaseServices();
  if (services) {
    try {
      await deleteDoc(doc(services.db, 'allowed_users', id));
    } catch {
      // Tetap hapus dari cache lokal
    }
  }
  const next = loadLocalAllowedUsers(storage).filter((u) => u.id !== id);
  saveLocalAllowedUsers(next, storage);
}

export function loadLocalFeedbacks(
  storage: StorageAdapter = defaultStorage
): FeedbackItem[] {
  const saved = storage.getItem<FeedbackItem[] | null>(FEEDBACK_STORAGE_KEY, null);
  return Array.isArray(saved) ? saved : [];
}

export function saveLocalFeedbacks(
  items: FeedbackItem[],
  storage: StorageAdapter = defaultStorage
): void {
  storage.setItem(FEEDBACK_STORAGE_KEY, items);
}

export function subscribeFirebaseAuth(
  callback: (session: AuthUserSession | null) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) return () => {};
  void getRedirectResult(services.auth).catch(() => undefined);
  return onAuthStateChanged(services.auth, (user: User | null) => {
    if (!user || !user.email) {
      callback(null);
      return;
    }
    const email = user.email;
    void (async () => {
      const admin = await isAdminEmail(email);
      const record = admin ? null : await getAllowedUserRecord(email);
      const whitelisted = admin ? true : Boolean(record);
      if (!admin && !whitelisted) {
        // Selain Admin & email terdaftar, tidak dapat membuat/menyimpan akun
        await signOut(services.auth);
        callback(null);
        return;
      }
      callback({
        uid: user.uid,
        displayName: user.displayName || email,
        email,
        isAdmin: admin,
        isWhitelisted: whitelisted,
        canGenerateQuranQr: admin || Boolean(record?.canGenerateQuranQr),
        canPlayGames: admin || Boolean(record?.canPlayGames)
      });
    })();
  });
}

export async function signInWithGoogleOAuth(): Promise<{
  ok: boolean;
  session?: AuthUserSession;
  rejectedUnauthorized?: boolean;
  error?: string;
}> {
  const services = getFirebaseServices();
  if (!services) {
    return {
      ok: false,
      error:
        'Firebase OAuth belum dikonfigurasi di Vercel (`VITE_FIREBASE_*` & `VITE_ADMIN_EMAIL`).'
    };
  }
  try {
    const provider = new GoogleAuthProvider();
    if (typeof window !== 'undefined' && typeof window.open !== 'function') {
      await signInWithRedirect(services.auth, provider);
      return { ok: true };
    }

    let cred;
    try {
      cred = await signInWithPopup(services.auth, provider);
    } catch (popupErr) {
      const msg = popupErr instanceof Error ? popupErr.message : String(popupErr);
      if (
        msg.includes('window.open is not a function') ||
        msg.includes('popup-blocked') ||
        msg.includes('operation-not-supported')
      ) {
        await signInWithRedirect(services.auth, provider);
        return { ok: true };
      }
      throw popupErr;
    }

    const email = cred.user.email ?? '';
    const admin = await isAdminEmail(email);
    const record = admin ? null : await getAllowedUserRecord(email);
    const whitelisted = admin ? true : Boolean(record);

    if (!admin && !whitelisted) {
      await signOut(services.auth);
      return {
        ok: false,
        rejectedUnauthorized: true,
        error:
          'Email Anda belum didaftarkan oleh Admin. Akun tidak dibuat & tidak disimpan, dan buku terkunci tetap tidak dapat dibuka.'
      };
    }

    return {
      ok: true,
      session: {
        uid: cred.user.uid,
        displayName: cred.user.displayName || email,
        email,
        isAdmin: admin,
        isWhitelisted: whitelisted,
        canGenerateQuranQr: admin || Boolean(record?.canGenerateQuranQr)
      }
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal login Google OAuth.'
    };
  }
}

export async function signOutAccount(): Promise<void> {
  const services = getFirebaseServices();
  if (services) {
    await signOut(services.auth);
  }
}

/**
 * Mengirim saran ke Admin TANPA perlu login atau email. Nama bersifat opsional.
 */
function normalizeSocialUsername(raw: string | undefined): string {
  return (raw ?? '')
    .trim()
    .replace(/^https?:\/\/(?:www\.)?(?:linkedin\.com\/in|instagram\.com)\//i, '')
    .replace(/^@+/, '')
    .replace(/\/+$/, '')
    .trim();
}

export async function submitPublicFeedback(
  input: {
    senderName?: string;
    senderEmail?: string;
    referralEmail?: string;
    socialPlatform?: SocialPlatform;
    socialUsername?: string;
    category: FeedbackCategory;
    title: string;
    message: string;
  },
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; item?: FeedbackItem; error?: string }> {
  const title = input.title.trim();
  const message = input.message.trim();
  const senderEmail = input.senderEmail?.trim().toLowerCase() || '';
  const referralEmail = input.referralEmail?.trim().toLowerCase() || '';
  const socialPlatform: SocialPlatform | undefined =
    input.socialPlatform === 'instagram' || input.socialPlatform === 'linkedin'
      ? input.socialPlatform
      : undefined;
  const socialUsername = normalizeSocialUsername(input.socialUsername);

  if (
    (input.category === 'account_request' ||
      input.category === 'quran_qr_request' ||
      input.category === 'game_access_request') &&
    (!senderEmail || !senderEmail.includes('@'))
  ) {
    return {
      ok: false,
      error:
        input.category === 'quran_qr_request'
          ? 'Untuk Request Akses Generate QR/Kode, wajib mengisi email diri sendiri yang valid.'
          : input.category === 'game_access_request'
            ? 'Untuk Request Akses Main Game, wajib mengisi alamat email Google yang valid.'
            : 'Untuk Request Akses Buku Terkunci, wajib mengisi alamat email Google yang valid.'
    };
  }
  if (referralEmail && !referralEmail.includes('@')) {
    return { ok: false, error: 'Format email referral tidak valid.' };
  }
  if (input.category === 'collab_or_project' && (!socialPlatform || !socialUsername)) {
    return {
      ok: false,
      error:
        'Untuk kolaborasi atau request buat aplikasi/website, wajib sertakan username LinkedIn atau Instagram yang bersifat publik (tidak private).'
    };
  }
  if (senderEmail && !senderEmail.includes('@')) {
    return { ok: false, error: 'Format email tidak valid.' };
  }
  if (!title || !message) {
    return { ok: false, error: 'Judul dan isi pesan wajib diisi.' };
  }
  const senderName = input.senderName?.trim() || 'Anonim';
  const createdAt = new Date().toISOString();
  const services = getFirebaseServices();

  if (services) {
    try {
      const payload: Record<string, unknown> = {
        senderName,
        senderEmail,
        category: input.category,
        title,
        message,
        status: 'new' as FeedbackStatus,
        createdAt
      };
      if (referralEmail) {
        payload.referralEmail = referralEmail;
      }
      if (socialPlatform && socialUsername) {
        payload.socialPlatform = socialPlatform;
        payload.socialUsername = socialUsername;
      }
      const ref = await addDoc(collection(services.db, 'suggestions'), payload);
      return {
        ok: true,
        item: {
          id: ref.id,
          senderName,
          senderEmail: senderEmail || undefined,
          referralEmail: referralEmail || undefined,
          socialPlatform: socialUsername ? socialPlatform : undefined,
          socialUsername: socialUsername || undefined,
          category: input.category,
          title,
          message,
          status: 'new',
          createdAt
        }
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal mengirim saran ke server.'
      };
    }
  }

  const localItem: FeedbackItem = {
    id: generateId('fb'),
    senderName,
    senderEmail: senderEmail || undefined,
    referralEmail: referralEmail || undefined,
    socialPlatform: socialUsername ? socialPlatform : undefined,
    socialUsername: socialUsername || undefined,
    category: input.category,
    title,
    message,
    status: 'new',
    createdAt
  };
  const existing = loadLocalFeedbacks(storage);
  saveLocalFeedbacks([localItem, ...existing], storage);
  return { ok: true, item: localItem };
}

export async function loadAdminFeedbacks(
  storage: StorageAdapter = defaultStorage
): Promise<FeedbackItem[]> {
  const services = getFirebaseServices();
  if (services) {
    try {
      const snap = await getDocs(
        query(collection(services.db, 'suggestions'), orderBy('createdAt', 'desc'))
      );
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          senderName: String(data.senderName ?? 'Anonim'),
          senderEmail: data.senderEmail ? String(data.senderEmail) : undefined,
          referralEmail: data.referralEmail ? String(data.referralEmail) : undefined,
          socialPlatform:
            data.socialPlatform === 'instagram' || data.socialPlatform === 'linkedin'
              ? data.socialPlatform
              : undefined,
          socialUsername: data.socialUsername ? String(data.socialUsername) : undefined,
          category: (data.category as FeedbackCategory) ?? 'general',
          title: String(data.title ?? ''),
          message: String(data.message ?? ''),
          status: (data.status as FeedbackStatus) ?? 'new',
          adminReply: data.adminReply ? String(data.adminReply) : undefined,
          adminRepliedAt: data.adminRepliedAt ? String(data.adminRepliedAt) : undefined,
          replyHiddenByUser: Boolean(data.replyHiddenByUser),
          createdAt: String(data.createdAt ?? '')
        };
      });
    } catch {
      return loadLocalFeedbacks(storage);
    }
  }
  return loadLocalFeedbacks(storage);
}

export async function replyToFeedback(
  id: string,
  replyText: string,
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; error?: string }> {
  const trimmed = replyText.trim();
  if (!trimmed) {
    return { ok: false, error: 'Isi balasan tidak boleh kosong.' };
  }
  const adminRepliedAt = new Date().toISOString();
  const services = getFirebaseServices();
  if (services) {
    try {
      await updateDoc(doc(services.db, 'suggestions', id), {
        adminReply: trimmed,
        adminRepliedAt,
        replyHiddenByUser: false,
        status: 'reviewed'
      });
    } catch {
      // Fallback ke lokal
    }
  }
  const items = loadLocalFeedbacks(storage).map((it) =>
    it.id === id
      ? {
          ...it,
          adminReply: trimmed,
          adminRepliedAt,
          replyHiddenByUser: false,
          status: 'reviewed' as FeedbackStatus
        }
      : it
  );
  saveLocalFeedbacks(items, storage);
  return { ok: true };
}

export async function loadRepliesForEmail(
  emailInput: string,
  storage: StorageAdapter = defaultStorage
): Promise<FeedbackItem[]> {
  const normalized = emailInput.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) return [];

  const services = getFirebaseServices();
  if (services) {
    try {
      const q = query(
        collection(services.db, 'suggestions'),
        where('senderEmail', '==', normalized)
      );
      const snap = await getDocs(q);
      const list = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            senderName: String(data.senderName ?? 'Anonim'),
            senderEmail: data.senderEmail ? String(data.senderEmail) : undefined,
            referralEmail: data.referralEmail ? String(data.referralEmail) : undefined,
            category: (data.category as FeedbackCategory) ?? 'general',
            title: String(data.title ?? ''),
            message: String(data.message ?? ''),
            status: (data.status as FeedbackStatus) ?? 'new',
            adminReply: data.adminReply ? String(data.adminReply) : undefined,
            adminRepliedAt: data.adminRepliedAt ? String(data.adminRepliedAt) : undefined,
            replyHiddenByUser: Boolean(data.replyHiddenByUser),
            createdAt: String(data.createdAt ?? '')
          };
        })
        .filter((it) => Boolean(it.adminReply) && !it.replyHiddenByUser);
      if (list.length > 0) return list;
    } catch {
      // Fallback ke lokal
    }
  }

  return loadLocalFeedbacks(storage).filter(
    (it) =>
      (it.senderEmail ?? '').toLowerCase() === normalized &&
      Boolean(it.adminReply) &&
      !it.replyHiddenByUser
  );
}

export async function hideReplyForUser(
  id: string,
  storage: StorageAdapter = defaultStorage
): Promise<void> {
  const services = getFirebaseServices();
  if (services) {
    try {
      await updateDoc(doc(services.db, 'suggestions', id), {
        replyHiddenByUser: true
      });
    } catch {
      // Fallback ke lokal
    }
  }
  const items = loadLocalFeedbacks(storage).map((it) =>
    it.id === id ? { ...it, replyHiddenByUser: true } : it
  );
  saveLocalFeedbacks(items, storage);
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
  storage: StorageAdapter = defaultStorage
): Promise<void> {
  const services = getFirebaseServices();
  if (services) {
    try {
      await updateDoc(doc(services.db, 'suggestions', id), { status });
    } catch {
      // Fallback ke lokal
    }
  }
  const items = loadLocalFeedbacks(storage).map((it) =>
    it.id === id ? { ...it, status } : it
  );
  saveLocalFeedbacks(items, storage);
}

export async function deleteFeedbackItem(
  id: string,
  storage: StorageAdapter = defaultStorage
): Promise<void> {
  const services = getFirebaseServices();
  if (services) {
    try {
      await deleteDoc(doc(services.db, 'suggestions', id));
    } catch {
      // Fallback ke lokal
    }
  }
  const items = loadLocalFeedbacks(storage).filter((it) => it.id !== id);
  saveLocalFeedbacks(items, storage);
}
