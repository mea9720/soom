import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private dataSource: DataSource,
  ) {}

  async findOneByPhone(phone: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { phone } });
  }

  async findOneById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }
  async findShowrooms(): Promise<Partial<User>[]> {
    return this.usersRepository.find({
      where: { isVerified: true },
      select: ['id', 'name', 'phone', 'avatar', 'coverImage', 'createdAt', 'isVerified'],
      order: { createdAt: 'DESC' },
    });
  }

  async findPublicProfile(id: string): Promise<Partial<User> | null> {
    return this.usersRepository.findOne({
      where: { id, isVerified: true },
      select: ['id', 'name', 'phone', 'avatar', 'coverImage', 'createdAt', 'isVerified'],
    });
  }

  async findAll(): Promise<Omit<User, 'passwordHash'>[]> {
    return this.usersRepository.find({
      select: ['id', 'name', 'phone', 'role', 'isVerified', 'balance', 'bidInsurance', 'avatar', 'createdAt', 'isSuspended'],
      order: {
        createdAt: 'DESC',
      },
    });
  }

  async create(userData: Partial<User>): Promise<User> {
    const user = this.usersRepository.create(userData);
    return this.usersRepository.save(user);
  }

  async update(id: string, updateData: Partial<User>): Promise<User | null> {
    await this.usersRepository.update(id, updateData);
    return this.findOneById(id);
  }

  async deleteUserPermanently(userId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      // 1. Get all cars owned by the user
      const userCars = await manager.query(`SELECT id FROM car WHERE "ownerId" = $1`, [userId]);
      const carIds = userCars.map((c: any) => c.id);

      // 2. Delete bids: placed by the user OR placed on user's cars
      if (carIds.length > 0) {
        await manager.query(`DELETE FROM bid WHERE "bidderId" = $1 OR "carId" = ANY($2)`, [userId, carIds]);
      } else {
        await manager.query(`DELETE FROM bid WHERE "bidderId" = $1`, [userId]);
      }

      // 3. Delete auction questions: asked by the user OR asked on user's cars
      if (carIds.length > 0) {
        await manager.query(`DELETE FROM auction_questions WHERE "userId" = $1 OR "carId" = ANY($2)`, [userId, carIds]);
      } else {
        await manager.query(`DELETE FROM auction_questions WHERE "userId" = $1`, [userId]);
      }

      // 4. Delete favorites: user's favorites OR favorites on user's cars
      if (carIds.length > 0) {
        await manager.query(`DELETE FROM favorites WHERE "userId" = $1 OR "carId" = ANY($2)`, [userId, carIds]);
      } else {
        await manager.query(`DELETE FROM favorites WHERE "userId" = $1`, [userId]);
      }

      // 5. Delete transactions of the user
      await manager.query(`DELETE FROM transactions WHERE "userId" = $1`, [userId]);

      // 6. Delete notifications of the user
      await manager.query(`DELETE FROM notifications WHERE "userId" = $1`, [userId]);

      // 7. Delete cars owned by the user
      await manager.query(`DELETE FROM car WHERE "ownerId" = $1`, [userId]);

      // 8. Delete showroom owned by the user
      await manager.query(`DELETE FROM showrooms WHERE "ownerId" = $1`, [userId]);

      // 9. Finally, delete the user itself
      await manager.query(`DELETE FROM users WHERE id = $1`, [userId]);
    });
  }
}
