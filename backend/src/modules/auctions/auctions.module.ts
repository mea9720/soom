import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { AuctionsService } from './auctions.service';
import { AuctionsController } from './auctions.controller';
import { AuctionsProcessor } from './auctions.processor';
import { Car } from '../cars/car.entity';
import { Bid } from '../bids/bid.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Car, Bid]),
    BullModule.registerQueue({
      name: 'auctions',
    }),
  ],
  providers: [AuctionsService, AuctionsProcessor],
  controllers: [AuctionsController],
  exports: [AuctionsService],
})
export class AuctionsModule {}
