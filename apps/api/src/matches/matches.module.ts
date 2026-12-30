import { forwardRef, Module } from '@nestjs/common';
import { AuctionModule } from '../games/auction/auction.module';
import { NameChainModule } from '../games/name-chain/name-chain.module';
import { RoomsModule } from '../rooms/rooms.module';
import { MatchesController } from './matches.controller';
import { MatchesService } from './matches.service';

@Module({
  imports: [forwardRef(() => RoomsModule), NameChainModule, AuctionModule],
  controllers: [MatchesController],
  providers: [MatchesService],
  exports: [MatchesService],
})
export class MatchesModule {}
