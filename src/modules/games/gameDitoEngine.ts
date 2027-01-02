import type {
  CardRank,
  CardSuit,
  GameDitoPlayState,
  GameDitoPlayerSlot,
  GameDitoTurnLog,
  PlayingCard
} from './types';

export const CARD_RANKS: readonly CardRank[] = [
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
  'A'
] as const;

export const CARD_SUITS: readonly CardSuit[] = [
  'diamond',
  'clover',
  'love',
  'padung'
] as const;

export const SUIT_META: Record<
  CardSuit,
  { label: string; symbol: string; isRed: boolean }
> = {
  diamond: { label: 'Diamond', symbol: '♦', isRed: true },
  clover: { label: 'Club', symbol: '♣', isRed: false },
  love: { label: 'Heart', symbol: '♥', isRed: true },
  padung: { label: 'Spade', symbol: '♠', isRed: false }
};

export const INITIAL_HAND_SIZE = 7;
export const MIN_GAME_DITO_PLAYERS = 2;
export const MAX_GAME_DITO_PLAYERS = Math.floor((4 * 13) / INITIAL_HAND_SIZE); // 7 pemain
export const TURN_LOG_TTL_MS = 30_000; // 30 detik

export const PLAYER_COLOR_CLASSES = [
  'bg-rose-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-violet-500',
  'bg-cyan-500',
  'bg-pink-500'
] as const;

export function getPlayerColorClass(
  turnOrder: readonly string[],
  email: string
): string {
  const idx = turnOrder.indexOf(email.trim().toLowerCase());
  if (idx < 0) return 'bg-slate-400';
  return PLAYER_COLOR_CLASSES[idx % PLAYER_COLOR_CLASSES.length];
}

export function filterActiveTurnLogs(
  logs: readonly GameDitoTurnLog[],
  nowMs: number = Date.now(),
  ttlMs: number = TURN_LOG_TTL_MS
): GameDitoTurnLog[] {
  return logs.filter((log) => {
    const createdMs = Date.parse(log.createdAt);
    if (!Number.isFinite(createdMs)) return false;
    return nowMs - createdMs <= ttlMs;
  });
}

export function cardKey(card: PlayingCard): string {
  return `${card.rank}:${card.suit}`;
}

export function formatCardLabel(card: PlayingCard): string {
  const suit = SUIT_META[card.suit];
  return `${card.rank} ${suit.symbol} (${suit.label})`;
}

export function createDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const rank of CARD_RANKS) {
    for (const suit of CARD_SUITS) {
      deck.push({ rank, suit });
    }
  }
  return deck;
}

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function extractCompletedSets(hand: readonly PlayingCard[]): {
  remainingHand: PlayingCard[];
  newSets: CardRank[];
} {
  const counts = new Map<CardRank, number>();
  for (const card of hand) {
    counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);
  }

  const newSets: CardRank[] = [];
  for (const [rank, count] of counts.entries()) {
    if (count === 4) {
      newSets.push(rank);
    }
  }

  if (newSets.length === 0) {
    return { remainingHand: [...hand], newSets: [] };
  }

  const setLookup = new Set(newSets);
  return {
    remainingHand: hand.filter((c) => !setLookup.has(c.rank)),
    newSets
  };
}

export function getAskableRanks(hand: readonly PlayingCard[]): CardRank[] {
  const present = new Set(hand.map((c) => c.rank));
  return CARD_RANKS.filter((r) => present.has(r));
}

export function getAskableCardsForRank(
  hand: readonly PlayingCard[],
  rank: CardRank
): PlayingCard[] {
  const hasRank = hand.some((c) => c.rank === rank);
  if (!hasRank) return [];

  const ownedSuits = new Set(
    hand.filter((c) => c.rank === rank).map((c) => c.suit)
  );
  return CARD_SUITS.filter((s) => !ownedSuits.has(s)).map((suit) => ({
    rank,
    suit
  }));
}

export function canPlayerAskCard(
  hand: readonly PlayingCard[],
  targetCard: PlayingCard
): { ok: boolean; error?: string } {
  const hasRank = hand.some((c) => c.rank === targetCard.rank);
  if (!hasRank) {
    return {
      ok: false,
      error: `Kamu harus punya minimal 1 kartu ${targetCard.rank} untuk meminta ${targetCard.rank}.`
    };
  }
  const alreadyOwns = hand.some(
    (c) => c.rank === targetCard.rank && c.suit === targetCard.suit
  );
  if (alreadyOwns) {
    return {
      ok: false,
      error: `Kamu sudah memegang ${formatCardLabel(targetCard)} di tanganmu.`
    };
  }
  return { ok: true };
}

export function startNewGameDitoState(
  acceptedPlayers: readonly Pick<GameDitoPlayerSlot, 'email' | 'name'>[],
  rng: () => number = Math.random
): { ok: boolean; state?: GameDitoPlayState; error?: string } {
  if (acceptedPlayers.length < MIN_GAME_DITO_PLAYERS) {
    return {
      ok: false,
      error: `Minimal ${MIN_GAME_DITO_PLAYERS} pemain yang sudah accept untuk memulai game.`
    };
  }
  if (acceptedPlayers.length > MAX_GAME_DITO_PLAYERS) {
    return {
      ok: false,
      error: `Maksimal ${MAX_GAME_DITO_PLAYERS} pemain agar setiap pemain mendapat 7 kartu.`
    };
  }

  const deck = shuffleArray(createDeck(), rng);
  const turnOrder = shuffleArray(
    acceptedPlayers.map((p) => p.email.trim().toLowerCase()),
    rng
  );

  const hands: Record<string, PlayingCard[]> = {};
  const completedSets: Record<string, CardRank[]> = {};
  let cursor = 0;

  for (const email of turnOrder) {
    const dealt = deck.slice(cursor, cursor + INITIAL_HAND_SIZE);
    cursor += INITIAL_HAND_SIZE;
    const extracted = extractCompletedSets(dealt);
    hands[email] = extracted.remainingHand;
    completedSets[email] = extracted.newSets;
  }

  const stock = deck.slice(cursor);

  return {
    ok: true,
    state: {
      turnOrder,
      currentTurnIndex: 0,
      stock,
      hands,
      completedSets,
      logs: [],
      winnerEmails: []
    }
  };
}

function advanceTurnToActivePlayer(
  turnOrder: readonly string[],
  startIndex: number,
  hands: Record<string, PlayingCard[]>,
  stock: PlayingCard[]
): number {
  const n = turnOrder.length;
  if (n === 0) return 0;

  for (let offset = 0; offset < n; offset++) {
    const idx = (startIndex + offset) % n;
    const email = turnOrder[idx];
    if ((hands[email]?.length ?? 0) > 0) {
      return idx;
    }
    if (stock.length > 0) {
      // Jika tangan pemain kosong tetapi kartu cangkul masih ada, ia ambil 1 kartu cangkul
      const drawn = stock.shift()!;
      hands[email] = [drawn];
      return idx;
    }
  }
  return startIndex % n;
}

export function computeWinners(
  completedSets: Record<string, CardRank[]>
): string[] {
  let maxSets = -1;
  let winners: string[] = [];
  for (const [email, sets] of Object.entries(completedSets)) {
    const count = sets.length;
    if (count > maxSets) {
      maxSets = count;
      winners = [email];
    } else if (count === maxSets) {
      winners.push(email);
    }
  }
  return winners;
}

export function executeGameDitoTurn(
  prevState: GameDitoPlayState,
  askerEmailRaw: string,
  targetEmailRaw: string,
  requestedCard: PlayingCard,
  playerNames: Record<string, string>,
  nowIso: string = new Date().toISOString()
): { ok: boolean; nextState?: GameDitoPlayState; error?: string } {
  if (prevState.finishedAt) {
    return { ok: false, error: 'Permainan sudah selesai.' };
  }

  const askerEmail = askerEmailRaw.trim().toLowerCase();
  const targetEmail = targetEmailRaw.trim().toLowerCase();
  const currentEmail = prevState.turnOrder[prevState.currentTurnIndex];

  if (askerEmail !== currentEmail) {
    return { ok: false, error: 'Belum giliranmu untuk bertanya.' };
  }
  if (askerEmail === targetEmail) {
    return { ok: false, error: 'Tidak bisa bertanya ke diri sendiri.' };
  }
  if (!prevState.turnOrder.includes(targetEmail)) {
    return { ok: false, error: 'Pemain tujuan tidak ada dalam permainan.' };
  }

  const hands: Record<string, PlayingCard[]> = {};
  for (const [email, cards] of Object.entries(prevState.hands)) {
    hands[email] = [...cards];
  }
  const completedSets: Record<string, CardRank[]> = {};
  for (const [email, sets] of Object.entries(prevState.completedSets)) {
    completedSets[email] = [...sets];
  }
  const stock = [...prevState.stock];

  const askerHand = hands[askerEmail] ?? [];
  const askValidation = canPlayerAskCard(askerHand, requestedCard);
  if (!askValidation.ok) {
    return { ok: false, error: askValidation.error };
  }

  const targetHand = hands[targetEmail] ?? [];
  const matchIdx = targetHand.findIndex(
    (c) => c.rank === requestedCard.rank && c.suit === requestedCard.suit
  );

  let success = false;
  let drewCard = false;
  let lastDrawnCard: PlayingCard | undefined;
  let nextTurnIndex = prevState.currentTurnIndex;

  if (matchIdx !== -1) {
    // Tebakan benar -> kartu pindah ke penanya & penanya boleh minta lagi
    success = true;
    const [stolen] = targetHand.splice(matchIdx, 1);
    askerHand.push(stolen);
    hands[targetEmail] = targetHand;
  } else {
    // Tebakan salah -> ambil 1 kartu cangkul jika belum habis, lalu giliran lanjut periodik
    if (stock.length > 0) {
      const drawn = stock.shift()!;
      askerHand.push(drawn);
      drewCard = true;
      lastDrawnCard = drawn;
    }
    nextTurnIndex = (prevState.currentTurnIndex + 1) % prevState.turnOrder.length;
  }

  const extracted = extractCompletedSets(askerHand);
  hands[askerEmail] = extracted.remainingHand;
  if (extracted.newSets.length > 0) {
    completedSets[askerEmail] = [
      ...(completedSets[askerEmail] ?? []),
      ...extracted.newSets
    ];
  }

  // Jika tangan penanya kosong setelah mengeluarkan paket 4, isi 1 dari cangkul jika ada
  if (hands[askerEmail].length === 0 && stock.length > 0) {
    const refill = stock.shift()!;
    hands[askerEmail].push(refill);
  }

  const totalSetsClaimed = Object.values(completedSets).reduce(
    (acc, s) => acc + s.length,
    0
  );
  const totalCardsRemaining = Object.values(hands).reduce(
    (acc, h) => acc + h.length,
    0
  );
  const isGameOver =
    totalSetsClaimed >= CARD_RANKS.length ||
    (totalCardsRemaining === 0 && stock.length === 0);

  if (!isGameOver) {
    nextTurnIndex = advanceTurnToActivePlayer(
      prevState.turnOrder,
      nextTurnIndex,
      hands,
      stock
    );
  }

  const newLog: GameDitoTurnLog = {
    id: `log_${Date.now()}_${prevState.logs.length + 1}`,
    askerEmail,
    askerName: playerNames[askerEmail] ?? askerEmail,
    targetEmail,
    targetName: playerNames[targetEmail] ?? targetEmail,
    card: requestedCard,
    success,
    drewCard,
    completedRank: extracted.newSets[0],
    createdAt: nowIso
  };

  return {
    ok: true,
    nextState: {
      turnOrder: [...prevState.turnOrder],
      currentTurnIndex: nextTurnIndex,
      stock,
      hands,
      completedSets,
      // Saat game selesai, hapus log agar permainan tidak dapat diputar/ditonton ulang
      logs: isGameOver ? [] : [newLog, ...prevState.logs].slice(0, 40),
      lastDrawnCard: !isGameOver && drewCard ? lastDrawnCard : undefined,
      lastDrawnByEmail: !isGameOver && drewCard ? askerEmail : undefined,
      winnerEmails: isGameOver ? computeWinners(completedSets) : [],
      finishedAt: isGameOver ? nowIso : undefined
    }
  };
}

export function buildInvitationShareMessage(
  appUrl: string,
  hostName: string
): string {
  const cleanHost = hostName.trim() || 'Temanmu';
  return [
    `Halo! ${cleanHost} mengajakmu main *Game Dito* (kartu remi tanpa joker) di Wellbeing Hub!`,
    '',
    'Cara ikut bermain:',
    `1. Buka link: ${appUrl}`,
    '2. Masuk ke menu Akun & Login → ajukan pendaftaran email kamu (atau langsung Login Google jika sudah terdaftar).',
    '3. Setelah email di-ACC admin, kamu akan menerima notifikasi undangan bermain dan bisa langsung bergabung di modul Kumpulan Game.'
  ].join('\n');
}
