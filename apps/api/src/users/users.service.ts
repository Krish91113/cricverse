import { Injectable, NotFoundException } from '@nestjs/common';
import { GameKey, PublicUser, UserMatchHistoryItem } from '@cricverse/shared-types';
import { toPublicUser } from '../auth/auth.service';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException({ code: 'USER_NOT_FOUND', message: 'User not found.' });
    }
    return toPublicUser(user);
  }

  async updateMe(
    userId: string,
    input: { displayName?: string; avatar?: string },
  ): Promise<PublicUser> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.displayName ? { displayName: input.displayName.trim() } : {}),
        ...(input.avatar ? { avatar: input.avatar.trim() } : {}),
      },
    });
    return toPublicUser(user);
  }

  async getMatchHistory(userId: string): Promise<UserMatchHistoryItem[]> {
    const records = await this.prisma.matchPlayer.findMany({
      where: { userId },
      include: {
        match: {
          include: {
            room: true,
            game: true,
            players: true,
            result: {
              include: { winner: true },
            },
          },
        },
      },
      orderBy: { match: { startedAt: 'desc' } },
      take: 50,
    });

    return records.map((mp) => ({
      matchId: mp.matchId,
      roomCode: mp.match.room.code,
      gameKey: mp.match.game.key as GameKey,
      gameName: mp.match.game.name,
      status: mp.match.status as UserMatchHistoryItem['status'],
      finalScore: mp.finalScore,
      rank: mp.rank,
      outcome: mp.outcome,
      playerCount: mp.match.players.length,
      winnerDisplayName: mp.match.result?.winner?.displayName ?? null,
      startedAt: mp.match.startedAt.toISOString(),
      endedAt: mp.match.endedAt ? mp.match.endedAt.toISOString() : null,
    }));
  }
}
