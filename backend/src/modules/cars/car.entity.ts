import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { User } from '../users/user.entity';
import { Showroom } from '../showrooms/showroom.entity';

export enum CarStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  PAUSED = 'PAUSED',
  CLOSED = 'CLOSED',
}

@Entity()
export class Car {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  make: string;

  @Column()
  model: string;

  @Column()
  year: number;

  @Column()
  mileage: number;

  @Column({ nullable: true })
  vin: string;

  @Column({ default: 'auto' })
  transmission: string;

  @Column({ nullable: true, type: 'text' })
  notes: string;

  @Column({ type: 'float' })
  startingPrice: number;

  @Column('jsonb', { nullable: true })
  images: string[];

  @Column({ default: CarStatus.PENDING })
  status: CarStatus;

  @ManyToOne(() => User)
  owner: User;

  @ManyToOne(() => Showroom, showroom => showroom.cars, { nullable: true })
  showroom: Showroom;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  auctionStartTime: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  auctionEndTime: Date | null;

  @Column({ default: false })
  isHidden: boolean;

  @Column({ default: true })
  isAuction: boolean;

  @Column({ type: 'boolean', nullable: true })
  isSoldApproved: boolean | null;

  @Column({ nullable: true })
  seatsType: string;

  @Column({ nullable: true })
  sunroof: string;

  @Column({ nullable: true })
  tiresCondition: string;

  @Column({ nullable: true })
  mirrors: string;

  @Column({ nullable: true })
  color: string;

  @Column({ nullable: true })
  trunkType: string;

  @Column({ nullable: true })
  engineSize: string;

  @Column({ nullable: true })
  driveModes: string;

  @Column({ nullable: true })
  usageType: string;

  @Column({ nullable: true })
  location: string;

  @Column({ default: false })
  isSellerConfirmed: boolean;

  @Column({ default: false })
  isBuyerConfirmed: boolean;
}
