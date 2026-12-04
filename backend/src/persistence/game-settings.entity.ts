import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('game_settings')
export class GameSettings {
  @PrimaryColumn({ type: 'smallint', default: 1 })
  id!: number;

  @Column({ type: 'timestamptz', nullable: true })
  scheduledStartTime!: Date | null;

  @Column({ default: false })
  manualOpen!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  gameStartedAt!: Date | null;

  @Column({ default: 2 })
  maxAttemptsBeforeCooldown!: number;

  @Column({ default: 120 })
  cooldownSeconds!: number;

  @Column({ default: 10 })
  tipAttemptsThreshold!: number;

  @Column({ default: 900 })
  firstTipDelaySeconds!: number;

  @Column({ default: 600 })
  tipIntervalSeconds!: number;

  @Column({ default: 3600 })
  unlimitedAfterSeconds!: number;

  @Column({ default: 0 })
  autoAnswerAfterSeconds!: number;

  @Column({ default: false })
  unlimitedAttemptsEnabled!: boolean;

  @Column({ type: 'text', nullable: true })
  globalNotice!: string | null;

  @Column({ type: 'timestamptz', nullable: true })
  globalNoticeUpdatedAt!: Date | null;

  @Column({ default: false })
  consolidated!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  consolidatedAt!: Date | null;
}
