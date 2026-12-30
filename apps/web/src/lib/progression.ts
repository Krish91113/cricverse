import type { UserMatchHistoryItem } from '@cricverse/shared-types';

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  tier: 'lime' | 'gold' | 'blue';
  unlocked: boolean;
  progressLabel: string;
}

export interface PlayerProgression {
  matchesPlayed: number;
  completedMatches: number;
  wins: number;
  winRate: number;
  currentWinStreak: number;
  totalXP: number;
  level: number;
  xpInLevel: number;
  xpForNextLevel: number;
  xpPercent: number;
  favoriteGame: string | null;
  achievements: AchievementBadge[];
}

/**
 * Computes player level, XP, win streak, and collectible achievements
 * strictly from real persisted match history (no invented stats).
 */
export function computeProgression(history: UserMatchHistoryItem[]): PlayerProgression {
  const completed = history.filter((h) => h.status === 'COMPLETED');
  const wins = completed.filter((h) => h.outcome === 'WINNER' || h.rank === 1).length;
  const winRate = completed.length > 0 ? Math.round((wins / completed.length) * 100) : 0;

  let currentWinStreak = 0;
  for (const item of completed) {
    if (item.outcome === 'WINNER' || item.rank === 1) currentWinStreak += 1;
    else break;
  }

  // Deterministic XP formula: 100 XP per completed match + 150 XP per win + positive score bonus
  const totalXP = completed.reduce((acc, m) => {
    const winBonus = m.outcome === 'WINNER' || m.rank === 1 ? 150 : 0;
    const scoreBonus = Math.max(0, Math.round(m.finalScore));
    return acc + 100 + winBonus + scoreBonus;
  }, 0);

  const xpPerLevel = 500;
  const level = Math.floor(totalXP / xpPerLevel) + 1;
  const xpInLevel = totalXP % xpPerLevel;
  const xpPercent = Math.round((xpInLevel / xpPerLevel) * 100);

  // Favorite game by play count
  const counts = new Map<string, number>();
  for (const m of completed) {
    counts.set(m.gameName, (counts.get(m.gameName) ?? 0) + 1);
  }
  let favoriteGame: string | null = null;
  let topCount = 0;
  for (const [name, c] of counts.entries()) {
    if (c > topCount) {
      topCount = c;
      favoriteGame = name;
    }
  }

  const ncMatches = completed.filter((m) => m.gameKey === 'name-chain').length;
  const aucMatches = completed.filter((m) => m.gameKey === 'auction').length;
  const highAuctionScore = completed
    .filter((m) => m.gameKey === 'auction')
    .reduce((max, m) => Math.max(max, m.finalScore), 0);

  const achievements: AchievementBadge[] = [
    {
      id: 'first-cap',
      title: 'FIRST CAP',
      description: 'Complete your first multiplayer match in CricVerse.',
      tier: 'lime',
      unlocked: completed.length >= 1,
      progressLabel: `${Math.min(1, completed.length)}/1 MATCH`,
    },
    {
      id: 'first-trophy',
      title: 'MATCH WINNER',
      description: 'Finish #1 in any live arena match.',
      tier: 'gold',
      unlocked: wins >= 1,
      progressLabel: `${Math.min(1, wins)}/1 WIN`,
    },
    {
      id: 'chain-veteran',
      title: 'CHAIN MASTER',
      description: 'Play 3 Cricket Name Chain battles.',
      tier: 'lime',
      unlocked: ncMatches >= 3,
      progressLabel: `${Math.min(3, ncMatches)}/3 PLAYED`,
    },
    {
      id: 'auction-strategist',
      title: 'FRANCHISE BOSS',
      description: 'Score 75+ / 100 in IPL Auction Arena.',
      tier: 'gold',
      unlocked: highAuctionScore >= 75,
      progressLabel: `${Math.round(highAuctionScore)}/75 BEST`,
    },
    {
      id: 'hot-streak',
      title: 'ON FIRE',
      description: 'Record a 3-match winning streak.',
      tier: 'gold',
      unlocked: currentWinStreak >= 3,
      progressLabel: `${Math.min(3, currentWinStreak)}/3 STREAK`,
    },
    {
      id: 'all-rounder',
      title: 'DUAL FORMAT',
      description: 'Complete matches in both Name Chain and Auction Arena.',
      tier: 'blue',
      unlocked: ncMatches >= 1 && aucMatches >= 1,
      progressLabel: `${ncMatches >= 1 && aucMatches >= 1 ? 2 : ncMatches >= 1 || aucMatches >= 1 ? 1 : 0}/2 FORMATS`,
    },
  ];

  return {
    matchesPlayed: history.length,
    completedMatches: completed.length,
    wins,
    winRate,
    currentWinStreak,
    totalXP,
    level,
    xpInLevel,
    xpForNextLevel: xpPerLevel,
    xpPercent,
    favoriteGame,
    achievements,
  };
}
