import { GameKey } from './room';

export type MatchStatus =
  | 'WAITING'
  | 'STARTING'
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'ABANDONED';

export interface MatchPlayerResult {
  userId: string;
  displayName: string;
  avatar: string;
  seat: number;
  finalScore: number;
  rank: number;
  outcome: 'WINNER' | 'RUNNER_UP' | 'PARTICIPANT' | 'ELIMINATED' | 'DISQUALIFIED';
  stats: Record<string, unknown>;
}

export interface MatchResultSummary {
  matchId: string;
  roomId: string;
  gameKey: GameKey;
  winnerUserId: string | null;
  winnerDisplayName: string | null;
  rankings: MatchPlayerResult[];
  details: Record<string, unknown>;
  completedAt: string;
}

export interface UserMatchHistoryItem {
  matchId: string;
  roomCode: string;
  gameKey: GameKey;
  gameName: string;
  status: MatchStatus;
  finalScore: number;
  rank: number | null;
  outcome: string;
  playerCount: number;
  winnerDisplayName: string | null;
  startedAt: string;
  endedAt: string | null;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatar: string;
  matchesPlayed: number;
  wins: number;
  winRate: number;
  totalPoints: number;
  bestScore: number;
  gameKey: GameKey | 'all';
}
