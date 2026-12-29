import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type Auth,
  type User
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  updateDoc,
  where,
  type Firestore
} from 'firebase/firestore';
import { generateId } from '@shared/categories/categoryService';
import { defaultStorage, type StorageAdapter } from '@shared/storage/storageAdapter';

export const FEEDBACK_STORAGE_KEY = 'wellbeing_feedback_v1';
export const DEMO_USER_STORAGE_KEY = 'wellbeing_demo_account_v1';

export type FeedbackCategory = 'feature' | 'improvement' | 'bug' | 'general';
export type FeedbackStatus = 'new' | 'reviewed' | 'done';

export interface FeedbackItem {
  id: string;
  userId: string;
  userName: string;
  category: FeedbackCategory;
  title: string;
  message: string;
  status: FeedbackStatus;
  createdAt: string;
}

export interface AuthUserSession {
  uid: string;
  displayName: string;
  email: string;
  isAdmin: boolean;
  mode: 'firebase' | 'demo';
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

export function loadDemoSession(
  storage: StorageAdapter = defaultStorage
): AuthUserSession | null {
  return storage.getItem<AuthUserSession | null>(DEMO_USER_STORAGE_KEY, null);
}

export function saveDemoSession(
  session: AuthUserSession | null,
  storage: StorageAdapter = defaultStorage
): void {
  if (!session) {
    storage.removeItem(DEMO_USER_STORAGE_KEY);
  } else {
    storage.setItem(DEMO_USER_STORAGE_KEY, session);
  }
}

export function subscribeFirebaseAuth(
  callback: (session: AuthUserSession | null) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) return () => {};
  return onAuthStateChanged(services.auth, (user: User | null) => {
    if (!user || !user.email) {
      callback(null);
      return;
    }
    void isAdminEmail(user.email).then((isAdmin) => {
      callback({
        uid: user.uid,
        displayName: user.displayName || user.email || 'Pengguna',
        email: user.email ?? '',
        isAdmin,
        mode: 'firebase'
      });
    });
  });
}

export async function signInWithGoogleOAuth(): Promise<{
  ok: boolean;
  session?: AuthUserSession;
  error?: string;
}> {
  const services = getFirebaseServices();
  if (!services) {
    return {
      ok: false,
      error: 'Firebase OAuth belum dikonfigurasi pada environment Vercel.'
    };
  }
  try {
    const provider = new GoogleAuthProvider();
    const cred = await signInWithPopup(services.auth, provider);
    const email = cred.user.email ?? '';
    const isAdmin = await isAdminEmail(email);
    return {
      ok: true,
      session: {
        uid: cred.user.uid,
        displayName: cred.user.displayName || email || 'Pengguna',
        email,
        isAdmin,
        mode: 'firebase'
      }
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal login Google OAuth.'
    };
  }
}

export async function signOutAccount(
  storage: StorageAdapter = defaultStorage
): Promise<void> {
  saveDemoSession(null, storage);
  const services = getFirebaseServices();
  if (services) {
    await signOut(services.auth);
  }
}

export async function submitFeedbackItem(
  session: AuthUserSession,
  input: { category: FeedbackCategory; title: string; message: string },
  storage: StorageAdapter = defaultStorage
): Promise<{ ok: boolean; item?: FeedbackItem; error?: string }> {
  const title = input.title.trim();
  const message = input.message.trim();
  if (!title || !message) {
    return { ok: false, error: 'Judul dan isi saran wajib diisi.' };
  }

  const createdAt = new Date().toISOString();
  const services = getFirebaseServices();

  if (services && session.mode === 'firebase') {
    try {
      const ref = await addDoc(collection(services.db, 'suggestions'), {
        userId: session.uid,
        userName: session.displayName,
        category: input.category,
        title,
        message,
        status: 'new' as FeedbackStatus,
        createdAt
      });
      return {
        ok: true,
        item: {
          id: ref.id,
          userId: session.uid,
          userName: session.displayName,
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
    userId: session.uid,
    userName: session.displayName,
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

export async function loadFeedbacksForSession(
  session: AuthUserSession,
  storage: StorageAdapter = defaultStorage
): Promise<FeedbackItem[]> {
  const services = getFirebaseServices();
  if (services && session.mode === 'firebase') {
    try {
      const col = collection(services.db, 'suggestions');
      const q = session.isAdmin
        ? query(col, orderBy('createdAt', 'desc'))
        : query(col, where('userId', '==', session.uid), orderBy('createdAt', 'desc'));
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          userId: String(data.userId ?? ''),
          userName: String(data.userName ?? 'Pengguna'),
          category: (data.category as FeedbackCategory) ?? 'general',
          title: String(data.title ?? ''),
          message: String(data.message ?? ''),
          status: (data.status as FeedbackStatus) ?? 'new',
          createdAt: String(data.createdAt ?? '')
        };
      });
    } catch {
      return [];
    }
  }

  const local = loadLocalFeedbacks(storage);
  return session.isAdmin ? local : local.filter((item) => item.userId === session.uid);
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
  mode: 'firebase' | 'demo',
  storage: StorageAdapter = defaultStorage
): Promise<void> {
  const services = getFirebaseServices();
  if (services && mode === 'firebase') {
    await updateDoc(doc(services.db, 'suggestions', id), { status });
    return;
  }
  const items = loadLocalFeedbacks(storage).map((it) =>
    it.id === id ? { ...it, status } : it
  );
  saveLocalFeedbacks(items, storage);
}

export async function deleteFeedbackItem(
  id: string,
  mode: 'firebase' | 'demo',
  storage: StorageAdapter = defaultStorage
): Promise<void> {
  const services = getFirebaseServices();
  if (services && mode === 'firebase') {
    await deleteDoc(doc(services.db, 'suggestions', id));
    return;
  }
  const items = loadLocalFeedbacks(storage).filter((it) => it.id !== id);
  saveLocalFeedbacks(items, storage);
}
