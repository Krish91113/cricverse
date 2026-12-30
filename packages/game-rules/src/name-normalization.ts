/**
 * Consistent cricket player name normalization & typo-tolerant matching rules.
 *
 * Normalization:
 * 1. Trim leading/trailing whitespace and decompose/strip diacritics.
 * 2. Lowercase.
 * 3. Strip apostrophes, dots, accents; replace hyphens/underscores/commas with spaces.
 * 4. Collapse repeated spaces into a single space.
 *
 * Starting letter = first ASCII alphabet [A-Z] of the normalized canonical name.
 * Ending letter   = final ASCII alphabet [A-Z] of the normalized canonical name.
 */
export function normalizePlayerName(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`.]/g, '')
    .replace(/[-_,/()]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function compactPlayerKey(input: string): string {
  return normalizePlayerName(input).replace(/\s+/g, '');
}

export function extractStartingLetter(name: string): string {
  const lettersOnly = normalizePlayerName(name).replace(/[^a-z]/g, '');
  return lettersOnly ? lettersOnly[0].toUpperCase() : '';
}

export function extractEndingLetter(name: string): string {
  const lettersOnly = normalizePlayerName(name).replace(/[^a-z]/g, '');
  return lettersOnly ? lettersOnly[lettersOnly.length - 1].toUpperCase() : '';
}

/**
 * Optimal string alignment (Damerau-Levenshtein) distance.
 * Treats adjacent letter transpositions (e.g. "kholi" vs "kohli") as 1 edit!
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

export function levenshteinDistance(a: string, b: string): number {
  return damerauLevenshtein(a, b);
}

export function maxAllowedTypoDistance(length: number): number {
  if (length <= 3) return 0;
  if (length <= 5) return 1;
  if (length <= 10) return 2;
  return 3;
}

export interface SuggestionCandidate {
  id: string;
  canonicalName: string;
  normalizedName: string;
  startingLetter: string;
}

/**
 * Checks whether a normalized input string is a legitimate spelling mistake
 * for a normalized candidate name or alias, with strict anti-cheat token guards
 * so unrelated players (like "Rohit Kohli" vs "Rohit Sharma") never falsely match.
 */
export function scoreTypoMatch(
  inputNorm: string,
  inputCompact: string,
  targetNorm: string,
  targetCompact: string,
): { matched: boolean; similarity: number; distance: number } {
  const noMatch = { matched: false, similarity: 0, distance: 99 };

  if (inputCompact.length < 4 || targetCompact.length < 4) return noMatch;

  const maxLen = Math.max(inputCompact.length, targetCompact.length);
  const maxDist = maxAllowedTypoDistance(maxLen);
  if (maxDist === 0) return noMatch;

  // Fast length-delta reject (critical for 19,000+ player performance!)
  if (Math.abs(inputCompact.length - targetCompact.length) > maxDist) {
    return noMatch;
  }

  // Multi-word guard: prevents matching first-name-only overlap with a totally different surname.
  const inTokens = inputNorm.split(' ').filter(Boolean);
  const tgtTokens = targetNorm.split(' ').filter(Boolean);

  if (inTokens.length >= 2 && tgtTokens.length >= 2) {
    const inLast = inTokens[inTokens.length - 1];
    const tgtLast = tgtTokens[tgtTokens.length - 1];
    const lastMaxLen = Math.max(inLast.length, tgtLast.length);
    const lastMaxDist = maxAllowedTypoDistance(lastMaxLen);
    if (Math.abs(inLast.length - tgtLast.length) > Math.max(1, lastMaxDist)) {
      return noMatch;
    }
    const lastDist = damerauLevenshtein(inLast, tgtLast);
    const lastSim = lastMaxLen > 0 ? 1 - lastDist / lastMaxLen : 0;
    // Allow 1 typo on short surnames (4-5), 2 on longer (6+), always >= 0.66 similarity
    if (lastDist > Math.max(1, lastMaxDist) || lastSim < 0.66) {
      return noMatch;
    }

    // First token must either share initial or be within distance <= 2
    const inFirst = inTokens[0];
    const tgtFirst = tgtTokens[0];
    if (inFirst[0] !== tgtFirst[0]) {
      const firstDist = damerauLevenshtein(inFirst, tgtFirst);
      if (firstDist > 1) return noMatch;
    } else if (inFirst.length >= 3 && tgtFirst.length >= 3) {
      const firstMax = Math.max(inFirst.length, tgtFirst.length);
      const firstDist = damerauLevenshtein(inFirst, tgtFirst);
      if (firstDist > maxAllowedTypoDistance(firstMax)) return noMatch;
    }
  } else if (inTokens.length === 1 && tgtTokens.length >= 2) {
    // Do not let a single typoed word accidentally match a full multi-word name
    // unless the full compact string itself is super close (e.g. "RohitSharma" missing space!).
    if (Math.abs(inputCompact.length - targetCompact.length) > 2) return noMatch;
  }

  const dist = damerauLevenshtein(inputCompact, targetCompact);
  const similarity = 1 - dist / maxLen;

  if (dist <= maxDist && similarity >= 0.72) {
    return { matched: true, similarity, distance: dist };
  }

  return noMatch;
}

/**
 * Returns optional close suggestions for user feedback ONLY.
 * Uses starting-letter bucketing and fast length pre-filters for instant speed at 19k+ scale.
 */
export function findFuzzySuggestions(
  rawInput: string,
  candidates: SuggestionCandidate[],
  requiredLetter: string | null,
  usedPlayerIds: Set<string>,
  limit = 3,
): string[] {
  const normalized = normalizePlayerName(rawInput);
  const compact = normalized.replace(/\s+/g, '');
  if (compact.length < 3) return [];

  const req = requiredLetter?.toUpperCase() || null;
  const scored: Array<{ name: string; score: number }> = [];

  for (let i = 0; i < candidates.length; i += 1) {
    const candidate = candidates[i];
    if (req && candidate.startingLetter !== req) continue;
    if (usedPlayerIds.has(candidate.id)) continue;

    const candCompact = candidate.normalizedName.replace(/\s+/g, '');
    if (Math.abs(compact.length - candCompact.length) > 5) continue;

    const containsBoost = candidate.normalizedName.includes(normalized) ? 0.28 : 0;
    const maxLen = Math.max(compact.length, candCompact.length);
    const dist = damerauLevenshtein(compact, candCompact);
    const similarity = maxLen > 0 ? 1 - dist / maxLen : 0;
    const combined = similarity + containsBoost;

    if (combined >= 0.56) {
      scored.push({ name: candidate.canonicalName, score: combined });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.name);
}
