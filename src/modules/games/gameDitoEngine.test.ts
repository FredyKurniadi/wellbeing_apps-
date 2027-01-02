import { describe, expect, it } from 'vitest';
import {
  MAX_GAME_DITO_PLAYERS,
  canPlayerAskCard,
  cardKey,
  createDeck,
  executeGameDitoTurn,
  extractCompletedSets,
  filterActiveTurnLogs,
  getAskableCardsForRank,
  getAskableRanks,
  startNewGameDitoState
} from './gameDitoEngine';
import type { GameDitoPlayState } from './types';

describe('gameDitoEngine', () => {
  it('membuat 52 kartu unik tanpa joker dan maksimal pemain 7', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);
    const uniqueKeys = new Set(deck.map(cardKey));
    expect(uniqueKeys.size).toBe(52);
    expect(MAX_GAME_DITO_PLAYERS).toBe(7);
  });

  it('membagikan tepat 7 kartu per pemain (2..7 pemain) dan sisa menjadi kartu cangkul', () => {
    const players = [
      { email: 'a@test.com', name: 'Andi' },
      { email: 'b@test.com', name: 'Budi' },
      { email: 'c@test.com', name: 'Cici' }
    ];
    const res = startNewGameDitoState(players, () => 0.42);
    expect(res.ok).toBe(true);
    const state = res.state!;
    expect(state.turnOrder).toHaveLength(3);

    const totalDealtOrSet = Object.keys(state.hands).reduce((acc, email) => {
      return acc + state.hands[email].length + state.completedSets[email].length * 4;
    }, 0);
    expect(totalDealtOrSet).toBe(21);
    expect(state.stock).toHaveLength(52 - 21);
  });

  it('menolak jika jumlah pemain kurang dari 2 atau lebih dari 7', () => {
    expect(
      startNewGameDitoState([{ email: 'a@test.com', name: 'Andi' }]).ok
    ).toBe(false);
    const eightPlayers = Array.from({ length: 8 }, (_, idx) => ({
      email: `p${idx}@test.com`,
      name: `P${idx}`
    }));
    expect(startNewGameDitoState(eightPlayers).ok).toBe(false);
  });

  it('hanya mengizinkan tanya rank yang dimiliki dan melarang tanya kartu yang sudah dipegang', () => {
    const hand = [
      { rank: 'K' as const, suit: 'padung' as const },
      { rank: '5' as const, suit: 'love' as const }
    ];
    expect(getAskableRanks(hand)).toEqual(['5', 'K']);
    expect(getAskableCardsForRank(hand, 'K')).toHaveLength(3);
    expect(
      canPlayerAskCard(hand, { rank: 'K', suit: 'clover' }).ok
    ).toBe(true);
    expect(
      canPlayerAskCard(hand, { rank: 'K', suit: 'padung' }).ok
    ).toBe(false);
    expect(
      canPlayerAskCard(hand, { rank: 'Q', suit: 'diamond' }).ok
    ).toBe(false);
  });

  it('mengeluarkan paket 4 kartu sama secara otomatis ke meja', () => {
    const { remainingHand, newSets } = extractCompletedSets([
      { rank: 'K', suit: 'diamond' },
      { rank: 'K', suit: 'clover' },
      { rank: 'K', suit: 'love' },
      { rank: 'K', suit: 'padung' },
      { rank: '2', suit: 'love' }
    ]);
    expect(newSets).toEqual(['K']);
    expect(remainingHand).toEqual([{ rank: '2', suit: 'love' }]);
  });

  it('tebakan benar memindahkan kartu & tetap giliran penanya; tebakan salah cangkul & giliran lanjut', () => {
    const initial: GameDitoPlayState = {
      turnOrder: ['a@test.com', 'b@test.com'],
      currentTurnIndex: 0,
      stock: [{ rank: '9', suit: 'diamond' }],
      hands: {
        'a@test.com': [
          { rank: 'K', suit: 'padung' },
          { rank: 'K', suit: 'love' },
          { rank: 'K', suit: 'diamond' }
        ],
        'b@test.com': [
          { rank: 'K', suit: 'clover' },
          { rank: '7', suit: 'love' }
        ]
      },
      completedSets: {
        'a@test.com': [],
        'b@test.com': []
      },
      logs: [],
      winnerEmails: []
    };
    const names = { 'a@test.com': 'Andi', 'b@test.com': 'Budi' };

    // 1. Tebak benar K clover -> K lengkap 4 sama langsung turun ke meja & tetap giliran Andi
    const hit = executeGameDitoTurn(
      initial,
      'a@test.com',
      'b@test.com',
      { rank: 'K', suit: 'clover' },
      names
    );
    expect(hit.ok).toBe(true);
    expect(hit.nextState!.lastDrawnCard).toBeUndefined();
    expect(hit.nextState!.completedSets['a@test.com']).toEqual(['K']);
    // Tangan Andi kosong lalu otomatis refill 1 kartu dari cangkul (9 diamond)
    expect(hit.nextState!.hands['a@test.com']).toEqual([
      { rank: '9', suit: 'diamond' }
    ]);
    expect(hit.nextState!.stock).toHaveLength(0);
    expect(hit.nextState!.currentTurnIndex).toBe(0);

    // 2. Tebak salah (9 clover) dan cangkul sudah habis -> tidak cangkul, giliran pindah ke Budi
    const miss = executeGameDitoTurn(
      hit.nextState!,
      'a@test.com',
      'b@test.com',
      { rank: '9', suit: 'clover' },
      names
    );
    expect(miss.ok).toBe(true);
    expect(miss.nextState!.logs[0].success).toBe(false);
    expect(miss.nextState!.logs[0].drewCard).toBe(false);
    expect(miss.nextState!.currentTurnIndex).toBe(1);

    // 3. Log hanya bertahan 30 detik
    const t0 = Date.parse('2027-01-02T12:00:00.000Z');
    const sampleLogs = [
      { ...miss.nextState!.logs[0], createdAt: '2027-01-02T12:00:00.000Z' }
    ];
    expect(filterActiveTurnLogs(sampleLogs, t0 + 29_000)).toHaveLength(1);
    expect(filterActiveTurnLogs(sampleLogs, t0 + 31_000)).toHaveLength(0);
  });
});
