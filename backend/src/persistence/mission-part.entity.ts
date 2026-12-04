import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { Mission } from './mission.entity';

@Entity('mission_parts')
export class MissionPart {
  @PrimaryColumn({ length: 3 })
  missionId!: string;

  @PrimaryColumn({ type: 'smallint' })
  partNumber!: number;

  @ManyToOne(() => Mission, (mission) => mission.parts, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'missionId' })
  mission!: Mission;

  @Column({ length: 8 })
  floor!: string;

  @Column({ length: 180 })
  location!: string;

  @Column({ type: 'text' })
  answer!: string;

  @Column({ type: 'text' })
  mainTip!: string;

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  complementaryTips!: string[];

  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" })
  unlockedTips!: number[];

  @Column({ default: false })
  completed!: boolean;

  @Column({ default: false })
  answerReleased!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  unlockedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  firstTipUnlockedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  secondTipUnlockedAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  attemptsAtSecondTip!: number;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @Column({ type: 'integer', default: 0 })
  totalAttempts!: number;

  @Column({ type: 'integer', default: 0 })
  wrongAttempts!: number;

  @Column({ type: 'timestamptz', nullable: true })
  cooldownUntil!: Date | null;
}
