import { Injectable } from '@nestjs/common';
import { MatchResultSummary } from '@cricverse/shared-types';
import { PrismaService } from '../common/prisma.service';

@Injectable()
export class ScoringService {
  constructor(private readonly prisma: PrismaService) {}

  async recordScoreEvent(input: {
    matchId: string;
    userId: string;
    pointsDelta: number;
    reason: string;
    idempotencyKey: string;
  }): Promise<boolean> {
    try {
      await this.prisma.scoreEvent.create({
        data: {
          matchId: input.matchId,
          userId: input.userId,
          pointsDelta: input.pointsDelta,
          reason: input.reason,
          idempotencyKey: input.idempotencyKey,
        },
      });
      return true;
    } catch {
      // Unique constraint prevents duplicate score application (FRD §6.5 & §13.1)
      return false;
    }
  }

  async persistMatchResult(result: MatchResultSummary): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.match.update({
        where: { id: result.matchId },
        data: {
          status: 'COMPLETED',
          endedAt: new Date(result.completedAt),
        },
      });

      await tx.room.update({
        where: { id: result.roomId },
        data: {
          status: 'COMPLETED',
        },
      });

      for (const r of result.rankings) {
        await tx.matchPlayer.updateMany({
          where: { matchId: result.matchId, userId: r.userId },
          data: {
            status: 'COMPLETED',
            finalScore: r.finalScore,
            rank: r.rank,
            outcome: r.outcome,
            statsJson: JSON.stringify(r.stats),
          },
        });
      }

      await tx.matchResult.upsert({
        where: { matchId: result.matchId },
        update: {
          winnerUserId: result.winnerUserId,
          resultPayloadJson: JSON.stringify(result),
        },
        create: {
          matchId: result.matchId,
          winnerUserId: result.winnerUserId,
          resultPayloadJson: JSON.stringify(result),
        },
      });
    });
  }
}
