import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  title: string;

  @Column()
  message: string;

  @Column({ default: 'GENERAL' })
  type: string; // e.g. OUTBID, DEPOSIT, WITHDRAWAL, NEW_CAR, CAR_APPROVAL

  @Column({ default: false })
  isRead: boolean;

  @Column({ default: false })
  isAdminNotify: boolean; // true if this is an administrative broadcast

  @Column({ type: 'jsonb', nullable: true })
  metadata?: any; // To hold { carId?: string } or other routing info

  @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
  user: User | null;

  @CreateDateColumn()
  createdAt: Date;
}
