import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Car, CarStatus } from '../cars/car.entity';
import { Bid } from '../bids/bid.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Processor('auctions')
export class AuctionsProcessor extends WorkerHost {
  private readonly logger = new Logger(AuctionsProcessor.name);

  constructor(
    @InjectRepository(Car)
    private readonly carsRepository: Repository<Car>,
    @InjectRepository(Bid)
    private readonly bidsRepository: Repository<Bid>,
    private readonly notificationsService: NotificationsService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing job ${job.id} for action: ${job.name}`);

    if (job.name === 'resolve-auction') {
      const { carId } = job.data;
      
      const car = await this.carsRepository.findOne({ 
        where: { id: carId },
        relations: ['owner']
      });

      if (!car) {
        this.logger.warn(`Car ${carId} not found, skipping resolution.`);
        return;
      }

      if (car.status === CarStatus.CLOSED) {
        this.logger.log(`Car ${carId} is already CLOSED, skipping.`);
        return;
      }

      this.logger.log(`Resolving auction for Car: ${car.make} ${car.model} (${car.id})`);

      // Find the highest bid
      const highestBid = await this.bidsRepository.findOne({
        where: { car: { id: carId } },
        order: { amount: 'DESC' },
        relations: ['bidder'],
      });

      // Update car status to CLOSED
      car.status = CarStatus.CLOSED;
      car.isSoldApproved = highestBid ? null : false; // null means pending owner decision, false if no bids
      await this.carsRepository.save(car);

      if (car.owner) {
        if (highestBid) {
          await this.notificationsService.createNotification(
            car.owner.id,
            'انتهى وقت المزاد لسيارتك! 🏁',
            `انتهى المزاد لسيارتك ${car.make} ${car.model}. أعلى سومة وصلت هي $${highestBid.amount.toLocaleString()}. يرجى الدخول لتأكيد إتمام البيع أو إلغائه.`,
            'CAR_APPROVAL',
            false,
            { carId: car.id },
          );

          // Notify the winning bidder (buyer) that they won and need to confirm
          await this.notificationsService.createNotification(
            highestBid.bidder.id,
            'مبروك! لقد فزت في المزاد 🏆',
            `لقد فزت في المزاد ورسا عليك للسيارة ${car.make} ${car.model} بقيمة سومة $${highestBid.amount.toLocaleString()}. يرجى الدخول لصفحة مزاداتي وتأكيد استلام السيارة وإتمام الشراء للموافقة.`,
            'CAR_APPROVAL',
            false,
            { carId: car.id },
          );
        } else {
          await this.notificationsService.createNotification(
            car.owner.id,
            'انتهى وقت المزاد بدون مزايدات 🏁',
            `انتهى المزاد لسيارتك ${car.make} ${car.model} دون تقديم أي مزايدات. يمكنك إعادة طرحها مجدداً في أي وقت.`,
            'CAR_APPROVAL',
            false,
            { carId: car.id },
          );
        }
      }

      if (highestBid) {
        this.logger.log(`Auction WON by User ${highestBid.bidder.name} (${highestBid.bidder.id}) with Bid: $${highestBid.amount}`);
        return {
          status: 'success',
          winnerId: highestBid.bidder.id,
          amount: highestBid.amount,
          message: `المزاد انتهى بنجاح! الفائز هو ${highestBid.bidder.name} بسعر ${highestBid.amount} $`,
        };
      } else {
        this.logger.log(`Auction ended with NO BIDS for Car ${carId}`);
        return {
          status: 'expired',
          message: 'انتهى المزاد بدون أي مزايدات.',
        };
      }
    }
  }
}
