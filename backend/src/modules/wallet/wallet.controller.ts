import { Controller, Get, Post, Body, Param, UseGuards, Request, Query, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { WalletService } from './wallet.service';
import { UsersService } from '../users/users.service';

@Controller('wallet')
export class WalletController {
  constructor(
    private readonly walletService: WalletService,
    private readonly usersService: UsersService,
  ) {}

  @Post('deposit')
  @UseGuards(AuthGuard('jwt'))
  async createDeposit(
    @Body() body: { amount: number; transactionId: string; receiptImage: string; paymentMethod: string },
    @Request() req,
  ) {
    return this.walletService.createDepositRequest(
      req.user.id,
      body.amount,
      body.transactionId,
      body.receiptImage,
      body.paymentMethod,
    );
  }

  @Get('balance')
  @UseGuards(AuthGuard('jwt'))
  async getBalance(@Request() req) {
    const user = await this.usersService.findOneById(req.user.id);
    if (!user) {
      throw new UnauthorizedException('المستخدم غير موجود');
    }
    const isFreeMode = await this.walletService.isFreeMode();
    const minInsurance = await this.walletService.getMinInsurance();
    return { 
      balance: user.balance,
      bidInsurance: user.bidInsurance,
      isFreeMode,
      minInsurance,
    };
  }

  @Get('history')
  @UseGuards(AuthGuard('jwt'))
  async getHistory(@Request() req) {
    return this.walletService.getMyTransactions(req.user.id);
  }

  @Post('withdraw')
  @UseGuards(AuthGuard('jwt'))
  async createWithdrawal(
    @Body() body: { amount: number; paymentMethod: string; recipientAccount: string; receiptImage?: string },
    @Request() req,
  ) {
    return this.walletService.createWithdrawalRequest(
      req.user.id,
      body.amount,
      body.paymentMethod,
      body.recipientAccount,
      body.receiptImage,
    );
  }

  // ================= ADMIN ENDPOINTS =================

  @Get('admin/deposits')
  @UseGuards(AuthGuard('jwt'))
  async getAdminDeposits(@Query('search') search: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بالوصول لهذه القائمة');
    }
    return this.walletService.getAdminDeposits(search);
  }

  @Post('admin/deposits/:id/approve')
  @UseGuards(AuthGuard('jwt'))
  async approveDeposit(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بإجراء هذا العمل');
    }
    return this.walletService.approveDeposit(id);
  }

  @Post('admin/deposits/:id/reject')
  @UseGuards(AuthGuard('jwt'))
  async rejectDeposit(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بإجراء هذا العمل');
    }
    return this.walletService.rejectDeposit(id);
  }

  @Post('admin/manual-topup')
  @UseGuards(AuthGuard('jwt'))
  async manualTopUp(@Body() body: { phone: string; amount: number }, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بشحن الحسابات يدوياً');
    }
    return this.walletService.manualTopUp(body.phone, body.amount);
  }

  @Post('admin/set-insurance')
  @UseGuards(AuthGuard('jwt'))
  async setManualInsurance(@Body() body: { phone: string; amount: number | null }, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بتعديل التأمين يدوياً');
    }
    return this.walletService.setManualInsurance(body.phone, body.amount);
  }

  @Post('admin/free-mode')
  @UseGuards(AuthGuard('jwt'))
  async setFreeMode(@Body() body: { isFree: boolean }, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بتعديل وضع المنصة المجاني');
    }
    const isFreeMode = await this.walletService.setFreeMode(body.isFree);
    return { isFreeMode };
  }

  @Post('admin/min-insurance')
  @UseGuards(AuthGuard('jwt'))
  async setMinInsurance(@Body() body: { amount: number }, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بتعديل الحد الأدنى للتأمين');
    }
    const minInsurance = await this.walletService.setMinInsurance(body.amount);
    return { minInsurance };
  }

  // ================= ADMIN WITHDRAWAL ENDPOINTS =================

  @Get('admin/withdrawals')
  @UseGuards(AuthGuard('jwt'))
  async getAdminWithdrawals(@Query('search') search: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بالوصول لهذه القائمة');
    }
    return this.walletService.getAdminWithdrawals(search);
  }

  @Post('admin/withdrawals/:id/approve')
  @UseGuards(AuthGuard('jwt'))
  async approveWithdrawal(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بإجراء هذا العمل');
    }
    return this.walletService.approveWithdrawal(id);
  }

  @Post('admin/withdrawals/:id/reject')
  @UseGuards(AuthGuard('jwt'))
  async rejectWithdrawal(@Param('id') id: string, @Request() req) {
    if (req.user.role !== 'ADMIN') {
      throw new ForbiddenException('غير مسموح لغير المسؤولين بإجراء هذا العمل');
    }
    return this.walletService.rejectWithdrawal(id);
  }
}
