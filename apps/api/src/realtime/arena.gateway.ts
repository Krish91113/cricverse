import { Logger, OnModuleInit } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type {
  AckResult,
  AuctionSettings,
  ClientToServerEvents,
  NameChainSettings,
  PublicUser,
  RoomView,
  ServerToClientEvents,
  SubmitPlayingXIRequest,
} from '@cricverse/shared-types';
import type { Server, Socket } from 'socket.io';
import { AUTH_COOKIE_NAME, AuthService } from '../auth/auth.service';
import { extractCookieValue } from '../auth/jwt.util';
import { APP_ENV } from '../common/env';
import { RateLimitService } from '../common/rate-limit.service';
import { AuctionEngine } from '../games/auction/auction.engine';
import { NameChainEngine } from '../games/name-chain/name-chain.engine';
import { MatchesService } from '../matches/matches.service';
import { RoomsService } from '../rooms/rooms.service';

type TypedSocket = Socket<ClientToServerEvents, ServerToClientEvents> & {
  data: { user?: PublicUser; roomIds?: Set<string> };
};

@WebSocketGateway({
  cors: {
    origin: APP_ENV.frontendOrigin,
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  pingInterval: 10000,
  pingTimeout: 5000,
  perMessageDeflate: false,
  httpCompression: false,
})
export class ArenaGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  private readonly logger = new Logger(ArenaGateway.name);

  @WebSocketServer()
  server!: Server<ClientToServerEvents, ServerToClientEvents>;

  constructor(
    private readonly authService: AuthService,
    private readonly roomsService: RoomsService,
    private readonly matchesService: MatchesService,
    private readonly nameChainEngine: NameChainEngine,
    private readonly auctionEngine: AuctionEngine,
    private readonly rateLimit: RateLimitService,
  ) {}

  onModuleInit(): void {
    this.nameChainEngine.setCallbacks({
      onSnapshot: (roomId, snapshot) => {
        this.server?.to(roomId).emit('match:state', snapshot);
      },
      onTurnStarted: (roomId, snapshot) => {
        if (!snapshot.activeUserId || !snapshot.turnStartedAt || !snapshot.turnDeadlineAt) return;
        this.server?.to(roomId).emit('match:turn-started', {
          matchId: snapshot.matchId,
          roundNumber: snapshot.roundNumber,
          turnNumber: snapshot.turnNumber,
          activeUserId: snapshot.activeUserId,
          requiredLetter: snapshot.requiredLetter,
          turnStartedAt: snapshot.turnStartedAt,
          turnDeadlineAt: snapshot.turnDeadlineAt,
          serverNow: snapshot.serverNow,
        });
      },
      onAnswerResult: (roomId, matchId, feedback) => {
        this.server?.to(roomId).emit('match:answer-result', { ...feedback, matchId });
      },
      onPlayerEliminated: (roomId, payload) => {
        this.server?.to(roomId).emit('match:player-eliminated', payload);
      },
      onCompleted: (roomId, result) => {
        this.server?.to(roomId).emit('match:completed', result);
      },
    });

    this.auctionEngine.setCallbacks({
      onSnapshot: (roomId, snapshot) => {
        this.server?.to(roomId).emit('match:state', snapshot);
      },
      onBidUpdated: (roomId, payload) => {
        this.server?.to(roomId).emit('auction:bid-updated', payload);
      },
      onPlayerSold: (roomId, payload) => {
        this.server?.to(roomId).emit('auction:player-sold', payload);
      },
      onPlayerUnsold: (roomId, payload) => {
        this.server?.to(roomId).emit('auction:player-unsold', payload);
      },
      onCompleted: (roomId, result) => {
        this.server?.to(roomId).emit('match:completed', result);
      },
    });
  }

  /**
   * Authenticates sockets in Socket.IO middleware BEFORE the 'connect' event fires
   * on the client. This eliminates the race where an immediate 'room:join' arrives
   * before async handleConnection finishes setting client.data.user.
   */
  afterInit(server: Server<ClientToServerEvents, ServerToClientEvents>): void {
    server.use(async (socket, next) => {
      try {
        const authToken =
          typeof socket.handshake.auth?.token === 'string'
            ? socket.handshake.auth.token
            : null;
        const cookieToken = extractCookieValue(
          socket.handshake.headers.cookie,
          AUTH_COOKIE_NAME,
        );
        const user = await this.authService.verifyTokenToUser(authToken || cookieToken);
        if (!user) {
          return next(new Error('UNAUTHORIZED'));
        }
        const typed = socket as TypedSocket;
        typed.data.user = user;
        typed.data.roomIds = new Set<string>();
        return next();
      } catch (err) {
        this.logger.warn(`Socket auth middleware failed: ${err instanceof Error ? err.message : String(err)}`);
        return next(new Error('UNAUTHORIZED'));
      }
    });
  }

  async handleConnection(client: TypedSocket): Promise<void> {
    const user = client.data.user;
    if (!user) {
      client.disconnect(true);
      return;
    }
    await client.join(`user:${user.id}`);
  }

  async handleDisconnect(client: TypedSocket): Promise<void> {
    const user = client.data.user;
    const roomIds = client.data.roomIds;
    if (!user || !roomIds || roomIds.size === 0) return;

    // Avoid falsely marking offline if the same user has another active tab/socket
    const remainingUserSockets = await this.server.in(`user:${user.id}`).fetchSockets();
    if (remainingUserSockets.length > 0) return;

    for (const roomId of roomIds) {
      await this.roomsService.setConnectionStatus(roomId, user.id, 'DISCONNECTED').catch(() => {});
      try {
        const room = await this.roomsService.getRoom(roomId);
        this.server.to(roomId).emit('room:presence', {
          roomId,
          userId: user.id,
          status: 'DISCONNECTED',
        });
        this.server.to(roomId).emit('room:state', room);
        if (room.activeMatchId) {
          this.nameChainEngine.updatePlayerConnection(room.activeMatchId, user.id, false);
          this.auctionEngine.updatePlayerConnection(room.activeMatchId, user.id, false);
        }
      } catch {
        // Room may no longer exist
      }
    }
  }

  /** Allows REST controllers to broadcast instant room updates before navigation completes. */
  broadcastRoomState(room: RoomView, joinedUser?: { userId: string; displayName: string }): void {
    this.server?.to(room.id).emit('room:state', room);
    if (joinedUser) {
      this.server?.to(room.id).emit('room:player-joined', {
        roomId: room.id,
        userId: joinedUser.userId,
        displayName: joinedUser.displayName,
      });
    }
  }

  private getUser(client: TypedSocket): PublicUser {
    if (!client.data.user) {
      throw new Error('Unauthorized socket');
    }
    return client.data.user;
  }

  private toError(err: unknown): AckResult<never> {
    if (typeof err === 'object' && err !== null) {
      const rec = err as { response?: { code?: string; message?: string }; code?: string; message?: string };
      return {
        ok: false,
        error: {
          code: rec.response?.code || rec.code || 'ACTION_FAILED',
          message: rec.response?.message || rec.message || 'Action could not be completed.',
        },
      };
    }
    return { ok: false, error: { code: 'ACTION_FAILED', message: 'Action failed.' } };
  }

  @SubscribeMessage('room:join')
  async onRoomJoin(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { roomId?: string; code?: string },
  ): Promise<AckResult<RoomView>> {
    try {
      const user = this.getUser(client);
      if (!this.rateLimit.check(`ws:join:${user.id}`, 30, 60_000)) {
        return { ok: false, error: { code: 'RATE_LIMITED', message: 'Too many join attempts.' } };
      }
      const { room, joined } = payload.roomId
        ? await this.roomsService.joinById(user.id, payload.roomId)
        : await this.roomsService.joinByCode(user.id, payload.code || '');

      await client.join(room.id);
      client.data.roomIds?.add(room.id);

      this.server.to(room.id).emit('room:state', room);
      if (joined) {
        this.server.to(room.id).emit('room:player-joined', {
          roomId: room.id,
          userId: user.id,
          displayName: user.displayName,
        });
      } else {
        this.server.to(room.id).emit('room:presence', {
          roomId: room.id,
          userId: user.id,
          status: 'CONNECTED',
        });
      }

      if (room.activeMatchId) {
        this.nameChainEngine.updatePlayerConnection(room.activeMatchId, user.id, true);
        this.auctionEngine.updatePlayerConnection(room.activeMatchId, user.id, true);
      }

      return { ok: true, data: room };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('room:leave')
  async onRoomLeave(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { roomId: string },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      const { room, left } = await this.roomsService.leaveRoom(user.id, payload.roomId);
      await client.leave(payload.roomId);
      client.data.roomIds?.delete(payload.roomId);

      if (room) {
        this.server.to(payload.roomId).emit('room:state', room);
        if (left) {
          this.server.to(payload.roomId).emit('room:player-left', {
            roomId: payload.roomId,
            userId: user.id,
            displayName: user.displayName,
          });
        }
      }
      return { ok: true };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('room:ready')
  async onRoomReady(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { roomId: string; isReady: boolean },
  ): Promise<AckResult<RoomView>> {
    try {
      const user = this.getUser(client);
      const room = await this.roomsService.setReady(user.id, payload.roomId, Boolean(payload.isReady));
      this.server.to(room.id).emit('room:player-ready', {
        roomId: room.id,
        userId: user.id,
        isReady: Boolean(payload.isReady),
      });
      this.server.to(room.id).emit('room:state', room);
      return { ok: true, data: room };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('room:select-franchise')
  async onSelectFranchise(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { roomId: string; franchiseKey: string },
  ): Promise<AckResult<RoomView>> {
    try {
      const user = this.getUser(client);
      const room = await this.roomsService.selectFranchise(
        user.id,
        payload.roomId,
        payload.franchiseKey,
      );
      this.server.to(room.id).emit('room:state', room);
      return { ok: true, data: room };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('room:update-settings')
  async onUpdateSettings(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody()
    payload: {
      roomId: string;
      settings: Partial<NameChainSettings> | Partial<AuctionSettings>;
    },
  ): Promise<AckResult<RoomView>> {
    try {
      const user = this.getUser(client);
      const room = await this.roomsService.updateSettings(
        user.id,
        payload.roomId,
        payload.settings,
      );
      this.server.to(room.id).emit('room:state', room);
      return { ok: true, data: room };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('room:lock')
  async onLock(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { roomId: string; locked: boolean },
  ): Promise<AckResult<RoomView>> {
    try {
      const user = this.getUser(client);
      const room = await this.roomsService.setLocked(user.id, payload.roomId, Boolean(payload.locked));
      this.server.to(room.id).emit('room:state', room);
      return { ok: true, data: room };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('room:kick')
  async onKick(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { roomId: string; targetUserId: string },
  ): Promise<AckResult<RoomView>> {
    try {
      const user = this.getUser(client);
      const room = await this.roomsService.kickPlayer(user.id, payload.roomId, payload.targetUserId);
      this.server.to(`user:${payload.targetUserId}`).emit('room:kicked', {
        roomId: payload.roomId,
        reason: 'Removed from the lobby by the room host.',
      });
      this.server.to(room.id).emit('room:state', room);
      return { ok: true, data: room };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('match:start')
  async onMatchStart(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { roomId: string },
  ): Promise<AckResult<{ matchId: string }>> {
    try {
      const user = this.getUser(client);
      const started = await this.matchesService.startMatch(user.id, payload.roomId);
      const updatedRoom = await this.roomsService.getRoom(payload.roomId);
      this.server.to(payload.roomId).emit('room:state', updatedRoom);
      this.server.to(payload.roomId).emit('match:started', {
        roomId: payload.roomId,
        matchId: started.matchId,
        gameKey: started.gameKey,
      });
      this.server.to(payload.roomId).emit('match:state', started.snapshot);
      return { ok: true, data: { matchId: started.matchId } };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('match:request-snapshot')
  async onRequestSnapshot(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { matchId: string },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      const snap = await this.matchesService.getMatchSnapshot(user.id, payload.matchId);
      await client.join(snap.roomId);
      client.data.roomIds?.add(snap.roomId);
      await this.roomsService.setConnectionStatus(snap.roomId, user.id, 'CONNECTED').catch(() => {});
      this.nameChainEngine.updatePlayerConnection(snap.matchId, user.id, true);
      this.auctionEngine.updatePlayerConnection(snap.matchId, user.id, true);
      client.emit('match:state', snap);
      return { ok: true, data: snap };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('match:submit-answer')
  async onSubmitAnswer(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { matchId: string; answer: string; idempotencyKey: string },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      if (!this.rateLimit.check(`ws:ans:${user.id}`, 10, 5_000)) {
        return { ok: false, error: { code: 'RATE_LIMITED', message: 'Submitting too fast.' } };
      }
      if (!payload.matchId || typeof payload.answer !== 'string' || !payload.idempotencyKey) {
        return { ok: false, error: { code: 'INVALID_PAYLOAD', message: 'Missing required fields.' } };
      }
      const feedback = await this.matchesService.submitAnswer(
        user.id,
        payload.matchId,
        payload.answer,
        payload.idempotencyKey,
      );
      return { ok: true, data: feedback };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('match:pause')
  async onPause(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { matchId: string; paused: boolean },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      const res = await this.matchesService.setPaused(user.id, payload.matchId, Boolean(payload.paused));
      if (!res.ok) return { ok: false, error: { code: 'PAUSE_FAILED', message: res.message || 'Failed.' } };
      return { ok: true };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('match:cancel')
  async onCancel(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { matchId: string },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      await this.matchesService.cancelMatch(user.id, payload.matchId);
      return { ok: true };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('auction:place-bid')
  async onPlaceBid(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody()
    payload: { matchId: string; lotId: string; amountLakhs: number; idempotencyKey: string },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      if (!this.rateLimit.check(`ws:bid:${user.id}`, 15, 5_000)) {
        return { ok: false, error: { code: 'RATE_LIMITED', message: 'Bidding too fast.' } };
      }
      const res = await this.matchesService.placeBid(
        user.id,
        payload.matchId,
        payload.lotId,
        Math.floor(Number(payload.amountLakhs)),
        payload.idempotencyKey,
      );
      if (!res.ok) {
        return { ok: false, error: { code: res.code || 'BID_REJECTED', message: res.message || 'Bid rejected.' } };
      }
      return { ok: true };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('auction:skip-lot')
  async onSkipLot(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { matchId: string; lotId: string },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      const res = await this.matchesService.skipLot(user.id, payload.matchId, payload.lotId);
      if (!res.ok) return { ok: false, error: { code: 'SKIP_FAILED', message: res.message || 'Failed.' } };
      return { ok: true };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('auction:finish-bidding')
  async onFinishBidding(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { matchId: string },
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      const res = await this.matchesService.finishBidding(user.id, payload.matchId);
      if (!res.ok) return { ok: false, error: { code: 'FINISH_FAILED', message: res.message || 'Failed.' } };
      return { ok: true };
    } catch (err) {
      return this.toError(err);
    }
  }

  @SubscribeMessage('auction:submit-xi')
  async onSubmitXI(
    @ConnectedSocket() client: TypedSocket,
    @MessageBody() payload: { matchId: string } & SubmitPlayingXIRequest,
  ): Promise<AckResult> {
    try {
      const user = this.getUser(client);
      const res = await this.matchesService.submitPlayingXI(user.id, payload.matchId, {
        playingXIIds: payload.playingXIIds,
        captainId: payload.captainId,
        impactPlayerId: payload.impactPlayerId,
      });
      if (!res.ok) {
        return { ok: false, error: { code: res.code || 'INVALID_XI', message: res.message || 'Invalid XI.' } };
      }
      return { ok: true };
    } catch (err) {
      return this.toError(err);
    }
  }
}
