import { useEffect, useState } from 'react';
import {
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageSquarePlus,
  Reply,
  ShieldCheck,
  Trash2,
  UserPlus
} from 'lucide-react';
import { BottomSheet } from '@shared/ui/BottomSheet';
import {
  addAllowedUserEmail,
  deleteFeedbackItem,
  hideReplyForUser,
  isFirebaseConfigured,
  loadAdminFeedbacks,
  loadAllowedUsers,
  loadRepliesForEmail,
  removeAllowedUserEmail,
  replyToFeedback,
  signInWithGoogleOAuth,
  signOutAccount,
  submitPublicFeedback,
  updateFeedbackStatus,
  type AllowedUserEmail,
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
  account_request: 'Request Daftar Akun (Akses Buku)',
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
  const [tab, setTab] = useState<'feedback' | 'account'>('feedback');
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [allowedUsers, setAllowedUsers] = useState<AllowedUserEmail[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Public Feedback / Account Request Form
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [category, setCategory] = useState<FeedbackCategory>('improvement');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  // Cek Balasan Admin (untuk pengguna)
  const [lookupEmail, setLookupEmail] = useState('');
  const [userReplies, setUserReplies] = useState<FeedbackItem[]>([]);

  // Admin Whitelist & Reply drafts
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserNote, setNewUserNote] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const refreshAdminData = async (activeSession: AuthUserSession | null) => {
    if (!activeSession?.isAdmin) {
      setFeedbacks([]);
      setAllowedUsers([]);
      return;
    }
    setLoading(true);
    const [fbList, usrList] = await Promise.all([
      loadAdminFeedbacks(),
      loadAllowedUsers()
    ]);
    setFeedbacks(fbList);
    setAllowedUsers(usrList);
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      void refreshAdminData(session);
      if (session?.email && !lookupEmail) {
        setLookupEmail(session.email);
        void loadRepliesForEmail(session.email).then(setUserReplies);
      }
    }
  }, [open, session]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const handleGoogleLogin = async () => {
    setError(null);
    const res = await signInWithGoogleOAuth();
    if (!res.ok) {
      setError(res.error ?? 'Gagal login Google OAuth.');
      return;
    }
    if (res.session) {
      onSessionChange(res.session);
      setToast(
        res.session.isAdmin
          ? 'Berhasil masuk sebagai Admin.'
          : 'Berhasil masuk dengan akun akses khusus.'
      );
    }
  };

  const handleLogout = async () => {
    await signOutAccount();
    onSessionChange(null);
    setFeedbacks([]);
    setAllowedUsers([]);
    setToast('Berhasil keluar akun.');
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const submittedEmail = senderEmail.trim().toLowerCase();
    const res = await submitPublicFeedback({
      senderName,
      senderEmail: submittedEmail || undefined,
      category,
      title,
      message
    });
    if (!res.ok) {
      setError(res.error ?? 'Gagal mengirim pesan.');
      return;
    }
    if (submittedEmail) {
      setLookupEmail(submittedEmail);
    }
    setSenderName('');
    setSenderEmail('');
    setTitle('');
    setMessage('');
    setToast(
      category === 'account_request'
        ? 'Request akun dikirim ke Admin! Cek balasan secara berkala atau lewat email.'
        : 'Saran berhasil dikirim ke Admin!'
    );
    if (session?.isAdmin) {
      await refreshAdminData(session);
    }
  };

  const handleCheckReplies = async (e: React.FormEvent) => {
    e.preventDefault();
    const list = await loadRepliesForEmail(lookupEmail);
    setUserReplies(list);
    if (list.length === 0) {
      setToast('Belum ada balasan Admin untuk email tersebut.');
    }
  };

  const handleAddAllowedUser = async (
    emailToAdd: string,
    noteToAdd?: string
  ) => {
    setError(null);
    const res = await addAllowedUserEmail(emailToAdd, noteToAdd);
    if (!res.ok) {
      setError(res.error ?? 'Gagal menambah pengguna.');
      return;
    }
    setToast('Email pengguna ditambahkan ke daftar akses buku terkunci.');
    await refreshAdminData(session);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Kotak Saran, Request Akun & Akses"
    >
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('feedback')}
            className={`min-h-[36px] rounded-xl text-[11px] font-bold ${
              tab === 'feedback'
                ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Saran &amp; Request Akun
          </button>
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`min-h-[36px] rounded-xl text-[11px] font-bold ${
              tab === 'account'
                ? 'bg-white text-indigo-700 shadow-2xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {session?.isAdmin ? 'Admin & Pengguna' : 'Login Akses Khusus'}
          </button>
        </div>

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

        {/* TAB 1: KOTAK SARAN & REQUEST AKUN (TANPA LOGIN) */}
        {tab === 'feedback' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => void handleSubmitFeedback(e)}
              className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                <MessageSquarePlus className="h-4 w-4 text-indigo-600" />
                <span>Kirim Saran atau Request Daftar Akun</span>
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
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Nama Anda (opsional — kosongkan jika anonim)"
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder={
                  category === 'account_request'
                    ? 'Email Google Anda (wajib untuk didaftarkan Admin)'
                    : 'Email (opsional — isi jika ingin dibalas Admin)'
                }
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Judul singkat pesan / permintaan"
                className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tuliskan saran, kendala, atau alasan permohonan akses buku..."
                className="w-full rounded-xl border border-slate-200 p-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                className="min-h-[42px] w-full rounded-xl bg-indigo-600 font-bold text-white"
              >
                {category === 'account_request'
                  ? 'Kirim Request Akun ke Admin'
                  : 'Kirim Saran'}
              </button>
            </form>

            {/* Histori Balasan Admin (Bisa Dihapus oleh Pengguna) */}
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
              <p className="font-bold text-slate-900 dark:text-white">
                Cek Balasan dari Admin
              </p>
              <form
                onSubmit={(e) => void handleCheckReplies(e)}
                className="flex gap-1.5"
              >
                <input
                  type="email"
                  value={lookupEmail}
                  onChange={(e) => setLookupEmail(e.target.value)}
                  placeholder="Masukkan email yang Anda kirimkan"
                  className="min-h-[36px] flex-1 rounded-xl border border-slate-200 bg-white px-3 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="submit"
                  className="min-h-[36px] rounded-xl bg-slate-900 px-3 text-[11px] font-bold text-white dark:bg-indigo-600"
                >
                  Cek
                </button>
              </form>

              {userReplies.length > 0 && (
                <div className="space-y-2 pt-1">
                  {userReplies.map((r) => (
                    <div
                      key={r.id}
                      className="space-y-1.5 rounded-xl border border-indigo-200 bg-white p-3 dark:border-indigo-900/50 dark:bg-slate-900"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold text-slate-900 dark:text-white">
                          Re: {r.title}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void hideReplyForUser(r.id).then(() => {
                              setUserReplies((prev) =>
                                prev.filter((x) => x.id !== r.id)
                              );
                              setToast('Histori balasan dihapus.');
                            })
                          }
                          className="p-1 text-rose-500"
                          aria-label="Hapus histori balasan"
                          title="Hapus histori balasan"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="whitespace-pre-line rounded-lg bg-indigo-50/70 p-2 text-[11px] text-indigo-950 dark:bg-indigo-950/30 dark:text-indigo-200">
                        {r.adminReply}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: AKUN & KELOLA PENGGUNA (GOOGLE OAUTH) */}
        {tab === 'account' && (
          <div className="space-y-3">
            {!session ? (
              <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="font-bold text-slate-900 dark:text-white">
                  Login Akun Khusus (Google OAuth)
                </p>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  Siapa pun dapat mencoba login dengan email Google, tetapi hanya{' '}
                  <strong>Admin</strong> dan <strong>email yang didaftarkan Admin</strong>{' '}
                  yang akunnya disimpan dan dapat membuka buku terkunci. Email lain tidak
                  akan disimpan.
                </p>

                {!firebaseReady && (
                  <p className="rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                    Firebase OAuth belum dikonfigurasi (`VITE_FIREBASE_*` &amp;
                    `VITE_ADMIN_EMAIL`).
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => void handleGoogleLogin()}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 font-bold text-white"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Masuk dengan Google</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {session.isAdmin ? (
                        <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Lock className="h-4 w-4 text-indigo-600" />
                      )}
                      <span className="truncate font-extrabold text-slate-900 dark:text-white">
                        {session.displayName}
                      </span>
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        {session.isAdmin ? 'ADMIN' : 'AKSES KHUSUS'}
                      </span>
                    </div>
                    <p className="truncate text-[10px] text-slate-500">{session.email}</p>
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

                {!session.isAdmin && (
                  <p className="rounded-xl bg-emerald-50 p-3 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200">
                    Akun Anda terdaftar untuk membuka buku-buku khusus yang terkunci di
                    Perpustakaan Buku.
                  </p>
                )}

                {session.isAdmin && (
                  <>
                    {/* Kelola Pengguna Khusus (Whitelist Email) */}
                    <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                        <UserPlus className="h-4 w-4 text-emerald-600" />
                        <span>Kelola Pengguna (Akses Buku Terkunci)</span>
                      </div>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleAddAllowedUser(newUserEmail, newUserNote).then(() => {
                            setNewUserEmail('');
                            setNewUserNote('');
                          });
                        }}
                        className="space-y-1.5"
                      >
                        <input
                          type="email"
                          value={newUserEmail}
                          onChange={(e) => setNewUserEmail(e.target.value)}
                          placeholder="Email Google pengguna yang diizinkan"
                          className="min-h-[36px] w-full rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={newUserNote}
                            onChange={(e) => setNewUserNote(e.target.value)}
                            placeholder="Catatan / nama (opsional)"
                            className="min-h-[36px] flex-1 rounded-xl border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <button
                            type="submit"
                            className="min-h-[36px] rounded-xl bg-emerald-600 px-3 text-[11px] font-bold text-white"
                          >
                            Tambah
                          </button>
                        </div>
                      </form>

                      {allowedUsers.length === 0 ? (
                        <p className="text-[11px] text-slate-500">
                          Belum ada email pengguna tambahan yang didaftarkan.
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {allowedUsers.map((u) => (
                            <div
                              key={u.id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900 dark:text-white">
                                  {u.email}
                                </p>
                                {u.note && (
                                  <p className="truncate text-[10px] text-slate-500">
                                    {u.note}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  void removeAllowedUserEmail(u.id).then(() =>
                                    refreshAdminData(session)
                                  )
                                }
                                className="p-1 text-rose-500"
                                aria-label={`Hapus ${u.email}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Kotak Saran & Request Masuk (Hanya Admin) */}
                    <div className="space-y-2">
                      <p className="font-bold text-slate-800 dark:text-slate-100">
                        Kotak Saran &amp; Request Masuk ({feedbacks.length})
                      </p>
                      {loading ? (
                        <p className="text-[11px] text-slate-500">Memuat saran...</p>
                      ) : feedbacks.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-200 p-3 text-center text-[11px] text-slate-500 dark:border-slate-700">
                          Belum ada saran atau request masuk.
                        </p>
                      ) : (
                        feedbacks.map((fb) => (
                          <div
                            key={fb.id}
                            className="space-y-2 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                                {CATEGORY_LABELS[fb.category]}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {STATUS_LABELS[fb.status]}
                              </span>
                            </div>
                            <p className="font-bold text-slate-900 dark:text-white">
                              {fb.title}
                            </p>
                            <p className="whitespace-pre-line text-[11px] text-slate-600 dark:text-slate-300">
                              {fb.message}
                            </p>
                            {fb.senderEmail && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-semibold text-slate-500">
                                  Email: {fb.senderEmail}
                                </span>
                                {fb.category === 'account_request' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleAddAllowedUser(
                                        fb.senderEmail!,
                                        fb.senderName
                                      )
                                    }
                                    className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white"
                                  >
                                    + Daftarkan Email
                                  </button>
                                )}
                                <a
                                  href={`mailto:${encodeURIComponent(
                                    fb.senderEmail
                                  )}?subject=${encodeURIComponent(
                                    `Re: [Wellbeing Hub] ${fb.title}`
                                  )}&body=${encodeURIComponent(
                                    `Halo ${fb.senderName},\n\nMenanggapi pesan Anda ("${fb.title}"):\n`
                                  )}`}
                                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white"
                                >
                                  <Mail className="h-3 w-3" />
                                  <span>Balas via Email</span>
                                </a>
                              </div>
                            )}

                            {fb.adminReply && (
                              <p className="rounded-lg bg-indigo-50/70 p-2 text-[11px] text-indigo-950 dark:bg-indigo-950/30 dark:text-indigo-200">
                                <strong>Balasan In-App:</strong> {fb.adminReply}
                              </p>
                            )}

                            {/* Form Balasan In-App Admin */}
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={replyDrafts[fb.id] ?? ''}
                                onChange={(e) =>
                                  setReplyDrafts((prev) => ({
                                    ...prev,
                                    [fb.id]: e.target.value
                                  }))
                                }
                                placeholder="Tulis balasan in-app..."
                                className="min-h-[32px] flex-1 rounded-lg border border-slate-200 px-2 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  void replyToFeedback(
                                    fb.id,
                                    replyDrafts[fb.id] ?? ''
                                  ).then((res) => {
                                    if (!res.ok) {
                                      setError(res.error ?? 'Gagal membalas.');
                                      return;
                                    }
                                    setReplyDrafts((prev) => ({ ...prev, [fb.id]: '' }));
                                    setToast('Balasan tersimpan.');
                                    void refreshAdminData(session);
                                  })
                                }
                                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg bg-indigo-600 px-2.5 text-[10px] font-bold text-white"
                              >
                                <Reply className="h-3 w-3" />
                                <span>Balas</span>
                              </button>
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                              <span className="text-[10px] text-slate-500">
                                Pengirim: {fb.senderName}
                              </span>
                              <div className="flex items-center gap-1">
                                <select
                                  value={fb.status}
                                  onChange={(e) => {
                                    const nextSt = e.target.value as FeedbackStatus;
                                    void updateFeedbackStatus(fb.id, nextSt).then(() =>
                                      refreshAdminData(session)
                                    );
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
                                    void deleteFeedbackItem(fb.id).then(() =>
                                      refreshAdminData(session)
                                    )
                                  }
                                  className="p-1 text-rose-500"
                                  aria-label="Hapus pesan atau saran"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
