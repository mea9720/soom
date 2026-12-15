import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bid } from './bid.entity';
import { User } from '../users/user.entity';
import { Car } from '../cars/car.entity';
import { SystemSetting } from '../wallet/system-setting.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class BidsService {
  constructor(
    @InjectRepository(Bid)
    private readonly bidsRepository: Repository<Bid>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async placeBid(carId: string, userId: string, amount: number): Promise<Bid> {
    // 1. Get car details to check end time
    const car = await this.bidsRepository.manager.getRepository(Car).findOne({ where: { id: carId } });
    if (!car) throw new BadRequestException('السيارة غير موجودة');

    // 2. Check if user exists and has enough active bidding insurance (manual override or balance >= 50)
    const user = await this.bidsRepository.manager.getRepository(User).findOne({ where: { id: userId } });
    if (!user) throw new BadRequestException('المستخدم غير موجود');

    // Query free mode setting
    const settingRepo = this.bidsRepository.manager.getRepository(SystemSetting);
    const freeModeSetting = await settingRepo.findOne({ where: { key: 'isFreeMode' } });
    const isFreeMode = freeModeSetting ? freeModeSetting.value === 'true' : false;

    if (!isFreeMode) {
      const minInsuranceSetting = await settingRepo.findOne({ where: { key: 'minInsurance' } });
      const minInsurance = minInsuranceSetting ? parseFloat(minInsuranceSetting.value) : 50;

      const activeInsurance = user.bidInsurance !== null && user.bidInsurance !== undefined
        ? user.bidInsurance
        : (user.balance >= minInsurance ? minInsurance : 0);

      if (activeInsurance < minInsurance) {
        throw new BadRequestException(`عذراً، يجب أن يتوفر تأمين مزايدة لا يقل عن $${minInsurance} في محفظتك لتتمكن من تقديم عرض.`);
      }
    }

    if (car.status === 'PAUSED') {
      throw new BadRequestException('المزاد موقوف مؤقتاً من قبل الإدارة');
    }

    if (car.auctionStartTime && new Date() < new Date(car.auctionStartTime)) {
      throw new BadRequestException('المزاد لم يبدأ بعد لهذه السيارة');
    }

    if (car.auctionEndTime && new Date() > new Date(car.auctionEndTime)) {
      throw new BadRequestException('انتهى وقت المزاد لهذه السيارة');
    }

    if (amount <= 0) {
      throw new BadRequestException('يجب أن يكون مبلغ العرض أكبر من الصفر');
    }

    // Find the previous highest bid on this car to notify them
    const previousHighestBid = await this.bidsRepository.findOne({
      where: { car: { id: carId } },
      relations: ['bidder'],
      order: { amount: 'DESC' },
    });

    const currentHighest = previousHighestBid ? previousHighestBid.amount : (car.startingPrice || 0);
    if (amount <= currentHighest) {
      throw new BadRequestException(`يجب أن يكون مبلغ العرض أعلى من السعر الحالي ($${currentHighest})`);
    }

    // 3. Save bid to DB
    const bid = this.bidsRepository.create({
      amount,
      car: { id: carId } as any,
      bidder: { id: userId } as any,
    });

    const savedBid = await this.bidsRepository.save(bid);

    if (previousHighestBid && previousHighestBid.bidder && previousHighestBid.bidder.id !== userId) {
      this.notificationsService.createNotification(
        previousHighestBid.bidder.id,
        'تنبيه مزايدة ⚠️',
        `تم تقديم عرض أعلى بقيمة $${amount.toLocaleString()} على سيارة ${car.make} ${car.model}!`,
        'OUTBID',
        false,
        { carId: car.id },
      ).catch(err => console.error('Outbid notification fail:', err));
    }

    return savedBid;
  }

  async getCurrentHighestBid(carId: string): Promise<number> {
    const highestBid = await this.bidsRepository.findOne({
      where: { car: { id: carId } },
      order: { amount: 'DESC' },
    });
    return highestBid ? highestBid.amount : 0;
  }

  async findByCar(carId: string): Promise<Bid[]> {
    return this.bidsRepository.find({
      where: { car: { id: carId } },
      relations: ['bidder'],
      order: { createdAt: 'DESC' },
      take: 10, // Get last 10 bids
    });
  }

  async getMyBids(userId: string, type: 'active' | 'completed'): Promise<any[]> {
    const bids = await this.bidsRepository.find({
      where: { bidder: { id: userId } },
      relations: ['car', 'car.owner'],
      order: { createdAt: 'DESC' },
    });

    const carMap = new Map<string, any>();
    for (const bid of bids) {
      if (!bid.car) continue;
      const car = bid.car;
      
      const isCarActive = car.status === 'APPROVED' || car.status === 'PAUSED';
      if (type === 'active' && !isCarActive) continue;
      if (type === 'completed' && isCarActive) continue;

      if (!carMap.has(car.id)) {
        const highestAmount = await this.getCurrentHighestBid(car.id);
        const myHighestBidOnCar = bid.amount;
        
        let status = 'outbid';
        if (car.status === 'CLOSED') {
          status = myHighestBidOnCar >= highestAmount ? 'won' : 'lost';
        } else {
          status = myHighestBidOnCar >= highestAmount ? 'winning' : 'outbid';
        }

        carMap.set(car.id, {
          id: car.id,
          title: `${car.make} ${car.model} ${car.year}`,
          image: car.images && car.images[0] ? car.images[0] : null,
          images: car.images || [],
          myBid: myHighestBidOnCar,
          highestBid: highestAmount || car.startingPrice,
          currency: '$',
          status,
          timeLeft: car.auctionEndTime ? new Date(car.auctionEndTime).toISOString() : 'منتهي',
          tab: type,
          isSoldApproved: car.isSoldApproved,
          isSellerConfirmed: car.isSellerConfirmed,
          isBuyerConfirmed: car.isBuyerConfirmed,
        });
      }
    }

    return Array.from(carMap.values());
  }
}
