import {
  AuctionMode,
  AuctionSetKey,
  AuctionSettings,
  AuctionSquadPlayer,
  PlayerRole,
  PlayingXIScoreBreakdown,
} from '@cricverse/shared-types';

/**
 * Money is stored as integer LAKHS (1 crore = 100 lakhs) to avoid floating-point errors.
 */
export const DEFAULT_AUCTION_SETTINGS: AuctionSettings = {
  gameKey: 'auction',
  minPlayers: 2,
  maxPlayers: 10,
  mode: 'CLASSIC',
  purseLakhs: 13000, // ₹130 crore
  minSquadSize: 18,
  maxSquadSize: 25,
  maxOverseas: 8,
  minPlayerPriceLakhs: 30, // ₹30 lakh
  bidTimerSeconds: 15,
  rightToMatch: false,
  includeLegends: false,
  includeAcceleratedRound: true,
  impactPlayerEnabled: true,
};

export const AUCTION_MODE_PRESETS: Record<
  AuctionMode,
  Pick<AuctionSettings, 'minSquadSize' | 'maxSquadSize' | 'maxOverseas' | 'purseLakhs'>
> = {
  QUICK: {
    minSquadSize: 12,
    maxSquadSize: 12,
    maxOverseas: 4,
    purseLakhs: 9000, // ₹90 crore for brisk 12-player squads
  },
  CLASSIC: {
    minSquadSize: 18,
    maxSquadSize: 25,
    maxOverseas: 8,
    purseLakhs: 13000, // ₹130 crore (FRD §8.3)
  },
  FULL: {
    minSquadSize: 18,
    maxSquadSize: 25,
    maxOverseas: 8,
    purseLakhs: 13000, // ₹130 crore (FRD §8.3)
  },
};

export const AUCTION_SET_ORDER: Array<{ key: AuctionSetKey; label: string; basePriceHintLakhs: number }> = [
  { key: 'ELITE_MARQUEE', label: 'Elite / Marquee', basePriceHintLakhs: 200 },
  { key: 'STAR_BATTERS', label: 'Star Batters', basePriceHintLakhs: 150 },
  { key: 'STAR_BOWLERS', label: 'Star Bowlers', basePriceHintLakhs: 150 },
  { key: 'ALL_ROUNDERS', label: 'All-Rounders', basePriceHintLakhs: 150 },
  { key: 'WICKETKEEPERS', label: 'Wicketkeepers', basePriceHintLakhs: 100 },
  { key: 'OVERSEAS_PICKS', label: 'Overseas Picks', basePriceHintLakhs: 75 },
  { key: 'UNCAPPED_PLAYERS', label: 'Uncapped Players', basePriceHintLakhs: 30 },
  { key: 'LEGENDS', label: 'Retired Legends', basePriceHintLakhs: 150 },
  { key: 'ACCELERATED', label: 'Accelerated Round', basePriceHintLakhs: 30 },
];

export function mergeAuctionSettings(
  overrides?: Partial<AuctionSettings> | null,
): AuctionSettings {
  const mode: AuctionMode =
    overrides?.mode === 'QUICK' || overrides?.mode === 'FULL' || overrides?.mode === 'CLASSIC'
      ? overrides.mode
      : DEFAULT_AUCTION_SETTINGS.mode;
  const preset = AUCTION_MODE_PRESETS[mode];

  const minPlayers = Math.max(2, Math.min(10, Math.floor(overrides?.minPlayers ?? DEFAULT_AUCTION_SETTINGS.minPlayers)));
  const maxPlayers = Math.max(minPlayers, Math.min(10, Math.floor(overrides?.maxPlayers ?? DEFAULT_AUCTION_SETTINGS.maxPlayers)));
  const minSquadSize = Math.max(11, Math.min(25, Math.floor(overrides?.minSquadSize ?? preset.minSquadSize)));
  const maxSquadSize = Math.max(minSquadSize, Math.min(25, Math.floor(overrides?.maxSquadSize ?? preset.maxSquadSize)));

  return {
    gameKey: 'auction',
    minPlayers,
    maxPlayers,
    mode,
    purseLakhs: Math.max(2000, Math.min(25000, Math.floor(overrides?.purseLakhs ?? preset.purseLakhs))),
    minSquadSize,
    maxSquadSize,
    maxOverseas: Math.max(2, Math.min(12, Math.floor(overrides?.maxOverseas ?? preset.maxOverseas))),
    minPlayerPriceLakhs: Math.max(10, Math.min(100, Math.floor(overrides?.minPlayerPriceLakhs ?? DEFAULT_AUCTION_SETTINGS.minPlayerPriceLakhs))),
    bidTimerSeconds: Math.max(8, Math.min(45, Math.floor(overrides?.bidTimerSeconds ?? DEFAULT_AUCTION_SETTINGS.bidTimerSeconds))),
    rightToMatch: Boolean(overrides?.rightToMatch ?? false),
    includeLegends: Boolean(overrides?.includeLegends ?? false),
    includeAcceleratedRound: overrides?.includeAcceleratedRound ?? true,
    impactPlayerEnabled: overrides?.impactPlayerEnabled ?? true,
  };
}

/**
 * FRD §8.6 Bid Increments (amounts in integer lakhs):
 * - Below ₹1 crore (< 100): ₹5 lakh (5)
 * - ₹1 crore to ₹2 crore (100..199): ₹10 lakh (10)
 * - ₹2 crore to ₹3 crore (200..299): ₹20 lakh (20)
 * - ₹3 crore and above (>= 300): ₹25 lakh (25)
 */
export function getBidIncrementLakhs(currentBidLakhs: number): number {
  if (currentBidLakhs < 100) return 5;
  if (currentBidLakhs < 200) return 10;
  if (currentBidLakhs < 300) return 20;
  return 25;
}

export function getNextMinimumBidLakhs(
  basePriceLakhs: number,
  currentBidLakhs: number,
  hasExistingBid: boolean,
): number {
  if (!hasExistingBid) {
    return basePriceLakhs;
  }
  return currentBidLakhs + getBidIncrementLakhs(currentBidLakhs);
}

/**
 * FRD §8.7 Purse Protection:
 * Reserve enough purse to buy the remaining minimum squad slots at minPlayerPriceLakhs.
 * Example: 5 slots remaining AFTER winning this player at ₹30L => reserve ₹150L (₹1.5 Cr).
 */
export function calculateMinReserveLakhs(
  currentSquadCount: number,
  settings: Pick<AuctionSettings, 'minSquadSize' | 'minPlayerPriceLakhs'>,
): number {
  const remainingSlotsAfterPurchase = Math.max(0, settings.minSquadSize - (currentSquadCount + 1));
  return remainingSlotsAfterPurchase * settings.minPlayerPriceLakhs;
}

export function calculateMaxAllowedBidLakhs(
  purseRemainingLakhs: number,
  currentSquadCount: number,
  settings: Pick<AuctionSettings, 'minSquadSize' | 'minPlayerPriceLakhs'>,
): number {
  const reserve = calculateMinReserveLakhs(currentSquadCount, settings);
  return Math.max(0, purseRemainingLakhs - reserve);
}

export interface BidValidationInput {
  userId: string;
  amountLakhs: number;
  basePriceLakhs: number;
  currentBidLakhs: number;
  currentBidderUserId: string | null;
  isLotOverseas: boolean;
  purseRemainingLakhs: number;
  currentSquadCount: number;
  currentOverseasCount: number;
  settings: AuctionSettings;
}

export interface BidValidationResult {
  valid: boolean;
  code?: string;
  message?: string;
}

export function validateAuctionBid(input: BidValidationInput): BidValidationResult {
  const {
    userId,
    amountLakhs,
    basePriceLakhs,
    currentBidLakhs,
    currentBidderUserId,
    isLotOverseas,
    purseRemainingLakhs,
    currentSquadCount,
    currentOverseasCount,
    settings,
  } = input;

  if (!Number.isInteger(amountLakhs) || amountLakhs <= 0) {
    return { valid: false, code: 'INVALID_AMOUNT', message: 'Bid amount must be a positive integer.' };
  }

  if (currentBidderUserId && currentBidderUserId === userId) {
    return { valid: false, code: 'SELF_OUTBID', message: 'You already hold the highest bid on this player.' };
  }

  if (currentSquadCount >= settings.maxSquadSize) {
    return { valid: false, code: 'SQUAD_FULL', message: `Squad limit of ${settings.maxSquadSize} players reached.` };
  }

  if (isLotOverseas && currentOverseasCount >= settings.maxOverseas) {
    return { valid: false, code: 'OVERSEAS_LIMIT', message: `Overseas limit of ${settings.maxOverseas} players reached.` };
  }

  const hasBid = Boolean(currentBidderUserId);
  const minRequired = getNextMinimumBidLakhs(basePriceLakhs, currentBidLakhs, hasBid);
  if (amountLakhs < minRequired) {
    return {
      valid: false,
      code: 'BID_TOO_LOW',
      message: `Minimum valid bid is ${formatLakhs(minRequired)}.`,
    };
  }

  if (amountLakhs > purseRemainingLakhs) {
    return { valid: false, code: 'INSUFFICIENT_PURSE', message: 'Bid exceeds your remaining purse.' };
  }

  const minReserve = calculateMinReserveLakhs(currentSquadCount, settings);
  const maxAllowed = Math.max(0, purseRemainingLakhs - minReserve);
  if (amountLakhs > maxAllowed) {
    return {
      valid: false,
      code: 'PURSE_PROTECTION',
      message: `Purse protection active: retain at least ${formatLakhs(minReserve)} to fill remaining minimum squad slots. Max bid: ${formatLakhs(maxAllowed)}.`,
    };
  }

  return { valid: true };
}

export function formatLakhs(lakhs: number): string {
  if (lakhs >= 100) {
    const crores = lakhs / 100;
    const formatted = Number.isInteger(crores) ? crores.toString() : crores.toFixed(2).replace(/\.?0+$/, '');
    return `₹${formatted} Cr`;
  }
  return `₹${lakhs} L`;
}

export function isBowlingOption(player: Pick<AuctionSquadPlayer, 'role' | 'bowlingStyle'>): boolean {
  if (player.role === 'BOWLER' || player.role === 'ALL_ROUNDER') return true;
  const style = player.bowlingStyle.toLowerCase();
  return style.length > 0 && style !== 'none' && style !== 'does not bowl';
}

export interface PlayingXIValidationResult {
  valid: boolean;
  reason?: string;
  wicketkeeperCount: number;
  bowlingOptionCount: number;
  overseasCount: number;
}

/**
 * FRD §8.8 Playing XI requirements:
 * - Exactly 11 unique players from the team's squad
 * - Captain must be in the Playing XI
 * - Optional Impact Player must be from the squad and NOT already in Playing XI
 * - At least 1 wicketkeeper
 * - At least 5 bowling options
 * - No more than 4 overseas players
 */
export function validatePlayingXI(
  squad: AuctionSquadPlayer[],
  playingXIIds: string[],
  captainId: string,
  impactPlayerId?: string | null,
): PlayingXIValidationResult {
  const squadMap = new Map(squad.map((p) => [p.cricketPlayerId, p]));
  const uniqueIds = Array.from(new Set(playingXIIds));

  const empty = { wicketkeeperCount: 0, bowlingOptionCount: 0, overseasCount: 0 };

  if (uniqueIds.length !== 11) {
    return { ...empty, valid: false, reason: 'Playing XI must contain exactly 11 unique players.' };
  }

  const xiPlayers: AuctionSquadPlayer[] = [];
  for (const id of uniqueIds) {
    const found = squadMap.get(id);
    if (!found) {
      return { ...empty, valid: false, reason: 'All Playing XI players must belong to your squad.' };
    }
    xiPlayers.push(found);
  }

  if (!uniqueIds.includes(captainId)) {
    return { ...empty, valid: false, reason: 'Captain must be selected from your Playing XI.' };
  }

  if (impactPlayerId) {
    if (!squadMap.has(impactPlayerId)) {
      return { ...empty, valid: false, reason: 'Impact player must belong to your squad.' };
    }
    if (uniqueIds.includes(impactPlayerId)) {
      return { ...empty, valid: false, reason: 'Impact player must be selected from outside the Playing XI.' };
    }
  }

  const wicketkeeperCount = xiPlayers.filter((p) => p.role === 'WICKETKEEPER').length;
  const bowlingOptionCount = xiPlayers.filter(isBowlingOption).length;
  const overseasCount = xiPlayers.filter((p) => p.isOverseas).length;

  if (wicketkeeperCount < 1) {
    return {
      valid: false,
      reason: 'Playing XI must include at least 1 wicketkeeper.',
      wicketkeeperCount,
      bowlingOptionCount,
      overseasCount,
    };
  }
  if (bowlingOptionCount < 5) {
    return {
      valid: false,
      reason: 'Playing XI must include at least 5 bowling options.',
      wicketkeeperCount,
      bowlingOptionCount,
      overseasCount,
    };
  }
  if (overseasCount > 4) {
    return {
      valid: false,
      reason: 'Playing XI cannot have more than 4 overseas players.',
      wicketkeeperCount,
      bowlingOptionCount,
      overseasCount,
    };
  }

  return {
    valid: true,
    wicketkeeperCount,
    bowlingOptionCount,
    overseasCount,
  };
}

/**
 * FRD §8.8 Documented, deterministic 100-point squad scoring formula:
 * 1. Playing XI player ratings : 45 pts (scaled linearly from 65..95 avg rating)
 * 2. Role balance              : 25 pts (WK, batters, all-rounders, bowling options, specialist bowlers)
 * 3. Bench depth               : 15 pts (bench size vs target + avg rating of bench & impact player)
 * 4. Captain & leadership      :  5 pts (captain leadership rating out of 100)
 * 5. Value for money           : 10 pts (rating value relative to base price & remaining purse efficiency)
 */
export function scoreAuctionTeam(
  squad: AuctionSquadPlayer[],
  playingXIIds: string[],
  captainId: string,
  impactPlayerId: string | null | undefined,
  initialPurseLakhs: number,
  purseRemainingLakhs: number,
  minSquadSize: number,
): PlayingXIScoreBreakdown {
  if (squad.length < Math.min(11, minSquadSize)) {
    return {
      total: 0,
      qualified: false,
      disqualificationReason: `Squad has only ${squad.length} players (need at least 11 for Playing XI).`,
      playerRatingsScore: 0,
      roleBalanceScore: 0,
      benchDepthScore: 0,
      captainLeadershipScore: 0,
      valueForMoneyScore: 0,
      wicketkeeperCount: squad.filter((p) => p.role === 'WICKETKEEPER').length,
      bowlingOptionCount: squad.filter(isBowlingOption).length,
      overseasCount: squad.filter((p) => p.isOverseas).length,
      averageRating: 0,
    };
  }

  const validation = validatePlayingXI(squad, playingXIIds, captainId, impactPlayerId);
  if (!validation.valid) {
    return {
      total: 0,
      qualified: false,
      disqualificationReason: validation.reason,
      playerRatingsScore: 0,
      roleBalanceScore: 0,
      benchDepthScore: 0,
      captainLeadershipScore: 0,
      valueForMoneyScore: 0,
      wicketkeeperCount: validation.wicketkeeperCount,
      bowlingOptionCount: validation.bowlingOptionCount,
      overseasCount: validation.overseasCount,
      averageRating: 0,
    };
  }

  const xiSet = new Set(playingXIIds);
  const xi = squad.filter((p) => xiSet.has(p.cricketPlayerId));
  const bench = squad.filter((p) => !xiSet.has(p.cricketPlayerId));
  const captain = xi.find((p) => p.cricketPlayerId === captainId)!;
  const impact = impactPlayerId ? bench.find((p) => p.cricketPlayerId === impactPlayerId) : undefined;

  // 1. Playing XI player ratings (45 pts)
  const avgRating = xi.reduce((sum, p) => sum + p.rating, 0) / xi.length;
  const normalizedRating = clamp((avgRating - 60) / 36, 0, 1); // 60 -> 0, 96 -> 1
  const playerRatingsScore = round2(normalizedRating * 45);

  // 2. Role balance (25 pts)
  const roleCounts: Record<PlayerRole, number> = {
    BATTER: 0,
    BOWLER: 0,
    ALL_ROUNDER: 0,
    WICKETKEEPER: 0,
  };
  for (const p of xi) roleCounts[p.role] += 1;

  let rolePts = 0;
  // Wicketkeeper (5 pts)
  rolePts += roleCounts.WICKETKEEPER >= 1 ? 5 : 0;
  // Specialist batters (5 pts: ideal 3..5)
  if (roleCounts.BATTER >= 3 && roleCounts.BATTER <= 5) rolePts += 5;
  else if (roleCounts.BATTER >= 2) rolePts += 3;
  // All-rounders (5 pts: ideal >= 2)
  if (roleCounts.ALL_ROUNDER >= 2) rolePts += 5;
  else if (roleCounts.ALL_ROUNDER === 1) rolePts += 3;
  // Specialist bowlers (5 pts: ideal 3..4)
  if (roleCounts.BOWLER >= 3 && roleCounts.BOWLER <= 5) rolePts += 5;
  else if (roleCounts.BOWLER >= 2) rolePts += 3;
  // Total bowling options (5 pts: 6+ is ideal depth)
  if (validation.bowlingOptionCount >= 6) rolePts += 5;
  else if (validation.bowlingOptionCount === 5) rolePts += 3.5;
  const roleBalanceScore = round2(clamp(rolePts, 0, 25));

  // 3. Bench depth (15 pts)
  const targetBenchCount = Math.max(1, minSquadSize - 11);
  const benchCountFactor = clamp(bench.length / targetBenchCount, 0, 1);
  const avgBenchRating =
    bench.length > 0 ? bench.reduce((sum, p) => sum + p.rating, 0) / bench.length : 0;
  const benchQualityFactor = bench.length > 0 ? clamp((avgBenchRating - 60) / 30, 0, 1) : 0;
  const impactBonus = impact ? clamp((impact.rating - 65) / 25, 0, 1) * 2.5 : 0;
  const benchDepthScore = round2(clamp(benchCountFactor * 6 + benchQualityFactor * 6.5 + impactBonus, 0, 15));

  // 4. Captain & leadership (5 pts)
  const captainLeadershipScore = round2(clamp((captain.leadership / 100) * 5, 0, 5));

  // 5. Value for money (10 pts)
  const totalRating = squad.reduce((sum, p) => sum + p.rating, 0);
  const totalSpentLakhs = Math.max(1, initialPurseLakhs - purseRemainingLakhs);
  const totalBaseLakhs = Math.max(1, squad.reduce((sum, p) => sum + p.basePriceLakhs, 0));
  const ratingPerCrore = totalRating / (totalSpentLakhs / 100); // typical range ~ 8..28
  const efficiencyFactor = clamp((ratingPerCrore - 8) / 14, 0, 1);
  const spendDiscipline = totalSpentLakhs <= totalBaseLakhs * 3.5 ? 1 : clamp(totalBaseLakhs * 4.5 / totalSpentLakhs, 0.3, 1);
  const purseBonus = clamp(purseRemainingLakhs / Math.max(1, initialPurseLakhs), 0, 0.25) * 8; // up to 2 pts
  const valueForMoneyScore = round2(clamp(efficiencyFactor * 6.5 + spendDiscipline * 1.5 + purseBonus, 0, 10));

  const total = round2(
    playerRatingsScore +
      roleBalanceScore +
      benchDepthScore +
      captainLeadershipScore +
      valueForMoneyScore,
  );

  return {
    total,
    qualified: true,
    playerRatingsScore,
    roleBalanceScore,
    benchDepthScore,
    captainLeadershipScore,
    valueForMoneyScore,
    wicketkeeperCount: validation.wicketkeeperCount,
    bowlingOptionCount: validation.bowlingOptionCount,
    overseasCount: validation.overseasCount,
    averageRating: round2(avgRating),
  };
}

/**
 * Helper to auto-pick a valid, strong Playing XI from a squad (for UX convenience).
 */
export function suggestBestPlayingXI(squad: AuctionSquadPlayer[]): {
  playingXIIds: string[];
  captainId: string;
  impactPlayerId: string | null;
} | null {
  if (squad.length < 11) return null;

  const sorted = [...squad].sort((a, b) => b.rating - a.rating);
  const picked: AuctionSquadPlayer[] = [];
  const used = new Set<string>();
  let overseas = 0;

  const tryAdd = (player: AuctionSquadPlayer): boolean => {
    if (used.has(player.cricketPlayerId)) return false;
    if (picked.length >= 11) return false;
    if (player.isOverseas && overseas >= 4) return false;
    picked.push(player);
    used.add(player.cricketPlayerId);
    if (player.isOverseas) overseas += 1;
    return true;
  };

  // Step 1: 1 wicketkeeper
  for (const p of sorted) {
    if (p.role === 'WICKETKEEPER' && tryAdd(p)) break;
  }
  // Step 2: 5 bowling options
  for (const p of sorted) {
    if (picked.filter(isBowlingOption).length >= 5) break;
    if (isBowlingOption(p)) tryAdd(p);
  }
  // Step 3: fill remaining best players
  for (const p of sorted) {
    if (picked.length >= 11) break;
    tryAdd(p);
  }

  if (picked.length !== 11) return null;

  const captain = [...picked].sort((a, b) => b.leadership - a.leadership)[0];
  const impact = sorted.find((p) => !used.has(p.cricketPlayerId)) ?? null;

  const check = validatePlayingXI(
    squad,
    picked.map((p) => p.cricketPlayerId),
    captain.cricketPlayerId,
    impact?.cricketPlayerId ?? null,
  );
  if (!check.valid) return null;

  return {
    playingXIIds: picked.map((p) => p.cricketPlayerId),
    captainId: captain.cricketPlayerId,
    impactPlayerId: impact?.cricketPlayerId ?? null,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
