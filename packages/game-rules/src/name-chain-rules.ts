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
  scoreTypoMatch,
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
  allowTypoTolerance: true,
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
    allowTypoTolerance: overrides?.allowTypoTolerance ?? true,
    scoring,
  };
}

export interface LookupCricketPlayer extends SuggestionCandidate {
  aliases: string[];
  endingLetter: string;
}

export interface PrecomputedSearchEntry {
  player: LookupCricketPlayer;
  norm: string;
  compact: string;
  isCanonical: boolean;
}

export interface NameChainLookupIndex {
  byNormalized: Map<string, LookupCricketPlayer>;
  byCompact: Map<string, LookupCricketPlayer>;
  byLetterBuckets: Map<string, PrecomputedSearchEntry[]>;
  allEntries: PrecomputedSearchEntry[];
}

export interface NameChainValidationInput {
  rawAnswer: string;
  requiredLetter: string | null;
  usedPlayerIds: Set<string>;
  playersByNormalizedKey: Map<string, LookupCricketPlayer>;
  playersByCompactKey: Map<string, LookupCricketPlayer>;
  allCandidates: SuggestionCandidate[];
  letterBuckets?: Map<string, PrecomputedSearchEntry[]>;
  elapsedMs: number;
  currentStreak: number;
  settings: NameChainSettings;
}

export interface NameChainValidationOutcome {
  accepted: boolean;
  autoCorrected: boolean;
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

function findBestTypoCandidate(
  inputNorm: string,
  inputCompact: string,
  requiredLetter: string | null,
  letterBuckets?: Map<string, PrecomputedSearchEntry[]>,
  fallbackCandidates?: SuggestionCandidate[],
): LookupCricketPlayer | null {
  const req = requiredLetter?.toUpperCase() || null;
  const searchPool: PrecomputedSearchEntry[] = [];

  if (letterBuckets) {
    if (req) {
      const primary = letterBuckets.get(req);
      if (primary) searchPool.push(...primary);
    } else {
      // Opening turn: check bucket matching user's first typed letter first
      const firstLetter = inputCompact[0]?.toUpperCase();
      if (firstLetter) {
        const primary = letterBuckets.get(firstLetter);
        if (primary) searchPool.push(...primary);
      }
    }
  } else if (fallbackCandidates) {
    for (const p of fallbackCandidates) {
      if (req && p.startingLetter !== req) continue;
      searchPool.push({
        player: p as LookupCricketPlayer,
        norm: p.normalizedName,
        compact: p.normalizedName.replace(/\s+/g, ''),
        isCanonical: true,
      });
    }
  }

  let best: { player: LookupCricketPlayer; similarity: number; distance: number; isCanonical: boolean } | null = null;

  for (let i = 0; i < searchPool.length; i += 1) {
    const entry = searchPool[i];
    const res = scoreTypoMatch(inputNorm, inputCompact, entry.norm, entry.compact);
    if (!res.matched) continue;

    if (
      !best ||
      res.distance < best.distance ||
      (res.distance === best.distance && res.similarity > best.similarity) ||
      (res.distance === best.distance && res.similarity === best.similarity && entry.isCanonical && !best.isCanonical)
    ) {
      best = {
        player: entry.player,
        similarity: res.similarity,
        distance: res.distance,
        isCanonical: entry.isCanonical,
      };
    }
  }

  return best ? best.player : null;
}

export function evaluateNameChainSubmission(
  input: NameChainValidationInput,
): NameChainValidationOutcome {
  const trimmed = input.rawAnswer.trim();
  const normalized = normalizePlayerName(trimmed);

  if (!normalized) {
    return {
      accepted: false,
      autoCorrected: false,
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
  let matched: LookupCricketPlayer | undefined =
    input.playersByNormalizedKey.get(normalized) ??
    input.playersByCompactKey.get(compact);
  let autoCorrected = false;

  // Graceful spelling-mistake recovery when enabled (default: ON).
  // Strictly enforces anti-cheat token/surname guards and still validates
  // required starting letter and duplicate canonical ID afterward!
  if (!matched && input.settings.allowTypoTolerance) {
    const close = findBestTypoCandidate(
      normalized,
      compact,
      input.requiredLetter,
      input.letterBuckets,
      input.allCandidates,
    );
    if (close) {
      matched = close;
      autoCorrected = true;
    }
  }

  if (!matched) {
    const suggestionPool = input.letterBuckets && input.requiredLetter
      ? (input.letterBuckets.get(input.requiredLetter.toUpperCase()) ?? [])
          .filter((e) => e.isCanonical)
          .map((e) => e.player)
      : input.allCandidates;

    const suggestions = findFuzzySuggestions(
      trimmed,
      suggestionPool,
      input.requiredLetter,
      input.usedPlayerIds,
    );
    return {
      accepted: false,
      autoCorrected: false,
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
    const suggestionPool = input.letterBuckets
      ? (input.letterBuckets.get(input.requiredLetter.toUpperCase()) ?? [])
          .filter((e) => e.isCanonical)
          .map((e) => e.player)
      : input.allCandidates;
    return {
      accepted: false,
      autoCorrected,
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
        suggestionPool,
        input.requiredLetter,
        input.usedPlayerIds,
      ),
    };
  }

  if (input.usedPlayerIds.has(matched.id)) {
    return {
      accepted: false,
      autoCorrected,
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
    autoCorrected,
    message: autoCorrected
      ? `Accepted as ${matched.canonicalName} (matched "${trimmed}")! Next letter: ${canonicalEnd}.`
      : `${matched.canonicalName} accepted! Next letter: ${canonicalEnd}.`,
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

export function buildPlayerLookupMaps(players: LookupCricketPlayer[]): NameChainLookupIndex {
  const byNormalized = new Map<string, LookupCricketPlayer>();
  const byCompact = new Map<string, LookupCricketPlayer>();
  const byLetterBuckets = new Map<string, PrecomputedSearchEntry[]>();
  const allEntries: PrecomputedSearchEntry[] = [];

  const pushBucket = (letter: string, entry: PrecomputedSearchEntry) => {
    if (!letter) return;
    let list = byLetterBuckets.get(letter);
    if (!list) {
      list = [];
      byLetterBuckets.set(letter, list);
    }
    list.push(entry);
  };

  for (const player of players) {
    const canonNorm = normalizePlayerName(player.canonicalName);
    const canonCompact = compactPlayerKey(player.canonicalName);
    if (canonNorm && !byNormalized.has(canonNorm)) {
      byNormalized.set(canonNorm, player);
    }
    if (canonCompact && !byCompact.has(canonCompact)) {
      byCompact.set(canonCompact, player);
    }

    const canonEntry: PrecomputedSearchEntry = {
      player,
      norm: canonNorm,
      compact: canonCompact,
      isCanonical: true,
    };
    const startLetter = player.startingLetter || extractStartingLetter(player.canonicalName);
    pushBucket(startLetter, canonEntry);
    allEntries.push(canonEntry);

    for (const alias of player.aliases) {
      const aliasNorm = normalizePlayerName(alias);
      const aliasCompact = compactPlayerKey(alias);
      if (!aliasNorm) continue;
      if (!byNormalized.has(aliasNorm)) {
        byNormalized.set(aliasNorm, player);
      }
      if (aliasCompact && !byCompact.has(aliasCompact)) {
        byCompact.set(aliasCompact, player);
      }
      const aliasEntry: PrecomputedSearchEntry = {
        player,
        norm: aliasNorm,
        compact: aliasCompact,
        isCanonical: false,
      };
      // Index alias under the player's canonical starting letter so typo lookup
      // only searches players legally eligible for the turn!
      pushBucket(startLetter, aliasEntry);
      allEntries.push(aliasEntry);
    }
  }

  return { byNormalized, byCompact, byLetterBuckets, allEntries };
}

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
