import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('conversations')
@Index(['participant1Id', 'participant2Id'], { unique: true })
export class Conversation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  participant1Id: string;

  @Column()
  participant2Id: string;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'participant1Id' })
  participant1: User;

  @ManyToOne(() => User, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'participant2Id' })
  participant2: User;

  @Column({ type: 'text', nullable: true })
  lastMessageContent: string | null;

  @Column({ type: 'varchar', nullable: true })
  lastMessageSenderId: string | null;

  @Column({ type: 'timestamp', nullable: true })
  lastMessageAt: Date | null;

  // عدد الرسائل غير المقروءة لكل مشترك
  @Column({ default: 0 })
  unreadCount1: number;

  @Column({ default: 0 })
  unreadCount2: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
