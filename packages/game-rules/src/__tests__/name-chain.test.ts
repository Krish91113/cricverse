import { describe, expect, it } from 'vitest';
import {
  buildPlayerLookupMaps,
  DEFAULT_NAME_CHAIN_SETTINGS,
  evaluateNameChainSubmission,
  extractEndingLetter,
  extractStartingLetter,
  findNextActivePlayerIndex,
  LookupCricketPlayer,
  normalizePlayerName,
  rankNameChainPlayers,
  shouldEndNameChainMatch,
} from '../index';

function makePlayer(
  id: string,
  canonicalName: string,
  aliases: string[] = [],
): LookupCricketPlayer {
  return {
    id,
    canonicalName,
    normalizedName: normalizePlayerName(canonicalName),
    startingLetter: extractStartingLetter(canonicalName),
    endingLetter: extractEndingLetter(canonicalName),
    aliases,
  };
}

const samplePlayers: LookupCricketPlayer[] = [
  makePlayer('p1', 'Rohit Sharma', ['Hitman', 'R Sharma']),
  makePlayer('p2', 'AB de Villiers', ['A.B. de Villiers', 'AB De Villiers', 'Mr 360']),
  makePlayer('p3', 'Virat Kohli', ['King Kohli']),
  makePlayer('p4', 'Suryakumar Yadav', ['SKY']),
  makePlayer('p5', 'Ravindra Jadeja', ['Sir Jadeja']),
  makePlayer('p6', 'Arshdeep Singh'),
  makePlayer('p7', 'Adam Zampa'),
  makePlayer('p8', 'MS Dhoni', ['M.S. Dhoni', 'Mahendra Singh Dhoni']),
];

const maps = buildPlayerLookupMaps(samplePlayers);

describe('Cricket Name Chain normalization & validation', () => {
  it('normalizes punctuation, whitespace, and case consistently', () => {
    expect(normalizePlayerName('  A.B.   de-Villiers  ')).toBe('ab de villiers');
    expect(normalizePlayerName('AB De Villiers')).toBe('ab de villiers');
    expect(extractStartingLetter('Rohit Sharma')).toBe('R');
    expect(extractEndingLetter('Rohit Sharma')).toBe('A');
    expect(extractStartingLetter('AB de Villiers')).toBe('A');
    expect(extractEndingLetter('AB de Villiers')).toBe('S');
  });

  it('accepts a valid player name with required starting letter and sets next letter', () => {
    const res = evaluateNameChainSubmission({
      rawAnswer: 'AB de Villiers',
      requiredLetter: 'A',
      usedPlayerIds: new Set(['p1']),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      elapsedMs: 3200,
      currentStreak: 0,
      settings: DEFAULT_NAME_CHAIN_SETTINGS,
    });

    expect(res.accepted).toBe(true);
    expect(res.matchedPlayer?.id).toBe('p2');
    expect(res.nextRequiredLetter).toBe('S');
    expect(res.fastBonus).toBe(true);
    expect(res.pointsDelta).toBe(13); // +10 valid + 3 fast bonus
  });

  it('resolves aliases to the canonical player and detects duplicates across aliases', () => {
    const first = evaluateNameChainSubmission({
      rawAnswer: 'A.B. de Villiers',
      requiredLetter: 'A',
      usedPlayerIds: new Set(),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      elapsedMs: 8000,
      currentStreak: 0,
      settings: DEFAULT_NAME_CHAIN_SETTINGS,
    });
    expect(first.accepted).toBe(true);
    expect(first.matchedPlayer?.id).toBe('p2');

    const dup = evaluateNameChainSubmission({
      rawAnswer: 'AB De Villiers',
      requiredLetter: 'A',
      usedPlayerIds: new Set(['p2']),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      elapsedMs: 4000,
      currentStreak: 2,
      settings: DEFAULT_NAME_CHAIN_SETTINGS,
    });
    expect(dup.accepted).toBe(false);
    expect(dup.reason).toBe('DUPLICATE_PLAYER');
    expect(dup.pointsDelta).toBe(-5);
    expect(dup.lifePenalty).toBe(1);
    expect(dup.nextStreak).toBe(0);
  });

  it('gracefully auto-corrects realistic spelling mistakes when typo tolerance is on', () => {
    const cases: Array<[string, string, string]> = [
      ['AB de Villierz', 'A', 'AB de Villiers'],
      ['Ab de Viliers', 'A', 'AB de Villiers'],
      ['Virat Kholi', 'V', 'Virat Kohli'],
      ['Viraat Kohli', 'V', 'Virat Kohli'],
      ['Rohit Shrma', 'R', 'Rohit Sharma'],
      ['Suryakumar Yadaw', 'S', 'Suryakumar Yadav'],
      ['MS Doni', 'M', 'MS Dhoni'],
      ['Adam Zmpa', 'A', 'Adam Zampa'],
    ];

    for (const [typed, req, expected] of cases) {
      const res = evaluateNameChainSubmission({
        rawAnswer: typed,
        requiredLetter: req,
        usedPlayerIds: new Set(),
        playersByNormalizedKey: maps.byNormalized,
        playersByCompactKey: maps.byCompact,
        allCandidates: samplePlayers,
        letterBuckets: maps.byLetterBuckets,
        elapsedMs: 6000,
        currentStreak: 0,
        settings: { ...DEFAULT_NAME_CHAIN_SETTINGS, allowTypoTolerance: true },
      });
      expect(res.accepted, `Expected "${typed}" to match "${expected}"`).toBe(true);
      expect(res.autoCorrected).toBe(true);
      expect(res.matchedPlayer?.canonicalName).toBe(expected);
    }

    // Strict anti-cheat check: unrelated surname or garbage must STILL be rejected!
    const fake = evaluateNameChainSubmission({
      rawAnswer: 'Rohit Kohli',
      requiredLetter: 'R',
      usedPlayerIds: new Set(),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      letterBuckets: maps.byLetterBuckets,
      elapsedMs: 6000,
      currentStreak: 0,
      settings: { ...DEFAULT_NAME_CHAIN_SETTINGS, allowTypoTolerance: true },
    });
    expect(fake.accepted).toBe(false);
    expect(fake.reason).toBe('INVALID_PLAYER');

    // Duplicate detection STILL blocks typoed re-submission of an already-used player!
    const dupTypo = evaluateNameChainSubmission({
      rawAnswer: 'A.B. de Villierz',
      requiredLetter: 'A',
      usedPlayerIds: new Set(['p2']),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      letterBuckets: maps.byLetterBuckets,
      elapsedMs: 6000,
      currentStreak: 0,
      settings: { ...DEFAULT_NAME_CHAIN_SETTINGS, allowTypoTolerance: true },
    });
    expect(dupTypo.accepted).toBe(false);
    expect(dupTypo.reason).toBe('DUPLICATE_PLAYER');
  });

  it('rejects typos strictly when allowTypoTolerance is disabled', () => {
    const res = evaluateNameChainSubmission({
      rawAnswer: 'AB de Villierz',
      requiredLetter: 'A',
      usedPlayerIds: new Set(),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      letterBuckets: maps.byLetterBuckets,
      elapsedMs: 6000,
      currentStreak: 1,
      settings: { ...DEFAULT_NAME_CHAIN_SETTINGS, allowTypoTolerance: false },
    });
    expect(res.accepted).toBe(false);
    expect(res.reason).toBe('INVALID_PLAYER');
    expect(res.suggestions).toContain('AB de Villiers');
  });

  it('rejects a valid player with the wrong starting letter', () => {
    const res = evaluateNameChainSubmission({
      rawAnswer: 'Virat Kohli',
      requiredLetter: 'A',
      usedPlayerIds: new Set(),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      elapsedMs: 6000,
      currentStreak: 1,
      settings: DEFAULT_NAME_CHAIN_SETTINGS,
    });
    expect(res.accepted).toBe(false);
    expect(res.reason).toBe('WRONG_LETTER');
    expect(res.pointsDelta).toBe(-5);
  });

  it('rejects empty submissions without consuming the turn or penalizing', () => {
    const res = evaluateNameChainSubmission({
      rawAnswer: '   ',
      requiredLetter: 'A',
      usedPlayerIds: new Set(),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      elapsedMs: 4000,
      currentStreak: 2,
      settings: DEFAULT_NAME_CHAIN_SETTINGS,
    });
    expect(res.accepted).toBe(false);
    expect(res.reason).toBe('EMPTY_SUBMISSION');
    expect(res.consumesTurn).toBe(false);
    expect(res.pointsDelta).toBe(0);
    expect(res.lifePenalty).toBe(0);
  });

  it('awards streak bonus on 3rd consecutive valid answer', () => {
    const res = evaluateNameChainSubmission({
      rawAnswer: 'Adam Zampa',
      requiredLetter: 'A',
      usedPlayerIds: new Set(),
      playersByNormalizedKey: maps.byNormalized,
      playersByCompactKey: maps.byCompact,
      allCandidates: samplePlayers,
      elapsedMs: 9000,
      currentStreak: 2,
      settings: DEFAULT_NAME_CHAIN_SETTINGS,
    });
    expect(res.accepted).toBe(true);
    expect(res.streakBonus).toBe(true);
    expect(res.fastBonus).toBe(false);
    expect(res.pointsDelta).toBe(15); // +10 + 5 streak
  });

  it('skips eliminated players in round-robin turn order and detects winner', () => {
    const players = [
      { eliminated: false },
      { eliminated: true },
      { eliminated: false },
    ];
    expect(findNextActivePlayerIndex(players, 0)).toEqual({
      nextIndex: 2,
      wrappedRound: false,
    });
    expect(findNextActivePlayerIndex(players, 2)).toEqual({
      nextIndex: 0,
      wrappedRound: true,
    });
    expect(shouldEndNameChainMatch(players, 1, DEFAULT_NAME_CHAIN_SETTINGS)).toBe(false);
    expect(
      shouldEndNameChainMatch(
        [{ eliminated: true }, { eliminated: true }, { eliminated: false }],
        2,
        DEFAULT_NAME_CHAIN_SETTINGS,
      ),
    ).toBe(true);
  });

  it('ranks surviving players ahead of eliminated players in Lives mode', () => {
    const ranked = rankNameChainPlayers(
      [
        {
          userId: 'u1',
          displayName: 'Eliminated High',
          avatar: 'cricket-ball',
          seat: 0,
          score: 80,
          lives: 0,
          streak: 0,
          validAnswers: 7,
          invalidAnswers: 3,
          timeouts: 0,
          eliminated: true,
          connectionStatus: 'CONNECTED',
        },
        {
          userId: 'u2',
          displayName: 'Survivor',
          avatar: 'bat',
          seat: 1,
          score: 50,
          lives: 2,
          streak: 2,
          validAnswers: 5,
          invalidAnswers: 1,
          timeouts: 0,
          eliminated: false,
          connectionStatus: 'CONNECTED',
        },
      ],
      'LIVES',
    );
    expect(ranked[0].userId).toBe('u2');
  });
});
