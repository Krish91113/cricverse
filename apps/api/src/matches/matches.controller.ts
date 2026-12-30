import { Body, Controller, Get, HttpCode, Param, Post, UseGuards } from '@nestjs/common';
import { PublicUser } from '@cricverse/shared-types';
import { z } from 'zod';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { MatchesService } from './matches.service';

const submitXISchema = z.object({
  playingXIIds: z.array(z.string()).length(11),
  captainId: z.string().min(1),
  impactPlayerId: z.string().nullable().optional(),
});

@Controller('matches')
@UseGuards(AuthGuard)
export class MatchesController {
  constructor(private readonly matchesService: MatchesService) {}

  @Get(':matchId')
  getSnapshot(@CurrentUser() user: PublicUser, @Param('matchId') matchId: string) {
    return this.matchesService.getMatchSnapshot(user.id, matchId);
  }

  @Post(':matchId/leave')
  @HttpCode(200)
  leaveMatch(@CurrentUser() user: PublicUser, @Param('matchId') matchId: string) {
    return this.matchesService.leaveMatch(user.id, matchId);
  }

  @Post(':matchId/cancel')
  @HttpCode(200)
  cancelMatch(@CurrentUser() user: PublicUser, @Param('matchId') matchId: string) {
    return this.matchesService.cancelMatch(user.id, matchId);
  }

  @Post(':matchId/playing-xi')
  @HttpCode(200)
  submitPlayingXI(
    @CurrentUser() user: PublicUser,
    @Param('matchId') matchId: string,
    @Body(new ZodValidationPipe(submitXISchema)) body: z.infer<typeof submitXISchema>,
  ) {
    return this.matchesService.submitPlayingXI(user.id, matchId, body);
  }
}
