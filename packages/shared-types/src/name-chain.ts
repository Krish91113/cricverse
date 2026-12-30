import { MatchResultSummary, MatchStatus } from './match';
import { ConnectionStatus, NameChainSettings } from './room';

export type NameChainFailureReason =
  | 'INVALID_PLAYER'
  | 'WRONG_LETTER'
  | 'DUPLICATE_PLAYER'
  | 'EMPTY_SUBMISSION'
  | 'NOT_YOUR_TURN'
  | 'MATCH_NOT_ACTIVE'
  | 'TIMEOUT';

export interface NameChainPlayerState {
  userId: string;
  displayName: string;
  avatar: string;
  seat: number;
  score: number;
  lives: number;
  streak: number;
  validAnswers: number;
  invalidAnswers: number;
  timeouts: number;
  eliminated: boolean;
  connectionStatus: ConnectionStatus;
}

export interface NameChainHistoryEntry {
  turnNumber: number;
  roundNumber: number;
  userId: string;
  displayName: string;
  cricketPlayerId: string;
  canonicalName: string;
  startingLetter: string;
  endingLetter: string;
  pointsDelta: number;
  fastBonus: boolean;
  streakBonus: boolean;
  autoCorrected?: boolean;
  submittedAt: string;
  elapsedMs: number;
}

export interface NameChainFeedback {
  turnNumber: number;
  userId: string;
  displayName: string;
  accepted: boolean;
  submittedText: string;
  canonicalName?: string;
  autoCorrected?: boolean;
  reason?: NameChainFailureReason;
  message: string;
  pointsDelta: number;
  lifeLost: boolean;
  eliminated: boolean;
  suggestions: string[];
  timestamp: string;
}

export interface NameChainSnapshot {
  matchId: string;
  roomId: string;
  roomCode: string;
  gameKey: 'name-chain';
  status: MatchStatus;
  settings: NameChainSettings;
  roundNumber: number;
  turnNumber: number;
  activeUserId: string | null;
  requiredLetter: string | null;
  lastAcceptedPlayer: {
    cricketPlayerId: string;
    canonicalName: string;
    endingLetter: string;
    answeredByName: string;
  } | null;
  turnStartedAt: string | null;
  turnDeadlineAt: string | null;
  serverNow: string;
  players: NameChainPlayerState[];
  usedCount: number;
  history: NameChainHistoryEntry[];
  lastFeedback: NameChainFeedback | null;
  result: MatchResultSummary | null;
}
