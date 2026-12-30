import { Module } from '@nestjs/common';
import { CricketDataModule } from '../cricket-data/cricket-data.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [CricketDataModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
