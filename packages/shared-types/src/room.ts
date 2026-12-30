export type GameKey = 'name-chain' | 'auction';

export type RoomStatus = 'WAITING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';

export type ConnectionStatus = 'CONNECTED' | 'DISCONNECTED';

export interface GameSummary {
  id: string;
  key: GameKey;
  name: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  enabled: boolean;
  defaultSettings: Record<string, unknown>;
}

export interface RoomPlayerView {
  id: string;
  userId: string;
  displayName: string;
  avatar: string;
  seat: number;
  isReady: boolean;
  isHost: boolean;
  connectionStatus: ConnectionStatus;
  franchiseKey: string | null;
}

export interface RoomView {
  id: string;
  code: string;
  gameKey: GameKey;
  gameName: string;
  hostUserId: string;
  status: RoomStatus;
  locked: boolean;
  minPlayers: number;
  maxPlayers: number;
  settings: NameChainSettings | AuctionSettings;
  players: RoomPlayerView[];
  activeMatchId: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface NameChainSettings {
  gameKey: 'name-chain';
  minPlayers: number;
  maxPlayers: number;
  initialTurnSeconds: 60 | 90 | 120;
  turnSeconds: 30 | 45 | 60;
  warningSeconds: number;
  mode: 'SURVIVAL' | 'LIVES' | 'POINTS';
  startingLives: number;
  maxRounds: number;
  startingPlayerMode: 'RANDOM' | 'HOST';
  invalidAnswerBehavior: 'LOSE_TURN' | 'KEEP_TURN';
  allowTypoTolerance: boolean;
  scoring: NameChainScoringRules;
}

export interface NameChainScoringRules {
  validAnswer: number;
  fastBonusThresholdSeconds: number;
  fastBonus: number;
  invalidAnswer: number;
  duplicateAnswer: number;
  wrongLetter: number;
  timeout: number;
  streakLength: number;
  streakBonus: number;
}

export type AuctionMode = 'QUICK' | 'CLASSIC' | 'FULL';

export interface AuctionSettings {
  gameKey: 'auction';
  minPlayers: number;
  maxPlayers: number;
  mode: AuctionMode;
  purseLakhs: number;
  minSquadSize: number;
  maxSquadSize: number;
  maxOverseas: number;
  minPlayerPriceLakhs: number;
  bidTimerSeconds: number;
  rightToMatch: boolean;
  includeLegends: boolean;
  includeAcceleratedRound: boolean;
  impactPlayerEnabled: boolean;
}

export interface CreateRoomRequest {
  gameKey: GameKey;
  settings?: Partial<NameChainSettings> | Partial<AuctionSettings>;
}

export interface JoinRoomRequest {
  code: string;
}
