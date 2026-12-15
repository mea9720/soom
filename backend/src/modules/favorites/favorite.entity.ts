import { Entity, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn, Unique } from 'typeorm';
import { User } from '../users/user.entity';
import { Car } from '../cars/car.entity';

@Entity('favorites')
@Unique(['user', 'car'])
export class Favorite {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  user: User;

  @ManyToOne(() => Car, { onDelete: 'CASCADE' })
  car: Car;

  @CreateDateColumn()
  createdAt: Date;
}
