import { randomInt } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  buildPlayerLookupMaps,
  evaluateNameChainSubmission,
  findNextActivePlayerIndex,
  getTurnDurationSeconds,
  LookupCricketPlayer,
  mergeNameChainSettings,
  PrecomputedSearchEntry,
  rankNameChainPlayers,
  shouldEndNameChainMatch,
} from '@cricverse/game-rules';
import {
  MatchPlayerResult,
  MatchResultSummary,
  NameChainFeedback,
  NameChainSnapshot,
  NameChainSettings,
  RoomView,
} from '@cricverse/shared-types';
import { PrismaService } from '../../common/prisma.service';
import { CricketDataService } from '../../cricket-data/cricket-data.service';
import { TimerSchedulerService } from '../../game-engine/timer-scheduler.service';
import { ScoringService } from '../../scoring/scoring.service';

interface ActiveNameChainState {
  snapshot: NameChainSnapshot;
  usedPlayerIds: Set<string>;
  processedKeys: Map<string, NameChainFeedback>;
  playersByNormalized: Map<string, LookupCricketPlayer>;
  playersByCompact: Map<string, LookupCricketPlayer>;
  letterBuckets: Map<string, PrecomputedSearchEntry[]>;
  allLookupPlayers: LookupCricketPlayer[];
  eventSeq: number;
}

export interface NameChainCallbacks {
  onSnapshot: (roomId: string, snapshot: NameChainSnapshot) => void;
  onTurnStarted: (roomId: string, snapshot: NameChainSnapshot) => void;
  onAnswerResult: (roomId: string, matchId: string, feedback: NameChainFeedback) => void;
  onPlayerEliminated: (
    roomId: string,
    payload: { matchId: string; userId: string; displayName: string; reason: string },
  ) => void;
  onCompleted: (roomId: string, result: MatchResultSummary) => void;
}

@Injectable()
export class NameChainEngine {
  private readonly matches = new Map<string, ActiveNameChainState>();
  private callbacks: NameChainCallbacks | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cricketData: CricketDataService,
    private readonly scoring: ScoringService,
    private readonly timers: TimerSchedulerService,
  ) {}

  setCallbacks(callbacks: NameChainCallbacks): void {
    this.callbacks = callbacks;
  }

  async initializeMatch(matchId: string, room: RoomView): Promise<NameChainSnapshot> {
    const settings = mergeNameChainSettings(room.settings as Partial<NameChainSettings>);
    const lookupPlayers = await this.cricketData.loadActiveLookupPlayers();
    const { byNormalized, byCompact, byLetterBuckets } = buildPlayerLookupMaps(lookupPlayers);

    // Determine starting player seat
    const orderedPlayers = [...room.players].sort((a, b) => a.seat - b.seat);
    const startIdx =
      settings.startingPlayerMode === 'HOST'
        ? Math.max(
            0,
            orderedPlayers.findIndex((p) => p.userId === room.hostUserId),
          )
        : randomInt(0, orderedPlayers.length);

    const rotatedPlayers = [
      ...orderedPlayers.slice(startIdx),
      ...orderedPlayers.slice(0, startIdx),
    ];

    const now = Date.now();
    const turnDurationSec = getTurnDurationSeconds(1, settings);
    const deadline = now + turnDurationSec * 1000;

    const snapshot: NameChainSnapshot = {
      matchId,
      roomId: room.id,
      roomCode: room.code,
      gameKey: 'name-chain',
      status: 'IN_PROGRESS',
      settings,
      roundNumber: 1,
      turnNumber: 1,
      activeUserId: rotatedPlayers[0].userId,
      requiredLetter: null, // First player can name any approved cricketer!
      lastAcceptedPlayer: null,
      turnStartedAt: new Date(now).toISOString(),
      turnDeadlineAt: new Date(deadline).toISOString(),
      serverNow: new Date(now).toISOString(),
      players: rotatedPlayers.map((p, idx) => ({
        userId: p.userId,
        displayName: p.displayName,
        avatar: p.avatar,
        seat: idx,
        score: 0,
        lives: settings.startingLives,
        streak: 0,
        validAnswers: 0,
        invalidAnswers: 0,
        timeouts: 0,
        eliminated: false,
        connectionStatus: p.connectionStatus,
      })),
      usedCount: 0,
      history: [],
      lastFeedback: null,
      result: null,
    };

    const state: ActiveNameChainState = {
      snapshot,
      usedPlayerIds: new Set(),
      processedKeys: new Map(),
      playersByNormalized: byNormalized,
      playersByCompact: byCompact,
      letterBuckets: byLetterBuckets,
      allLookupPlayers: lookupPlayers,
      eventSeq: 0,
    };
    this.matches.set(matchId, state);

    await this.recordEvent(state, 'MATCH_STARTED', {
      startingUserId: snapshot.activeUserId,
      settings,
    });
    await this.persistSnapshot(state);
    this.scheduleTurnTimeout(state);

    return this.cloneSnapshot(state.snapshot);
  }

  async getSnapshot(matchId: string): Promise<NameChainSnapshot | null> {
    const active = this.matches.get(matchId);
    if (active) {
      return this.cloneSnapshot(active.snapshot);
    }

    // Fallback: restore persisted snapshot from DB (e.g., completed matches or after restart)
    const match = await this.prisma.match.findUnique({ where: { id: matchId } });
    if (!match?.stateSnapshotJson) return null;
    const parsed = JSON.parse(match.stateSnapshotJson) as NameChainSnapshot;
    parsed.serverNow = new Date().toISOString();
    return parsed;
  }

  async submitAnswer(
    matchId: string,
    userId: string,
    rawAnswer: string,
    idempotencyKey: string,
  ): Promise<NameChainFeedback> {
    const state = this.matches.get(matchId);
    if (!state) {
      return {
        turnNumber: 0,
        userId,
        displayName: 'Player',
        accepted: false,
        submittedText: rawAnswer,
        reason: 'MATCH_NOT_ACTIVE',
        message: 'This match is not currently active.',
        pointsDelta: 0,
        lifeLost: false,
        eliminated: false,
        suggestions: [],
        timestamp: new Date().toISOString(),
      };
    }

    // Idempotency check: never double-process repeated socket messages (FRD §6.5 & §7.6)
    const existing = state.processedKeys.get(idempotencyKey);
    if (existing) {
      return existing;
    }

    const snap = state.snapshot;
    const playerIdx = snap.players.findIndex((p) => p.userId === userId);
    const player = playerIdx >= 0 ? snap.players[playerIdx] : null;

    if (snap.status !== 'IN_PROGRESS' || !player) {
      return {
        turnNumber: snap.turnNumber,
        userId,
        displayName: player?.displayName ?? 'Player',
        accepted: false,
        submittedText: rawAnswer,
        reason: 'MATCH_NOT_ACTIVE',
        message: 'Match is not accepting submissions right now.',
        pointsDelta: 0,
        lifeLost: false,
        eliminated: false,
        suggestions: [],
        timestamp: new Date().toISOString(),
      };
    }

    if (snap.activeUserId !== userId || player.eliminated) {
      return {
        turnNumber: snap.turnNumber,
        userId,
        displayName: player.displayName,
        accepted: false,
        submittedText: rawAnswer,
        reason: 'NOT_YOUR_TURN',
        message: 'It is not your turn right now.',
        pointsDelta: 0,
        lifeLost: false,
        eliminated: false,
        suggestions: [],
        timestamp: new Date().toISOString(),
      };
    }

    const now = Date.now();
    const deadlineMs = snap.turnDeadlineAt ? new Date(snap.turnDeadlineAt).getTime() : now;
    if (now > deadlineMs) {
      const timeoutFeedback = await this.handleTimeoutInternal(state, snap.turnNumber, 'Submission arrived after server deadline.');
      if (timeoutFeedback) {
        state.processedKeys.set(idempotencyKey, timeoutFeedback);
        return timeoutFeedback;
      }
    }

    const startedMs = snap.turnStartedAt ? new Date(snap.turnStartedAt).getTime() : now;
    const elapsedMs = Math.max(0, now - startedMs);

    const outcome = evaluateNameChainSubmission({
      rawAnswer,
      requiredLetter: snap.requiredLetter,
      usedPlayerIds: state.usedPlayerIds,
      playersByNormalizedKey: state.playersByNormalized,
      playersByCompactKey: state.playersByCompact,
      allCandidates: state.allLookupPlayers,
      letterBuckets: state.letterBuckets,
      elapsedMs,
      currentStreak: player.streak,
      settings: snap.settings,
    });

    if (outcome.reason === 'EMPTY_SUBMISSION') {
      const feedback: NameChainFeedback = {
        turnNumber: snap.turnNumber,
        userId,
        displayName: player.displayName,
        accepted: false,
        submittedText: rawAnswer,
        reason: 'EMPTY_SUBMISSION',
        message: outcome.message,
        pointsDelta: 0,
        lifeLost: false,
        eliminated: false,
        suggestions: [],
        timestamp: new Date(now).toISOString(),
      };
      return feedback;
    }

    let lifeLost = false;
    let eliminated = false;

    player.score += outcome.pointsDelta;
    player.streak = outcome.nextStreak;

    if (outcome.accepted && outcome.matchedPlayer) {
      this.timers.cancel(`nc:${matchId}:turn:${snap.turnNumber}`);
      state.usedPlayerIds.add(outcome.matchedPlayer.id);
      snap.usedCount = state.usedPlayerIds.size;
      player.validAnswers += 1;

      snap.lastAcceptedPlayer = {
        cricketPlayerId: outcome.matchedPlayer.id,
        canonicalName: outcome.matchedPlayer.canonicalName,
        endingLetter: outcome.nextRequiredLetter || '',
        answeredByName: player.displayName,
      };
      snap.requiredLetter = outcome.nextRequiredLetter;

      snap.history.push({
        turnNumber: snap.turnNumber,
        roundNumber: snap.roundNumber,
        userId: player.userId,
        displayName: player.displayName,
        cricketPlayerId: outcome.matchedPlayer.id,
        canonicalName: outcome.matchedPlayer.canonicalName,
        startingLetter: outcome.matchedPlayer.startingLetter,
        endingLetter: outcome.nextRequiredLetter || '',
        pointsDelta: outcome.pointsDelta,
        fastBonus: outcome.fastBonus,
        streakBonus: outcome.streakBonus,
        autoCorrected: outcome.autoCorrected,
        submittedAt: new Date(now).toISOString(),
        elapsedMs,
      });

      // Persist DB records (usedPlayer unique constraint protects integrity)
      try {
        await this.prisma.usedPlayer.create({
          data: { matchId, cricketPlayerId: outcome.matchedPlayer.id },
        });
      } catch {
        // Ignore if already persisted
      }
    } else {
      player.invalidAnswers += 1;
      if (outcome.lifePenalty > 0) {
        player.lives = Math.max(0, player.lives - outcome.lifePenalty);
        lifeLost = true;
        if (player.lives <= 0) {
          player.eliminated = true;
          eliminated = true;
        }
      }
      if (outcome.consumesTurn || eliminated) {
        this.timers.cancel(`nc:${matchId}:turn:${snap.turnNumber}`);
      }
    }

    const feedback: NameChainFeedback = {
      turnNumber: snap.turnNumber,
      userId,
      displayName: player.displayName,
      accepted: outcome.accepted,
      submittedText: rawAnswer.trim(),
      canonicalName: outcome.matchedPlayer?.canonicalName,
      autoCorrected: outcome.autoCorrected,
      reason: outcome.reason,
      message: outcome.message,
      pointsDelta: outcome.pointsDelta,
      lifeLost,
      eliminated,
      suggestions: outcome.suggestions,
      timestamp: new Date(now).toISOString(),
    };
    snap.lastFeedback = feedback;
    state.processedKeys.set(idempotencyKey, feedback);

    // Persist submission & score event
    await this.prisma.nameChainSubmission
      .create({
        data: {
          matchId,
          userId,
          cricketPlayerId: outcome.matchedPlayer?.id ?? null,
          submittedText: rawAnswer.trim(),
          turnNumber: snap.turnNumber,
          accepted: outcome.accepted,
          reason: outcome.reason ?? null,
          pointsDelta: outcome.pointsDelta,
          idempotencyKey,
        },
      })
      .catch(() => {});

    if (outcome.pointsDelta !== 0) {
      await this.scoring.recordScoreEvent({
        matchId,
        userId,
        pointsDelta: outcome.pointsDelta,
        reason: outcome.accepted ? 'VALID_ANSWER' : (outcome.reason ?? 'INVALID_ANSWER'),
        idempotencyKey,
      });
    }

    await this.recordEvent(
      state,
      outcome.accepted ? 'ANSWER_ACCEPTED' : 'ANSWER_REJECTED',
      feedback,
      idempotencyKey,
    );

    if (eliminated) {
      this.callbacks?.onPlayerEliminated(snap.roomId, {
        matchId,
        userId,
        displayName: player.displayName,
        reason: outcome.reason ?? 'ELIMINATED',
      });
    }

    this.callbacks?.onAnswerResult(snap.roomId, matchId, feedback);

    if (outcome.consumesTurn || eliminated) {
      await this.advanceTurn(state, playerIdx);
    } else {
      await this.persistSnapshot(state);
      this.callbacks?.onSnapshot(snap.roomId, this.cloneSnapshot(snap));
    }

    return feedback;
  }

  private async handleTimeoutInternal(
    state: ActiveNameChainState,
    expectedTurnNumber: number,
    message = 'Time expired!',
  ): Promise<NameChainFeedback | null> {
    const snap = state.snapshot;
    if (snap.status !== 'IN_PROGRESS' || snap.turnNumber !== expectedTurnNumber) {
      return null;
    }

    const playerIdx = snap.players.findIndex((p) => p.userId === snap.activeUserId);
    if (playerIdx < 0) return null;

    const player = snap.players[playerIdx];
    const penalty = snap.settings.scoring.timeout;
    player.score += penalty;
    player.streak = 0;
    player.timeouts += 1;

    let lifeLost = false;
    let eliminated = false;
    if (snap.settings.mode !== 'POINTS') {
      player.lives = Math.max(0, player.lives - 1);
      lifeLost = true;
      if (player.lives <= 0) {
        player.eliminated = true;
        eliminated = true;
      }
    }

    const feedback: NameChainFeedback = {
      turnNumber: snap.turnNumber,
      userId: player.userId,
      displayName: player.displayName,
      accepted: false,
      submittedText: '',
      reason: 'TIMEOUT',
      message: `${player.displayName} ran out of time! (${message})`,
      pointsDelta: penalty,
      lifeLost,
      eliminated,
      suggestions: [],
      timestamp: new Date().toISOString(),
    };
    snap.lastFeedback = feedback;

    await this.scoring.recordScoreEvent({
      matchId: snap.matchId,
      userId: player.userId,
      pointsDelta: penalty,
      reason: 'TIMEOUT',
      idempotencyKey: `timeout:${snap.matchId}:${snap.turnNumber}`,
    });

    await this.recordEvent(
      state,
      'TURN_TIMEOUT',
      feedback,
      `timeout:${snap.matchId}:${snap.turnNumber}`,
    );

    if (eliminated) {
      this.callbacks?.onPlayerEliminated(snap.roomId, {
        matchId: snap.matchId,
        userId: player.userId,
        displayName: player.displayName,
        reason: 'TIMEOUT',
      });
    }

    this.callbacks?.onAnswerResult(snap.roomId, snap.matchId, feedback);
    await this.advanceTurn(state, playerIdx);
    return feedback;
  }

  private async advanceTurn(state: ActiveNameChainState, currentIdx: number): Promise<void> {
    const snap = state.snapshot;
    const next = findNextActivePlayerIndex(snap.players, currentIdx);
    const nextRound = next?.wrappedRound ? snap.roundNumber + 1 : snap.roundNumber;

    if (!next || shouldEndNameChainMatch(snap.players, nextRound, snap.settings)) {
      await this.completeMatch(state);
      return;
    }

    snap.roundNumber = nextRound;
    snap.turnNumber += 1;
    snap.activeUserId = snap.players[next.nextIndex].userId;

    const now = Date.now();
    const durationSec = getTurnDurationSeconds(snap.turnNumber, snap.settings);
    snap.turnStartedAt = new Date(now).toISOString();
    snap.turnDeadlineAt = new Date(now + durationSec * 1000).toISOString();
    snap.serverNow = new Date(now).toISOString();

    await this.persistSnapshot(state);
    this.scheduleTurnTimeout(state);
    this.callbacks?.onTurnStarted(snap.roomId, this.cloneSnapshot(snap));
    this.callbacks?.onSnapshot(snap.roomId, this.cloneSnapshot(snap));
  }

  private async completeMatch(state: ActiveNameChainState): Promise<void> {
    const snap = state.snapshot;
    this.timers.cancelByPrefix(`nc:${snap.matchId}:`);
    snap.status = 'COMPLETED';
    snap.activeUserId = null;
    snap.turnDeadlineAt = null;
    snap.serverNow = new Date().toISOString();

    const ranked = rankNameChainPlayers(snap.players, snap.settings.mode);
    const rankings: MatchPlayerResult[] = ranked.map((p, idx) => ({
      userId: p.userId,
      displayName: p.displayName,
      avatar: p.avatar,
      seat: p.seat,
      finalScore: p.score,
      rank: idx + 1,
      outcome:
        idx === 0
          ? 'WINNER'
          : p.eliminated
            ? 'ELIMINATED'
            : idx === 1
              ? 'RUNNER_UP'
              : 'PARTICIPANT',
      stats: {
        validAnswers: p.validAnswers,
        invalidAnswers: p.invalidAnswers,
        timeouts: p.timeouts,
        livesRemaining: p.lives,
        eliminated: p.eliminated,
      },
    }));

    const result: MatchResultSummary = {
      matchId: snap.matchId,
      roomId: snap.roomId,
      gameKey: 'name-chain',
      winnerUserId: rankings[0]?.userId ?? null,
      winnerDisplayName: rankings[0]?.displayName ?? null,
      rankings,
      details: {
        mode: snap.settings.mode,
        roundsPlayed: snap.roundNumber,
        turnsPlayed: snap.turnNumber,
        acceptedSequence: snap.history,
      },
      completedAt: new Date().toISOString(),
    };

    snap.result = result;
    await this.recordEvent(state, 'MATCH_COMPLETED', result);
    await this.persistSnapshot(state);
    await this.scoring.persistMatchResult(result);

    this.callbacks?.onSnapshot(snap.roomId, this.cloneSnapshot(snap));
    this.callbacks?.onCompleted(snap.roomId, result);
    this.matches.delete(snap.matchId);
  }

  async cancelMatch(matchId: string): Promise<void> {
    const state = this.matches.get(matchId);
    if (!state) return;
    this.timers.cancelByPrefix(`nc:${matchId}:`);
    state.snapshot.status = 'CANCELLED';
    await this.persistSnapshot(state);
    this.matches.delete(matchId);
  }

  updatePlayerConnection(matchId: string, userId: string, connected: boolean): void {
    const state = this.matches.get(matchId);
    if (!state) return;
    const player = state.snapshot.players.find((p) => p.userId === userId);
    if (player) {
      player.connectionStatus = connected ? 'CONNECTED' : 'DISCONNECTED';
      this.callbacks?.onSnapshot(state.snapshot.roomId, this.cloneSnapshot(state.snapshot));
    }
  }

  private scheduleTurnTimeout(state: ActiveNameChainState): void {
    const snap = state.snapshot;
    if (!snap.turnDeadlineAt) return;
    const delay = Math.max(0, new Date(snap.turnDeadlineAt).getTime() - Date.now());
    const turnNumber = snap.turnNumber;
    this.timers.schedule(`nc:${snap.matchId}:turn:${turnNumber}`, delay, () => {
      void this.handleTimeoutInternal(state, turnNumber);
    });
  }

  private async recordEvent(
    state: ActiveNameChainState,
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

  private async persistSnapshot(state: ActiveNameChainState): Promise<void> {
    state.snapshot.serverNow = new Date().toISOString();
    await this.prisma.match.update({
      where: { id: state.snapshot.matchId },
      data: { stateSnapshotJson: JSON.stringify(state.snapshot) },
    });
  }

  private cloneSnapshot(snap: NameChainSnapshot): NameChainSnapshot {
    return {
      ...snap,
      serverNow: new Date().toISOString(),
      players: snap.players.map((p) => ({ ...p })),
      history: [...snap.history],
      lastFeedback: snap.lastFeedback ? { ...snap.lastFeedback } : null,
    };
  }
}
