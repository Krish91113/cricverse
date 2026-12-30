import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AnyMatchSnapshot, GameKey, SubmitPlayingXIRequest } from '@cricverse/shared-types';
import { PrismaService } from '../common/prisma.service';
import { AuctionEngine } from '../games/auction/auction.engine';
import { NameChainEngine } from '../games/name-chain/name-chain.engine';
import { RoomsService } from '../rooms/rooms.service';

@Injectable()
export class MatchesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly roomsService: RoomsService,
    private readonly nameChainEngine: NameChainEngine,
    private readonly auctionEngine: AuctionEngine,
  ) {}

  async startMatch(
    requesterUserId: string,
    roomId: string,
  ): Promise<{ matchId: string; roomId: string; gameKey: GameKey; snapshot: AnyMatchSnapshot }> {
    const room = await this.roomsService.getRoom(roomId);
    if (room.hostUserId !== requesterUserId) {
      throw new ForbiddenException({
        code: 'HOST_ONLY',
        message: 'Only the room host can start the match.',
      });
    }
    if (room.status !== 'WAITING') {
      throw new BadRequestException({
        code: 'INVALID_STATE',
        message: 'Match can only be started from a waiting room.',
      });
    }
    if (room.players.length < room.minPlayers) {
      throw new BadRequestException({
        code: 'NOT_ENOUGH_PLAYERS',
        message: `Need at least ${room.minPlayers} players to start this game.`,
      });
    }
    const notReady = room.players.filter((p) => !p.isHost && !p.isReady);
    if (notReady.length > 0) {
      throw new BadRequestException({
        code: 'PLAYERS_NOT_READY',
        message: `Waiting for ${notReady.map((p) => p.displayName).join(', ')} to mark ready.`,
      });
    }

    if (room.gameKey === 'auction') {
      const franchises = new Set<string>();
      for (const p of room.players) {
        if (!p.franchiseKey) {
          throw new BadRequestException({
            code: 'FRANCHISE_REQUIRED',
            message: `${p.displayName} must select a franchise before starting.`,
          });
        }
        if (franchises.has(p.franchiseKey)) {
          throw new BadRequestException({
            code: 'FRANCHISE_DUPLICATE',
            message: 'Each franchise can only be selected once.',
          });
        }
        franchises.add(p.franchiseKey);
      }
    }

    const game = await this.prisma.game.findUnique({ where: { key: room.gameKey } });
    if (!game) {
      throw new NotFoundException({ code: 'GAME_NOT_FOUND', message: 'Game not found.' });
    }

    const match = await this.prisma.match.create({
      data: {
        roomId: room.id,
        gameId: game.id,
        status: 'STARTING',
        rulesSnapshotJson: JSON.stringify(room.settings),
        players: {
          create: room.players.map((p) => ({
            userId: p.userId,
            seat: p.seat,
            status: 'ACTIVE',
            finalScore: 0,
            outcome: 'PARTICIPANT',
          })),
        },
      },
    });

    await this.prisma.room.update({
      where: { id: room.id },
      data: {
        status: 'IN_PROGRESS',
        locked: true,
        activeMatchId: match.id,
      },
    });

    try {
      let snapshot: AnyMatchSnapshot;
      if (room.gameKey === 'name-chain') {
        snapshot = await this.nameChainEngine.initializeMatch(match.id, room);
      } else {
        snapshot = await this.auctionEngine.initializeMatch(match.id, room);
      }

      await this.prisma.match.update({
        where: { id: match.id },
        data: { status: 'IN_PROGRESS' },
      });

      return { matchId: match.id, roomId: room.id, gameKey: room.gameKey, snapshot };
    } catch (err) {
      // Roll back room state if initialization fails
      await this.prisma.room.update({
        where: { id: room.id },
        data: { status: 'WAITING', locked: false, activeMatchId: null },
      });
      await this.prisma.match.update({
        where: { id: match.id },
        data: { status: 'CANCELLED', endedAt: new Date() },
      });
      throw new BadRequestException({
        code: 'MATCH_INIT_FAILED',
        message: err instanceof Error ? err.message : 'Unable to initialize match.',
      });
    }
  }

  async getMatchSnapshot(userId: string, matchId: string): Promise<AnyMatchSnapshot> {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: {
        game: true,
        players: true,
      },
    });
    if (!match) {
      throw new NotFoundException({ code: 'MATCH_NOT_FOUND', message: 'Match not found.' });
    }
    const isParticipant = match.players.some((p) => p.userId === userId);
    if (!isParticipant) {
      throw new ForbiddenException({
        code: 'NOT_PARTICIPANT',
        message: 'You are not a participant in this match.',
      });
    }

    const snap =
      match.game.key === 'name-chain'
        ? await this.nameChainEngine.getSnapshot(matchId)
        : await this.auctionEngine.getSnapshot(matchId);

    if (!snap) {
      throw new NotFoundException({
        code: 'SNAPSHOT_UNAVAILABLE',
        message: 'Match snapshot is unavailable.',
      });
    }
    return snap;
  }

  async submitAnswer(
    userId: string,
    matchId: string,
    answer: string,
    idempotencyKey: string,
  ) {
    return this.nameChainEngine.submitAnswer(matchId, userId, answer, idempotencyKey);
  }

  async placeBid(
    userId: string,
    matchId: string,
    lotId: string,
    amountLakhs: number,
    idempotencyKey: string,
  ) {
    return this.auctionEngine.placeBid(matchId, userId, lotId, amountLakhs, idempotencyKey);
  }

  async skipLot(userId: string, matchId: string, lotId: string) {
    return this.auctionEngine.skipCurrentLot(matchId, userId, lotId);
  }

  async finishBidding(userId: string, matchId: string) {
    return this.auctionEngine.finishBiddingEarly(matchId, userId);
  }

  async setPaused(userId: string, matchId: string, paused: boolean) {
    return this.auctionEngine.setPaused(matchId, userId, paused);
  }

  async submitPlayingXI(userId: string, matchId: string, payload: SubmitPlayingXIRequest) {
    return this.auctionEngine.submitPlayingXI(matchId, userId, payload);
  }

  async cancelMatch(userId: string, matchId: string): Promise<{ ok: boolean }> {
    const match = await this.prisma.match.findUnique({
      where: { id: matchId },
      include: { room: true, game: true },
    });
    if (!match) {
      throw new NotFoundException({ code: 'MATCH_NOT_FOUND', message: 'Match not found.' });
    }
    if (match.room.hostUserId !== userId) {
      throw new ForbiddenException({ code: 'HOST_ONLY', message: 'Only the host can cancel a match.' });
    }

    if (match.game.key === 'name-chain') {
      await this.nameChainEngine.cancelMatch(matchId);
    } else {
      await this.auctionEngine.cancelMatch(matchId);
    }

    await this.prisma.$transaction([
      this.prisma.match.update({
        where: { id: matchId },
        data: { status: 'CANCELLED', endedAt: new Date() },
      }),
      this.prisma.room.update({
        where: { id: match.roomId },
        data: { status: 'CANCELLED' },
      }),
    ]);

    return { ok: true };
  }

  async leaveMatch(userId: string, matchId: string): Promise<{ ok: boolean }> {
    const match = await this.prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      throw new NotFoundException({ code: 'MATCH_NOT_FOUND', message: 'Match not found.' });
    }
    await this.roomsService.setConnectionStatus(match.roomId, userId, 'DISCONNECTED');
    this.nameChainEngine.updatePlayerConnection(matchId, userId, false);
    this.auctionEngine.updatePlayerConnection(matchId, userId, false);
    return { ok: true };
  }
}
