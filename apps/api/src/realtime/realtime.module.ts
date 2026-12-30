import { forwardRef, Module } from '@nestjs/common';
import { AuctionModule } from '../games/auction/auction.module';
import { NameChainModule } from '../games/name-chain/name-chain.module';
import { MatchesModule } from '../matches/matches.module';
import { RoomsModule } from '../rooms/rooms.module';
import { ArenaGateway } from './arena.gateway';

@Module({
  imports: [
    forwardRef(() => RoomsModule),
    forwardRef(() => MatchesModule),
    NameChainModule,
    AuctionModule,
  ],
  providers: [ArenaGateway],
  exports: [ArenaGateway],
})
export class RealtimeModule {}
