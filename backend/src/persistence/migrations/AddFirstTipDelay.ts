import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddFirstTipDelay1764850000000 implements MigrationInterface {
  name = 'AddFirstTipDelay1764850000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "game_settings" ADD "firstTipDelaySeconds" integer NOT NULL DEFAULT 900'
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "game_settings" DROP COLUMN "firstTipDelaySeconds"'
    );
  }
}
