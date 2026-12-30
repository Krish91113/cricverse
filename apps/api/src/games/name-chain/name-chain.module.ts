import { Module } from '@nestjs/common';
import { CricketDataModule } from '../../cricket-data/cricket-data.module';
import { ScoringModule } from '../../scoring/scoring.module';
import { NameChainEngine } from './name-chain.engine';

@Module({
  imports: [CricketDataModule, ScoringModule],
  providers: [NameChainEngine],
  exports: [NameChainEngine],
})
export class NameChainModule {}
