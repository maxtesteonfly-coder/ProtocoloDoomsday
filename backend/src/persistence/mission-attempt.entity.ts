import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('mission_attempts')
export class MissionAttempt {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 3 })
  missionId!: string;

  @Column({ type: 'smallint' })
  partNumber!: number;

  @Column({ default: false })
  correct!: boolean;

  @Column({ default: false })
  adminAction!: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
