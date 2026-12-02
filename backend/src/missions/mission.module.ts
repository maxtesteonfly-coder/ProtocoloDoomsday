import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Mission } from '../persistence/mission.entity';
import { MissionAttempt } from '../persistence/mission-attempt.entity';
import { MissionPart } from '../persistence/mission-part.entity';
import { GameModule } from '../game/game.module';
import { MissionController } from './mission.controller';
import { MissionService } from './mission.service';

@Module({
  imports: [TypeOrmModule.forFeature([Mission, MissionPart, MissionAttempt]), GameModule],
  controllers: [MissionController],
  providers: [MissionService]
})
export class MissionModule {}
