import { Injectable, BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import {
  compactPlayerKey,
  extractEndingLetter,
  extractStartingLetter,
  normalizePlayerName,
} from '@cricverse/game-rules';
import { AuctionSetKey, PlayerRole } from '@cricverse/shared-types';
import { PrismaService } from '../common/prisma.service';
import { CricketDataService } from '../cricket-data/cricket-data.service';

export interface UpsertPlayerInput {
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
  isLegend?: boolean;
  isUncapped?: boolean;
  recentForm?: string | null;
  active?: boolean;
  aliases?: string[];
}

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cricketData: CricketDataService,
    private readonly authService: AuthService,
  ) {}

  async getOverviewMetrics() {
    const [users, rooms, startedMatches, completedMatches, activePlayers, aliases] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.room.count(),
        this.prisma.match.count(),
        this.prisma.match.count({ where: { status: 'COMPLETED' } }),
        this.prisma.cricketPlayer.count({ where: { active: true } }),
        this.prisma.playerAlias.count(),
      ]);

    const completionRate =
      startedMatches > 0 ? Math.round((completedMatches / startedMatches) * 100) : 0;

    return {
      users,
      roomsCreated: rooms,
      matchesStarted: startedMatches,
      matchesCompleted: completedMatches,
      completionRate,
      activeCricketPlayers: activePlayers,
      aliasesCount: aliases,
    };
  }

  listAllPlayers(search?: string) {
    return this.cricketData.listPlayers({ search, activeOnly: false });
  }

  async createPlayer(actorUserId: string, input: UpsertPlayerInput) {
    const normalizedName = normalizePlayerName(input.canonicalName);
    if (!normalizedName) {
      throw new BadRequestException({ code: 'INVALID_NAME', message: 'Invalid player name.' });
    }
    const existing = await this.prisma.cricketPlayer.findUnique({ where: { normalizedName } });
    if (existing) {
      throw new ConflictException({
        code: 'PLAYER_EXISTS',
        message: `${input.canonicalName} already exists in the database.`,
      });
    }

    const created = await this.prisma.cricketPlayer.create({
      data: {
        canonicalName: input.canonicalName.trim(),
        normalizedName,
        startingLetter: extractStartingLetter(input.canonicalName),
        endingLetter: extractEndingLetter(input.canonicalName),
        country: input.country.trim(),
        isOverseas: input.isOverseas,
        role: input.role,
        battingStyle: input.battingStyle.trim(),
        bowlingStyle: input.bowlingStyle.trim(),
        rating: input.rating,
        leadership: input.leadership,
        basePriceLakhs: input.basePriceLakhs,
        auctionSet: input.auctionSet,
        isLegend: Boolean(input.isLegend),
        isUncapped: Boolean(input.isUncapped),
        recentForm: input.recentForm ?? null,
        active: input.active ?? true,
        dataSource: 'admin-managed',
      },
      include: { aliases: true },
    });

    for (const rawAlias of input.aliases ?? []) {
      await this.addAliasInternal(created.id, rawAlias);
    }

    await this.audit(actorUserId, 'PLAYER_CREATED', 'CricketPlayer', created.id, {
      canonicalName: created.canonicalName,
    });
    this.cricketData.invalidateCache();

    const refreshed = await this.prisma.cricketPlayer.findUnique({
      where: { id: created.id },
      include: { aliases: true },
    });
    return this.cricketData.mapDto(refreshed!);
  }

  async updatePlayer(actorUserId: string, playerId: string, input: Partial<UpsertPlayerInput>) {
    const existing = await this.prisma.cricketPlayer.findUnique({ where: { id: playerId } });
    if (!existing) {
      throw new NotFoundException({ code: 'PLAYER_NOT_FOUND', message: 'Cricket player not found.' });
    }

    const canonicalName = input.canonicalName?.trim() ?? existing.canonicalName;
    const updated = await this.prisma.cricketPlayer.update({
      where: { id: playerId },
      data: {
        canonicalName,
        normalizedName: normalizePlayerName(canonicalName),
        startingLetter: extractStartingLetter(canonicalName),
        endingLetter: extractEndingLetter(canonicalName),
        ...(input.country !== undefined ? { country: input.country.trim() } : {}),
        ...(input.isOverseas !== undefined ? { isOverseas: input.isOverseas } : {}),
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.battingStyle !== undefined ? { battingStyle: input.battingStyle.trim() } : {}),
        ...(input.bowlingStyle !== undefined ? { bowlingStyle: input.bowlingStyle.trim() } : {}),
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.leadership !== undefined ? { leadership: input.leadership } : {}),
        ...(input.basePriceLakhs !== undefined ? { basePriceLakhs: input.basePriceLakhs } : {}),
        ...(input.auctionSet !== undefined ? { auctionSet: input.auctionSet } : {}),
        ...(input.isLegend !== undefined ? { isLegend: input.isLegend } : {}),
        ...(input.isUncapped !== undefined ? { isUncapped: input.isUncapped } : {}),
        ...(input.recentForm !== undefined ? { recentForm: input.recentForm } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
      },
      include: { aliases: true },
    });

    await this.audit(actorUserId, 'PLAYER_UPDATED', 'CricketPlayer', playerId, input);
    this.cricketData.invalidateCache();
    return this.cricketData.mapDto(updated);
  }

  private async addAliasInternal(cricketPlayerId: string, rawAlias: string): Promise<boolean> {
    const alias = rawAlias.trim();
    const normalizedAlias = normalizePlayerName(alias);
    if (!normalizedAlias) return false;
    const existing = await this.prisma.playerAlias.findUnique({ where: { normalizedAlias } });
    if (existing) return false;
    await this.prisma.playerAlias.create({
      data: {
        cricketPlayerId,
        alias,
        normalizedAlias,
        compactAlias: compactPlayerKey(alias),
      },
    });
    return true;
  }

  async addAlias(actorUserId: string, playerId: string, alias: string) {
    const player = await this.prisma.cricketPlayer.findUnique({ where: { id: playerId } });
    if (!player) {
      throw new NotFoundException({ code: 'PLAYER_NOT_FOUND', message: 'Player not found.' });
    }
    const created = await this.addAliasInternal(playerId, alias);
    if (!created) {
      throw new ConflictException({ code: 'ALIAS_EXISTS', message: 'Alias already exists.' });
    }
    await this.audit(actorUserId, 'ALIAS_ADDED', 'CricketPlayer', playerId, { alias });
    this.cricketData.invalidateCache();
    const refreshed = await this.prisma.cricketPlayer.findUnique({
      where: { id: playerId },
      include: { aliases: true },
    });
    return this.cricketData.mapDto(refreshed!);
  }

  async importPlayersCsv(actorUserId: string, csvText: string) {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new BadRequestException({
        code: 'INVALID_CSV',
        message:
          'CSV must include a header row and at least one player row (canonicalName,country,isOverseas,role,battingStyle,bowlingStyle,rating,leadership,basePriceLakhs,auctionSet,aliases).',
      });
    }

    const headers = lines[0].split(',').map((h) => h.trim());
    let imported = 0;
    let skipped = 0;

    for (let i = 1; i < lines.length; i += 1) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const row: Record<string, string> = {};
      headers.forEach((h, idx) => {
        row[h] = cols[idx] ?? '';
      });
      if (!row.canonicalName) {
        skipped += 1;
        continue;
      }

      const normalizedName = normalizePlayerName(row.canonicalName);
      const exists = await this.prisma.cricketPlayer.findUnique({ where: { normalizedName } });
      if (exists) {
        skipped += 1;
        continue;
      }

      const role = (['BATTER', 'BOWLER', 'ALL_ROUNDER', 'WICKETKEEPER'].includes(row.role)
        ? row.role
        : 'BATTER') as PlayerRole;

      const player = await this.prisma.cricketPlayer.create({
        data: {
          canonicalName: row.canonicalName,
          normalizedName,
          startingLetter: extractStartingLetter(row.canonicalName),
          endingLetter: extractEndingLetter(row.canonicalName),
          country: row.country || 'India',
          isOverseas: row.isOverseas === 'true' || row.isOverseas === '1',
          role,
          battingStyle: row.battingStyle || 'Right-hand bat',
          bowlingStyle: row.bowlingStyle || 'None',
          rating: Math.max(50, Math.min(99, Number(row.rating) || 75)),
          leadership: Math.max(40, Math.min(99, Number(row.leadership) || 60)),
          basePriceLakhs: Math.max(10, Number(row.basePriceLakhs) || 30),
          auctionSet: (row.auctionSet || 'UNCAPPED_PLAYERS') as AuctionSetKey,
          isLegend: row.auctionSet === 'LEGENDS',
          isUncapped: row.auctionSet === 'UNCAPPED_PLAYERS',
          dataSource: 'admin-csv-import',
          active: true,
        },
      });

      if (row.aliases) {
        for (const a of row.aliases.split('|')) {
          await this.addAliasInternal(player.id, a);
        }
      }
      imported += 1;
    }

    await this.audit(actorUserId, 'PLAYERS_CSV_IMPORTED', 'CricketPlayer', null, {
      imported,
      skipped,
    });
    this.cricketData.invalidateCache();
    return { imported, skipped };
  }

  async listUsers() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        displayName: true,
        avatar: true,
        role: true,
        disabled: true,
        createdAt: true,
      },
    });
    return users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }));
  }

  async setUserDisabled(actorUserId: string, targetUserId: string, disabled: boolean) {
    if (actorUserId === targetUserId && disabled) {
      throw new BadRequestException({ code: 'CANNOT_DISABLE_SELF', message: 'You cannot disable your own admin account.' });
    }
    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: { disabled },
      select: { id: true, email: true, displayName: true, role: true, disabled: true },
    });
    await this.audit(actorUserId, disabled ? 'USER_DISABLED' : 'USER_ENABLED', 'User', targetUserId, {});
    this.authService.invalidateUserCache(targetUserId);
    return updated;
  }

  async listGames() {
    return this.prisma.game.findMany({ orderBy: { key: 'desc' } });
  }

  async setGameEnabled(actorUserId: string, gameId: string, enabled: boolean) {
    const game = await this.prisma.game.update({
      where: { id: gameId },
      data: { enabled },
    });
    await this.audit(actorUserId, 'GAME_TOGGLED', 'Game', gameId, { enabled });
    return game;
  }

  async listRecentMatches() {
    const matches = await this.prisma.match.findMany({
      include: {
        game: true,
        room: true,
        players: { include: { user: { select: { displayName: true } } } },
        result: { include: { winner: { select: { displayName: true } } } },
        _count: { select: { events: true } },
      },
      orderBy: { startedAt: 'desc' },
      take: 40,
    });
    return matches.map((m) => ({
      id: m.id,
      roomCode: m.room.code,
      gameKey: m.game.key,
      gameName: m.game.name,
      status: m.status,
      playerCount: m.players.length,
      winner: m.result?.winner?.displayName ?? null,
      eventsCount: m._count.events,
      startedAt: m.startedAt.toISOString(),
      endedAt: m.endedAt ? m.endedAt.toISOString() : null,
    }));
  }

  async getMatchEvents(matchId: string) {
    const events = await this.prisma.gameEvent.findMany({
      where: { matchId },
      orderBy: { sequence: 'asc' },
      take: 200,
    });
    return events.map((e) => ({
      id: e.id,
      sequence: e.sequence,
      eventType: e.eventType,
      payload: JSON.parse(e.payloadJson),
      createdAt: e.createdAt.toISOString(),
    }));
  }

  private async audit(
    actorUserId: string,
    action: string,
    targetType: string,
    targetId: string | null,
    detail: unknown,
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action,
        targetType,
        targetId,
        detailJson: JSON.stringify(detail ?? {}),
      },
    });
  }
}
