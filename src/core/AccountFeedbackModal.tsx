import { useEffect, useState } from 'react';
import {
  LogIn,
  LogOut,
  MessageSquarePlus,
  ShieldCheck,
  Trash2,
  UserCheck
} from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import {
  deleteFeedbackItem,
  isFirebaseConfigured,
  loadFeedbacksForSession,
  saveDemoSession,
  signInWithGoogleOAuth,
  signOutAccount,
  submitFeedbackItem,
  updateFeedbackStatus,
  type AuthUserSession,
  type FeedbackCategory,
  type FeedbackItem,
  type FeedbackStatus
} from '@core/authAndFeedbackService';

interface AccountFeedbackModalProps {
  open: boolean;
  onClose: () => void;
  session: AuthUserSession | null;
  onSessionChange: (next: AuthUserSession | null) => void;
}

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  feature: 'Usul Fitur',
  improvement: 'Perbaikan UX',
  bug: 'Laporan Bug',
  general: 'Umum'
};

const STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: 'Baru',
  reviewed: 'Ditinjau',
  done: 'Selesai'
};

export function AccountFeedbackModal({
  open,
  onClose,
  session,
  onSessionChange
}: AccountFeedbackModalProps) {
  const firebaseReady = isFirebaseConfigured();
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [category, setCategory] = useState<FeedbackCategory>('improvement');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  const refreshFeedbacks = async (activeSession: AuthUserSession | null) => {
    if (!activeSession) {
      setFeedbacks([]);
      return;
    }
    setLoading(true);
    const list = await loadFeedbacksForSession(activeSession);
    setFeedbacks(list);
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      void refreshFeedbacks(session);
    }
  }, [open, session]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleGoogleLogin = async () => {
    setError(null);
    const res = await signInWithGoogleOAuth();
    if (!res.ok) {
      setError(res.error ?? 'Gagal login Google.');
      return;
    }
    if (res.session) {
      onSessionChange(res.session);
      setToast('Berhasil login dengan Google.');
    }
  };

  const handleDemoLogin = (asAdmin: boolean) => {
    const demo: AuthUserSession = {
      uid: asAdmin ? 'demo_admin' : 'demo_user',
      displayName: asAdmin ? 'Admin (Mode Demo)' : 'Pengguna (Mode Demo)',
      email: '',
      isAdmin: asAdmin,
      mode: 'demo'
    };
    saveDemoSession(demo);
    onSessionChange(demo);
    setToast(`Masuk sebagai ${demo.displayName}`);
  };

  const handleLogout = async () => {
    await signOutAccount();
    onSessionChange(null);
    setFeedbacks([]);
    setToast('Berhasil keluar akun.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    setError(null);
    const res = await submitFeedbackItem(session, { category, title, message });
    if (!res.ok) {
      setError(res.error ?? 'Gagal mengirim saran.');
      return;
    }
    setTitle('');
    setMessage('');
    setToast('Saran berhasil dikirim ke Admin!');
    await refreshFeedbacks(session);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Akun & Kotak Saran ke Admin"
    >
      <div className="space-y-3.5 text-xs">
        {toast && (
          <div className="rounded-xl bg-emerald-600 px-3 py-2 text-center font-semibold text-white">
            {toast}
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-rose-50 p-2.5 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
            {error}
          </div>
        )}

        {/* Status Akun */}
        {!session ? (
          <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
            <p className="font-bold text-slate-900 dark:text-white">
              Masuk untuk Mengirim Saran ke Admin
            </p>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Identitas dan kontak pribadi Admin tetap tersembunyi. Masuk dengan akun
              Anda untuk mengirim saran atau melihat status masukan Anda.
            </p>

            {firebaseReady ? (
              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-bold text-white"
              >
                <LogIn className="h-4 w-4" />
                <span>Masuk dengan Google (OAuth)</span>
              </button>
            ) : (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/25">
                <p className="text-[11px] text-amber-900 dark:text-amber-200">
                  Firebase OAuth belum dikonfigurasi di Vercel (`VITE_FIREBASE_*` &amp;
                  `VITE_ADMIN_EMAIL`). Sementara, Anda dapat menguji alur secara lokal:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDemoLogin(false)}
                    className="min-h-[38px] rounded-xl bg-indigo-600 px-2 text-[11px] font-bold text-white"
                  >
                    Demo Pengguna
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoLogin(true)}
                    className="min-h-[38px] rounded-xl border border-slate-300 bg-white px-2 text-[11px] font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {session.isAdmin ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <UserCheck className="h-4 w-4 text-indigo-600" />
                  )}
                  <span className="truncate font-extrabold text-slate-900 dark:text-white">
                    {session.displayName}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      session.isAdmin
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                    }`}
                  >
                    {session.isAdmin ? 'ADMIN' : 'PENGGUNA'}
                  </span>
                </div>
                {session.email && (
                  <p className="truncate text-[10px] text-slate-500">{session.email}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar</span>
              </button>
            </div>

            {/* Form Kirim Saran (untuk Pengguna & juga bisa dipakai test) */}
            {!session.isAdmin && (
              <form
                onSubmit={(e) => void handleSubmit(e)}
                className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                  <MessageSquarePlus className="h-4 w-4 text-indigo-600" />
                  <span>Kirim Saran ke Admin</span>
                </div>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {Object.entries(CATEGORY_LABELS).map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Judul singkat saran / masukan"
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Tuliskan saran, masukan, atau kendala yang Anda alami..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[42px] w-full rounded-xl bg-indigo-600 font-bold text-white"
                >
                  Kirim Saran
                </button>
              </form>
            )}

            {/* Daftar Saran (Admin lihat semua, Pengguna lihat miliknya) */}
            <div className="space-y-2">
              <p className="font-bold text-slate-800 dark:text-slate-100">
                {session.isAdmin
                  ? `Kotak Saran Masuk (${feedbacks.length})`
                  : `Saran yang Anda Kirim (${feedbacks.length})`}
              </p>
              {loading ? (
                <p className="text-[11px] text-slate-500">Memuat daftar saran...</p>
              ) : feedbacks.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-[11px] text-slate-500 dark:border-slate-700">
                  Belum ada saran.
                </p>
              ) : (
                feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {CATEGORY_LABELS[fb.category]}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {STATUS_LABELS[fb.status]}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-white">{fb.title}</p>
                    <p className="whitespace-pre-line text-[11px] text-slate-600 dark:text-slate-300">
                      {fb.message}
                    </p>
                    {session.isAdmin && (
                      <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                        <span className="text-[10px] text-slate-500">
                          Dari: {fb.userName}
                        </span>
                        <div className="flex items-center gap-1">
                          <select
                            value={fb.status}
                            onChange={(e) => {
                              const nextSt = e.target.value as FeedbackStatus;
                              void updateFeedbackStatus(
                                fb.id,
                                nextSt,
                                session.mode
                              ).then(() => refreshFeedbacks(session));
                            }}
                            className="rounded-lg border border-slate-200 px-1.5 py-0.5 text-[10px] dark:border-slate-700 dark:bg-slate-800"
                          >
                            <option value="new">Baru</option>
                            <option value="reviewed">Ditinjau</option>
                            <option value="done">Selesai</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              void deleteFeedbackItem(fb.id, session.mode).then(() =>
                                refreshFeedbacks(session)
                              )
                            }
                            className="p-1 text-rose-500"
                            aria-label="Hapus saran"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
