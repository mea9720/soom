import { Controller, Post, Get, Patch, Delete, Body, Param, UseGuards, Request } from '@nestjs/common';
import { CarsService } from './cars.service';
import { CreateCarDto } from './dto/create-car.dto';
import { AuthGuard } from '@nestjs/passport';

@Controller('cars')
export class CarsController {
  constructor(private readonly carsService: CarsService) {}

  // User submits a car for auction
  @Post()
  @UseGuards(AuthGuard('jwt'))
  async create(@Body() dto: CreateCarDto, @Request() req) {
    return this.carsService.create(dto, req.user);
  }

  // Get all approved cars (public)
  @Get()
  async findAll() {
    return this.carsService.findAll();
  }

  // Get pending cars (admin)
  @Get('pending')
  @UseGuards(AuthGuard('jwt'))
  async findPending() {
    return this.carsService.findPending();
  }

  // Get cars by current user
  @Get('my-cars')
  @UseGuards(AuthGuard('jwt'))
  async findMyCars(@Request() req) {
    return this.carsService.findByOwner(req.user.id);
  }

  // Admin: Get active auctions (live monitor)
  @Get('active')
  @UseGuards(AuthGuard('jwt'))
  async findActive() {
    return this.carsService.findActive();
  }

  // Admin: Get all cars for dashboard management
  @Get('all')
  @UseGuards(AuthGuard('jwt'))
  async findAllAdmin() {
    return this.carsService.findAllAdmin();
  }

  @Get('stats')
  @UseGuards(AuthGuard('jwt'))
  async getStats() {
    return this.carsService.getStats();
  }

  @Get('showroom/:id')
  async findShowroomCars(@Param('id') id: string) {
    return this.carsService.findPublicByShowroom(id);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.carsService.findOne(id);
  }

  // Owner requests to move direct sale car to auction
  @Post(':id/request-auction')
  @UseGuards(AuthGuard('jwt'))
  async requestAuction(@Param('id') id: string, @Request() req) {
    return this.carsService.requestAuction(id, req.user);
  }

  // Admin: approve a car
  @Patch(':id/approve')
  @UseGuards(AuthGuard('jwt'))
  async approve(
    @Param('id') id: string,
    @Body() body: { startTime?: string; endTime?: string },
  ) {
    const start = body.startTime ? new Date(body.startTime) : undefined;
    const end = body.endTime ? new Date(body.endTime) : undefined;
    return this.carsService.approve(id, start, end);
  }

  // Admin: reject a car
  @Patch(':id/reject')
  @UseGuards(AuthGuard('jwt'))
  async reject(@Param('id') id: string) {
    return this.carsService.reject(id);
  }

  // Admin: pause an auction
  @Patch(':id/pause')
  @UseGuards(AuthGuard('jwt'))
  async pause(@Param('id') id: string) {
    return this.carsService.pause(id);
  }

  // Admin: resume an auction
  @Patch(':id/resume')
  @UseGuards(AuthGuard('jwt'))
  async resume(@Param('id') id: string) {
    return this.carsService.resume(id);
  }

  // Admin: cancel/end an auction
  @Patch(':id/cancel')
  @UseGuards(AuthGuard('jwt'))
  async cancel(@Param('id') id: string) {
    return this.carsService.cancel(id);
  }

  // Admin: Hide a car
  @Patch(':id/hide')
  @UseGuards(AuthGuard('jwt'))
  async hide(@Param('id') id: string) {
    return this.carsService.hide(id);
  }

  // Admin: Show a car
  @Patch(':id/show')
  @UseGuards(AuthGuard('jwt'))
  async show(@Param('id') id: string) {
    return this.carsService.show(id);
  }

  // Admin: Delete a car permanently
  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  async deletePermanent(@Param('id') id: string) {
    return this.carsService.deletePermanent(id);
  }

  // Submit a question to a car's auction (user only)
  @Post(':id/questions')
  @UseGuards(AuthGuard('jwt'))
  async addQuestion(
    @Param('id') carId: string,
    @Body('content') content: string,
    @Request() req,
  ) {
    return this.carsService.addQuestion(carId, req.user, content);
  }

  // Get all questions for a car's auction (public)
  @Get(':id/questions')
  async getQuestions(@Param('id') carId: string) {
    return this.carsService.getCarQuestions(carId);
  }

  // Submit a showroom reply to a question (owner only)
  @Patch(':id/questions/:questionId/reply')
  @UseGuards(AuthGuard('jwt'))
  async replyQuestion(
    @Param('id') carId: string,
    @Param('questionId') questionId: string,
    @Body('reply') reply: string,
    @Request() req,
  ) {
    return this.carsService.replyQuestion(carId, questionId, req.user.id, reply);
  }

  // Owner toggles direct sale car status between APPROVED (Available) and CLOSED (Sold)
  @Patch(':id/toggle-sold')
  @UseGuards(AuthGuard('jwt'))
  async toggleSold(@Param('id') id: string, @Request() req) {
    return this.carsService.toggleSold(id, req.user.id);
  }

  // Owner confirms selling the car at the highest auction bid (Seller Confirmation)
  @Patch(':id/confirm-auction-sale')
  @UseGuards(AuthGuard('jwt'))
  async confirmAuctionSale(@Param('id') id: string, @Request() req) {
    return this.carsService.confirmAuctionSale(id, req.user.id);
  }

  // Owner ends the live auction early and accepts the highest bid
  @Patch(':id/end-auction-early')
  @UseGuards(AuthGuard('jwt'))
  async endAuctionEarly(@Param('id') id: string, @Request() req) {
    return this.carsService.endAuctionEarly(id, req.user.id);
  }

  // Buyer confirms purchasing the car at the highest auction bid (Buyer Confirmation)
  @Patch(':id/confirm-buyer-sale')
  @UseGuards(AuthGuard('jwt'))
  async confirmBuyerSale(@Param('id') id: string, @Request() req) {
    return this.carsService.confirmBuyerAuctionSale(id, req.user.id);
  }

  // Owner rejects the highest auction bid and re-lists the car
  @Patch(':id/reject-auction-sale')
  @UseGuards(AuthGuard('jwt'))
  async rejectAuctionSale(@Param('id') id: string, @Request() req) {
    return this.carsService.rejectAuctionSale(id, req.user.id);
  }

  // Owner converts an auction car (or ended auction) to direct sale
  @Patch(':id/convert-to-direct-sale')
  @UseGuards(AuthGuard('jwt'))
  async convertToDirectSale(@Param('id') id: string, @Request() req) {
    return this.carsService.convertToDirectSale(id, req.user.id);
  }

  // Owner permanently deletes their own car listing
  @Delete(':id/owner-delete')
  @UseGuards(AuthGuard('jwt'))
  async ownerDeleteCar(@Param('id') id: string, @Request() req) {
    return this.carsService.ownerDeleteCar(id, req.user.id);
  }
}
