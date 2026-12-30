import { AuctionSetKey, PlayerRole } from './cricket-data';
import { MatchResultSummary, MatchStatus } from './match';
import { AuctionSettings, ConnectionStatus } from './room';

export interface FranchiseDefinition {
  key: string;
  name: string;
  shortCode: string;
  city: string;
  primaryColor: string;
  secondaryColor: string;
  tagline: string;
}

export type AuctionPhase =
  | 'WAITING_FRANCHISE'
  | 'BIDDING'
  | 'LOT_SETTLED'
  | 'ACCELERATED_INTRO'
  | 'PLAYING_XI'
  | 'COMPLETED';

export interface AuctionPlayerCard {
  lotId: string;
  lotOrder: number;
  cricketPlayerId: string;
  canonicalName: string;
  country: string;
  isOverseas: boolean;
  role: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  rating: number;
  leadership: number;
  basePriceLakhs: number;
  auctionSet: AuctionSetKey;
  isAccelerated: boolean;
  isUncapped: boolean;
  recentForm: string | null;
  status: 'PENDING' | 'ACTIVE' | 'SOLD' | 'UNSOLD';
  soldPriceLakhs: number | null;
  soldToUserId: string | null;
  soldToFranchiseKey: string | null;
}

export interface AuctionSquadPlayer {
  cricketPlayerId: string;
  canonicalName: string;
  country: string;
  isOverseas: boolean;
  role: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  rating: number;
  leadership: number;
  basePriceLakhs: number;
  purchasePriceLakhs: number;
  auctionSet: AuctionSetKey;
}

export interface PlayingXIScoreBreakdown {
  total: number;
  qualified: boolean;
  disqualificationReason?: string;
  playerRatingsScore: number; // out of 45
  roleBalanceScore: number; // out of 25
  benchDepthScore: number; // out of 15
  captainLeadershipScore: number; // out of 5
  valueForMoneyScore: number; // out of 10
  wicketkeeperCount: number;
  bowlingOptionCount: number;
  overseasCount: number;
  averageRating: number;
}

export interface AuctionTeamState {
  teamId: string;
  userId: string;
  displayName: string;
  avatar: string;
  franchiseKey: string;
  franchiseName: string;
  shortCode: string;
  primaryColor: string;
  secondaryColor: string;
  purseRemainingLakhs: number;
  initialPurseLakhs: number;
  squadCount: number;
  overseasCount: number;
  maxBidAllowedLakhs: number;
  minReserveLakhs: number;
  connectionStatus: ConnectionStatus;
  squad: AuctionSquadPlayer[];
  playingXISubmitted: boolean;
  playingXIIds: string[];
  captainId: string | null;
  impactPlayerId: string | null;
  scoreBreakdown: PlayingXIScoreBreakdown | null;
}

export interface AuctionBidActivity {
  id: string;
  lotId: string;
  playerName: string;
  userId: string;
  franchiseKey: string;
  franchiseShortCode: string;
  amountLakhs: number;
  createdAt: string;
}

export interface AuctionSetPreview {
  setKey: AuctionSetKey;
  label: string;
  totalLots: number;
  remainingLots: number;
  basePriceHintLakhs: number;
}

export interface AuctionSnapshot {
  matchId: string;
  roomId: string;
  roomCode: string;
  gameKey: 'auction';
  status: MatchStatus;
  phase: AuctionPhase;
  settings: AuctionSettings;
  hostUserId: string;
  currentLotIndex: number;
  totalLots: number;
  isAcceleratedRound: boolean;
  currentLot: AuctionPlayerCard | null;
  currentBidLakhs: number;
  currentBidIncrementLakhs: number;
  nextMinimumBidLakhs: number;
  currentBidderUserId: string | null;
  currentBidderFranchiseKey: string | null;
  currentBidderName: string | null;
  bidStartedAt: string | null;
  bidDeadlineAt: string | null;
  serverNow: string;
  lastSettlement: {
    lotId: string;
    playerName: string;
    status: 'SOLD' | 'UNSOLD';
    amountLakhs: number | null;
    winnerUserId: string | null;
    winnerFranchiseKey: string | null;
    winnerFranchiseName: string | null;
    timestamp: string;
  } | null;
  teams: AuctionTeamState[];
  recentBids: AuctionBidActivity[];
  setPreviews: AuctionSetPreview[];
  upcomingLots: AuctionPlayerCard[];
  unsoldCount: number;
  soldCount: number;
  playingXIDeadlineAt: string | null;
  result: MatchResultSummary | null;
}

export interface SubmitPlayingXIRequest {
  playingXIIds: string[];
  captainId: string;
  impactPlayerId?: string | null;
}
