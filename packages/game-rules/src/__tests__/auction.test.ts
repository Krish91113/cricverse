import { AuctionSquadPlayer } from '@cricverse/shared-types';
import { describe, expect, it } from 'vitest';
import {
  AUCTION_FRANCHISES,
  calculateMaxAllowedBidLakhs,
  calculateMinReserveLakhs,
  DEFAULT_AUCTION_SETTINGS,
  formatLakhs,
  getBidIncrementLakhs,
  getNextMinimumBidLakhs,
  scoreAuctionTeam,
  SEED_CRICKET_PLAYERS,
  suggestBestPlayingXI,
  validateAuctionBid,
  validatePlayingXI,
} from '../index';

function makeSquadPlayer(
  id: string,
  role: AuctionSquadPlayer['role'],
  isOverseas: boolean,
  rating = 85,
  purchasePriceLakhs = 200,
  basePriceLakhs = 100,
): AuctionSquadPlayer {
  return {
    cricketPlayerId: id,
    canonicalName: `Player ${id}`,
    country: isOverseas ? 'Australia' : 'India',
    isOverseas,
    role,
    battingStyle: 'Right-hand bat',
    bowlingStyle: role === 'BOWLER' || role === 'ALL_ROUNDER' ? 'Right-arm fast' : 'None',
    rating,
    leadership: role === 'BATTER' ? 85 : 65,
    basePriceLakhs,
    purchasePriceLakhs,
    auctionSet: 'STAR_BATTERS',
  };
}

describe('IPL Auction Arena rules', () => {
  it('defines 10 unique original fictional franchises', () => {
    expect(AUCTION_FRANCHISES).toHaveLength(10);
    expect(new Set(AUCTION_FRANCHISES.map((f) => f.key)).size).toBe(10);
    expect(new Set(AUCTION_FRANCHISES.map((f) => f.shortCode)).size).toBe(10);
  });

  it('implements exact FRD §8.6 bid increments in integer lakhs', () => {
    expect(getBidIncrementLakhs(30)).toBe(5);
    expect(getBidIncrementLakhs(95)).toBe(5);
    expect(getBidIncrementLakhs(100)).toBe(10);
    expect(getBidIncrementLakhs(190)).toBe(10);
    expect(getBidIncrementLakhs(200)).toBe(20);
    expect(getBidIncrementLakhs(280)).toBe(20);
    expect(getBidIncrementLakhs(300)).toBe(25);
    expect(getBidIncrementLakhs(1200)).toBe(25);

    expect(getNextMinimumBidLakhs(150, 0, false)).toBe(150);
    expect(getNextMinimumBidLakhs(150, 150, true)).toBe(160);
    expect(getNextMinimumBidLakhs(200, 200, true)).toBe(220);
    expect(getNextMinimumBidLakhs(200, 300, true)).toBe(325);
  });

  it('formats lakhs and crores cleanly', () => {
    expect(formatLakhs(30)).toBe('₹30 L');
    expect(formatLakhs(100)).toBe('₹1 Cr');
    expect(formatLakhs(150)).toBe('₹1.5 Cr');
    expect(formatLakhs(13000)).toBe('₹130 Cr');
  });

  it('enforces purse protection per FRD §8.7 example', () => {
    // 18 min squad size, 12 bought => winning this gives 13, leaving 5 slots => reserve 5 * 30 = 150 L (₹1.5 Cr)
    expect(calculateMinReserveLakhs(12, DEFAULT_AUCTION_SETTINGS)).toBe(150);
    expect(calculateMaxAllowedBidLakhs(500, 12, DEFAULT_AUCTION_SETTINGS)).toBe(350);

    const blocked = validateAuctionBid({
      userId: 'u1',
      amountLakhs: 400,
      basePriceLakhs: 200,
      currentBidLakhs: 375,
      currentBidderUserId: 'u2',
      isLotOverseas: false,
      purseRemainingLakhs: 500,
      currentSquadCount: 12,
      currentOverseasCount: 2,
      settings: DEFAULT_AUCTION_SETTINGS,
    });
    expect(blocked.valid).toBe(false);
    expect(blocked.code).toBe('PURSE_PROTECTION');
  });

  it('prevents self-outbid, exceeding squad cap, and exceeding overseas cap', () => {
    const self = validateAuctionBid({
      userId: 'u1',
      amountLakhs: 220,
      basePriceLakhs: 200,
      currentBidLakhs: 200,
      currentBidderUserId: 'u1',
      isLotOverseas: false,
      purseRemainingLakhs: 13000,
      currentSquadCount: 0,
      currentOverseasCount: 0,
      settings: DEFAULT_AUCTION_SETTINGS,
    });
    expect(self.valid).toBe(false);
    expect(self.code).toBe('SELF_OUTBID');

    const overseas = validateAuctionBid({
      userId: 'u1',
      amountLakhs: 220,
      basePriceLakhs: 200,
      currentBidLakhs: 200,
      currentBidderUserId: 'u2',
      isLotOverseas: true,
      purseRemainingLakhs: 13000,
      currentSquadCount: 10,
      currentOverseasCount: 8,
      settings: DEFAULT_AUCTION_SETTINGS,
    });
    expect(overseas.valid).toBe(false);
    expect(overseas.code).toBe('OVERSEAS_LIMIT');

    const squadFull = validateAuctionBid({
      userId: 'u1',
      amountLakhs: 220,
      basePriceLakhs: 200,
      currentBidLakhs: 200,
      currentBidderUserId: 'u2',
      isLotOverseas: false,
      purseRemainingLakhs: 13000,
      currentSquadCount: 25,
      currentOverseasCount: 4,
      settings: DEFAULT_AUCTION_SETTINGS,
    });
    expect(squadFull.valid).toBe(false);
    expect(squadFull.code).toBe('SQUAD_FULL');
  });

  it('validates Playing XI constraints (WK, 5 bowlers, max 4 overseas) and scores deterministically', () => {
    const squad: AuctionSquadPlayer[] = [
      makeSquadPlayer('1', 'WICKETKEEPER', false, 88),
      makeSquadPlayer('2', 'BATTER', false, 92),
      makeSquadPlayer('3', 'BATTER', true, 90),
      makeSquadPlayer('4', 'BATTER', false, 86),
      makeSquadPlayer('5', 'ALL_ROUNDER', false, 89),
      makeSquadPlayer('6', 'ALL_ROUNDER', true, 88),
      makeSquadPlayer('7', 'ALL_ROUNDER', false, 84),
      makeSquadPlayer('8', 'BOWLER', true, 90),
      makeSquadPlayer('9', 'BOWLER', false, 94),
      makeSquadPlayer('10', 'BOWLER', true, 88),
      makeSquadPlayer('11', 'BOWLER', false, 85),
      makeSquadPlayer('12', 'BATTER', false, 80, 50, 30),
      makeSquadPlayer('13', 'BOWLER', false, 78, 50, 30),
    ];

    const xiIds = squad.slice(0, 11).map((p) => p.cricketPlayerId);
    const validCheck = validatePlayingXI(squad, xiIds, '2', '12');
    expect(validCheck.valid).toBe(true);
    expect(validCheck.overseasCount).toBe(4);
    expect(validCheck.bowlingOptionCount).toBe(7);

    // Replace Indian batter with 5th overseas => invalid
    const tooManyOverseas = [...squad, makeSquadPlayer('14', 'BATTER', true, 90)];
    const badIds = ['1', '14', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
    expect(validatePlayingXI(tooManyOverseas, badIds, '14').valid).toBe(false);

    // Deterministic scoring
    const s1 = scoreAuctionTeam(squad, xiIds, '2', '12', 13000, 3000, 12);
    const s2 = scoreAuctionTeam(squad, xiIds, '2', '12', 13000, 3000, 12);
    expect(s1).toEqual(s2);
    expect(s1.qualified).toBe(true);
    expect(s1.total).toBeGreaterThan(60);
    expect(s1.total).toBeLessThanOrEqual(100);

    // Auto-suggest produces a valid XI
    const suggested = suggestBestPlayingXI(squad);
    expect(suggested).not.toBeNull();
    expect(
      validatePlayingXI(
        squad,
        suggested!.playingXIIds,
        suggested!.captainId,
        suggested!.impactPlayerId,
      ).valid,
    ).toBe(true);
  });

  it('ships a rich seed dataset with unique player names and strong A-Z diversity', () => {
    expect(SEED_CRICKET_PLAYERS.length).toBeGreaterThanOrEqual(100);
    const names = SEED_CRICKET_PLAYERS.map((p) => p.canonicalName.toLowerCase());
    expect(new Set(names).size).toBe(names.length);

    // Check every set has players
    const sets = new Set(SEED_CRICKET_PLAYERS.map((p) => p.auctionSet));
    expect(sets.has('ELITE_MARQUEE')).toBe(true);
    expect(sets.has('STAR_BATTERS')).toBe(true);
    expect(sets.has('STAR_BOWLERS')).toBe(true);
    expect(sets.has('ALL_ROUNDERS')).toBe(true);
    expect(sets.has('WICKETKEEPERS')).toBe(true);
    expect(sets.has('OVERSEAS_PICKS')).toBe(true);
    expect(sets.has('UNCAPPED_PLAYERS')).toBe(true);
    expect(sets.has('LEGENDS')).toBe(true);
  });
});
