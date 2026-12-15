import { Controller, Post, Param, UseGuards, Request, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AuctionsService } from './auctions.service';
import { AuthGuard } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Car } from '../cars/car.entity';

@Controller('auctions')
export class AuctionsController {
  constructor(
    private readonly auctionsService: AuctionsService,
    @InjectRepository(Car)
    private readonly carsRepository: Repository<Car>,
  ) {}

  @Post(':carId/end-early')
  @UseGuards(AuthGuard('jwt'))
  async endAuctionEarly(
    @Param('carId') carId: string,
    @Request() req
  ) {
    const car = await this.carsRepository.findOne({
      where: { id: carId },
      relations: ['owner'],
    });

    if (!car) {
      throw new NotFoundException('السيارة غير موجودة');
    }

    // Check authorization: only the Admin or the Car owner can end the auction early!
    const isAdmin = req.user.role === 'ADMIN';
    const isOwner = car.owner && car.owner.id === req.user.id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException('غير مسموح بإنهاء المزاد مبكراً لغير مالك السيارة أو المسؤولين');
    }

    if (car.status === 'CLOSED') {
      throw new ForbiddenException('المزاد مغلق بالفعل');
    }

    if (!car.isAuction) {
      throw new ForbiddenException('هذه السيارة ليست للبيع بالمزاد');
    }

    // End early
    await this.auctionsService.endAuctionEarly(carId);

    return { success: true, message: 'تم إرسال طلب إنهاء المزاد مبكراً وجاري معالجته فوراً لصالح أعلى سعر' };
  }
}
