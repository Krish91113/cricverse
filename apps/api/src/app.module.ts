import { Controller, Get, Module } from '@nestjs/common';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { CommonModule } from './common/common.module';
import { CricketDataModule } from './cricket-data/cricket-data.module';
import { GameEngineModule } from './game-engine/game-engine.module';
import { AuctionModule } from './games/auction/auction.module';
import { NameChainModule } from './games/name-chain/name-chain.module';
import { LeaderboardModule } from './leaderboard/leaderboard.module';
import { MatchesModule } from './matches/matches.module';
import { RealtimeModule } from './realtime/realtime.module';
import { RoomsModule } from './rooms/rooms.module';
import { ScoringModule } from './scoring/scoring.module';
import { UsersModule } from './users/users.module';

@Controller('health')
class HealthController {
  @Get()
  check() {
    return {
      status: 'ok',
      service: 'cricverse-api',
      timestamp: new Date().toISOString(),
    };
  }
}

@Module({
  imports: [
    CommonModule,
    AuthModule,
    UsersModule,
    CricketDataModule,
    ScoringModule,
    LeaderboardModule,
    GameEngineModule,
    NameChainModule,
    AuctionModule,
    RoomsModule,
    MatchesModule,
    RealtimeModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
