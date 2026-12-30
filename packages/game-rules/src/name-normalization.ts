/**
 * Consistent cricket player name normalization rules (FRD §7.1 & §7.5).
 *
 * Rules:
 * 1. Trim leading/trailing whitespace and decompose/strip diacritics.
 * 2. Lowercase.
 * 3. Replace common punctuation (., '-', '_', apostrophes, commas) with spaces.
 * 4. Collapse repeated spaces into a single space.
 *
 * Starting letter = first ASCII alphabet [A-Z] of the normalized canonical name.
 * Ending letter   = final ASCII alphabet [A-Z] of the normalized canonical name
 *                   (ignoring spaces and punctuation).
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

/**
 * Compact normalization for alias matching where initial spacing may differ
 * (e.g. "A.B. de Villiers" vs "AB de Villiers" vs "A B de Villiers").
 */
export function compactPlayerKey(input: string): string {
  return normalizePlayerName(input).replace(/\s+/g, '');
}

export function extractStartingLetter(name: string): string {
  const lettersOnly = normalizePlayerName(name).replace(/[^a-z]/g, '');
  if (!lettersOnly) {
    return '';
  }
  return lettersOnly[0].toUpperCase();
}

export function extractEndingLetter(name: string): string {
  const lettersOnly = normalizePlayerName(name).replace(/[^a-z]/g, '');
  if (!lettersOnly) {
    return '';
  }
  return lettersOnly[lettersOnly.length - 1].toUpperCase();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j += 1) {
      prev[j] = curr[j];
    }
  }
  return prev[n];
}

export interface SuggestionCandidate {
  id: string;
  canonicalName: string;
  normalizedName: string;
  startingLetter: string;
}

/**
 * Returns optional close suggestions for user feedback ONLY (never auto-accepted).
 * Excludes already-used players and prefers matching the required starting letter.
 */
export function findFuzzySuggestions(
  rawInput: string,
  candidates: SuggestionCandidate[],
  requiredLetter: string | null,
  usedPlayerIds: Set<string>,
  limit = 3,
): string[] {
  const normalized = normalizePlayerName(rawInput);
  if (normalized.length < 2) {
    return [];
  }

  const scored: Array<{ name: string; score: number }> = [];
  for (const candidate of candidates) {
    if (usedPlayerIds.has(candidate.id)) continue;
    if (requiredLetter && candidate.startingLetter !== requiredLetter.toUpperCase()) {
      continue;
    }

    const dist = levenshteinDistance(normalized, candidate.normalizedName);
    const maxLen = Math.max(normalized.length, candidate.normalizedName.length);
    const similarity = maxLen > 0 ? 1 - dist / maxLen : 0;
    const prefixBoost = candidate.normalizedName.includes(normalized) ? 0.25 : 0;
    const combined = similarity + prefixBoost;

    if (combined >= 0.45) {
      scored.push({ name: candidate.canonicalName, score: combined });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.name);
}
