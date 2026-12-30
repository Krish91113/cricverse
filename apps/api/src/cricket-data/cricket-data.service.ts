import { Injectable } from '@nestjs/common';
import { LookupCricketPlayer } from '@cricverse/game-rules';
import { AuctionSetKey, CricketPlayerDto, PlayerRole } from '@cricverse/shared-types';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class CricketDataService {
  constructor(private readonly prisma: PrismaService) {}

  async listPlayers(options?: {
    search?: string;
    activeOnly?: boolean;
    auctionSet?: string;
    includeLegends?: boolean;
  }): Promise<CricketPlayerDto[]> {
    const players = await this.prisma.cricketPlayer.findMany({
      where: {
        ...(options?.activeOnly ? { active: true } : {}),
        ...(options?.auctionSet ? { auctionSet: options.auctionSet } : {}),
        ...(options?.includeLegends === false ? { isLegend: false } : {}),
        ...(options?.search
          ? {
              canonicalName: {
                contains: options.search.trim(),
              },
            }
          : {}),
      },
      include: { aliases: true },
      orderBy: [{ rating: 'desc' }, { canonicalName: 'asc' }],
    });

    return players.map((p) => this.mapDto(p));
  }

  async loadActiveLookupPlayers(): Promise<LookupCricketPlayer[]> {
    const players = await this.prisma.cricketPlayer.findMany({
      where: { active: true },
      include: { aliases: true },
    });

    return players.map((p) => ({
      id: p.id,
      canonicalName: p.canonicalName,
      normalizedName: p.normalizedName,
      startingLetter: p.startingLetter,
      endingLetter: p.endingLetter,
      aliases: p.aliases.map((a) => a.alias),
    }));
  }

  async loadAuctionPool(includeLegends: boolean) {
    return this.prisma.cricketPlayer.findMany({
      where: {
        active: true,
        ...(includeLegends ? {} : { isLegend: false }),
      },
      orderBy: [{ rating: 'desc' }, { canonicalName: 'asc' }],
    });
  }

  mapDto(p: {
    id: string;
    canonicalName: string;
    normalizedName: string;
    startingLetter: string;
    endingLetter: string;
    country: string;
    isOverseas: boolean;
    role: string;
    battingStyle: string;
    bowlingStyle: string;
    rating: number;
    leadership: number;
    basePriceLakhs: number;
    auctionSet: string;
    isLegend: boolean;
    isUncapped: boolean;
    recentForm: string | null;
    dataSource: string;
    active: boolean;
    aliases: Array<{ id: string; alias: string; normalizedAlias: string }>;
  }): CricketPlayerDto {
    return {
      id: p.id,
      canonicalName: p.canonicalName,
      normalizedName: p.normalizedName,
      startingLetter: p.startingLetter,
      endingLetter: p.endingLetter,
      country: p.country,
      isOverseas: p.isOverseas,
      role: p.role as PlayerRole,
      battingStyle: p.battingStyle,
      bowlingStyle: p.bowlingStyle,
      rating: p.rating,
      leadership: p.leadership,
      basePriceLakhs: p.basePriceLakhs,
      auctionSet: p.auctionSet as AuctionSetKey,
      isLegend: p.isLegend,
      isUncapped: p.isUncapped,
      recentForm: p.recentForm,
      dataSource: p.dataSource,
      active: p.active,
      aliases: p.aliases.map((a) => ({
        id: a.id,
        alias: a.alias,
        normalizedAlias: a.normalizedAlias,
      })),
    };
  }
}
