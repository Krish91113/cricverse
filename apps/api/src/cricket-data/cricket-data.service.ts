import { Injectable } from '@nestjs/common';
import { LookupCricketPlayer } from '@cricverse/game-rules';
import { AuctionSetKey, CricketPlayerDto, PlayerRole } from '@cricverse/shared-types';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class CricketDataService {
  private cachedLookupPlayers: LookupCricketPlayer[] | null = null;

  constructor(private readonly prisma: PrismaService) {}

  invalidateCache(): void {
    this.cachedLookupPlayers = null;
  }

  async listPlayers(options?: {
    search?: string;
    activeOnly?: boolean;
    auctionSet?: string;
    includeLegends?: boolean;
    limit?: number;
  }): Promise<CricketPlayerDto[]> {
    const take = Math.min(500, Math.max(20, options?.limit ?? (options?.search ? 100 : 150)));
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
      take,
    });

    return players.map((p) => this.mapDto(p));
  }

  /**
   * Returns all active cricketers (19,000+ world registry + curated stars) for
   * Cricket Name Chain. Cached in memory and invalidated on admin edits so match
   * starts stay instant.
   */
  async loadActiveLookupPlayers(): Promise<LookupCricketPlayer[]> {
    if (this.cachedLookupPlayers) {
      return this.cachedLookupPlayers;
    }

    const players = await this.prisma.cricketPlayer.findMany({
      where: { active: true },
      select: {
        id: true,
        canonicalName: true,
        normalizedName: true,
        startingLetter: true,
        endingLetter: true,
        aliases: {
          select: { alias: true },
        },
      },
    });

    this.cachedLookupPlayers = players.map((p) => ({
      id: p.id,
      canonicalName: p.canonicalName,
      normalizedName: p.normalizedName,
      startingLetter: p.startingLetter,
      endingLetter: p.endingLetter,
      aliases: p.aliases.map((a) => a.alias),
    }));

    return this.cachedLookupPlayers;
  }

  /**
   * Loads only curated/rated auction-eligible players for IPL Auction Arena
   * (excludes NAME_CHAIN_POOL rows that lack verified role/rating/country data).
   */
  async loadAuctionPool(includeLegends: boolean) {
    return this.prisma.cricketPlayer.findMany({
      where: {
        active: true,
        auctionSet: { not: 'NAME_CHAIN_POOL' },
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
