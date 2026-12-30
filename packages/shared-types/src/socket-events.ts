import { AuctionBidActivity, AuctionSnapshot, SubmitPlayingXIRequest } from './auction';
import { MatchResultSummary } from './match';
import { NameChainFeedback, NameChainSnapshot } from './name-chain';
import { AuctionSettings, ConnectionStatus, NameChainSettings, RoomView } from './room';

export type AnyMatchSnapshot = NameChainSnapshot | AuctionSnapshot;

export interface SystemErrorPayload {
  code: string;
  message: string;
  event?: string;
}

export interface AckResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface ClientToServerEvents {
  'room:join': (payload: { roomId?: string; code?: string }, ack?: (res: AckResult<RoomView>) => void) => void;
  'room:leave': (payload: { roomId: string }, ack?: (res: AckResult) => void) => void;
  'room:ready': (payload: { roomId: string; isReady: boolean }, ack?: (res: AckResult<RoomView>) => void) => void;
  'room:select-franchise': (
    payload: { roomId: string; franchiseKey: string },
    ack?: (res: AckResult<RoomView>) => void,
  ) => void;
  'room:update-settings': (
    payload: { roomId: string; settings: Partial<NameChainSettings> | Partial<AuctionSettings> },
    ack?: (res: AckResult<RoomView>) => void,
  ) => void;
  'room:kick': (
    payload: { roomId: string; targetUserId: string },
    ack?: (res: AckResult<RoomView>) => void,
  ) => void;
  'room:lock': (
    payload: { roomId: string; locked: boolean },
    ack?: (res: AckResult<RoomView>) => void,
  ) => void;
  'match:start': (
    payload: { roomId: string },
    ack?: (res: AckResult<{ matchId: string }>) => void,
  ) => void;
  'match:request-snapshot': (
    payload: { matchId: string },
    ack?: (res: AckResult<AnyMatchSnapshot>) => void,
  ) => void;
  'match:submit-answer': (
    payload: { matchId: string; answer: string; idempotencyKey: string },
    ack?: (res: AckResult<NameChainFeedback>) => void,
  ) => void;
  'match:pause': (
    payload: { matchId: string; paused: boolean },
    ack?: (res: AckResult) => void,
  ) => void;
  'match:cancel': (
    payload: { matchId: string },
    ack?: (res: AckResult) => void,
  ) => void;
  'auction:place-bid': (
    payload: { matchId: string; lotId: string; amountLakhs: number; idempotencyKey: string },
    ack?: (res: AckResult) => void,
  ) => void;
  'auction:skip-lot': (
    payload: { matchId: string; lotId: string },
    ack?: (res: AckResult) => void,
  ) => void;
  'auction:finish-bidding': (
    payload: { matchId: string },
    ack?: (res: AckResult) => void,
  ) => void;
  'auction:submit-xi': (
    payload: { matchId: string } & SubmitPlayingXIRequest,
    ack?: (res: AckResult) => void,
  ) => void;
}

export interface ServerToClientEvents {
  'room:state': (room: RoomView) => void;
  'room:player-joined': (payload: { roomId: string; userId: string; displayName: string }) => void;
  'room:player-left': (payload: { roomId: string; userId: string; displayName: string }) => void;
  'room:player-ready': (payload: { roomId: string; userId: string; isReady: boolean }) => void;
  'room:kicked': (payload: { roomId: string; reason: string }) => void;
  'room:presence': (payload: { roomId: string; userId: string; status: ConnectionStatus }) => void;
  'match:started': (payload: { roomId: string; matchId: string; gameKey: string }) => void;
  'match:state': (snapshot: AnyMatchSnapshot) => void;
  'match:turn-started': (payload: {
    matchId: string;
    roundNumber: number;
    turnNumber: number;
    activeUserId: string;
    requiredLetter: string | null;
    turnStartedAt: string;
    turnDeadlineAt: string;
    serverNow: string;
  }) => void;
  'match:answer-result': (feedback: NameChainFeedback & { matchId: string }) => void;
  'match:player-eliminated': (payload: {
    matchId: string;
    userId: string;
    displayName: string;
    reason: string;
  }) => void;
  'match:completed': (result: MatchResultSummary) => void;
  'auction:bid-updated': (payload: {
    matchId: string;
    lotId: string;
    currentBidLakhs: number;
    nextMinimumBidLakhs: number;
    bidIncrementLakhs: number;
    bidderUserId: string;
    bidderFranchiseKey: string;
    bidderName: string;
    bidDeadlineAt: string;
    serverNow: string;
    activity: AuctionBidActivity;
  }) => void;
  'auction:player-sold': (payload: {
    matchId: string;
    lotId: string;
    playerName: string;
    amountLakhs: number;
    winnerUserId: string;
    winnerFranchiseKey: string;
    winnerFranchiseName: string;
  }) => void;
  'auction:player-unsold': (payload: {
    matchId: string;
    lotId: string;
    playerName: string;
  }) => void;
  'system:error': (error: SystemErrorPayload) => void;
}
