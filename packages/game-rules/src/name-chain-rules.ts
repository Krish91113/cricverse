import {
  NameChainFailureReason,
  NameChainPlayerState,
  NameChainScoringRules,
  NameChainSettings,
} from '@cricverse/shared-types';
import {
  compactPlayerKey,
  extractEndingLetter,
  extractStartingLetter,
  findFuzzySuggestions,
  normalizePlayerName,
  SuggestionCandidate,
} from './name-normalization';

export const DEFAULT_NAME_CHAIN_SCORING: NameChainScoringRules = {
  validAnswer: 10,
  fastBonusThresholdSeconds: 5,
  fastBonus: 3,
  invalidAnswer: -5,
  duplicateAnswer: -5,
  wrongLetter: -5,
  timeout: -10,
  streakLength: 3,
  streakBonus: 5,
};

export const DEFAULT_NAME_CHAIN_SETTINGS: NameChainSettings = {
  gameKey: 'name-chain',
  minPlayers: 2,
  maxPlayers: 10,
  initialTurnSeconds: 60,
  turnSeconds: 45,
  warningSeconds: 10,
  mode: 'LIVES',
  startingLives: 3,
  maxRounds: 10,
  startingPlayerMode: 'RANDOM',
  invalidAnswerBehavior: 'LOSE_TURN',
  scoring: { ...DEFAULT_NAME_CHAIN_SCORING },
};

export function mergeNameChainSettings(
  overrides?: Partial<NameChainSettings> | null,
): NameChainSettings {
  const scoring: NameChainScoringRules = {
    ...DEFAULT_NAME_CHAIN_SCORING,
    ...(overrides?.scoring ?? {}),
  };

  const minPlayers = Math.max(2, Math.min(10, Math.floor(overrides?.minPlayers ?? DEFAULT_NAME_CHAIN_SETTINGS.minPlayers)));
  const maxPlayers = Math.max(minPlayers, Math.min(10, Math.floor(overrides?.maxPlayers ?? DEFAULT_NAME_CHAIN_SETTINGS.maxPlayers)));

  const initialAllowed = [60, 90, 120] as const;
  const turnAllowed = [30, 45, 60] as const;

  const initialTurnSeconds = initialAllowed.includes(overrides?.initialTurnSeconds as 60 | 90 | 120)
    ? (overrides?.initialTurnSeconds as 60 | 90 | 120)
    : DEFAULT_NAME_CHAIN_SETTINGS.initialTurnSeconds;

  const turnSeconds = turnAllowed.includes(overrides?.turnSeconds as 30 | 45 | 60)
    ? (overrides?.turnSeconds as 30 | 45 | 60)
    : DEFAULT_NAME_CHAIN_SETTINGS.turnSeconds;

  const warningSeconds = Math.max(
    5,
    Math.min(turnSeconds - 5, Math.floor(overrides?.warningSeconds ?? DEFAULT_NAME_CHAIN_SETTINGS.warningSeconds)),
  );

  const mode =
    overrides?.mode === 'SURVIVAL' || overrides?.mode === 'LIVES' || overrides?.mode === 'POINTS'
      ? overrides.mode
      : DEFAULT_NAME_CHAIN_SETTINGS.mode;

  const startingLives =
    mode === 'SURVIVAL'
      ? 1
      : mode === 'POINTS'
        ? 0
        : Math.max(1, Math.min(5, Math.floor(overrides?.startingLives ?? DEFAULT_NAME_CHAIN_SETTINGS.startingLives)));

  return {
    gameKey: 'name-chain',
    minPlayers,
    maxPlayers,
    initialTurnSeconds,
    turnSeconds,
    warningSeconds,
    mode,
    startingLives,
    maxRounds: Math.max(2, Math.min(30, Math.floor(overrides?.maxRounds ?? DEFAULT_NAME_CHAIN_SETTINGS.maxRounds))),
    startingPlayerMode:
      overrides?.startingPlayerMode === 'HOST' ? 'HOST' : 'RANDOM',
    invalidAnswerBehavior:
      overrides?.invalidAnswerBehavior === 'KEEP_TURN' ? 'KEEP_TURN' : 'LOSE_TURN',
    scoring,
  };
}

export interface LookupCricketPlayer extends SuggestionCandidate {
  aliases: string[];
  endingLetter: string;
}

export interface NameChainValidationInput {
  rawAnswer: string;
  requiredLetter: string | null;
  usedPlayerIds: Set<string>;
  playersByNormalizedKey: Map<string, LookupCricketPlayer>;
  playersByCompactKey: Map<string, LookupCricketPlayer>;
  allCandidates: SuggestionCandidate[];
  elapsedMs: number;
  currentStreak: number;
  settings: NameChainSettings;
}

export interface NameChainValidationOutcome {
  accepted: boolean;
  reason?: NameChainFailureReason;
  message: string;
  matchedPlayer?: LookupCricketPlayer;
  pointsDelta: number;
  fastBonus: boolean;
  streakBonus: boolean;
  nextStreak: number;
  nextRequiredLetter: string | null;
  consumesTurn: boolean;
  lifePenalty: number;
  suggestions: string[];
}

export function evaluateNameChainSubmission(
  input: NameChainValidationInput,
): NameChainValidationOutcome {
  const trimmed = input.rawAnswer.trim();
  const normalized = normalizePlayerName(trimmed);

  if (!normalized) {
    return {
      accepted: false,
      reason: 'EMPTY_SUBMISSION',
      message: 'Please enter a cricketer name before submitting.',
      pointsDelta: 0,
      fastBonus: false,
      streakBonus: false,
      nextStreak: input.currentStreak,
      nextRequiredLetter: input.requiredLetter,
      consumesTurn: false,
      lifePenalty: 0,
      suggestions: [],
    };
  }

  const compact = compactPlayerKey(trimmed);
  const matched =
    input.playersByNormalizedKey.get(normalized) ??
    input.playersByCompactKey.get(compact);

  if (!matched) {
    const suggestions = findFuzzySuggestions(
      trimmed,
      input.allCandidates,
      input.requiredLetter,
      input.usedPlayerIds,
    );
    return {
      accepted: false,
      reason: 'INVALID_PLAYER',
      message: `"${trimmed}" was not found in the approved cricketer database.`,
      pointsDelta: input.settings.scoring.invalidAnswer,
      fastBonus: false,
      streakBonus: false,
      nextStreak: 0,
      nextRequiredLetter: input.requiredLetter,
      consumesTurn: input.settings.invalidAnswerBehavior === 'LOSE_TURN',
      lifePenalty: input.settings.mode === 'POINTS' ? 0 : 1,
      suggestions,
    };
  }

  const canonicalStart = matched.startingLetter || extractStartingLetter(matched.canonicalName);
  const canonicalEnd = matched.endingLetter || extractEndingLetter(matched.canonicalName);

  if (input.requiredLetter && canonicalStart !== input.requiredLetter.toUpperCase()) {
    return {
      accepted: false,
      reason: 'WRONG_LETTER',
      message: `${matched.canonicalName} starts with "${canonicalStart}", not "${input.requiredLetter.toUpperCase()}".`,
      matchedPlayer: matched,
      pointsDelta: input.settings.scoring.wrongLetter,
      fastBonus: false,
      streakBonus: false,
      nextStreak: 0,
      nextRequiredLetter: input.requiredLetter,
      consumesTurn: input.settings.invalidAnswerBehavior === 'LOSE_TURN',
      lifePenalty: input.settings.mode === 'POINTS' ? 0 : 1,
      suggestions: findFuzzySuggestions(
        trimmed,
        input.allCandidates,
        input.requiredLetter,
        input.usedPlayerIds,
      ),
    };
  }

  if (input.usedPlayerIds.has(matched.id)) {
    return {
      accepted: false,
      reason: 'DUPLICATE_PLAYER',
      message: `${matched.canonicalName} has already been used in this match.`,
      matchedPlayer: matched,
      pointsDelta: input.settings.scoring.duplicateAnswer,
      fastBonus: false,
      streakBonus: false,
      nextStreak: 0,
      nextRequiredLetter: input.requiredLetter,
      consumesTurn: input.settings.invalidAnswerBehavior === 'LOSE_TURN',
      lifePenalty: input.settings.mode === 'POINTS' ? 0 : 1,
      suggestions: [],
    };
  }

  const scoring = input.settings.scoring;
  const nextStreak = input.currentStreak + 1;
  const fastBonus = input.elapsedMs <= scoring.fastBonusThresholdSeconds * 1000;
  const streakBonus =
    scoring.streakLength > 0 && nextStreak > 0 && nextStreak % scoring.streakLength === 0;
  const pointsDelta =
    scoring.validAnswer + (fastBonus ? scoring.fastBonus : 0) + (streakBonus ? scoring.streakBonus : 0);

  return {
    accepted: true,
    message: `${matched.canonicalName} accepted! Next letter: ${canonicalEnd}.`,
    matchedPlayer: matched,
    pointsDelta,
    fastBonus,
    streakBonus,
    nextStreak,
    nextRequiredLetter: canonicalEnd,
    consumesTurn: true,
    lifePenalty: 0,
    suggestions: [],
  };
}

export function buildPlayerLookupMaps(players: LookupCricketPlayer[]): {
  byNormalized: Map<string, LookupCricketPlayer>;
  byCompact: Map<string, LookupCricketPlayer>;
} {
  const byNormalized = new Map<string, LookupCricketPlayer>();
  const byCompact = new Map<string, LookupCricketPlayer>();

  for (const player of players) {
    const canonNorm = normalizePlayerName(player.canonicalName);
    const canonCompact = compactPlayerKey(player.canonicalName);
    if (canonNorm && !byNormalized.has(canonNorm)) {
      byNormalized.set(canonNorm, player);
    }
    if (canonCompact && !byCompact.has(canonCompact)) {
      byCompact.set(canonCompact, player);
    }

    for (const alias of player.aliases) {
      const aliasNorm = normalizePlayerName(alias);
      const aliasCompact = compactPlayerKey(alias);
      if (aliasNorm && !byNormalized.has(aliasNorm)) {
        byNormalized.set(aliasNorm, player);
      }
      if (aliasCompact && !byCompact.has(aliasCompact)) {
        byCompact.set(aliasCompact, player);
      }
    }
  }

  return { byNormalized, byCompact };
}

/**
 * Finds the next active (non-eliminated) player in round-robin seat order.
 */
export function findNextActivePlayerIndex(
  players: Pick<NameChainPlayerState, 'eliminated'>[],
  currentIndex: number,
): { nextIndex: number; wrappedRound: boolean } | null {
  const count = players.length;
  if (count === 0) return null;

  for (let step = 1; step <= count; step += 1) {
    const candidateIndex = (currentIndex + step) % count;
    if (!players[candidateIndex].eliminated) {
      return {
        nextIndex: candidateIndex,
        wrappedRound: currentIndex + step >= count,
      };
    }
  }

  return null;
}

export function shouldEndNameChainMatch(
  players: Pick<NameChainPlayerState, 'eliminated'>[],
  roundNumber: number,
  settings: NameChainSettings,
): boolean {
  const activeCount = players.filter((p) => !p.eliminated).length;
  if (settings.mode === 'SURVIVAL' || settings.mode === 'LIVES') {
    if (activeCount <= 1) return true;
  }
  if (settings.mode === 'POINTS' && roundNumber > settings.maxRounds) {
    return true;
  }
  if (roundNumber > settings.maxRounds && settings.mode === 'LIVES') {
    return true;
  }
  return activeCount === 0;
}

export function rankNameChainPlayers(
  players: NameChainPlayerState[],
  mode: NameChainSettings['mode'],
): NameChainPlayerState[] {
  return [...players].sort((a, b) => {
    if (mode === 'SURVIVAL' || mode === 'LIVES') {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (b.score !== a.score) return b.score - a.score;
      if (b.lives !== a.lives) return b.lives - a.lives;
    } else {
      if (b.score !== a.score) return b.score - a.score;
    }
    if (b.validAnswers !== a.validAnswers) return b.validAnswers - a.validAnswers;
    return a.timeouts - b.timeouts;
  });
}

export function getTurnDurationSeconds(
  turnNumber: number,
  settings: NameChainSettings,
): number {
  return turnNumber === 1 ? settings.initialTurnSeconds : settings.turnSeconds;
}
