import { Module } from '@nestjs/common';
import { AuctionGateway } from './auction/auction.gateway';
import { BidsModule } from '../bids/bids.module';

@Module({
  imports: [BidsModule],
  providers: [AuctionGateway],
  exports: [AuctionGateway],
})
export class GatewayModule {}
