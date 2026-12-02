import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { MissionPart } from './mission-part.entity';

@Entity('missions')
export class Mission {
  @PrimaryColumn({ length: 3 })
  id!: string;

  @Column({ length: 12 })
  trail!: string;

  @Column({ length: 24 })
  stoneName!: string;

  @Column({ length: 16 })
  stoneColor!: string;

  @Column({ type: 'varchar', length: 3, nullable: true })
  nextMissionId!: string | null;

  @Column({ length: 12 })
  status!: 'locked' | 'available' | 'active' | 'completed';

  @Column({ type: 'smallint', default: 1 })
  currentPart!: number;

  @Column({ type: 'timestamptz', nullable: true })
  unlockedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  startedAt!: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt!: Date | null;

  @OneToMany(() => MissionPart, (part) => part.mission)
  parts!: MissionPart[];
}
