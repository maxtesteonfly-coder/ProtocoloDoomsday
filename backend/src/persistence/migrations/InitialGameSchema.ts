import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialGameSchema1740000000000 implements MigrationInterface {
  name = 'InitialGameSchema1740000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await queryRunner.query(`
      CREATE TABLE "game_settings" (
        "id" smallint NOT NULL DEFAULT 1,
        "scheduledStartTime" timestamptz,
        "manualOpen" boolean NOT NULL DEFAULT false,
        "gameStartedAt" timestamptz,
        "maxAttemptsBeforeCooldown" integer NOT NULL DEFAULT 2,
        "cooldownSeconds" integer NOT NULL DEFAULT 120,
        "tipAttemptsThreshold" integer NOT NULL DEFAULT 10,
        "tipIntervalSeconds" integer NOT NULL DEFAULT 600,
        "unlimitedAfterSeconds" integer NOT NULL DEFAULT 3600,
        "autoAnswerAfterSeconds" integer NOT NULL DEFAULT 0,
        "unlimitedAttemptsEnabled" boolean NOT NULL DEFAULT false,
        "globalNotice" text,
        "globalNoticeUpdatedAt" timestamptz,
        "consolidated" boolean NOT NULL DEFAULT false,
        "consolidatedAt" timestamptz,
        CONSTRAINT "PK_game_settings" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "missions" (
        "id" character varying(3) NOT NULL,
        "trail" character varying(12) NOT NULL,
        "stoneName" character varying(24) NOT NULL,
        "stoneColor" character varying(16) NOT NULL,
        "nextMissionId" character varying(3),
        "status" character varying(12) NOT NULL,
        "currentPart" smallint NOT NULL DEFAULT 1,
        "unlockedAt" timestamptz,
        "startedAt" timestamptz,
        "completedAt" timestamptz,
        CONSTRAINT "PK_missions" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "mission_parts" (
        "missionId" character varying(3) NOT NULL,
        "partNumber" smallint NOT NULL,
        "floor" character varying(8) NOT NULL,
        "location" character varying(180) NOT NULL,
        "answer" text NOT NULL,
        "mainTip" text NOT NULL,
        "complementaryTips" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "unlockedTips" jsonb NOT NULL DEFAULT '[]'::jsonb,
        "completed" boolean NOT NULL DEFAULT false,
        "answerReleased" boolean NOT NULL DEFAULT false,
        "unlockedAt" timestamptz,
        "completedAt" timestamptz,
        "totalAttempts" integer NOT NULL DEFAULT 0,
        "wrongAttempts" integer NOT NULL DEFAULT 0,
        "cooldownUntil" timestamptz,
        CONSTRAINT "PK_mission_parts" PRIMARY KEY ("missionId", "partNumber"),
        CONSTRAINT "FK_mission_parts_mission" FOREIGN KEY ("missionId")
          REFERENCES "missions"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "mission_attempts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "missionId" character varying(3) NOT NULL,
        "partNumber" smallint NOT NULL,
        "correct" boolean NOT NULL DEFAULT false,
        "adminAction" boolean NOT NULL DEFAULT false,
        "createdAt" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "PK_mission_attempts" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      'CREATE INDEX "IDX_mission_attempts_createdAt" ON "mission_attempts" ("createdAt")'
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP INDEX "IDX_mission_attempts_createdAt"');
    await queryRunner.query('DROP TABLE "mission_attempts"');
    await queryRunner.query('DROP TABLE "mission_parts"');
    await queryRunner.query('DROP TABLE "missions"');
    await queryRunner.query('DROP TABLE "game_settings"');
  }
}
