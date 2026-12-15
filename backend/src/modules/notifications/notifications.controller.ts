import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { NotificationsService } from './notifications.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';

@Controller('notifications')
export class NotificationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  @Get()
  @UseGuards(AuthGuard('jwt'))
  async getNotifications(@Request() req) {
    const isAdmin = req.user.role === 'ADMIN';
    return this.notificationsService.getNotificationsForUser(req.user.id, isAdmin);
  }

  @Patch(':id/read')
  @UseGuards(AuthGuard('jwt'))
  async markAsRead(@Param('id') id: string, @Request() req) {
    const isAdmin = req.user.role === 'ADMIN';
    try {
      return await this.notificationsService.markAsRead(id, req.user.id, isAdmin);
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Patch('read-all')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  async markAllAsRead(@Request() req) {
    const isAdmin = req.user.role === 'ADMIN';
    await this.notificationsService.markAllAsRead(req.user.id, isAdmin);
    return { success: true, message: 'تم تحديد جميع الإشعارات كمقروءة' };
  }

  @Post('register-token')
  @UseGuards(AuthGuard('jwt'))
  @HttpCode(HttpStatus.OK)
  async registerPushToken(@Body() body: { token: string }, @Request() req) {
    if (!body.token) {
      throw new BadRequestException('يجب توفير الرمز التعريفي للجهاز (token)');
    }
    
    await this.userRepository.update(req.user.id, {
      pushToken: body.token,
    });
    
    return { success: true, message: 'تم تسجيل رمز إشعارات الهاتف بنجاح' };
  }
}
