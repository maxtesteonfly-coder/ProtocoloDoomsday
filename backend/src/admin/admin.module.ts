import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { GameModule } from '../game/game.module';
import { GameSettings } from '../persistence/game-settings.entity';
import { Mission } from '../persistence/mission.entity';
import { MissionAttempt } from '../persistence/mission-attempt.entity';
import { MissionPart } from '../persistence/mission-part.entity';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([GameSettings, Mission, MissionPart, MissionAttempt]),
    AuthModule,
    GameModule
  ],
  controllers: [AdminController],
  providers: [AdminService]
})
export class AdminModule {}
