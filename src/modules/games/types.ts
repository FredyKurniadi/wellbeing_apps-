export type CardSuit = 'diamond' | 'clover' | 'love' | 'padung';

export type CardRank =
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | 'J'
  | 'Q'
  | 'K'
  | 'A';

export interface PlayingCard {
  rank: CardRank;
  suit: CardSuit;
}

export type GameDitoInviteStatus = 'pending' | 'accepted' | 'declined';

export interface GameDitoPlayerSlot {
  email: string;
  name: string;
  inviteStatus: GameDitoInviteStatus;
  isHost: boolean;
}

export interface GameDitoTurnLog {
  id: string;
  askerEmail: string;
  askerName: string;
  targetEmail: string;
  targetName: string;
  card: PlayingCard;
  success: boolean;
  drewCard: boolean;
  completedRank?: CardRank;
  createdAt: string;
}

export interface GameDitoPlayState {
  turnOrder: string[]; // array of player emails in periodic turn order
  currentTurnIndex: number;
  stock: PlayingCard[];
  hands: Record<string, PlayingCard[]>; // keyed by normalized lowercase email
  completedSets: Record<string, CardRank[]>; // 4-of-a-kind sets laid on table
  logs: GameDitoTurnLog[];
  lastDrawnCard?: PlayingCard;
  lastDrawnByEmail?: string;
  winnerEmails: string[];
  finishedAt?: string;
}

export type GameDitoRoomStatus = 'lobby' | 'playing' | 'finished' | 'aborted';

export interface GameDitoRoom {
  id: string;
  gameId: 'game_dito';
  hostEmail: string;
  hostName: string;
  status: GameDitoRoomStatus;
  abortedByName?: string;
  players: GameDitoPlayerSlot[];
  invitedEmails: string[];
  acceptedEmails: string[];
  playState: GameDitoPlayState | null;
  createdAt: string;
  updatedAt: string;
}

export interface GameDitoLeaderboardEntry {
  email: string;
  name: string;
  isAdmin?: boolean;
  gamesPlayed: number;
  wins: number;
  totalSets: number;
  updatedAt: string;
}
