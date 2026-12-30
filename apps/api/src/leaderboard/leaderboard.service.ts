import { Injectable } from '@nestjs/common';
import { GameKey, LeaderboardEntry } from '@cricverse/shared-types';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class LeaderboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getPlatformStats() {
    const [users, waitingRooms, activeMatches, completedMatches, cricketPlayers, aliases] =
      await Promise.all([
        this.prisma.user.count({ where: { disabled: false } }),
        this.prisma.room.count({ where: { status: 'WAITING' } }),
        this.prisma.match.count({ where: { status: 'IN_PROGRESS' } }),
        this.prisma.match.count({ where: { status: 'COMPLETED' } }),
        this.prisma.cricketPlayer.count({ where: { active: true } }),
        this.prisma.playerAlias.count(),
      ]);

    return {
      registeredPlayers: users,
      openRooms: waitingRooms,
      activeMatches,
      completedMatches,
      cricketPlayers,
      aliases,
    };
  }

  async getLeaderboard(gameKey?: GameKey | 'all'): Promise<LeaderboardEntry[]> {
    const filterKey = gameKey && gameKey !== 'all' ? gameKey : undefined;

    const matchPlayers = await this.prisma.matchPlayer.findMany({
      where: {
        match: {
          status: 'COMPLETED',
          ...(filterKey ? { game: { key: filterKey } } : {}),
        },
      },
      include: {
        user: {
          select: { id: true, displayName: true, avatar: true, disabled: true },
        },
      },
    });

    const stats = new Map<
      string,
      {
        userId: string;
        displayName: string;
        avatar: string;
        matchesPlayed: number;
        wins: number;
        totalPoints: number;
        bestScore: number;
      }
    >();

    for (const mp of matchPlayers) {
      if (mp.user.disabled) continue;
      const existing = stats.get(mp.userId) ?? {
        userId: mp.userId,
        displayName: mp.user.displayName,
        avatar: mp.user.avatar,
        matchesPlayed: 0,
        wins: 0,
        totalPoints: 0,
        bestScore: -Infinity,
      };
      existing.matchesPlayed += 1;
      if (mp.outcome === 'WINNER' || mp.rank === 1) {
        existing.wins += 1;
      }
      existing.totalPoints += mp.finalScore;
      existing.bestScore = Math.max(existing.bestScore, mp.finalScore);
      stats.set(mp.userId, existing);
    }

    const sorted = Array.from(stats.values()).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return b.bestScore - a.bestScore;
    });

    return sorted.slice(0, 50).map((entry, idx) => ({
      rank: idx + 1,
      userId: entry.userId,
      displayName: entry.displayName,
      avatar: entry.avatar,
      matchesPlayed: entry.matchesPlayed,
      wins: entry.wins,
      winRate:
        entry.matchesPlayed > 0
          ? Math.round((entry.wins / entry.matchesPlayed) * 100)
          : 0,
      totalPoints: Math.round(entry.totalPoints * 100) / 100,
      bestScore: entry.bestScore === -Infinity ? 0 : Math.round(entry.bestScore * 100) / 100,
      gameKey: filterKey ?? 'all',
    }));
  }
}
