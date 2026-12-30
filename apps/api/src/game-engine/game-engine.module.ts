import { Global, Module } from '@nestjs/common';
import { TimerSchedulerService } from './timer-scheduler.service';

@Global()
@Module({
  providers: [TimerSchedulerService],
  exports: [TimerSchedulerService],
})
export class GameEngineModule {}
