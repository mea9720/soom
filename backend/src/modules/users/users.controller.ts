import { Controller, Get, Patch, Delete, Body, Param, UseGuards, Request, ForbiddenException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { AuthGuard } from '@nestjs/passport';
import { UserRole } from './user.entity';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Patch('profile')
  @UseGuards(AuthGuard('jwt'))
  async updateProfile(@Body() body: { name?: string; avatar?: string; coverImage?: string }, @Request() req) {
    return this.usersService.update(req.user.id, body);
  }
  @Get('showrooms')
  async getShowrooms() {
    return this.usersService.findShowrooms();
  }

  @Get('showrooms/:id')
  async getShowroomProfile(@Param('id') id: string) {
    const profile = await this.usersService.findPublicProfile(id);
    if (!profile) {
      throw new NotFoundException('المعرض غير موجود');
    }
    return profile;
  }

  @Get('profile')
  @UseGuards(AuthGuard('jwt'))
  async getProfile(@Request() req) {
    const user = await this.usersService.findOneById(req.user.id);
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }
    const { passwordHash, ...result } = user;
    return result;
  }

  @Get('admin/all')
  @UseGuards(AuthGuard('jwt'))
  async getAllUsers(@Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بالوصول لهذه القائمة');
    }
    return this.usersService.findAll();
  }

  @Patch('admin/:id/toggle-verify')
  @UseGuards(AuthGuard('jwt'))
  async toggleVerify(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بتعديل حالة التحقق');
    }
    const user = await this.usersService.findOneById(id);
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }
    return this.usersService.update(id, { isVerified: !user.isVerified });
  }

  @Patch('admin/:id/toggle-role')
  @UseGuards(AuthGuard('jwt'))
  async toggleRole(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بتعديل صلاحيات المستخدمين');
    }
    const user = await this.usersService.findOneById(id);
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }
    const newRole = user.role === UserRole.ADMIN ? UserRole.USER : UserRole.ADMIN;
    return this.usersService.update(id, { role: newRole });
  }

  @Patch('admin/:id/toggle-suspension')
  @UseGuards(AuthGuard('jwt'))
  async toggleSuspension(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بتعليق حسابات المستخدمين');
    }
    const user = await this.usersService.findOneById(id);
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }
    return this.usersService.update(id, { isSuspended: !user.isSuspended });
  }

  @Delete('admin/:id')
  @UseGuards(AuthGuard('jwt'))
  async deleteUser(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بحذف الحسابات');
    }
    const user = await this.usersService.findOneById(id);
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }
    await this.usersService.deleteUserPermanently(id);
    return { success: true, message: 'تم حذف حساب المستخدم وجميع بياناته بنجاح' };
  }
}
