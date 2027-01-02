import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  where,
  type Unsubscribe
} from 'firebase/firestore';
import { getFirestoreDb } from '@core/authAndFeedbackService';
import {
  MAX_GAME_DITO_PLAYERS,
  MIN_GAME_DITO_PLAYERS,
  executeGameDitoTurn,
  startNewGameDitoState
} from './gameDitoEngine';
import type {
  GameDitoInviteStatus,
  GameDitoLeaderboardEntry,
  GameDitoPlayState,
  GameDitoPlayerSlot,
  GameDitoRoom,
  PlayingCard
} from './types';

export const GAME_DITO_ROOMS_COLLECTION = 'game_dito_rooms';
export const GAME_DITO_LEADERBOARD_COLLECTION = 'game_dito_leaderboard';

function sanitizePlayStateForFirestore(
  state: GameDitoPlayState
): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    turnOrder: state.turnOrder,
    currentTurnIndex: state.currentTurnIndex,
    stock: state.stock,
    hands: state.hands,
    completedSets: state.completedSets,
    logs: state.logs.map((l) => {
      const entry: Record<string, unknown> = {
        id: l.id,
        askerEmail: l.askerEmail,
        askerName: l.askerName,
        targetEmail: l.targetEmail,
        targetName: l.targetName,
        card: l.card,
        success: l.success,
        drewCard: l.drewCard,
        createdAt: l.createdAt
      };
      if (l.completedRank) entry.completedRank = l.completedRank;
      return entry;
    }),
    winnerEmails: state.winnerEmails
  };
  if (state.lastDrawnCard && state.lastDrawnByEmail) {
    clean.lastDrawnCard = state.lastDrawnCard;
    clean.lastDrawnByEmail = state.lastDrawnByEmail;
  }
  if (state.finishedAt) {
    clean.finishedAt = state.finishedAt;
  }
  return clean;
}

export function subscribeMyGameDitoRooms(
  userEmail: string,
  onUpdate: (rooms: GameDitoRoom[]) => void,
  onError?: (err: string) => void
): Unsubscribe {
  const db = getFirestoreDb();
  const normalized = userEmail.trim().toLowerCase();
  if (!db || !normalized) {
    onUpdate([]);
    return () => undefined;
  }

  const q = query(
    collection(db, GAME_DITO_ROOMS_COLLECTION),
    where('invitedEmails', 'array-contains', normalized)
  );

  return onSnapshot(
    q,
    (snap) => {
      const list: GameDitoRoom[] = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<GameDitoRoom, 'id'>)
        }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onUpdate(list);
    },
    (err) => {
      onError?.(err.message);
    }
  );
}

export function subscribeGameDitoLeaderboard(
  onUpdate: (entries: GameDitoLeaderboardEntry[]) => void,
  onError?: (err: string) => void
): Unsubscribe {
  const db = getFirestoreDb();
  if (!db) {
    onUpdate([]);
    return () => undefined;
  }

  const q = query(
    collection(db, GAME_DITO_LEADERBOARD_COLLECTION),
    orderBy('wins', 'desc')
  );

  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs
        .map((d) => d.data() as GameDitoLeaderboardEntry)
        .sort(
          (a, b) =>
            b.wins - a.wins ||
            b.totalSets - a.totalSets ||
            a.gamesPlayed - b.gamesPlayed
        );
      onUpdate(rows);
    },
    (err) => {
      onError?.(err.message);
    }
  );
}

export async function createGameDitoRoom(input: {
  hostEmail: string;
  hostName: string;
  invitees: Array<{ email: string; name: string }>;
}): Promise<{ ok: boolean; roomId?: string; error?: string }> {
  const db = getFirestoreDb();
  if (!db) {
    return { ok: false, error: 'Koneksi server belum tersedia.' };
  }

  const hostEmail = input.hostEmail.trim().toLowerCase();
  const hostName = input.hostName.trim() || 'Host';

  // Cegah membuat lobby baru jika masih ada lobby / permainan aktif
  try {
    const existingSnap = await getDocs(
      query(
        collection(db, GAME_DITO_ROOMS_COLLECTION),
        where('invitedEmails', 'array-contains', hostEmail)
      )
    );
    const hasActive = existingSnap.docs.some((d) => {
      const st = (d.data() as { status?: string }).status;
      return st === 'lobby' || st === 'playing';
    });
    if (hasActive) {
      return {
        ok: false,
        error:
          'Lobby atau permainan aktif sudah ada. Selesaikan atau akhiri room tersebut sebelum membuat lobby baru.'
      };
    }
  } catch {
    // Lanjutkan jika query cek awal gagal sementara
  }

  const uniqueInvitees = new Map<string, string>();
  for (const inv of input.invitees) {
    const email = inv.email.trim().toLowerCase();
    if (!email || email === hostEmail) continue;
    uniqueInvitees.set(email, inv.name.trim() || 'Pemain Terdaftar');
  }

  if (uniqueInvitees.size < MIN_GAME_DITO_PLAYERS - 1) {
    return {
      ok: false,
      error: 'Undang minimal 1 teman terdaftar agar minimal ada 2 pemain.'
    };
  }
  if (uniqueInvitees.size + 1 > MAX_GAME_DITO_PLAYERS) {
    return {
      ok: false,
      error: `Maksimal ${MAX_GAME_DITO_PLAYERS} pemain (termasuk Anda) dalam 1 room.`
    };
  }

  const now = new Date().toISOString();
  const players: GameDitoPlayerSlot[] = [
    {
      email: hostEmail,
      name: hostName,
      inviteStatus: 'accepted',
      isHost: true
    },
    ...Array.from(uniqueInvitees.entries()).map(([email, name]) => ({
      email,
      name,
      inviteStatus: 'pending' as GameDitoInviteStatus,
      isHost: false
    }))
  ];

  const payload: Omit<GameDitoRoom, 'id'> = {
    gameId: 'game_dito',
    hostEmail,
    hostName,
    status: 'lobby',
    players,
    invitedEmails: players.map((p) => p.email),
    acceptedEmails: [hostEmail],
    playState: null,
    createdAt: now,
    updatedAt: now
  };

  try {
    const ref = await addDoc(collection(db, GAME_DITO_ROOMS_COLLECTION), payload);
    return { ok: true, roomId: ref.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal membuat room.'
    };
  }
}

export async function respondGameDitoInvite(
  roomId: string,
  userEmail: string,
  userName: string,
  decision: 'accepted' | 'declined'
): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, error: 'Koneksi server belum tersedia.' };

  const email = userEmail.trim().toLowerCase();
  const roomRef = doc(db, GAME_DITO_ROOMS_COLLECTION, roomId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) throw new Error('Room tidak ditemukan.');
      const room = snap.data() as Omit<GameDitoRoom, 'id'>;
      const updatedPlayers = room.players.map((p) =>
        p.email === email
          ? {
              ...p,
              name: userName.trim() || p.name,
              inviteStatus: decision
            }
          : p
      );
      const acceptedEmails = updatedPlayers
        .filter((p) => p.inviteStatus === 'accepted')
        .map((p) => p.email);

      tx.update(roomRef, {
        players: updatedPlayers,
        acceptedEmails,
        updatedAt: new Date().toISOString()
      });
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal merespons undangan.'
    };
  }
}

export async function startGameDitoRoom(
  roomId: string,
  requesterEmail: string
): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, error: 'Koneksi server belum tersedia.' };

  const email = requesterEmail.trim().toLowerCase();
  const roomRef = doc(db, GAME_DITO_ROOMS_COLLECTION, roomId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) throw new Error('Room tidak ditemukan.');
      const room = snap.data() as Omit<GameDitoRoom, 'id'>;

      if (room.status === 'playing') {
        throw new Error('Permainan sudah dimulai.');
      }

      const accepted = room.players.filter((p) => p.inviteStatus === 'accepted');
      const isAllowedStarter =
        room.hostEmail === email || accepted.some((p) => p.email === email);
      if (!isAllowedStarter) {
        throw new Error('Hanya host atau pemain yang sudah accept yang bisa memulai.');
      }

      const started = startNewGameDitoState(accepted);
      if (!started.ok || !started.state) {
        throw new Error(started.error ?? 'Gagal memulai permainan.');
      }

      tx.update(roomRef, {
        status: 'playing',
        playState: sanitizePlayStateForFirestore(started.state),
        updatedAt: new Date().toISOString()
      });
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal memulai permainan.'
    };
  }
}

export async function submitGameDitoTurn(
  roomId: string,
  askerEmail: string,
  targetEmail: string,
  card: PlayingCard
): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, error: 'Koneksi server belum tersedia.' };

  const roomRef = doc(db, GAME_DITO_ROOMS_COLLECTION, roomId);
  let finishedSnapshot: {
    players: GameDitoPlayerSlot[];
    playState: GameDitoPlayState;
  } | null = null;

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) throw new Error('Room tidak ditemukan.');
      const room = snap.data() as Omit<GameDitoRoom, 'id'>;

      if (room.status !== 'playing' || !room.playState) {
        throw new Error('Permainan belum dimulai atau sudah selesai.');
      }

      const playerNames: Record<string, string> = {};
      for (const p of room.players) {
        playerNames[p.email] = p.name;
      }

      const result = executeGameDitoTurn(
        room.playState,
        askerEmail,
        targetEmail,
        card,
        playerNames
      );
      if (!result.ok || !result.nextState) {
        throw new Error(result.error ?? 'Langkah tidak valid.');
      }

      const isOver = Boolean(result.nextState.finishedAt);
      tx.update(roomRef, {
        status: isOver ? 'finished' : 'playing',
        playState: sanitizePlayStateForFirestore(result.nextState),
        updatedAt: new Date().toISOString()
      });

      if (isOver) {
        finishedSnapshot = {
          players: room.players,
          playState: result.nextState
        };
      }
    });

    if (finishedSnapshot) {
      await recordGameDitoLeaderboardResults(finishedSnapshot);
    }

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim langkah.'
    };
  }
}

async function recordGameDitoLeaderboardResults(snapshot: {
  players: GameDitoPlayerSlot[];
  playState: GameDitoPlayState;
}): Promise<void> {
  const db = getFirestoreDb();
  if (!db) return;

  const now = new Date().toISOString();
  const winnerSet = new Set(snapshot.playState.winnerEmails);

  for (const email of snapshot.playState.turnOrder) {
    const slot = snapshot.players.find((p) => p.email === email);
    const name = slot?.name || email.split('@')[0];
    const setsCount = snapshot.playState.completedSets[email]?.length ?? 0;
    const isWin = winnerSet.has(email) ? 1 : 0;

    const lbRef = doc(db, GAME_DITO_LEADERBOARD_COLLECTION, email);
    try {
      await runTransaction(db, async (tx) => {
        const existing = await tx.get(lbRef);
        if (!existing.exists()) {
          tx.set(lbRef, {
            email,
            name,
            gamesPlayed: 1,
            wins: isWin,
            totalSets: setsCount,
            updatedAt: now
          });
        } else {
          const prev = existing.data() as GameDitoLeaderboardEntry;
          tx.update(lbRef, {
            name,
            gamesPlayed: (prev.gamesPlayed ?? 0) + 1,
            wins: (prev.wins ?? 0) + isWin,
            totalSets: (prev.totalSets ?? 0) + setsCount,
            updatedAt: now
          });
        }
      });
    } catch {
      // Abaikan jika gagal update salah satu entri leaderboard
    }
  }
}

export async function deleteGameDitoRoom(
  roomId: string
): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, error: 'Koneksi server belum tersedia.' };
  try {
    await deleteDoc(doc(db, GAME_DITO_ROOMS_COLLECTION, roomId));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghapus lobby.'
    };
  }
}

export async function abortGameDitoRoom(
  roomId: string,
  requesterName: string
): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  if (!db) return { ok: false, error: 'Koneksi server belum tersedia.' };
  try {
    const ref = doc(db, GAME_DITO_ROOMS_COLLECTION, roomId);
    const snap = await getDoc(ref);
    if (!snap.exists()) return { ok: false, error: 'Room tidak ditemukan.' };
    await updateDoc(ref, {
      status: 'aborted',
      abortedByName: requesterName.trim() || 'Pemain',
      playState: null,
      updatedAt: new Date().toISOString()
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menghentikan permainan.'
    };
  }
}

export async function upsertGameDitoPlayerProfile(
  emailInput: string,
  nameInput: string,
  isAdmin: boolean = false
): Promise<{ ok: boolean; error?: string }> {
  const db = getFirestoreDb();
  const email = emailInput.trim().toLowerCase();
  const name = nameInput.trim();
  if (!db || !email || !name) {
    return { ok: false, error: 'Data profil tidak lengkap.' };
  }

  const lbRef = doc(db, GAME_DITO_LEADERBOARD_COLLECTION, email);
  const now = new Date().toISOString();
  try {
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(lbRef);
      if (!existing.exists()) {
        tx.set(lbRef, {
          email,
          name,
          isAdmin,
          gamesPlayed: 0,
          wins: 0,
          totalSets: 0,
          updatedAt: now
        });
      } else {
        const prev = existing.data() as GameDitoLeaderboardEntry;
        tx.update(lbRef, {
          name,
          isAdmin: isAdmin || Boolean(prev.isAdmin),
          updatedAt: now
        });
      }
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Gagal menyimpan username.'
    };
  }
}
