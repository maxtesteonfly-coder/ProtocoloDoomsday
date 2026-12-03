import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'node:path';
import { AuthModule } from './auth/auth.module';
import { AdminModule } from './admin/admin.module';
import { GameModule } from './game/game.module';
import { MissionModule } from './missions/mission.module';
import { GameSettings } from './persistence/game-settings.entity';
import { Mission } from './persistence/mission.entity';
import { MissionAttempt } from './persistence/mission-attempt.entity';
import { MissionPart } from './persistence/mission-part.entity';
import { InitialGameSchema1740000000000 } from './persistence/migrations/InitialGameSchema';

const staticAssetOptions = [
  {
    rootPath: join(process.cwd(), 'public', 'answers'),
    serveRoot: '/answers'
  },
  ...(process.env.NODE_ENV === 'production'
    ? [{
        rootPath: join(process.cwd(), 'public', 'app'),
        renderPath: '/'
      }]
    : [])
];

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['../.env', '.env'] }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [GameSettings, Mission, MissionPart, MissionAttempt],
      migrations: [InitialGameSchema1740000000000],
      synchronize: process.env.NODE_ENV !== 'production' && process.env.DB_SYNCHRONIZE !== 'false',
      migrationsRun: process.env.NODE_ENV === 'production' || process.env.DB_SYNCHRONIZE === 'false',
      retryAttempts: 10,
      retryDelay: 3000
    }),
    ServeStaticModule.forRoot(...staticAssetOptions),
    AuthModule,
    GameModule,
    MissionModule,
    AdminModule
  ]
})
export class AppModule {}
