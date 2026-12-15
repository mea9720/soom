import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CarsService } from './cars.service';
import { CarsController } from './cars.controller';
import { Car } from './car.entity';
import { Bid } from '../bids/bid.entity';
import { AuctionQuestion } from './auction-question.entity';
import { AuctionsModule } from '../auctions/auctions.module';
import { GatewayModule } from '../gateway/gateway.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Car, Bid, AuctionQuestion]),
    AuctionsModule,
    GatewayModule,
  ],
  providers: [CarsService],
  controllers: [CarsController],
  exports: [CarsService],
})
export class CarsModule {}
