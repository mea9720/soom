import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from './favorite.entity';
import { User } from '../users/user.entity';
import { Car } from '../cars/car.entity';
import { Bid } from '../bids/bid.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private readonly favoritesRepository: Repository<Favorite>,
    @InjectRepository(Car)
    private readonly carsRepository: Repository<Car>,
  ) {}

  async toggleFavorite(userId: string, carId: string): Promise<{ favorited: boolean }> {
    const car = await this.carsRepository.findOne({ where: { id: carId } });
    if (!car) {
      throw new NotFoundException('السيارة غير موجودة');
    }

    const existing = await this.favoritesRepository.findOne({
      where: {
        user: { id: userId },
        car: { id: carId },
      },
    });

    if (existing) {
      await this.favoritesRepository.remove(existing);
      return { favorited: false };
    } else {
      const newFav = this.favoritesRepository.create({
        user: { id: userId } as User,
        car: { id: carId } as Car,
      });
      await this.favoritesRepository.save(newFav);
      return { favorited: true };
    }
  }

  async isFavorited(userId: string, carId: string): Promise<boolean> {
    const count = await this.favoritesRepository.count({
      where: {
        user: { id: userId },
        car: { id: carId },
      },
    });
    return count > 0;
  }

  async getMyFavorites(userId: string): Promise<any[]> {
    const favorites = await this.favoritesRepository.find({
      where: { user: { id: userId } },
      relations: ['car', 'car.owner'],
      order: { createdAt: 'DESC' },
    });

    const result: any[] = [];
    const bidsRepo = this.favoritesRepository.manager.getRepository(Bid);

    for (const fav of favorites) {
      if (!fav.car) continue;
      const car = fav.car;

      // Fetch highest bid for the car
      const highestBid = await bidsRepo.findOne({
        where: { car: { id: car.id } },
        order: { amount: 'DESC' },
      });

      const currentBid = highestBid ? highestBid.amount : car.startingPrice;
      const isLive = car.status === 'APPROVED' || car.status === 'PAUSED';

      result.push({
        id: car.id,
        title: `${car.make} ${car.model} ${car.year}`,
        location: 'معتمد', // location label in favorites
        image: car.images && car.images[0] ? car.images[0] : null,
        images: car.images || [],
        price: currentBid,
        currency: '$',
        timeLeft: car.auctionEndTime ? car.auctionEndTime.toISOString() : 'منتهي',
        isLive,
        status: car.status,
      });
    }

    return result;
  }
}
