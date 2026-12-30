import { forwardRef, Module } from '@nestjs/common';
import { MatchesModule } from '../matches/matches.module';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';

@Module({
  imports: [forwardRef(() => MatchesModule)],
  controllers: [RoomsController],
  providers: [RoomsService],
  exports: [RoomsService],
})
export class RoomsModule {}
