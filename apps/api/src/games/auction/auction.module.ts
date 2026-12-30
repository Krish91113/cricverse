import { Module } from '@nestjs/common';
import { CricketDataModule } from '../../cricket-data/cricket-data.module';
import { ScoringModule } from '../../scoring/scoring.module';
import { AuctionEngine } from './auction.engine';

@Module({
  imports: [CricketDataModule, ScoringModule],
  providers: [AuctionEngine],
  exports: [AuctionEngine],
})
export class AuctionModule {}
