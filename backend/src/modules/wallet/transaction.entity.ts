import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { User } from '../users/user.entity';

export enum TransactionType {
  DEPOSIT = 'DEPOSIT',                  // شحن الرصيد
  WITHDRAW = 'WITHDRAW',                // سحب الرصيد
  AUCTION_DEPOSIT_LOCK = 'LOCK',        // حجز تأمين المزاد
  AUCTION_DEPOSIT_RELEASE = 'RELEASE',  // فك تأمين المزاد
  COMMISSION = 'COMMISSION',            // عمولة اتمام الصفقة
}

export enum TransactionStatus {
  PENDING = 'PENDING',                  // قيد التدقيق
  APPROVED = 'APPROVED',                // مقبول ومكتمل
  REJECTED = 'REJECTED',                // مرفوض
}

@Entity('transactions')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @Column({ type: 'float' })
  amount: number;

  @Column({
    type: 'varchar',
    default: TransactionType.DEPOSIT,
  })
  type: TransactionType;

  @Column({
    type: 'varchar',
    default: TransactionStatus.PENDING,
  })
  status: TransactionStatus;

  @Column({ nullable: true })
  paymentMethod: string;

  @Column({ nullable: true })
  transactionId: string; // الرقم المرجعي للتحويل

  @Column({ nullable: true })
  receiptImage: string; // رابط إيصال التحويل المرفوع

  @CreateDateColumn()
  createdAt: Date;
}
