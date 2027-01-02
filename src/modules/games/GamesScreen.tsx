import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Crown,
  Gamepad2,
  LogIn,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCheck,
  Users,
  X
} from 'lucide-react';
import {
  grantOrEnableUserGameAccess,
  loadAdminFeedbacks,
  loadAllowedUsers,
  replyToFeedback,
  signInWithGoogleOAuth,
  submitPublicFeedback,
  subscribeFirebaseAuth,
  updateAllowedUserGameAccess,
  updateAllowedUserNote,
  updateFeedbackStatus,
  type AllowedUserEmail,
  type AuthUserSession,
  type FeedbackItem
} from '@core/authAndFeedbackService';
import { APP_INVITE_URL } from '@core/InviteButton';
import { copyTextToClipboard } from '@shared/ui/clipboard';
import {
  CARD_RANKS,
  MAX_GAME_DITO_PLAYERS,
  MIN_GAME_DITO_PLAYERS,
  SUIT_META,
  TURN_LOG_TTL_MS,
  buildInvitationShareMessage,
  filterActiveTurnLogs,
  formatCardLabel,
  getAskableCardsForRank,
  getAskableRanks,
  getPlayerColorClass
} from './gameDitoEngine';
import {
  abortGameDitoRoom,
  createGameDitoRoom,
  deleteGameDitoRoom,
  respondGameDitoInvite,
  startGameDitoRoom,
  subscribeGameDitoLeaderboard,
  subscribeMyGameDitoRooms,
  submitGameDitoTurn,
  upsertGameDitoPlayerProfile
} from './gameDitoFirestoreService';
import type {
  CardRank,
  CardSuit,
  GameDitoLeaderboardEntry,
  GameDitoRoom,
  PlayingCard
} from './types';

type GamesTab = 'play' | 'leaderboard' | 'rules';

function sortHand(cards: readonly PlayingCard[]): PlayingCard[] {
  const rankIdx = new Map(CARD_RANKS.map((r, i) => [r, i]));
  return [...cards].sort(
    (a, b) =>
      (rankIdx.get(a.rank) ?? 0) - (rankIdx.get(b.rank) ?? 0) ||
      a.suit.localeCompare(b.suit)
  );
}

export function GamesScreen() {
  const [session, setSession] = useState<AuthUserSession | null>(null);
  const [activeTab, setActiveTab] = useState<GamesTab>('play');
  const [rooms, setRooms] = useState<GameDitoRoom[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<GameDitoLeaderboardEntry[]>([]);
  const [allowedUsers, setAllowedUsers] = useState<AllowedUserEmail[]>([]);
  const [selectedInvitees, setSelectedInvitees] = useState<string[]>([]);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [busyAction, setBusyAction] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Turn selection state
  const [targetEmail, setTargetEmail] = useState('');
  const [selectedRank, setSelectedRank] = useState<CardRank | ''>('');
  const [selectedSuit, setSelectedSuit] = useState<CardSuit | ''>('');

  // Quick request & login state (untuk pengguna baru langsung di Kumpulan Game)
  const [reqUsername, setReqUsername] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);
  const [savedRequestedEmail, setSavedRequestedEmail] = useState<string>(() => {
    try {
      return window.localStorage.getItem('wellbeing_game_req_email') ?? '';
    } catch {
      return '';
    }
  });

  // Admin panel state di dalam Kumpulan Game
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [adminGameRequests, setAdminGameRequests] = useState<FeedbackItem[]>([]);

  useEffect(() => {
    const unsub = subscribeFirebaseAuth((user) => {
      setSession(user);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const myEmail = (session?.email ?? '').trim().toLowerCase();
  const isAdmin = Boolean(session?.isAdmin);
  const hasGameAccess = Boolean(isAdmin || session?.canPlayGames);
  const [customUsername, setCustomUsername] = useState('');
  const [editingUsername, setEditingUsername] = useState(false);
  const [usernameDraft, setUsernameDraft] = useState('');
  const [savingUsername, setSavingUsername] = useState(false);
  const [editingAdminUserId, setEditingAdminUserId] = useState<string | null>(null);
  const [adminNameDraft, setAdminNameDraft] = useState('');

  useEffect(() => {
    if (!myEmail) {
      setCustomUsername('');
      return;
    }
    try {
      const saved = window.localStorage.getItem(`wellbeing_game_username_v1_${myEmail}`) ?? '';
      setCustomUsername(saved.trim());
    } catch {
      setCustomUsername('');
    }
  }, [myEmail]);

  const myName =
    customUsername.trim() || session?.displayName?.trim() || 'Pemain';
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!myEmail || !hasGameAccess) return;
    // Pastikan profil (termasuk Admin) tercatat agar dapat diundang pemain lain & memakai username terbaru
    void upsertGameDitoPlayerProfile(myEmail, myName, isAdmin);
  }, [myEmail, myName, isAdmin, hasGameAccess]);

  useEffect(() => {
    if (!myEmail) {
      setRooms([]);
      return;
    }
    const unsubRooms = subscribeMyGameDitoRooms(myEmail, (nextRooms) => {
      setRooms(nextRooms);
      setSelectedRoomId((prev) => {
        if (prev && nextRooms.some((r) => r.id === prev)) return prev;
        const active = nextRooms.find((r) => r.status === 'playing' || r.status === 'lobby');
        return active?.id ?? nextRooms[0]?.id ?? null;
      });
    });
    const unsubLb = subscribeGameDitoLeaderboard(setLeaderboard);

    void loadAllowedUsers().then(setAllowedUsers);
    if (session?.isAdmin) {
      void loadAdminFeedbacks().then((items) =>
        setAdminGameRequests(
          items.filter((x) => x.category === 'game_access_request')
        )
      );
    }

    return () => {
      unsubRooms();
      unsubLb();
    };
  }, [myEmail, session?.isAdmin]);

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId]
  );

  const pendingInvites = useMemo(
    () =>
      rooms.filter(
        (r) =>
          r.status === 'lobby' &&
          r.players.some(
            (p) => p.email === myEmail && p.inviteStatus === 'pending'
          )
      ),
    [rooms, myEmail]
  );

  const hasActiveRoom = useMemo(
    () => rooms.some((r) => r.status === 'lobby' || r.status === 'playing'),
    [rooms]
  );

  const playState = activeRoom?.playState ?? null;
  const activeLogs = useMemo(
    () =>
      activeRoom?.status === 'playing' && playState
        ? filterActiveTurnLogs(playState.logs, nowMs)
        : [],
    [activeRoom?.status, playState, nowMs]
  );

  useEffect(() => {
    if (activeRoom?.status !== 'playing') return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [activeRoom?.status]);
  const isParticipant = Boolean(
    playState && playState.turnOrder.includes(myEmail)
  );
  const isSpectator = Boolean(
    activeRoom &&
      (activeRoom.status === 'playing' || activeRoom.status === 'finished') &&
      playState &&
      !isParticipant &&
      activeRoom.invitedEmails.includes(myEmail)
  );
  const myHand = useMemo(
    () => sortHand(playState?.hands[myEmail] ?? []),
    [playState, myEmail]
  );

  const currentTurnEmail =
    playState && playState.turnOrder.length > 0
      ? playState.turnOrder[playState.currentTurnIndex]
      : '';
  const isMyTurn =
    activeRoom?.status === 'playing' && currentTurnEmail === myEmail;

  const askableRanks = useMemo(() => getAskableRanks(myHand), [myHand]);
  const askableCards = useMemo(
    () => (selectedRank ? getAskableCardsForRank(myHand, selectedRank) : []),
    [myHand, selectedRank]
  );

  // Reset invalid selections when hand or room changes
  useEffect(() => {
    if (selectedRank && !askableRanks.includes(selectedRank)) {
      setSelectedRank('');
      setSelectedSuit('');
    }
  }, [askableRanks, selectedRank]);

  useEffect(() => {
    if (
      selectedRank &&
      selectedSuit &&
      !askableCards.some((c) => c.suit === selectedSuit)
    ) {
      setSelectedSuit('');
    }
  }, [askableCards, selectedRank, selectedSuit]);

  const opponentsInGame = useMemo(() => {
    if (!activeRoom || !playState) return [];
    return playState.turnOrder
      .filter((email) => email !== myEmail)
      .map((email) => {
        const slot = activeRoom.players.find((p) => p.email === email);
        return {
          email,
          name: slot?.name ?? email.split('@')[0],
          cardCount: playState.hands[email]?.length ?? 0,
          sets: playState.completedSets[email] ?? []
        };
      });
  }, [activeRoom, playState, myEmail]);

  const invitableUsers = useMemo(() => {
    const map = new Map<
      string,
      { email: string; name: string; canPlayGames: boolean; isAdmin: boolean }
    >();
    for (const u of allowedUsers) {
      const email = u.email.trim().toLowerCase();
      if (!email || email === myEmail) continue;
      if (!u.canPlayGames) continue;
      map.set(email, {
        email,
        name: u.note?.trim() || 'Pemain Terdaftar',
        canPlayGames: true,
        isAdmin: false
      });
    }
    for (const lb of leaderboard) {
      const email = lb.email.trim().toLowerCase();
      if (!email || email === myEmail) continue;
      const existing = map.get(email);
      map.set(email, {
        email,
        name: lb.name?.trim() || existing?.name || 'Pemain Terdaftar',
        canPlayGames: true,
        isAdmin: Boolean(lb.isAdmin)
      });
    }
    return Array.from(map.values()).sort(
      (a, b) => Number(b.isAdmin) - Number(a.isAdmin) || a.name.localeCompare(b.name)
    );
  }, [allowedUsers, leaderboard, myEmail]);

  const handleCopyInviteText = async () => {
    const msg = buildInvitationShareMessage(APP_INVITE_URL, myName);
    const ok = await copyTextToClipboard(msg);
    setToast(
      ok
        ? 'Pesan undangan tersalin! Kirimkan ke teman Anda.'
        : 'Gagal menyalin pesan undangan.'
    );
  };

  const handleCreateRoom = async () => {
    if (!myEmail || creatingRoom) return;
    setCreatingRoom(true);
    const invitees = selectedInvitees.map((email) => {
      const user = invitableUsers.find((u) => u.email === email);
      return {
        email,
        name: user?.name || 'Pemain Terdaftar'
      };
    });
    const res = await createGameDitoRoom({
      hostEmail: myEmail,
      hostName: myName,
      invitees
    });
    setCreatingRoom(false);
    if (!res.ok) {
      setToast(res.error ?? 'Gagal membuat room.');
      return;
    }
    setSelectedInvitees([]);
    setShowCreateForm(false);
    if (res.roomId) setSelectedRoomId(res.roomId);
    setToast('Room dibuat & undangan terkirim ke pemain yang dipilih!');
  };

  const handleRespondInvite = async (
    roomId: string,
    decision: 'accepted' | 'declined'
  ) => {
    if (!myEmail || busyAction) return;
    setBusyAction(true);
    const res = await respondGameDitoInvite(roomId, myEmail, myName, decision);
    setBusyAction(false);
    if (!res.ok) {
      setToast(res.error ?? 'Gagal merespons undangan.');
      return;
    }
    setToast(
      decision === 'accepted'
        ? 'Undangan diterima! Menunggu permainan dimulai.'
        : 'Undangan ditolak.'
    );
  };

  const handleStartGame = async (roomId: string) => {
    if (!myEmail || busyAction) return;
    setBusyAction(true);
    const res = await startGameDitoRoom(roomId, myEmail);
    setBusyAction(false);
    if (!res.ok) {
      setToast(res.error ?? 'Gagal memulai game.');
      return;
    }
    setToast('Kartu dikocok & dibagikan! Permainan dimulai.');
  };

  const handleAskCard = async () => {
    if (!activeRoom || !targetEmail || !selectedRank || !selectedSuit || busyAction) {
      return;
    }
    setBusyAction(true);
    const res = await submitGameDitoTurn(activeRoom.id, myEmail, targetEmail, {
      rank: selectedRank,
      suit: selectedSuit
    });
    setBusyAction(false);
    if (!res.ok) {
      setToast(res.error ?? 'Gagal mengirim tebakan.');
      return;
    }
    setSelectedSuit('');
  };

  return (
    <div className="space-y-4 pb-8">
      {toast && (
        <div className="rounded-xl border border-fuchsia-300 bg-fuchsia-50 px-3 py-2 text-xs font-semibold text-fuchsia-900 dark:border-fuchsia-800 dark:bg-fuchsia-950/50 dark:text-fuchsia-200">
          {toast}
        </div>
      )}

      {/* Header Kumpulan Game */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-600 text-white">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Game Dito (Kartu Remi)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Koleksi Game Multiplayer &bull; 2–{MAX_GAME_DITO_PLAYERS} Pemain
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyInviteText()}
            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-fuchsia-300 bg-fuchsia-50 px-3 text-[11px] font-bold text-fuchsia-800 active:bg-fuchsia-100 dark:border-fuchsia-800 dark:bg-fuchsia-950/40 dark:text-fuchsia-200"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Salin Undangan</span>
          </button>
        </div>

        {/* Sub-tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              ['play', 'Lobby & Main'],
              ['leaderboard', 'Leaderboard'],
              ['rules', 'Aturan Main']
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition ${
                activeTab === id
                  ? 'bg-white text-fuchsia-700 shadow-sm dark:bg-slate-900 dark:text-fuchsia-300'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB: ATURAN MAIN */}
      {activeTab === 'rules' && (
        <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Aturan Game Dito
          </h3>
          <ul className="list-disc space-y-1.5 pl-4">
            <li>
              Menggunakan <strong>52 kartu remi standar tanpa Joker</strong> (tidak ada kartu ganda).
            </li>
            <li>
              Dimainkan oleh <strong>2 sampai 7 pemain</strong>; setiap pemain mendapat{' '}
              <strong>7 kartu</strong> di awal setelah dikocok acak, dan sisanya menjadi{' '}
              <strong>kartu cangkul</strong>.
            </li>
            <li>
              Urutan giliran ditentukan secara <strong>acak di awal</strong> dan berputar periodik.
            </li>
            <li>
              Pada giliran Anda, pilih <strong>1 pemain lawan</strong> dan tebak{' '}
              <strong>1 kartu spesifik</strong> (Angka/J/Q/K/A + Diamond/Club/Heart/Spade).
            </li>
            <li>
              <strong>Syarat Bertanya:</strong> Anda hanya boleh menanyakan angka/huruf yang{' '}
              <strong>sudah Anda pegang</strong> minimal 1 buah, dan{' '}
              <strong>tidak boleh</strong> menanyakan jenis kartu yang sudah ada di tangan Anda.
            </li>
            <li>
              Jika lawan <strong>punya</strong> kartu tersebut, kartunya diberikan ke Anda dan Anda{' '}
              <strong>boleh menebak lagi</strong> ke siapa saja.
            </li>
            <li>
              Jika lawan <strong>tidak punya</strong>, Anda wajib{' '}
              <strong>ambil 1 kartu cangkul</strong> (jika kartu cangkul habis, tidak perlu
              cangkul) dan giliran berpindah ke pemain berikutnya.
            </li>
            <li>
              Jika Anda mengumpulkan <strong>4 kartu dengan angka/huruf yang sama</strong>{' '}
              (Diamond, Club, Heart, Spade), paket 4 kartu tersebut otomatis terbuka di meja.
              Pemenang adalah pemain dengan <strong>paket 4-sama terbanyak</strong>.
            </li>
          </ul>
        </section>
      )}

      {/* TAB: LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Leaderboard Server Game Dito
            </h3>
          </div>
          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Belum ada data kemenangan tercatat di server. Selesaikan 1 permainan untuk mengisi
              leaderboard!
            </p>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((entry, idx) => (
                <div
                  key={entry.email}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5 text-xs dark:border-slate-800"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg font-bold ${
                        idx === 0
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">{entry.name}</p>
                      <p className="text-[10px] text-slate-500">{entry.gamesPlayed}x main</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-fuchsia-700 dark:text-fuchsia-300">
                      {entry.wins} Menang
                    </p>
                    <p className="text-[10px] text-slate-500">{entry.totalSets} paket 4-sama</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: LOBBY & MAIN */}
      {activeTab === 'play' && !session && (
        <div className="space-y-3">
          {/* Opsi 1: Langsung Login jika sudah di-ACC */}
          <section className="space-y-2.5 rounded-2xl border border-fuchsia-200 bg-fuchsia-50/60 p-4 text-xs dark:border-fuchsia-900/60 dark:bg-fuchsia-950/25">
            <p className="font-bold text-fuchsia-950 dark:text-fuchsia-200">
              {savedRequestedEmail
                ? `Sudah Di-ACC Admin? Silakan Login (${savedRequestedEmail})`
                : 'Sudah Punya Akses / Di-ACC Admin?'}
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Masuk dengan akun Google Anda agar langsung bisa bermain Game Dito.
            </p>
            <button
              type="button"
              disabled={loginBusy}
              onClick={async () => {
                setLoginBusy(true);
                const res = await signInWithGoogleOAuth();
                setLoginBusy(false);
                if (!res.ok) {
                  setToast(res.error ?? 'Gagal login Google.');
                  return;
                }
                if (res.session) {
                  setSession(res.session);
                  setToast('Berhasil login! Selamat bermain.');
                }
              }}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-fuchsia-600 text-xs font-bold text-white active:bg-fuchsia-700 disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              <span>{loginBusy ? 'Membuka Login Google...' : 'Login Google & Mulai Main'}</span>
            </button>
          </section>

          {/* Opsi 2: Request Akses langsung di Kumpulan Game */}
          <section className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
            <p className="font-bold text-slate-900 dark:text-white">
              Belum Terdaftar? Ajukan Akses Main Game
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Isi Username dan Email Google Anda untuk dikirim ke Admin agar segera di-ACC.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const name = reqUsername.trim();
                const email = reqEmail.trim().toLowerCase();
                if (!name) {
                  setToast('Masukkan Username / Nama Anda.');
                  return;
                }
                if (!email || !email.includes('@')) {
                  setToast('Masukkan alamat Email Google yang valid.');
                  return;
                }
                setReqSubmitting(true);
                const res = await submitPublicFeedback({
                  senderName: name,
                  senderEmail: email,
                  category: 'game_access_request',
                  title: `Request Akses Game: ${name}`,
                  message: `Permohonan akses main Game Dito oleh ${name} (${email}).`
                });
                setReqSubmitting(false);
                if (!res.ok) {
                  setToast(res.error ?? 'Gagal mengirim request.');
                  return;
                }
                try {
                  window.localStorage.setItem('wellbeing_game_req_email', email);
                } catch {
                  // Abaikan jika storage terbatas
                }
                setSavedRequestedEmail(email);
                setReqUsername('');
                setReqEmail('');
                setToast('Request terkirim ke Admin! Setelah di-ACC, ketuk Login Google di atas.');
              }}
              className="space-y-2"
            >
              <input
                type="text"
                value={reqUsername}
                onChange={(e) => setReqUsername(e.target.value)}
                placeholder="Username / Nama panggilan Anda (wajib)"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <input
                type="email"
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
                placeholder="Email Google Anda (wajib)"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={reqSubmitting}
                className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>
                  {reqSubmitting ? 'Mengirim...' : 'Kirim Request Akses Main Game'}
                </span>
              </button>
            </form>
          </section>
        </div>
      )}

      {activeTab === 'play' && session && !hasGameAccess && (
        <section className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/25 dark:text-amber-200">
          <p className="font-bold">Menunggu Izin Akses Main Game dari Admin</p>
          <p>
            Akun <strong>{myName}</strong> sudah login, namun belum memiliki izin{' '}
            <strong>Akses Main Game</strong>. Ketuk tombol di bawah untuk mengirim request ke Admin.
          </p>
          <button
            type="button"
            disabled={reqSubmitting}
            onClick={async () => {
              setReqSubmitting(true);
              const res = await submitPublicFeedback({
                senderName: myName,
                senderEmail: myEmail,
                category: 'game_access_request',
                title: `Request Akses Game: ${myName}`,
                message: `Permohonan akses main Game Dito oleh ${myName} (${myEmail}).`
              });
              setReqSubmitting(false);
              setToast(
                res.ok
                  ? 'Request terkirim! Tunggu Admin ACC.'
                  : (res.error ?? 'Gagal mengirim request.')
              );
            }}
            className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-fuchsia-600 text-xs font-bold text-white disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{reqSubmitting ? 'Mengirim...' : 'Ajukan Akses Main Game Sekarang'}</span>
          </button>
        </section>
      )}

      {activeTab === 'play' && session && hasGameAccess && (
        <div className="space-y-4">
          {/* Profil Username Pemain (Bisa diubah pemain maupun Admin) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase text-slate-500">
                  Username Anda di Game {isAdmin ? '(Admin)' : ''}
                </p>
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {myName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUsernameDraft(myName);
                  setEditingUsername((v) => !v);
                }}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Pencil className="h-3 w-3" />
                <span>{editingUsername ? 'Batal' : 'Ubah Username'}</span>
              </button>
            </div>

            {editingUsername && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const clean = usernameDraft.trim();
                  if (!clean) {
                    setToast('Username tidak boleh kosong.');
                    return;
                  }
                  setSavingUsername(true);
                  try {
                    window.localStorage.setItem(
                      `wellbeing_game_username_v1_${myEmail}`,
                      clean
                    );
                  } catch {
                    // Abaikan jika localStorage terbatas
                  }
                  setCustomUsername(clean);
                  await upsertGameDitoPlayerProfile(myEmail, clean, isAdmin);
                  const myRecord = allowedUsers.find(
                    (u) => u.email.trim().toLowerCase() === myEmail
                  );
                  if (myRecord) {
                    await updateAllowedUserNote(myRecord.id, clean);
                  }
                  setSavingUsername(false);
                  setEditingUsername(false);
                  setToast(`Username diubah menjadi "${clean}".`);
                }}
                className="mt-2.5 flex gap-1.5"
              >
                <input
                  type="text"
                  value={usernameDraft}
                  onChange={(e) => setUsernameDraft(e.target.value)}
                  placeholder="Masukkan username baru..."
                  className="min-h-[38px] flex-1 rounded-xl border border-slate-200 px-3 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={savingUsername}
                  className="min-h-[38px] rounded-xl bg-fuchsia-600 px-3 text-xs font-bold text-white disabled:opacity-50"
                >
                  {savingUsername ? '...' : 'Simpan'}
                </button>
              </form>
            )}
          </section>

          {/* Panel Admin: Kelola Request & Akun Pemain Game langsung di aplikasi game */}
          {isAdmin && (
            <section className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/20">
              <button
                type="button"
                onClick={() => setAdminPanelOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-left font-bold text-indigo-950 dark:text-indigo-200"
              >
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                  <span>
                    Admin: Kelola Akun &amp; Request Pemain (
                    {adminGameRequests.filter((r) => r.status === 'new').length} baru)
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-indigo-600">
                  {adminPanelOpen ? 'Tutup' : 'Buka'}
                </span>
              </button>

              {adminPanelOpen && (
                <div className="mt-3 space-y-3 border-t border-indigo-200/70 pt-3 dark:border-indigo-900/50">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                        Request Akses Main Game
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          void loadAdminFeedbacks().then((items) =>
                            setAdminGameRequests(
                              items.filter((x) => x.category === 'game_access_request')
                            )
                          );
                          void loadAllowedUsers().then(setAllowedUsers);
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Muat Ulang</span>
                      </button>
                    </div>
                    {adminGameRequests.length === 0 ? (
                      <p className="text-[11px] text-slate-500">Belum ada request masuk.</p>
                    ) : (
                      <div className="max-h-44 space-y-1.5 overflow-y-auto">
                        {adminGameRequests.map((fb) => (
                          <div
                            key={fb.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-2 dark:bg-slate-900"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold text-slate-900 dark:text-white">
                                {fb.senderName} ({fb.status})
                              </p>
                              <p className="truncate text-[10px] text-slate-500">
                                {fb.senderEmail || '-'}
                              </p>
                            </div>
                            {fb.senderEmail && fb.status !== 'done' && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await grantOrEnableUserGameAccess(
                                      fb.senderEmail!,
                                      fb.senderName
                                    );
                                    if (!res.ok) {
                                      setToast(res.error ?? 'Gagal ACC pemain.');
                                      return;
                                    }
                                    await updateFeedbackStatus(fb.id, 'done');
                                    await replyToFeedback(
                                      fb.id,
                                      'Akses Main Game sudah di-ACC! Silakan login Google di Kumpulan Game.'
                                    );
                                    setToast(`Akses game diaktifkan untuk ${fb.senderName}.`);
                                    const [reqs, users] = await Promise.all([
                                      loadAdminFeedbacks(),
                                      loadAllowedUsers()
                                    ]);
                                    setAdminGameRequests(
                                      reqs.filter((x) => x.category === 'game_access_request')
                                    );
                                    setAllowedUsers(users);
                                  }}
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white"
                                >
                                  ACC Game
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await updateFeedbackStatus(fb.id, 'rejected');
                                    const reqs = await loadAdminFeedbacks();
                                    setAdminGameRequests(
                                      reqs.filter((x) => x.category === 'game_access_request')
                                    );
                                  }}
                                  className="rounded-lg border border-rose-300 px-2 py-1 text-[10px] font-bold text-rose-700"
                                >
                                  Tolak
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-800 dark:text-slate-200">
                      Kelola Akses Pemain Terdaftar
                    </p>
                    <div className="max-h-48 space-y-1.5 overflow-y-auto">
                      {allowedUsers
                        .filter((u) => u.email.trim().toLowerCase() !== myEmail)
                        .map((u) => (
                          <div
                            key={u.id}
                            className="space-y-1.5 rounded-xl bg-white px-2.5 py-2 dark:bg-slate-900"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <p className="truncate font-semibold text-slate-900 dark:text-white">
                                  {u.note?.trim() || u.email}
                                </p>
                                <p className="truncate text-[10px] text-slate-500">{u.email}</p>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (editingAdminUserId === u.id) {
                                      setEditingAdminUserId(null);
                                    } else {
                                      setEditingAdminUserId(u.id);
                                      setAdminNameDraft(u.note?.trim() || '');
                                    }
                                  }}
                                  className="rounded-lg border border-slate-300 px-2 py-1 text-[10px] font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                                >
                                  Ubah Nama
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await updateAllowedUserGameAccess(
                                      u.id,
                                      !u.canPlayGames
                                    );
                                    if (!res.ok) {
                                      setToast(res.error ?? 'Gagal mengubah akses.');
                                      return;
                                    }
                                    const users = await loadAllowedUsers();
                                    setAllowedUsers(users);
                                  }}
                                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                                    u.canPlayGames
                                      ? 'bg-fuchsia-600 text-white'
                                      : 'border border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                                  }`}
                                >
                                  {u.canPlayGames ? 'Game: Aktif' : 'Game: Nonaktif'}
                                </button>
                              </div>
                            </div>
                            {editingAdminUserId === u.id && (
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={adminNameDraft}
                                  onChange={(e) => setAdminNameDraft(e.target.value)}
                                  placeholder="Username pemain..."
                                  className="min-h-[34px] flex-1 rounded-lg border border-slate-200 px-2.5 text-[11px] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const clean = adminNameDraft.trim();
                                    if (!clean) return;
                                    await updateAllowedUserNote(u.id, clean);
                                    await upsertGameDitoPlayerProfile(u.email, clean, false);
                                    setEditingAdminUserId(null);
                                    const users = await loadAllowedUsers();
                                    setAllowedUsers(users);
                                    setToast(`Username diubah menjadi "${clean}".`);
                                  }}
                                  className="rounded-lg bg-indigo-600 px-2.5 text-[10px] font-bold text-white"
                                >
                                  Simpan
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
          {/* Undangan Masuk */}
          {pendingInvites.length > 0 && (
            <section className="space-y-2 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-800 dark:bg-amber-950/30">
              <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                Undangan Bermain Masuk ({pendingInvites.length})
              </p>
              {pendingInvites.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-2.5 text-xs dark:bg-slate-900"
                >
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">
                      Ajakan dari {inv.hostName}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {inv.acceptedEmails.length}/{inv.players.length} pemain sudah accept
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleRespondInvite(inv.id, 'accepted')}
                      className="flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11px] font-bold text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleRespondInvite(inv.id, 'declined')}
                      className="flex min-h-[38px] items-center gap-1 rounded-lg border border-rose-300 px-2.5 text-[11px] font-bold text-rose-700 dark:border-rose-800 dark:text-rose-300"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Tolak</span>
                    </button>
                  </div>
                </div>
              ))}
            </section>
          )}

          {/* Tombol Buat Room / Pilih Room */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={hasActiveRoom}
              onClick={() => setShowCreateForm((v) => !v)}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-fuchsia-600 px-4 text-xs font-bold text-white active:bg-fuchsia-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              <span>
                {hasActiveRoom
                  ? 'Lobby / Game Aktif Sudah Ada'
                  : showCreateForm
                    ? 'Tutup Form Undang'
                    : 'Buat Room & Undang Teman'}
              </span>
            </button>

            {rooms.length > 0 && (
              <select
                value={selectedRoomId ?? ''}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900"
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.hostName} (
                    {r.status === 'lobby'
                      ? 'Lobby'
                      : r.status === 'playing'
                        ? 'Sedang Main'
                        : r.status === 'aborted'
                          ? 'Dihentikan'
                          : 'Selesai'}
                    )
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Form Undang Pemain Terdaftar */}
          {showCreateForm && (
            <section className="space-y-3 rounded-2xl border border-fuchsia-200 bg-white p-4 dark:border-fuchsia-900/50 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                  Pilih Pemain Terdaftar (1–{MAX_GAME_DITO_PLAYERS - 1} teman)
                </h3>
                <button
                  type="button"
                  onClick={() => void loadAllowedUsers().then(setAllowedUsers)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-fuchsia-600"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Muat Ulang</span>
                </button>
              </div>

              {invitableUsers.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Belum ada email teman lain yang terdaftar. Gunakan tombol{' '}
                  <strong>Salin Undangan</strong> di atas untuk mengajak teman mendaftar, lalu ACC
                  email mereka di panel Admin.
                </p>
              ) : (
                <div className="max-h-52 space-y-1.5 overflow-y-auto">
                  {invitableUsers.map((u) => {
                    const email = u.email;
                    const checked = selectedInvitees.includes(email);
                    return (
                      <label
                        key={email}
                        className="flex min-h-[42px] cursor-pointer items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"
                      >
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">
                            {u.name}{' '}
                            {u.isAdmin ? (
                              <span className="ml-1 rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                                Admin
                              </span>
                            ) : (
                              u.canPlayGames && (
                                <span className="ml-1 rounded bg-fuchsia-50 px-1.5 py-0.5 text-[9px] font-bold text-fuchsia-700 dark:bg-fuchsia-950/50 dark:text-fuchsia-300">
                                  Akses Game
                                </span>
                              )
                            )}
                          </p>
                          {isAdmin && (
                            <p className="text-[10px] text-slate-500">{email}</p>
                          )}
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              if (selectedInvitees.length >= MAX_GAME_DITO_PLAYERS - 1) {
                                setToast(`Maksimal ${MAX_GAME_DITO_PLAYERS} pemain dalam 1 game.`);
                                return;
                              }
                              setSelectedInvitees((prev) => [...prev, email]);
                            } else {
                              setSelectedInvitees((prev) => prev.filter((x) => x !== email));
                            }
                          }}
                          className="h-4 w-4 accent-fuchsia-600"
                        />
                      </label>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                disabled={creatingRoom || selectedInvitees.length === 0}
                onClick={() => void handleCreateRoom()}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-fuchsia-600 text-xs font-bold text-white disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>
                  {creatingRoom
                    ? 'Mengirim Undangan...'
                    : `Kirim Undangan (${selectedInvitees.length} Pemain)`}
                </span>
              </button>
            </section>
          )}

          {/* LOBBY VIEW */}
          {activeRoom && activeRoom.status === 'lobby' && (
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-fuchsia-600" />
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    Lobby Room ({activeRoom.acceptedEmails.length}/{activeRoom.players.length}{' '}
                    Accept)
                  </h3>
                </div>
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  Host: {activeRoom.hostName}
                </span>
              </div>

              <div className="space-y-1.5">
                {activeRoom.players.map((p) => (
                  <div
                    key={p.email}
                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <UserCheck
                        className={`h-4 w-4 ${
                          p.inviteStatus === 'accepted'
                            ? 'text-emerald-600'
                            : p.inviteStatus === 'declined'
                            ? 'text-rose-500'
                            : 'text-amber-500'
                        }`}
                      />
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">
                          {p.name} {p.isHost ? '(Host)' : ''}
                        </p>
                        {isAdmin && (
                          <p className="text-[10px] text-slate-500">{p.email}</p>
                        )}
                      </div>
                    </div>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                        p.inviteStatus === 'accepted'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : p.inviteStatus === 'declined'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                      }`}
                    >
                      {p.inviteStatus === 'accepted'
                        ? 'Sudah Accept'
                        : p.inviteStatus === 'declined'
                        ? 'Ditolak'
                        : 'Menunggu'}
                    </span>
                  </div>
                ))}
              </div>

              {(activeRoom.hostEmail === myEmail ||
                activeRoom.acceptedEmails.includes(myEmail)) && (
                <button
                  type="button"
                  disabled={
                    busyAction ||
                    activeRoom.acceptedEmails.length < MIN_GAME_DITO_PLAYERS ||
                    activeRoom.acceptedEmails.length > MAX_GAME_DITO_PLAYERS
                  }
                  onClick={() => void handleStartGame(activeRoom.id)}
                  className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  <span>
                    Mulai Game ({activeRoom.acceptedEmails.length} Pemain Siap)
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={busyAction}
                onClick={async () => {
                  setBusyAction(true);
                  const res = await deleteGameDitoRoom(activeRoom.id);
                  setBusyAction(false);
                  if (!res.ok) {
                    setToast(res.error ?? 'Gagal menghapus lobby.');
                    return;
                  }
                  setToast('Lobby berhasil dihapus.');
                }}
                className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50/60 text-xs font-bold text-rose-700 active:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Lobby</span>
              </button>
            </section>
          )}

          {/* ACTIVE GAME VIEW */}
          {activeRoom && activeRoom.status === 'playing' && playState && (
            <div className="space-y-3">
              {/* Info Meja & Giliran */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-500">
                    Giliran Sekarang
                  </p>
                  <p className="text-sm font-bold text-fuchsia-700 dark:text-fuchsia-300">
                    {isMyTurn
                      ? 'Giliran Anda!'
                      : activeRoom.players.find((p) => p.email === currentTurnEmail)?.name ??
                        currentTurnEmail}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-100 px-3 py-1.5 text-right dark:bg-slate-800">
                  <p className="text-[10px] text-slate-500">Kartu Cangkul</p>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {playState.stock.length} kartu
                  </p>
                </div>
              </div>

              {/* Mode Spectator vs Pemain */}
              {isSpectator ? (
                <section className="space-y-3 rounded-2xl border border-sky-300 bg-sky-50/50 p-3.5 dark:border-sky-800 dark:bg-sky-950/25">
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-sky-900 dark:text-sky-200">
                      Mode Spectator (Penonton)
                    </p>
                    <p className="text-[11px] text-sky-800/80 dark:text-sky-300/80">
                      Anda tidak bergabung sebelum game dimulai, sehingga Anda dapat melihat kartu
                      seluruh pemain dan log permintaan secara langsung.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {playState.turnOrder.map((email) => {
                      const slot = activeRoom.players.find((p) => p.email === email);
                      const pHand = sortHand(playState.hands[email] ?? []);
                      const pSets = playState.completedSets[email] ?? [];
                      const isTurn = email === currentTurnEmail;
                      return (
                        <div
                          key={email}
                          className={`space-y-1.5 rounded-xl border p-2.5 text-xs ${
                            isTurn
                              ? 'border-fuchsia-400 bg-white dark:border-fuchsia-700 dark:bg-slate-900'
                              : 'border-slate-200 bg-white/90 dark:border-slate-800 dark:bg-slate-900/80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-bold text-slate-900 dark:text-white">
                              {slot?.name ?? email.split('@')[0]} ({pHand.length} kartu)
                              {isTurn ? ' · Giliran' : ''}
                            </p>
                            <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                              Paket 4: {pSets.length > 0 ? pSets.join(', ') : '-'}
                            </span>
                          </div>
                          {pHand.length === 0 ? (
                            <p className="text-[11px] text-slate-500">Tidak ada kartu di tangan.</p>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {pHand.map((card) => {
                                const suit = SUIT_META[card.suit];
                                return (
                                  <div
                                    key={`${email}-${card.rank}-${card.suit}`}
                                    className={`flex min-w-[40px] flex-col items-center rounded-lg border px-1.5 py-1 text-[11px] font-bold ${
                                      suit.isRed
                                        ? 'border-rose-200 bg-rose-50/70 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300'
                                        : 'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                                    }`}
                                  >
                                    <span>{card.rank}</span>
                                    <span className="text-xs leading-none">{suit.symbol}</span>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              ) : (
                <>
                  {/* Lawan & Paket 4-Sama Terbuka (Kartu lawan tetap tersembunyi) */}
                  <div className="grid grid-cols-2 gap-2">
                    {opponentsInGame.map((opp) => {
                      const isTheirTurn = opp.email === currentTurnEmail;
                      return (
                        <div
                          key={opp.email}
                          className={`rounded-xl border p-2.5 text-xs ${
                            isTheirTurn
                              ? 'border-fuchsia-400 bg-fuchsia-50/50 dark:border-fuchsia-700 dark:bg-fuchsia-950/30'
                              : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                          }`}
                        >
                          <p className="flex items-center gap-1.5 truncate font-bold text-slate-900 dark:text-white">
                            <span
                              className={`inline-block h-2.5 w-2.5 shrink-0 rounded-xs ${getPlayerColorClass(
                                playState.turnOrder,
                                opp.email
                              )}`}
                            />
                            <span className="truncate">{opp.name}</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Sisa kartu: <strong>{opp.cardCount}</strong>
                          </p>
                          <p className="mt-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                            Paket 4: {opp.sets.length > 0 ? opp.sets.join(', ') : '-'}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Kartu yang Baru Dicangkul (Khusus untuk yang mencangkul) */}
                  {playState.lastDrawnByEmail === myEmail && playState.lastDrawnCard && (
                    <section className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/70 p-3 dark:border-amber-800 dark:bg-amber-950/30">
                      <div>
                        <p className="text-[11px] font-bold text-amber-900 dark:text-amber-200">
                          Kartu yang Baru Anda Cangkul
                        </p>
                        <p className="text-[10px] text-amber-800/80 dark:text-amber-300/80">
                          Sudah otomatis masuk ke daftar kartu Anda di bawah
                        </p>
                      </div>
                      {(() => {
                        const suit = SUIT_META[playState.lastDrawnCard.suit];
                        return (
                          <div
                            className={`flex min-w-[54px] flex-col items-center rounded-xl border px-2.5 py-1.5 text-xs font-bold shadow-xs ${
                              suit.isRed
                                ? 'border-rose-300 bg-white text-rose-700 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300'
                                : 'border-slate-300 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white'
                            }`}
                          >
                            <span>{playState.lastDrawnCard.rank}</span>
                            <span className="text-sm leading-none">{suit.symbol}</span>
                          </div>
                        );
                      })()}
                    </section>
                  )}

                  {/* Kartu Saya (Privat) */}
                  <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between text-xs">
                      <p className="font-bold text-slate-900 dark:text-white">
                        Kartu di Tangan Anda ({myHand.length})
                      </p>
                      <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Paket 4 Anda:{' '}
                        {(playState.completedSets[myEmail] ?? []).length > 0
                          ? playState.completedSets[myEmail].join(', ')
                          : '-'}
                      </p>
                    </div>

                    {myHand.length === 0 ? (
                      <p className="text-xs text-slate-500">Tangan Anda kosong.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {myHand.map((card) => {
                          const suit = SUIT_META[card.suit];
                          return (
                            <div
                              key={`${card.rank}-${card.suit}`}
                              className={`flex min-w-[46px] flex-col items-center rounded-xl border px-2 py-1.5 text-xs font-bold shadow-sm ${
                                suit.isRed
                                  ? 'border-rose-200 bg-rose-50/70 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300'
                                  : 'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                              }`}
                            >
                              <span>{card.rank}</span>
                              <span className="text-sm leading-none">{suit.symbol}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </>
              )}

              {/* Panel Tebak Kartu (Hanya aktif saat giliran Anda) */}
              {isMyTurn && (
                <section className="space-y-3 rounded-2xl border border-fuchsia-300 bg-fuchsia-50/40 p-3.5 dark:border-fuchsia-800 dark:bg-fuchsia-950/20">
                  <h3 className="text-xs font-bold text-fuchsia-900 dark:text-fuchsia-200">
                    Tanya Kartu ke Pemain Lain
                  </h3>

                  <div>
                    <p className="mb-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      1. Pilih Pemain Lawan:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {opponentsInGame.map((opp) => (
                        <button
                          key={opp.email}
                          type="button"
                          onClick={() => setTargetEmail(opp.email)}
                          className={`min-h-[38px] rounded-xl px-3 text-xs font-bold ${
                            targetEmail === opp.email
                              ? 'bg-fuchsia-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {opp.name} ({opp.cardCount})
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      2. Pilih Angka / Huruf (yang Anda punya):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {askableRanks.map((rank) => (
                        <button
                          key={rank}
                          type="button"
                          onClick={() => {
                            setSelectedRank(rank);
                            setSelectedSuit('');
                          }}
                          className={`min-h-[38px] min-w-[40px] rounded-xl px-2.5 text-xs font-bold ${
                            selectedRank === rank
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {rank}
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedRank && (
                    <div>
                      <p className="mb-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        3. Pilih Jenis yang Belum Anda Pegang:
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {askableCards.map((card) => {
                          const suit = SUIT_META[card.suit];
                          return (
                            <button
                              key={card.suit}
                              type="button"
                              onClick={() => setSelectedSuit(card.suit)}
                              className={`min-h-[42px] rounded-xl px-3 text-xs font-bold ${
                                selectedSuit === card.suit
                                  ? 'bg-emerald-600 text-white'
                                  : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                              }`}
                            >
                              {card.rank} {suit.symbol} ({suit.label})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      busyAction || !targetEmail || !selectedRank || !selectedSuit
                    }
                    onClick={() => void handleAskCard()}
                    className="flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-fuchsia-600 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {selectedRank && selectedSuit
                        ? `Tanya: Punya ${formatCardLabel({
                            rank: selectedRank,
                            suit: selectedSuit
                          })}?`
                        : 'Pilih Lawan, Angka, & Jenis'}
                    </span>
                  </button>
                </section>
              )}

              {/* Riwayat Langkah (Bertahan 30 detik, tiap user punya kotak warna) */}
              {activeLogs.length > 0 && (
                <section className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-[11px] dark:border-slate-800 dark:bg-slate-900">
                  <p className="font-bold text-slate-900 dark:text-white">
                    Log Langkah Terbaru (Hilang Otomatis 30 Detik)
                  </p>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto">
                    {activeLogs.map((log) => {
                      const remainSec = Math.max(
                        1,
                        Math.ceil(
                          (TURN_LOG_TTL_MS - (nowMs - Date.parse(log.createdAt))) / 1000
                        )
                      );
                      const askerColor = getPlayerColorClass(
                        playState.turnOrder,
                        log.askerEmail
                      );
                      const targetColor = getPlayerColorClass(
                        playState.turnOrder,
                        log.targetEmail
                      );
                      return (
                        <p
                          key={log.id}
                          className="flex flex-wrap items-center gap-1 text-slate-600 dark:text-slate-300"
                        >
                          <span
                            className={`inline-block h-2.5 w-2.5 shrink-0 rounded-xs ${askerColor}`}
                          />
                          <strong>{log.askerName}</strong>
                          <span>tanya</span>
                          <span
                            className={`inline-block h-2.5 w-2.5 shrink-0 rounded-xs ${targetColor}`}
                          />
                          <strong>{log.targetName}</strong>
                          <span>({formatCardLabel(log.card)}) &rarr;</span>
                          {log.success ? (
                            <span className="font-bold text-emerald-600">
                              BENAR!{log.completedRank ? ` (Paket 4 ${log.completedRank} turun!)` : ''}
                            </span>
                          ) : (
                            <span className="font-semibold text-amber-600">
                              Tidak punya{log.drewCard ? ' (cangkul 1 kartu)' : ' (cangkul habis)'}
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">({remainSec}d)</span>
                        </p>
                      );
                    })}
                  </div>
                </section>
              )}

              <button
                type="button"
                disabled={busyAction}
                onClick={() => void abortGameDitoRoom(activeRoom.id, myName)}
                className="min-h-[42px] w-full rounded-xl border border-rose-300 bg-rose-50/60 py-2 text-xs font-bold text-rose-700 active:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
              >
                Hentikan Game (Semua Keluar &amp; Tidak Masuk Leaderboard)
              </button>
            </div>
          )}

          {/* GAME ABORTED VIEW */}
          {activeRoom && activeRoom.status === 'aborted' && (
            <section className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 text-xs text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/25 dark:text-rose-200">
              <p className="font-bold">Permainan Dihentikan</p>
              <p>
                Dihentikan oleh <strong>{activeRoom.abortedByName || 'Pemain'}</strong>. Permainan
                tidak selesai sehingga tidak dicatat ke Leaderboard.
              </p>
            </section>
          )}

          {/* GAME FINISHED VIEW (Rekap Paket 4-Sama; tanpa log ulang) */}
          {activeRoom && activeRoom.status === 'finished' && playState && (
            <section className="space-y-3 rounded-2xl border border-emerald-300 bg-emerald-50/60 p-4 text-xs dark:border-emerald-800 dark:bg-emerald-950/30">
              <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200">
                <Crown className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-bold">
                  Permainan Selesai! Rekap Paket 4-Sama
                </h3>
              </div>
              <p className="font-bold text-slate-900 dark:text-white">
                Pemenang:{' '}
                {playState.winnerEmails
                  .map(
                    (em) =>
                      activeRoom.players.find((p) => p.email === em)?.name ?? 'Pemain'
                  )
                  .join(', ')}
              </p>
              <div className="space-y-1">
                {[...playState.turnOrder]
                  .sort(
                    (a, b) =>
                      (playState.completedSets[b]?.length ?? 0) -
                      (playState.completedSets[a]?.length ?? 0)
                  )
                  .map((email) => {
                    const name =
                      activeRoom.players.find((p) => p.email === email)?.name ?? 'Pemain';
                    const sets = playState.completedSets[email] ?? [];
                    return (
                      <div
                        key={email}
                        className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 dark:bg-slate-900"
                      >
                        <span className="flex items-center gap-1.5 font-semibold">
                          <span
                            className={`inline-block h-2.5 w-2.5 rounded-xs ${getPlayerColorClass(
                              playState.turnOrder,
                              email
                            )}`}
                          />
                          <span>{name}</span>
                        </span>
                        <span className="flex items-center gap-1 font-bold text-fuchsia-700 dark:text-fuchsia-300">
                          <Award className="h-3.5 w-3.5" />
                          {sets.length} paket ({sets.join(', ') || '-'})
                        </span>
                      </div>
                    );
                  })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
