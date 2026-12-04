import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTipProgression1796370000000 implements MigrationInterface {
  name = 'AddTipProgression1796370000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "mission_parts"
        ADD "firstTipUnlockedAt" timestamptz,
        ADD "secondTipUnlockedAt" timestamptz,
        ADD "attemptsAtSecondTip" integer NOT NULL DEFAULT 0
    `);
    await queryRunner.query(`
      UPDATE "mission_parts"
      SET "firstTipUnlockedAt" = "unlockedAt" + interval '15 minutes'
      WHERE "unlockedTips" @> '[1]'::jsonb AND "unlockedAt" IS NOT NULL
    `);
    await queryRunner.query(`
      UPDATE "mission_parts"
      SET "secondTipUnlockedAt" = "unlockedAt" + interval '25 minutes',
          "attemptsAtSecondTip" = "wrongAttempts"
      WHERE "unlockedTips" @> '[2]'::jsonb AND "unlockedAt" IS NOT NULL
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "mission_parts"
        DROP COLUMN "firstTipUnlockedAt",
        DROP COLUMN "secondTipUnlockedAt",
        DROP COLUMN "attemptsAtSecondTip"
    `);
  }
}
