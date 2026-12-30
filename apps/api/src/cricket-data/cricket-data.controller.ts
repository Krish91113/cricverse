import { Controller, Get, Query } from '@nestjs/common';
import { AUCTION_FRANCHISES } from '@cricverse/game-rules';
import { CricketDataService } from './cricket-data.service';

@Controller('cricket-data')
export class CricketDataController {
  constructor(private readonly cricketData: CricketDataService) {}

  @Get('players')
  listPlayers(@Query('search') search?: string, @Query('set') auctionSet?: string) {
    return this.cricketData.listPlayers({ search, auctionSet, activeOnly: true });
  }

  @Get('franchises')
  listFranchises() {
    return AUCTION_FRANCHISES;
  }
}
