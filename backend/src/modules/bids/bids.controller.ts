import { Controller, Get, Param, UseGuards, Request } from '@nestjs/common';
import { BidsService } from './bids.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('bids')
export class BidsController {
  constructor(private readonly bidsService: BidsService) {}

  @Get('my-active')
  @UseGuards(AuthGuard('jwt'))
  async getMyActiveBids(@Request() req) {
    return this.bidsService.getMyBids(req.user.id, 'active');
  }

  @Get('my-completed')
  @UseGuards(AuthGuard('jwt'))
  async getMyCompletedBids(@Request() req) {
    return this.bidsService.getMyBids(req.user.id, 'completed');
  }

  @Get('highest/:carId')
  async getHighestBid(@Param('carId') carId: string) {
    const amount = await this.bidsService.getCurrentHighestBid(carId);
    return { amount };
  }

  @Get('history/:carId')
  async getHistory(@Param('carId') carId: string) {
    return this.bidsService.findByCar(carId);
  }
}
