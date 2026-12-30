export type PlayerRole = 'BATTER' | 'BOWLER' | 'ALL_ROUNDER' | 'WICKETKEEPER';

export type AuctionSetKey =
  | 'ELITE_MARQUEE'
  | 'STAR_BATTERS'
  | 'STAR_BOWLERS'
  | 'ALL_ROUNDERS'
  | 'WICKETKEEPERS'
  | 'OVERSEAS_PICKS'
  | 'UNCAPPED_PLAYERS'
  | 'LEGENDS'
  | 'ACCELERATED'
  | 'NAME_CHAIN_POOL';

export interface CricketPlayerAliasDto {
  id: string;
  alias: string;
  normalizedAlias: string;
}

export interface CricketPlayerDto {
  id: string;
  canonicalName: string;
  normalizedName: string;
  startingLetter: string;
  endingLetter: string;
  country: string;
  isOverseas: boolean;
  role: PlayerRole;
  battingStyle: string;
  bowlingStyle: string;
  rating: number;
  leadership: number;
  basePriceLakhs: number;
  auctionSet: AuctionSetKey;
  isLegend: boolean;
  isUncapped: boolean;
  recentForm: string | null;
  dataSource: string;
  active: boolean;
  aliases: CricketPlayerAliasDto[];
}
