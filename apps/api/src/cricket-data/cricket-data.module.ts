import { Module } from '@nestjs/common';
import { CricketDataController } from './cricket-data.controller';
import { CricketDataService } from './cricket-data.service';

@Module({
  controllers: [CricketDataController],
  providers: [CricketDataService],
  exports: [CricketDataService],
})
export class CricketDataModule {}
