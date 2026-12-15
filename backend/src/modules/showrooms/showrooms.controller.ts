import { Controller, Get, Post, Body, Param, UseGuards, Request, Patch, ForbiddenException } from '@nestjs/common';
import { ShowroomsService } from './showrooms.service';
import { AuthGuard } from '@nestjs/passport';
import { UserRole } from '../users/user.entity';

@Controller('showrooms')
export class ShowroomsController {
  constructor(private readonly showroomsService: ShowroomsService) {}

  @Get('public')
  async getAllApproved() {
    return this.showroomsService.getAllApprovedShowrooms();
  }

  @Get('public/:id')
  async getShowroomById(@Param('id') id: string) {
    return this.showroomsService.getShowroomById(id);
  }

  @Post('request')
  @UseGuards(AuthGuard('jwt'))
  async createRequest(@Request() req, @Body() body: any) {
    return this.showroomsService.createShowroomRequest(req.user.id, body);
  }

  @Get('my-showroom')
  @UseGuards(AuthGuard('jwt'))
  async getMyShowroom(@Request() req) {
    return this.showroomsService.getMyShowroom(req.user.id);
  }

  @Patch('my-showroom')
  @UseGuards(AuthGuard('jwt'))
  async updateMyShowroom(@Request() req, @Body() body: any) {
    return this.showroomsService.updateMyShowroom(req.user.id, body);
  }

  // Admin endpoints
  @Get('admin/details/:id')
  @UseGuards(AuthGuard('jwt'))
  async getAdminShowroomById(@Param('id') id: string, @Request() req) {
    if (req.user.role !== UserRole.ADMIN) throw new ForbiddenException('Only admin can access');
    return this.showroomsService.getShowroomByIdForAdmin(id);
  }

  @Get('admin/requests')
  @UseGuards(AuthGuard('jwt'))
  async getRequests(@Request() req) {
    if (req.user.role !== UserRole.ADMIN) throw new ForbiddenException('Only admin can access');
    return this.showroomsService.getAllShowroomRequests();
  }

  @Get('admin/all')
  @UseGuards(AuthGuard('jwt'))
  async getAllAdminShowrooms(@Request() req) {
    if (req.user.role !== UserRole.ADMIN) throw new ForbiddenException('Only admin can access');
    return this.showroomsService.getAllShowroomsForAdmin();
  }

  @Patch('admin/:id/approve')
  @UseGuards(AuthGuard('jwt'))
  async approveShowroom(@Param('id') id: string, @Request() req) {
    if (req.user.role !== UserRole.ADMIN) throw new ForbiddenException('Only admin can access');
    return this.showroomsService.approveShowroom(id);
  }

  @Patch('admin/:id/reject')
  @UseGuards(AuthGuard('jwt'))
  async rejectShowroom(@Param('id') id: string, @Request() req) {
    if (req.user.role !== UserRole.ADMIN) throw new ForbiddenException('Only admin can access');
    return this.showroomsService.rejectShowroom(id);
  }
}
