import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  AUCTION_FRANCHISES,
  generateRoomCode,
  getFranchiseByKey,
  mergeAuctionSettings,
  mergeNameChainSettings,
  normalizeRoomCode,
} from '@cricverse/game-rules';
import {
  AuctionSettings,
  ConnectionStatus,
  GameKey,
  GameSummary,
  NameChainSettings,
  RoomStatus,
  RoomView,
} from '@cricverse/shared-types';
import { APP_ENV } from '../common/env';
import { PrismaService } from '../common/prisma.service';

const roomInclude = {
  game: true,
  players: {
    include: {
      user: {
        select: { id: true, displayName: true, avatar: true },
      },
    },
    orderBy: { seat: 'asc' as const },
  },
};

type RoomWithRelations = NonNullable<
  Awaited<ReturnType<RoomsService['fetchRoomRaw']>>
>;

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  async listGames(): Promise<GameSummary[]> {
    const games = await this.prisma.game.findMany({
      where: { enabled: true },
      orderBy: { key: 'desc' },
    });
    return games.map((g) => ({
      id: g.id,
      key: g.key as GameKey,
      name: g.name,
      description: g.description,
      minPlayers: g.minPlayers,
      maxPlayers: g.maxPlayers,
      enabled: g.enabled,
      defaultSettings: JSON.parse(g.defaultSettingsJson) as Record<string, unknown>,
    }));
  }

  private async fetchRoomRaw(roomId: string) {
    return this.prisma.room.findUnique({
      where: { id: roomId },
      include: roomInclude,
    });
  }

  private toRoomView(room: RoomWithRelations): RoomView {
    const settings = JSON.parse(room.settingsJson) as NameChainSettings | AuctionSettings;
    return {
      id: room.id,
      code: room.code,
      gameKey: room.game.key as GameKey,
      gameName: room.game.name,
      hostUserId: room.hostUserId,
      status: room.status as RoomStatus,
      locked: room.locked,
      minPlayers: settings.minPlayers,
      maxPlayers: settings.maxPlayers,
      settings,
      players: room.players.map((p) => ({
        id: p.id,
        userId: p.userId,
        displayName: p.user.displayName,
        avatar: p.user.avatar,
        seat: p.seat,
        isReady: p.isReady,
        isHost: p.userId === room.hostUserId,
        connectionStatus: p.connectionStatus as ConnectionStatus,
        franchiseKey: p.franchiseKey,
      })),
      activeMatchId: room.activeMatchId,
      expiresAt: room.expiresAt ? room.expiresAt.toISOString() : null,
      createdAt: room.createdAt.toISOString(),
    };
  }

  private normalizeSettings(
    gameKey: GameKey,
    overrides?: Partial<NameChainSettings> | Partial<AuctionSettings> | null,
  ): NameChainSettings | AuctionSettings {
    if (gameKey === 'auction') {
      return mergeAuctionSettings(overrides as Partial<AuctionSettings> | null);
    }
    return mergeNameChainSettings(overrides as Partial<NameChainSettings> | null);
  }

  private pickAvailableFranchise(takenKeys: Set<string>): string | null {
    const free = AUCTION_FRANCHISES.find((f) => !takenKeys.has(f.key));
    return free ? free.key : null;
  }

  private async generateUniqueCode(): Promise<string> {
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const candidate = generateRoomCode(6);
      const exists = await this.prisma.room.findUnique({ where: { code: candidate } });
      if (!exists) return candidate;
    }
    return generateRoomCode(8);
  }

  async createRoom(
    hostUserId: string,
    gameKey: GameKey,
    rawSettings?: Partial<NameChainSettings> | Partial<AuctionSettings>,
  ): Promise<RoomView> {
    const game = await this.prisma.game.findUnique({ where: { key: gameKey } });
    if (!game || !game.enabled) {
      throw new NotFoundException({
        code: 'GAME_NOT_AVAILABLE',
        message: 'Selected game is not currently available.',
      });
    }

    const code = await this.generateUniqueCode();
    const settings = this.normalizeSettings(gameKey, rawSettings);
    const expiresAt = new Date(Date.now() + APP_ENV.roomExpiryMinutes * 60_000);
    const franchiseKey =
      gameKey === 'auction' ? this.pickAvailableFranchise(new Set()) : null;

    const room = await this.prisma.room.create({
      data: {
        code,
        gameId: game.id,
        hostUserId,
        status: 'WAITING',
        locked: false,
        settingsJson: JSON.stringify(settings),
        expiresAt,
        players: {
          create: {
            userId: hostUserId,
            seat: 0,
            isReady: true,
            connectionStatus: 'CONNECTED',
            franchiseKey,
          },
        },
      },
      include: roomInclude,
    });

    return this.toRoomView(room);
  }

  async getRoom(roomId: string): Promise<RoomView> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    await this.checkAndExpire(room);
    return this.toRoomView(room);
  }

  async getRoomByCode(code: string): Promise<RoomView> {
    const normalized = normalizeRoomCode(code);
    const room = await this.prisma.room.findUnique({
      where: { code: normalized },
      include: roomInclude,
    });
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: `No room found with code "${normalized}".` });
    }
    return this.toRoomView(room);
  }

  private async checkAndExpire(room: RoomWithRelations): Promise<void> {
    if (
      room.status === 'WAITING' &&
      room.expiresAt &&
      room.expiresAt.getTime() < Date.now()
    ) {
      await this.prisma.room.update({
        where: { id: room.id },
        data: { status: 'EXPIRED' },
      });
      room.status = 'EXPIRED';
    }
  }

  async joinByCode(userId: string, code: string): Promise<{ room: RoomView; joined: boolean }> {
    const normalized = normalizeRoomCode(code);
    if (!normalized || normalized.length < 4) {
      throw new BadRequestException({ code: 'INVALID_CODE', message: 'Please enter a valid room code.' });
    }

    const room = await this.prisma.room.findUnique({
      where: { code: normalized },
      include: roomInclude,
    });
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: `Room "${normalized}" was not found.` });
    }

    return this.joinExistingRoom(userId, room);
  }

  async joinById(userId: string, roomId: string): Promise<{ room: RoomView; joined: boolean }> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    return this.joinExistingRoom(userId, room);
  }

  private async joinExistingRoom(
    userId: string,
    room: RoomWithRelations,
  ): Promise<{ room: RoomView; joined: boolean }> {
    await this.checkAndExpire(room);

    // Existing seat can always rejoin (FRD ROOM-010 & §5.3)
    const existing = room.players.find((p) => p.userId === userId);
    if (existing) {
      await this.prisma.roomPlayer.update({
        where: { id: existing.id },
        data: { connectionStatus: 'CONNECTED' },
      });
      const updated = await this.fetchRoomRaw(room.id);
      return { room: this.toRoomView(updated!), joined: false };
    }

    if (room.status === 'EXPIRED' || room.status === 'CANCELLED') {
      throw new BadRequestException({ code: 'ROOM_CLOSED', message: 'This room is no longer active.' });
    }
    if (room.status !== 'WAITING') {
      throw new BadRequestException({ code: 'MATCH_IN_PROGRESS', message: 'This match has already started.' });
    }
    if (room.locked) {
      throw new BadRequestException({ code: 'ROOM_LOCKED', message: 'This room is locked by the host.' });
    }

    const settings = JSON.parse(room.settingsJson) as NameChainSettings | AuctionSettings;
    if (room.players.length >= settings.maxPlayers) {
      throw new BadRequestException({ code: 'ROOM_FULL', message: 'This room has reached its player limit.' });
    }

    const usedSeats = new Set(room.players.map((p) => p.seat));
    let seat = 0;
    while (usedSeats.has(seat)) seat += 1;

    const takenFranchises = new Set(
      room.players.map((p) => p.franchiseKey).filter((k): k is string => Boolean(k)),
    );
    const franchiseKey =
      room.game.key === 'auction' ? this.pickAvailableFranchise(takenFranchises) : null;

    await this.prisma.roomPlayer.create({
      data: {
        roomId: room.id,
        userId,
        seat,
        isReady: false,
        connectionStatus: 'CONNECTED',
        franchiseKey,
      },
    });

    const updated = await this.fetchRoomRaw(room.id);
    return { room: this.toRoomView(updated!), joined: true };
  }

  async leaveRoom(userId: string, roomId: string): Promise<{ room: RoomView | null; left: boolean }> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    const member = room.players.find((p) => p.userId === userId);
    if (!member) {
      return { room: this.toRoomView(room), left: false };
    }

    if (room.status === 'IN_PROGRESS') {
      // During live match, mark disconnected rather than deleting seat so reconnect works.
      await this.prisma.roomPlayer.update({
        where: { id: member.id },
        data: { connectionStatus: 'DISCONNECTED' },
      });
      const updated = await this.fetchRoomRaw(roomId);
      return { room: this.toRoomView(updated!), left: false };
    }

    await this.prisma.roomPlayer.delete({ where: { id: member.id } });
    const remaining = await this.prisma.roomPlayer.findMany({
      where: { roomId },
      orderBy: { seat: 'asc' },
    });

    if (remaining.length === 0) {
      await this.prisma.room.update({
        where: { id: roomId },
        data: { status: 'CANCELLED' },
      });
      return { room: null, left: true };
    }

    // Reassign host automatically if host left (FRD §3.2)
    if (room.hostUserId === userId) {
      await this.prisma.room.update({
        where: { id: roomId },
        data: { hostUserId: remaining[0].userId },
      });
    }

    const updated = await this.fetchRoomRaw(roomId);
    return { room: this.toRoomView(updated!), left: true };
  }

  async setReady(userId: string, roomId: string, isReady: boolean): Promise<RoomView> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    const member = room.players.find((p) => p.userId === userId);
    if (!member) {
      throw new ForbiddenException({ code: 'NOT_IN_ROOM', message: 'You are not a member of this room.' });
    }
    await this.prisma.roomPlayer.update({
      where: { id: member.id },
      data: { isReady },
    });
    const updated = await this.fetchRoomRaw(roomId);
    return this.toRoomView(updated!);
  }

  async selectFranchise(userId: string, roomId: string, franchiseKey: string): Promise<RoomView> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    if (room.game.key !== 'auction') {
      throw new BadRequestException({ code: 'INVALID_GAME', message: 'Franchise selection is only for Auction rooms.' });
    }
    if (room.status !== 'WAITING') {
      throw new BadRequestException({ code: 'MATCH_IN_PROGRESS', message: 'Cannot change franchise after match start.' });
    }
    const franchise = getFranchiseByKey(franchiseKey);
    if (!franchise) {
      throw new BadRequestException({ code: 'INVALID_FRANCHISE', message: 'Unknown franchise selected.' });
    }
    const member = room.players.find((p) => p.userId === userId);
    if (!member) {
      throw new ForbiddenException({ code: 'NOT_IN_ROOM', message: 'You are not a member of this room.' });
    }
    const taken = room.players.find((p) => p.userId !== userId && p.franchiseKey === franchiseKey);
    if (taken) {
      throw new ConflictException({
        code: 'FRANCHISE_TAKEN',
        message: `${franchise.name} has already been selected by another player.`,
      });
    }

    await this.prisma.roomPlayer.update({
      where: { id: member.id },
      data: { franchiseKey },
    });
    const updated = await this.fetchRoomRaw(roomId);
    return this.toRoomView(updated!);
  }

  async updateSettings(
    userId: string,
    roomId: string,
    rawOverrides: Partial<NameChainSettings> | Partial<AuctionSettings>,
  ): Promise<RoomView> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    if (room.hostUserId !== userId) {
      throw new ForbiddenException({ code: 'HOST_ONLY', message: 'Only the room host can change settings.' });
    }
    if (room.status !== 'WAITING') {
      throw new BadRequestException({ code: 'MATCH_IN_PROGRESS', message: 'Settings cannot be changed after start.' });
    }

    const current = JSON.parse(room.settingsJson) as NameChainSettings | AuctionSettings;
    const merged = this.normalizeSettings(room.game.key as GameKey, {
      ...current,
      ...rawOverrides,
    } as Partial<NameChainSettings> | Partial<AuctionSettings>);

    if (merged.maxPlayers < room.players.length) {
      throw new BadRequestException({
        code: 'CAPACITY_TOO_LOW',
        message: `Player limit cannot be lower than current player count (${room.players.length}).`,
      });
    }

    await this.prisma.room.update({
      where: { id: roomId },
      data: { settingsJson: JSON.stringify(merged) },
    });
    const updated = await this.fetchRoomRaw(roomId);
    return this.toRoomView(updated!);
  }

  async setLocked(userId: string, roomId: string, locked: boolean): Promise<RoomView> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    if (room.hostUserId !== userId) {
      throw new ForbiddenException({ code: 'HOST_ONLY', message: 'Only the room host can lock the room.' });
    }
    await this.prisma.room.update({
      where: { id: roomId },
      data: { locked },
    });
    const updated = await this.fetchRoomRaw(roomId);
    return this.toRoomView(updated!);
  }

  async kickPlayer(userId: string, roomId: string, targetUserId: string): Promise<RoomView> {
    const room = await this.fetchRoomRaw(roomId);
    if (!room) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Room not found.' });
    }
    if (room.hostUserId !== userId) {
      throw new ForbiddenException({ code: 'HOST_ONLY', message: 'Only the room host can remove players.' });
    }
    if (room.status !== 'WAITING') {
      throw new BadRequestException({ code: 'MATCH_IN_PROGRESS', message: 'Cannot remove players during a match.' });
    }
    if (targetUserId === userId) {
      throw new BadRequestException({ code: 'CANNOT_KICK_HOST', message: 'Host cannot kick themselves.' });
    }

    await this.prisma.roomPlayer.deleteMany({
      where: { roomId, userId: targetUserId },
    });
    const updated = await this.fetchRoomRaw(roomId);
    return this.toRoomView(updated!);
  }

  async setConnectionStatus(
    roomId: string,
    userId: string,
    status: ConnectionStatus,
  ): Promise<void> {
    await this.prisma.roomPlayer.updateMany({
      where: { roomId, userId },
      data: { connectionStatus: status },
    });
  }

  async createRematchRoom(userId: string, previousRoomId: string): Promise<RoomView> {
    const prev = await this.fetchRoomRaw(previousRoomId);
    if (!prev) {
      throw new NotFoundException({ code: 'ROOM_NOT_FOUND', message: 'Previous room not found.' });
    }
    const member = prev.players.find((p) => p.userId === userId);
    if (!member) {
      throw new ForbiddenException({ code: 'NOT_IN_ROOM', message: 'You were not in that room.' });
    }

    const code = await this.generateUniqueCode();
    const expiresAt = new Date(Date.now() + APP_ENV.roomExpiryMinutes * 60_000);
    const created = await this.prisma.room.create({
      data: {
        code,
        gameId: prev.gameId,
        hostUserId: userId,
        status: 'WAITING',
        locked: false,
        settingsJson: prev.settingsJson,
        expiresAt,
        players: {
          create: prev.players.map((p, idx) => ({
            userId: p.userId,
            seat: idx,
            isReady: p.userId === userId,
            connectionStatus: 'CONNECTED',
            franchiseKey: p.franchiseKey,
          })),
        },
      },
      include: roomInclude,
    });
    return this.toRoomView(created);
  }
}
