import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { User } from '../users/user.entity';
import { Car } from '../cars/car.entity';

@Entity()
export class Bid {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'float' })
  amount: number;

  @ManyToOne(() => User)
  bidder: User;

  @ManyToOne(() => Car)
  car: Car;

  @CreateDateColumn()
  createdAt: Date;
}
