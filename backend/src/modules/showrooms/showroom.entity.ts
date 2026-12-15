import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, OneToOne, JoinColumn, OneToMany } from 'typeorm';
import { User } from '../users/user.entity';
import { Car } from '../cars/car.entity';

export enum ShowroomStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED',
}

@Entity('showrooms')
export class Showroom {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  logo: string;

  @Column({ nullable: true })
  coverImage: string;

  @Column({ nullable: true })
  commercialRegister: string;

  @Column({ nullable: true })
  location: string;

  @Column({ default: ShowroomStatus.PENDING })
  status: ShowroomStatus;

  @OneToOne(() => User)
  @JoinColumn()
  owner: User;

  @OneToMany(() => Car, car => car.showroom)
  cars: Car[];

  @Column({ type: 'timestamp', nullable: true })
  lastNameChangeDate: Date | null;

  @CreateDateColumn()
  createdAt: Date;
}
