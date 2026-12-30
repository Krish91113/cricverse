import { Controller, Get, Query } from '@nestjs/common';
import { GameKey } from '@cricverse/shared-types';
import { LeaderboardService } from './leaderboard.service';

@Controller('leaderboard')
export class LeaderboardController {
  constructor(private readonly leaderboard: LeaderboardService) {}

  @Get('stats')
  getStats() {
    return this.leaderboard.getPlatformStats();
  }

  @Get()
  getLeaderboard(@Query('game') game?: string) {
    const key = game === 'name-chain' || game === 'auction' ? (game as GameKey) : 'all';
    return this.leaderboard.getLeaderboard(key);
  }
}
