import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameSettings } from '../persistence/game-settings.entity';
import { Mission } from '../persistence/mission.entity';
import { MissionAttempt } from '../persistence/mission-attempt.entity';
import { MissionPart } from '../persistence/mission-part.entity';
import { GameController } from './game.controller';
import { GameService } from './game.service';

@Module({
  imports: [TypeOrmModule.forFeature([GameSettings, Mission, MissionPart, MissionAttempt])],
  controllers: [GameController],
  providers: [GameService],
  exports: [GameService]
})
export class GameModule {}
