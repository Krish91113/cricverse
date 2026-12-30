import { randomInt, randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  AUCTION_SET_ORDER,
  calculateMaxAllowedBidLakhs,
  calculateMinReserveLakhs,
  getBidIncrementLakhs,
  getFranchiseByKey,
  getNextMinimumBidLakhs,
  mergeAuctionSettings,
  scoreAuctionTeam,
  suggestBestPlayingXI,
  validateAuctionBid,
  validatePlayingXI,
} from '@cricverse/game-rules';
import {
  AuctionBidActivity,
  AuctionPhase,
  AuctionPlayerCard,
  AuctionSetKey,
  AuctionSettings,
  AuctionSnapshot,
  AuctionSquadPlayer,
  AuctionTeamState,
  MatchPlayerResult,
  MatchResultSummary,
  PlayerRole,
  RoomView,
  SubmitPlayingXIRequest,
} from '@cricverse/shared-types';
import { PrismaService } from '../../common/prisma.service';
import { CricketDataService } from '../../cricket-data/cricket-data.service';
import { TimerSchedulerService } from '../../game-engine/timer-scheduler.service';
import { ScoringService } from '../../scoring/scoring.service';

interface ActiveAuctionState {
  snapshot: AuctionSnapshot;
  lots: AuctionPlayerCard[];
  unsoldPool: AuctionPlayerCard[];
  processedBidKeys: Set<string>;
  eventSeq: number;
  remainingMsOnPause: number | null;
}

export interface AuctionCallbacks {
  onSnapshot: (roomId: string, snapshot: AuctionSnapshot) => void;
  onBidUpdated: (
    roomId: string,
    payload: {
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
    },
  ) => void;
  onPlayerSold: (
    roomId: string,
    payload: {
      matchId: string;
      lotId: string;
      playerName: string;
      amountLakhs: number;
      winnerUserId: string;
      winnerFranchiseKey: string;
      winnerFranchiseName: string;
    },
  ) => void;
  onPlayerUnsold: (
    roomId: string,
    payload: { matchId: string; lotId: string; playerName: string },
  ) => void;
  onCompleted: (roomId: string, result: MatchResultSummary) => void;
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = randomInt(0, i + 1);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

@Injectable()
export class AuctionEngine {
  private readonly matches = new Map<string, ActiveAuctionState>();
  private callbacks: AuctionCallbacks | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cricketData: CricketDataService,
    private readonly scoring: ScoringService,
    private readonly timers: TimerSchedulerService,
  ) {}

  setCallbacks(callbacks: AuctionCallbacks): void {
    this.callbacks = callbacks;
  }

  async initializeMatch(matchId: string, room: RoomView): Promise<AuctionSnapshot> {
    const settings = mergeAuctionSettings(room.settings as Partial<AuctionSettings>);

    // Verify unique franchises for every player
    const orderedPlayers = [...room.players].sort((a, b) => a.seat - b.seat);
    const franchiseSet = new Set<string>();
    for (const p of orderedPlayers) {
      if (!p.franchiseKey || !getFranchiseByKey(p.franchiseKey)) {
        throw new Error(`${p.displayName} must select a valid franchise before starting.`);
      }
      if (franchiseSet.has(p.franchiseKey)) {
        throw new Error('Each franchise can only be selected once.');
      }
      franchiseSet.add(p.franchiseKey);
    }

    // Create DB AuctionTeam rows
    const teams: AuctionTeamState[] = [];
    for (const player of orderedPlayers) {
      const franchise = getFranchiseByKey(player.franchiseKey)!;
      const dbTeam = await this.prisma.auctionTeam.create({
        data: {
          matchId,
          userId: player.userId,
          franchiseKey: franchise.key,
          initialPurseLakhs: settings.purseLakhs,
          purseRemainingLakhs: settings.purseLakhs,
        },
      });
      teams.push({
        teamId: dbTeam.id,
        userId: player.userId,
        displayName: player.displayName,
        avatar: player.avatar,
        franchiseKey: franchise.key,
        franchiseName: franchise.name,
        shortCode: franchise.shortCode,
        primaryColor: franchise.primaryColor,
        secondaryColor: franchise.secondaryColor,
        purseRemainingLakhs: settings.purseLakhs,
        initialPurseLakhs: settings.purseLakhs,
        squadCount: 0,
        overseasCount: 0,
        minReserveLakhs: calculateMinReserveLakhs(0, settings),
        maxBidAllowedLakhs: calculateMaxAllowedBidLakhs(settings.purseLakhs, 0, settings),
        connectionStatus: player.connectionStatus,
        squad: [],
        playingXISubmitted: false,
        playingXIIds: [],
        captainId: null,
        impactPlayerId: null,
        scoreBreakdown: null,
      });
    }

    // Build randomized-within-set lot queue
    const pool = await this.cricketData.loadAuctionPool(settings.includeLegends);
    const lots: AuctionPlayerCard[] = [];
    let lotOrder = 0;

    for (const setDef of AUCTION_SET_ORDER) {
      if (setDef.key === 'ACCELERATED') continue;
      if (setDef.key === 'LEGENDS' && !settings.includeLegends) continue;
      const inSet = shuffleInPlace(pool.filter((p) => p.auctionSet === setDef.key));
      // For QUICK mode, trim large sets proportionally while ensuring plenty of WKs/bowlers/batters
      const maxPerSet = settings.mode === 'QUICK' ? Math.max(6, orderedPlayers.length * 3) : inSet.length;
      const chosen = inSet.slice(0, maxPerSet);

      for (const cp of chosen) {
        lotOrder += 1;
        const dbLot = await this.prisma.auctionLot.create({
          data: {
            matchId,
            cricketPlayerId: cp.id,
            lotOrder,
            isAccelerated: false,
            basePriceLakhs: cp.basePriceLakhs,
            status: 'PENDING',
          },
        });
        lots.push({
          lotId: dbLot.id,
          lotOrder,
          cricketPlayerId: cp.id,
          canonicalName: cp.canonicalName,
          country: cp.country,
          isOverseas: cp.isOverseas,
          role: cp.role as PlayerRole,
          battingStyle: cp.battingStyle,
          bowlingStyle: cp.bowlingStyle,
          rating: cp.rating,
          leadership: cp.leadership,
          basePriceLakhs: cp.basePriceLakhs,
          auctionSet: cp.auctionSet as AuctionSetKey,
          isAccelerated: false,
          isUncapped: cp.isUncapped,
          recentForm: cp.recentForm,
          status: 'PENDING',
          soldPriceLakhs: null,
          soldToUserId: null,
          soldToFranchiseKey: null,
        });
      }
    }

    const now = Date.now();
    const snapshot: AuctionSnapshot = {
      matchId,
      roomId: room.id,
      roomCode: room.code,
      gameKey: 'auction',
      status: 'IN_PROGRESS',
      phase: 'BIDDING',
      settings,
      hostUserId: room.hostUserId,
      currentLotIndex: -1,
      totalLots: lots.length,
      isAcceleratedRound: false,
      currentLot: null,
      currentBidLakhs: 0,
      currentBidIncrementLakhs: 0,
      nextMinimumBidLakhs: 0,
      currentBidderUserId: null,
      currentBidderFranchiseKey: null,
      currentBidderName: null,
      bidStartedAt: null,
      bidDeadlineAt: null,
      serverNow: new Date(now).toISOString(),
      lastSettlement: null,
      teams,
      recentBids: [],
      setPreviews: [],
      upcomingLots: [],
      unsoldCount: 0,
      soldCount: 0,
      playingXIDeadlineAt: null,
      result: null,
    };

    const state: ActiveAuctionState = {
      snapshot,
      lots,
      unsoldPool: [],
      processedBidKeys: new Set(),
      eventSeq: 0,
      remainingMsOnPause: null,
    };
    this.matches.set(matchId, state);

    await this.recordEvent(state, 'AUCTION_STARTED', {
      totalLots: lots.length,
      settings,
    });
    await this.openNextLot(state);

    return this.buildPublicSnapshot(state);
  }

  async getSnapshot(matchId: string): Promise<AuctionSnapshot | null> {
    const active = this.matches.get(matchId);
    if (active) {
      return this.buildPublicSnapshot(active);
    }

    // Restore from persisted snapshot (completed or resumed match)
    const match = await this.prisma.match.findUnique({ where: { id: matchId } });
    if (!match?.stateSnapshotJson) return null;
    const parsed = JSON.parse(match.stateSnapshotJson) as AuctionSnapshot;
    parsed.serverNow = new Date().toISOString();
    return parsed;
  }

  async placeBid(
    matchId: string,
    userId: string,
    lotId: string,
    amountLakhs: number,
    idempotencyKey: string,
  ): Promise<{ ok: boolean; code?: string; message?: string }> {
    const state = this.matches.get(matchId);
    if (!state) {
      return { ok: false, code: 'MATCH_NOT_ACTIVE', message: 'Auction is not active.' };
    }

    if (state.processedBidKeys.has(idempotencyKey)) {
      return { ok: true };
    }

    const snap = state.snapshot;
    if (snap.status !== 'IN_PROGRESS' || snap.phase !== 'BIDDING' || !snap.currentLot) {
      return { ok: false, code: 'NOT_BIDDING', message: 'Bidding is not open right now.' };
    }
    if (snap.currentLot.lotId !== lotId) {
      return { ok: false, code: 'STALE_LOT', message: 'This player lot is no longer active.' };
    }

    const now = Date.now();
    const deadlineMs = snap.bidDeadlineAt ? new Date(snap.bidDeadlineAt).getTime() : now;
    if (now > deadlineMs) {
      return { ok: false, code: 'BID_EXPIRED', message: 'Bidding timer has expired.' };
    }

    const team = snap.teams.find((t) => t.userId === userId);
    if (!team) {
      return { ok: false, code: 'NOT_IN_AUCTION', message: 'You are not a participant in this auction.' };
    }

    const validation = validateAuctionBid({
      userId,
      amountLakhs,
      basePriceLakhs: snap.currentLot.basePriceLakhs,
      currentBidLakhs: snap.currentBidLakhs,
      currentBidderUserId: snap.currentBidderUserId,
      isLotOverseas: snap.currentLot.isOverseas,
      purseRemainingLakhs: team.purseRemainingLakhs,
      currentSquadCount: team.squadCount,
      currentOverseasCount: team.overseasCount,
      settings: snap.settings,
    });

    if (!validation.valid) {
      return { ok: false, code: validation.code, message: validation.message };
    }

    state.processedBidKeys.add(idempotencyKey);
    snap.currentBidLakhs = amountLakhs;
    snap.currentBidIncrementLakhs = getBidIncrementLakhs(amountLakhs);
    snap.nextMinimumBidLakhs = getNextMinimumBidLakhs(
      snap.currentLot.basePriceLakhs,
      amountLakhs,
      true,
    );
    snap.currentBidderUserId = userId;
    snap.currentBidderFranchiseKey = team.franchiseKey;
    snap.currentBidderName = team.franchiseName;
    snap.bidStartedAt = new Date(now).toISOString();
    snap.bidDeadlineAt = new Date(now + snap.settings.bidTimerSeconds * 1000).toISOString();
    snap.serverNow = new Date(now).toISOString();

    const activity: AuctionBidActivity = {
      id: randomUUID(),
      lotId,
      playerName: snap.currentLot.canonicalName,
      userId,
      franchiseKey: team.franchiseKey,
      franchiseShortCode: team.shortCode,
      amountLakhs,
      createdAt: new Date(now).toISOString(),
    };
    snap.recentBids = [activity, ...snap.recentBids].slice(0, 20);

    await this.prisma.auctionBid
      .create({
        data: {
          matchId,
          lotId,
          userId,
          franchiseKey: team.franchiseKey,
          amountLakhs,
          idempotencyKey,
        },
      })
      .catch(() => {});

    await this.recordEvent(state, 'BID_PLACED', activity, idempotencyKey);
    await this.persistSnapshot(state);
    this.scheduleLotTimer(state, lotId, snap.settings.bidTimerSeconds * 1000);

    this.callbacks?.onBidUpdated(snap.roomId, {
      matchId,
      lotId,
      currentBidLakhs: snap.currentBidLakhs,
      nextMinimumBidLakhs: snap.nextMinimumBidLakhs,
      bidIncrementLakhs: snap.currentBidIncrementLakhs,
      bidderUserId: userId,
      bidderFranchiseKey: team.franchiseKey,
      bidderName: team.franchiseName,
      bidDeadlineAt: snap.bidDeadlineAt,
      serverNow: snap.serverNow,
      activity,
    });
    this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));

    return { ok: true };
  }

  async skipCurrentLot(matchId: string, requesterUserId: string, lotId: string): Promise<{ ok: boolean; message?: string }> {
    const state = this.matches.get(matchId);
    if (!state) return { ok: false, message: 'Auction is not active.' };
    if (state.snapshot.hostUserId !== requesterUserId) {
      return { ok: false, message: 'Only the host can close the current lot.' };
    }
    if (state.snapshot.currentLot?.lotId !== lotId || state.snapshot.phase !== 'BIDDING') {
      return { ok: false, message: 'Lot is not currently open for bidding.' };
    }
    await this.settleCurrentLot(state, lotId);
    return { ok: true };
  }

  async finishBiddingEarly(matchId: string, requesterUserId: string): Promise<{ ok: boolean; message?: string }> {
    const state = this.matches.get(matchId);
    if (!state) return { ok: false, message: 'Auction is not active.' };
    if (state.snapshot.hostUserId !== requesterUserId) {
      return { ok: false, message: 'Only the host can move to Playing XI selection.' };
    }
    if (state.snapshot.phase !== 'BIDDING' && state.snapshot.phase !== 'LOT_SETTLED') {
      return { ok: false, message: 'Bidding phase is already finished.' };
    }
    this.timers.cancelByPrefix(`auc:${matchId}:`);
    await this.startPlayingXIPhase(state);
    return { ok: true };
  }

  async setPaused(matchId: string, requesterUserId: string, paused: boolean): Promise<{ ok: boolean; message?: string }> {
    const state = this.matches.get(matchId);
    if (!state) return { ok: false, message: 'Auction is not active.' };
    if (state.snapshot.hostUserId !== requesterUserId) {
      return { ok: false, message: 'Only the host can pause or resume the auction.' };
    }

    const snap = state.snapshot;
    if (paused && snap.status === 'IN_PROGRESS' && snap.phase === 'BIDDING') {
      this.timers.cancelByPrefix(`auc:${matchId}:`);
      state.remainingMsOnPause = snap.bidDeadlineAt
        ? Math.max(3000, new Date(snap.bidDeadlineAt).getTime() - Date.now())
        : snap.settings.bidTimerSeconds * 1000;
      snap.status = 'PAUSED';
      snap.bidDeadlineAt = null;
      await this.prisma.match.update({ where: { id: matchId }, data: { status: 'PAUSED' } });
      await this.persistSnapshot(state);
      this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));
      return { ok: true };
    }

    if (!paused && snap.status === 'PAUSED' && snap.currentLot) {
      const remaining = state.remainingMsOnPause ?? snap.settings.bidTimerSeconds * 1000;
      state.remainingMsOnPause = null;
      snap.status = 'IN_PROGRESS';
      snap.bidDeadlineAt = new Date(Date.now() + remaining).toISOString();
      await this.prisma.match.update({ where: { id: matchId }, data: { status: 'IN_PROGRESS' } });
      await this.persistSnapshot(state);
      this.scheduleLotTimer(state, snap.currentLot.lotId, remaining);
      this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));
      return { ok: true };
    }

    return { ok: false, message: 'Cannot change pause state right now.' };
  }

  async submitPlayingXI(
    matchId: string,
    userId: string,
    payload: SubmitPlayingXIRequest,
  ): Promise<{ ok: boolean; code?: string; message?: string }> {
    const state = this.matches.get(matchId);
    if (!state) return { ok: false, code: 'MATCH_NOT_ACTIVE', message: 'Auction is not active.' };

    const snap = state.snapshot;
    if (snap.phase !== 'PLAYING_XI') {
      return { ok: false, code: 'WRONG_PHASE', message: 'Playing XI selection is not open.' };
    }

    const team = snap.teams.find((t) => t.userId === userId);
    if (!team) {
      return { ok: false, code: 'NOT_IN_AUCTION', message: 'Team not found.' };
    }

    const validation = validatePlayingXI(
      team.squad,
      payload.playingXIIds,
      payload.captainId,
      payload.impactPlayerId,
    );
    if (!validation.valid) {
      return { ok: false, code: 'INVALID_XI', message: validation.reason };
    }

    team.playingXISubmitted = true;
    team.playingXIIds = Array.from(new Set(payload.playingXIIds));
    team.captainId = payload.captainId;
    team.impactPlayerId = payload.impactPlayerId ?? null;
    team.scoreBreakdown = scoreAuctionTeam(
      team.squad,
      team.playingXIIds,
      team.captainId,
      team.impactPlayerId,
      team.initialPurseLakhs,
      team.purseRemainingLakhs,
      snap.settings.minSquadSize,
    );

    await this.prisma.auctionTeam.update({
      where: { id: team.teamId },
      data: {
        playingXIJson: JSON.stringify(team.playingXIIds),
        captainId: team.captainId,
        impactPlayerId: team.impactPlayerId,
        scoreBreakdownJson: JSON.stringify(team.scoreBreakdown),
      },
    });

    await this.recordEvent(state, 'PLAYING_XI_SUBMITTED', {
      userId,
      franchiseKey: team.franchiseKey,
      score: team.scoreBreakdown.total,
    });

    const eligibleTeams = snap.teams.filter((t) => t.squad.length >= 11);
    const allSubmitted = eligibleTeams.every((t) => t.playingXISubmitted);

    if (allSubmitted) {
      await this.completeAuction(state);
    } else {
      await this.persistSnapshot(state);
      this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));
    }

    return { ok: true };
  }

  private async openNextLot(state: ActiveAuctionState): Promise<void> {
    const snap = state.snapshot;

    // Check if every team is already at max squad size
    const everyoneFull = snap.teams.every((t) => t.squadCount >= snap.settings.maxSquadSize);
    if (everyoneFull) {
      await this.startPlayingXIPhase(state);
      return;
    }

    const nextIndex = snap.currentLotIndex + 1;
    if (nextIndex >= state.lots.length) {
      // Transition to accelerated round if enabled and unsold players exist
      if (
        !snap.isAcceleratedRound &&
        snap.settings.includeAcceleratedRound &&
        state.unsoldPool.length > 0
      ) {
        snap.isAcceleratedRound = true;
        const accelLots: AuctionPlayerCard[] = [];
        for (const unsold of shuffleInPlace([...state.unsoldPool])) {
          const order = state.lots.length + accelLots.length + 1;
          const dbLot = await this.prisma.auctionLot.create({
            data: {
              matchId: snap.matchId,
              cricketPlayerId: unsold.cricketPlayerId,
              lotOrder: order,
              isAccelerated: true,
              basePriceLakhs: unsold.basePriceLakhs,
              status: 'PENDING',
            },
          });
          accelLots.push({
            ...unsold,
            lotId: dbLot.id,
            lotOrder: order,
            isAccelerated: true,
            status: 'PENDING',
            soldPriceLakhs: null,
            soldToUserId: null,
            soldToFranchiseKey: null,
          });
        }
        state.unsoldPool = [];
        state.lots.push(...accelLots);
        snap.totalLots = state.lots.length;
        await this.openNextLot(state);
        return;
      }

      await this.startPlayingXIPhase(state);
      return;
    }

    const lot = state.lots[nextIndex];
    lot.status = 'ACTIVE';
    snap.currentLotIndex = nextIndex;
    snap.currentLot = lot;
    snap.phase = 'BIDDING';
    snap.currentBidLakhs = 0;
    snap.currentBidIncrementLakhs = getBidIncrementLakhs(lot.basePriceLakhs);
    snap.nextMinimumBidLakhs = lot.basePriceLakhs;
    snap.currentBidderUserId = null;
    snap.currentBidderFranchiseKey = null;
    snap.currentBidderName = null;

    const now = Date.now();
    snap.bidStartedAt = new Date(now).toISOString();
    snap.bidDeadlineAt = new Date(now + snap.settings.bidTimerSeconds * 1000).toISOString();
    snap.serverNow = new Date(now).toISOString();

    await this.prisma.auctionLot.update({
      where: { id: lot.lotId },
      data: { status: 'ACTIVE' },
    });

    await this.persistSnapshot(state);
    this.scheduleLotTimer(state, lot.lotId, snap.settings.bidTimerSeconds * 1000);
    this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));
  }

  private async settleCurrentLot(state: ActiveAuctionState, expectedLotId: string): Promise<void> {
    const snap = state.snapshot;
    if (snap.status !== 'IN_PROGRESS' || snap.phase !== 'BIDDING' || !snap.currentLot) return;
    if (snap.currentLot.lotId !== expectedLotId) return;

    this.timers.cancel(`auc:${snap.matchId}:lot:${expectedLotId}`);
    const lot = snap.currentLot;
    const nowIso = new Date().toISOString();

    if (snap.currentBidderUserId && snap.currentBidLakhs > 0) {
      const winner = snap.teams.find((t) => t.userId === snap.currentBidderUserId)!;
      const salePrice = snap.currentBidLakhs;

      lot.status = 'SOLD';
      lot.soldPriceLakhs = salePrice;
      lot.soldToUserId = winner.userId;
      lot.soldToFranchiseKey = winner.franchiseKey;

      const squadEntry: AuctionSquadPlayer = {
        cricketPlayerId: lot.cricketPlayerId,
        canonicalName: lot.canonicalName,
        country: lot.country,
        isOverseas: lot.isOverseas,
        role: lot.role,
        battingStyle: lot.battingStyle,
        bowlingStyle: lot.bowlingStyle,
        rating: lot.rating,
        leadership: lot.leadership,
        basePriceLakhs: lot.basePriceLakhs,
        purchasePriceLakhs: salePrice,
        auctionSet: lot.auctionSet,
      };

      winner.squad.push(squadEntry);
      winner.purseRemainingLakhs -= salePrice;
      winner.squadCount = winner.squad.length;
      winner.overseasCount = winner.squad.filter((p) => p.isOverseas).length;
      winner.minReserveLakhs = calculateMinReserveLakhs(winner.squadCount, snap.settings);
      winner.maxBidAllowedLakhs = calculateMaxAllowedBidLakhs(
        winner.purseRemainingLakhs,
        winner.squadCount,
        snap.settings,
      );

      await this.prisma.$transaction([
        this.prisma.auctionLot.update({
          where: { id: lot.lotId },
          data: { status: 'SOLD', soldPriceLakhs: salePrice, soldToTeamId: winner.teamId },
        }),
        this.prisma.auctionTeam.update({
          where: { id: winner.teamId },
          data: { purseRemainingLakhs: winner.purseRemainingLakhs },
        }),
        this.prisma.squadPlayer.create({
          data: {
            teamId: winner.teamId,
            matchId: snap.matchId,
            cricketPlayerId: lot.cricketPlayerId,
            purchasePriceLakhs: salePrice,
          },
        }),
      ]);

      snap.soldCount += 1;
      snap.lastSettlement = {
        lotId: lot.lotId,
        playerName: lot.canonicalName,
        status: 'SOLD',
        amountLakhs: salePrice,
        winnerUserId: winner.userId,
        winnerFranchiseKey: winner.franchiseKey,
        winnerFranchiseName: winner.franchiseName,
        timestamp: nowIso,
      };

      await this.recordEvent(state, 'PLAYER_SOLD', snap.lastSettlement);
      this.callbacks?.onPlayerSold(snap.roomId, {
        matchId: snap.matchId,
        lotId: lot.lotId,
        playerName: lot.canonicalName,
        amountLakhs: salePrice,
        winnerUserId: winner.userId,
        winnerFranchiseKey: winner.franchiseKey,
        winnerFranchiseName: winner.franchiseName,
      });
    } else {
      lot.status = 'UNSOLD';
      snap.unsoldCount += 1;
      if (!lot.isAccelerated) {
        state.unsoldPool.push(lot);
      }

      await this.prisma.auctionLot.update({
        where: { id: lot.lotId },
        data: { status: 'UNSOLD' },
      });

      snap.lastSettlement = {
        lotId: lot.lotId,
        playerName: lot.canonicalName,
        status: 'UNSOLD',
        amountLakhs: null,
        winnerUserId: null,
        winnerFranchiseKey: null,
        winnerFranchiseName: null,
        timestamp: nowIso,
      };

      await this.recordEvent(state, 'PLAYER_UNSOLD', snap.lastSettlement);
      this.callbacks?.onPlayerUnsold(snap.roomId, {
        matchId: snap.matchId,
        lotId: lot.lotId,
        playerName: lot.canonicalName,
      });
    }

    snap.phase = 'LOT_SETTLED';
    snap.bidDeadlineAt = null;
    await this.persistSnapshot(state);
    this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));

    // Advance after brief celebration banner
    this.timers.schedule(`auc:${snap.matchId}:next:${lot.lotId}`, 2200, () => {
      void this.openNextLot(state);
    });
  }

  private async startPlayingXIPhase(state: ActiveAuctionState): Promise<void> {
    const snap = state.snapshot;
    snap.phase = 'PLAYING_XI';
    snap.currentLot = null;
    snap.bidDeadlineAt = null;
    snap.playingXIDeadlineAt = new Date(Date.now() + 5 * 60_000).toISOString();
    snap.serverNow = new Date().toISOString();

    const eligibleCount = snap.teams.filter((t) => t.squad.length >= 11).length;
    if (eligibleCount === 0) {
      await this.completeAuction(state);
      return;
    }

    await this.recordEvent(state, 'PLAYING_XI_PHASE_STARTED', {
      deadline: snap.playingXIDeadlineAt,
    });
    await this.persistSnapshot(state);
    this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));

    this.timers.schedule(`auc:${snap.matchId}:xi-deadline`, 5 * 60_000, () => {
      void this.completeAuction(state);
    });
  }

  private async completeAuction(state: ActiveAuctionState): Promise<void> {
    const snap = state.snapshot;
    this.timers.cancelByPrefix(`auc:${snap.matchId}:`);

    // Auto-evaluate any unsubmitted teams (auto-pick valid XI if squad >= 11, else mark disqualified)
    for (const team of snap.teams) {
      if (!team.scoreBreakdown) {
        if (team.squad.length >= 11) {
          const auto = suggestBestPlayingXI(team.squad);
          if (auto) {
            team.playingXIIds = auto.playingXIIds;
            team.captainId = auto.captainId;
            team.impactPlayerId = auto.impactPlayerId;
            team.playingXISubmitted = true;
          }
        }
        team.scoreBreakdown = scoreAuctionTeam(
          team.squad,
          team.playingXIIds,
          team.captainId || '',
          team.impactPlayerId,
          team.initialPurseLakhs,
          team.purseRemainingLakhs,
          snap.settings.minSquadSize,
        );
        await this.prisma.auctionTeam.update({
          where: { id: team.teamId },
          data: {
            playingXIJson: JSON.stringify(team.playingXIIds),
            captainId: team.captainId,
            impactPlayerId: team.impactPlayerId,
            scoreBreakdownJson: JSON.stringify(team.scoreBreakdown),
          },
        });
      }
    }

    // Rank: qualified first, highest score out of 100, tie-break by purse remaining (FRD §8.8)
    const ranked = [...snap.teams].sort((a, b) => {
      const aq = a.scoreBreakdown?.qualified ? 1 : 0;
      const bq = b.scoreBreakdown?.qualified ? 1 : 0;
      if (bq !== aq) return bq - aq;
      const at = a.scoreBreakdown?.total ?? 0;
      const bt = b.scoreBreakdown?.total ?? 0;
      if (bt !== at) return bt - at;
      return b.purseRemainingLakhs - a.purseRemainingLakhs;
    });

    const rankings: MatchPlayerResult[] = ranked.map((t, idx) => ({
      userId: t.userId,
      displayName: t.displayName,
      avatar: t.avatar,
      seat: idx,
      finalScore: t.scoreBreakdown?.total ?? 0,
      rank: idx + 1,
      outcome: !t.scoreBreakdown?.qualified
        ? 'DISQUALIFIED'
        : idx === 0
          ? 'WINNER'
          : idx === 1
            ? 'RUNNER_UP'
            : 'PARTICIPANT',
      stats: {
        franchiseKey: t.franchiseKey,
        franchiseName: t.franchiseName,
        purseRemainingLakhs: t.purseRemainingLakhs,
        squadCount: t.squadCount,
        overseasCount: t.overseasCount,
        breakdown: t.scoreBreakdown,
      },
    }));

    const result: MatchResultSummary = {
      matchId: snap.matchId,
      roomId: snap.roomId,
      gameKey: 'auction',
      winnerUserId: rankings[0]?.outcome === 'WINNER' ? rankings[0].userId : null,
      winnerDisplayName: rankings[0]?.outcome === 'WINNER' ? rankings[0].displayName : null,
      rankings,
      details: {
        mode: snap.settings.mode,
        soldCount: snap.soldCount,
        unsoldCount: snap.unsoldCount,
      },
      completedAt: new Date().toISOString(),
    };

    snap.status = 'COMPLETED';
    snap.phase = 'COMPLETED';
    snap.result = result;
    snap.serverNow = new Date().toISOString();

    await this.recordEvent(state, 'MATCH_COMPLETED', result);
    await this.persistSnapshot(state);
    await this.scoring.persistMatchResult(result);

    this.callbacks?.onSnapshot(snap.roomId, this.buildPublicSnapshot(state));
    this.callbacks?.onCompleted(snap.roomId, result);
    this.matches.delete(snap.matchId);
  }

  async cancelMatch(matchId: string): Promise<void> {
    const state = this.matches.get(matchId);
    if (!state) return;
    this.timers.cancelByPrefix(`auc:${matchId}:`);
    state.snapshot.status = 'CANCELLED';
    await this.persistSnapshot(state);
    this.matches.delete(matchId);
  }

  updatePlayerConnection(matchId: string, userId: string, connected: boolean): void {
    const state = this.matches.get(matchId);
    if (!state) return;
    const team = state.snapshot.teams.find((t) => t.userId === userId);
    if (team) {
      team.connectionStatus = connected ? 'CONNECTED' : 'DISCONNECTED';
      this.callbacks?.onSnapshot(state.snapshot.roomId, this.buildPublicSnapshot(state));
    }
  }

  private scheduleLotTimer(state: ActiveAuctionState, lotId: string, delayMs: number): void {
    this.timers.schedule(`auc:${state.snapshot.matchId}:lot:${lotId}`, delayMs, () => {
      void this.settleCurrentLot(state, lotId);
    });
  }

  private buildPublicSnapshot(state: ActiveAuctionState): AuctionSnapshot {
    const snap = state.snapshot;
    const setPreviews = AUCTION_SET_ORDER.filter(
      (s) => s.key !== 'ACCELERATED' && (s.key !== 'LEGENDS' || snap.settings.includeLegends),
    ).map((s) => {
      const matching = state.lots.filter((l) => l.auctionSet === s.key && !l.isAccelerated);
      return {
        setKey: s.key,
        label: s.label,
        totalLots: matching.length,
        remainingLots: matching.filter((l) => l.status === 'PENDING' || l.status === 'ACTIVE').length,
        basePriceHintLakhs: s.basePriceHintLakhs,
      };
    });

    const upcomingLots = state.lots
      .slice(Math.max(0, snap.currentLotIndex + 1), Math.max(0, snap.currentLotIndex + 7))
      .map((l) => ({ ...l }));

    return {
      ...snap,
      serverNow: new Date().toISOString(),
      setPreviews,
      upcomingLots,
      teams: snap.teams.map((t) => ({
        ...t,
        squad: [...t.squad],
      })),
      recentBids: [...snap.recentBids],
    };
  }

  private async recordEvent(
    state: ActiveAuctionState,
    eventType: string,
    payload: unknown,
    idempotencyKey?: string,
  ): Promise<void> {
    state.eventSeq += 1;
    await this.prisma.gameEvent
      .create({
        data: {
          matchId: state.snapshot.matchId,
          sequence: state.eventSeq,
          eventType,
          payloadJson: JSON.stringify(payload),
          idempotencyKey: idempotencyKey ?? null,
        },
      })
      .catch(() => {});
  }

  private async persistSnapshot(state: ActiveAuctionState): Promise<void> {
    const snap = this.buildPublicSnapshot(state);
    await this.prisma.match.update({
      where: { id: state.snapshot.matchId },
      data: { stateSnapshotJson: JSON.stringify(snap) },
    });
  }
}
