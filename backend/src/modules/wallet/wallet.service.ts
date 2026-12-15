import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Transaction, TransactionStatus, TransactionType } from './transaction.entity';
import { User } from '../users/user.entity';
import { SystemSetting } from './system-setting.entity';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class WalletService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(SystemSetting)
    private readonly systemSettingRepository: Repository<SystemSetting>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createDepositRequest(
    userId: string,
    amount: number,
    transactionId: string,
    receiptImage: string,
    paymentMethod: string,
  ): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('يجب أن يكون مبلغ الشحن أكبر من الصفر');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }

    const transaction = this.transactionRepository.create({
      user,
      amount,
      type: TransactionType.DEPOSIT,
      status: TransactionStatus.PENDING,
      paymentMethod,
      transactionId,
      receiptImage,
    });

    const savedTx = await this.transactionRepository.save(transaction);

    // Notify admins of new pending deposit request
    this.notificationsService.createNotification(
      null,
      'طلب شحن معلق 💵',
      `قام المستخدم ${user.name} بتقديم طلب شحن بقيمة $${amount.toLocaleString()} عبر ${paymentMethod}.`,
      'NEW_DEPOSIT',
      true,
    ).catch(e => console.error('Notify admins of deposit fail:', e));

    return savedTx;
  }

  async getMyTransactions(userId: string): Promise<Transaction[]> {
    return this.transactionRepository.find({
      where: { user: { id: userId } },
      order: { createdAt: 'DESC' },
    });
  }

  async getAdminDeposits(searchQuery?: string): Promise<Transaction[]> {
    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.user', 'user')
      .where('transaction.type = :type', { type: TransactionType.DEPOSIT })
      .orderBy('transaction.createdAt', 'DESC');

    if (searchQuery && searchQuery.trim() !== '') {
      const search = `%${searchQuery.trim()}%`;
      queryBuilder.andWhere(
        '(user.name ILIKE :search OR user.phone ILIKE :search OR transaction.transactionId ILIKE :search)',
        { search },
      );
    }

    return queryBuilder.getMany();
  }

  async approveDeposit(txId: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: txId },
      relations: ['user'],
    });

    if (!transaction) {
      throw new NotFoundException('المعاملة غير موجودة');
    }

    if (transaction.status !== TransactionStatus.PENDING) {
      throw new BadRequestException('تمت معالجة هذه المعاملة مسبقاً');
    }

    transaction.status = TransactionStatus.APPROVED;
    const savedTx = await this.transactionRepository.save(transaction);

    // Update user balance safely by fetching fresh user by ID
    const user = await this.userRepository.findOne({ where: { id: transaction.user.id } });
    if (!user) {
      throw new NotFoundException('المستخدِم المرتبط بهذه المعاملة غير موجود');
    }
    user.balance = Number(user.balance) + Number(transaction.amount);
    await this.userRepository.save(user);

    // Notify user of approved deposit request
    this.notificationsService.createNotification(
      user.id,
      'تم اعتماد شحن الرصيد 🎉',
      `تمت الموافقة على طلب الشحن بقيمة $${transaction.amount.toLocaleString()} وإضافته لمحفظتك بنجاح!`,
      'DEPOSIT',
      false,
    ).catch(e => console.error('Notify user of deposit approval fail:', e));

    return savedTx;
  }

  async rejectDeposit(txId: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: txId },
      relations: ['user'],
    });

    if (!transaction) {
      throw new NotFoundException('المعاملة غير موجودة');
    }

    if (transaction.status !== TransactionStatus.PENDING) {
      throw new BadRequestException('تمت معالجة هذه المعاملة مسبقاً');
    }

    transaction.status = TransactionStatus.REJECTED;
    const savedTx = await this.transactionRepository.save(transaction);

    if (transaction.user) {
      // Notify user of rejected deposit request
      this.notificationsService.createNotification(
        transaction.user.id,
        'رفض طلب شحن الرصيد ❌',
        `تم رفض طلب الشحن بقيمة $${transaction.amount.toLocaleString()}، يرجى إعادة إرسال إيصال التحويل بشكل واضح.`,
        'DEPOSIT',
        false,
      ).catch(e => console.error('Notify user of deposit reject fail:', e));
    }

    return savedTx;
  }

  async manualTopUp(phone: string, amount: number): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('يجب أن يكون مبلغ الشحن أكبر من الصفر');
    }

    const user = await this.userRepository.findOne({ where: { phone } });
    if (!user) {
      throw new NotFoundException('المستخدِم صاحب رقم الهاتف هذا غير موجود');
    }

    // Create completed deposit transaction
    const transaction = this.transactionRepository.create({
      user,
      amount,
      type: TransactionType.DEPOSIT,
      status: TransactionStatus.APPROVED,
      paymentMethod: 'شحن يدوي (إدارة)',
      transactionId: 'MANUAL-' + Date.now(),
    });

    const savedTx = await this.transactionRepository.save(transaction);

    // Update user balance safely
    user.balance = Number(user.balance) + Number(amount);
    await this.userRepository.save(user);

    // Notify user of manual top-up by admin
    this.notificationsService.createNotification(
      user.id,
      'إيداع رصيد من الإدارة 💰',
      `تم شحن حسابك يدوياً من قبل الإدارة بمبلغ $${amount.toLocaleString()} بنجاح!`,
      'DEPOSIT',
      false,
    ).catch(e => console.error('Notify user of manual topup fail:', e));

    return savedTx;
  }

  async setManualInsurance(phone: string, amount: number | null): Promise<User> {
    const user = await this.userRepository.findOne({ where: { phone } });
    if (!user) {
      throw new NotFoundException('المستخدِم صاحب رقم الهاتف هذا غير موجود');
    }

    user.bidInsurance = amount;
    const savedUser = await this.userRepository.save(user);

    // Notify user of manual insurance changes
    const msg = amount !== null 
      ? `تم تعديل تأمين المزايدة الخاص بك يدوياً ليصبح بقيمة $${amount.toLocaleString()}.`
      : 'تمت إزالة تأمين المزايدة المخصص، وسيعتمد التأمين الآن على الرصيد المتاح.';
    
    this.notificationsService.createNotification(
      user.id,
      'تحديث تأمين المزايدة 🔐',
      msg,
      'GENERAL',
      false,
    ).catch(e => console.error('Notify user of insurance change fail:', e));

    return savedUser;
  }

  async isFreeMode(): Promise<boolean> {
    const setting = await this.systemSettingRepository.findOne({ where: { key: 'isFreeMode' } });
    return setting ? setting.value === 'true' : false;
  }

  async setFreeMode(isFree: boolean): Promise<boolean> {
    let setting = await this.systemSettingRepository.findOne({ where: { key: 'isFreeMode' } });
    if (!setting) {
      setting = this.systemSettingRepository.create({ key: 'isFreeMode', value: String(isFree) });
    } else {
      setting.value = String(isFree);
    }
    await this.systemSettingRepository.save(setting);
    return isFree;
  }

  async getMinInsurance(): Promise<number> {
    const setting = await this.systemSettingRepository.findOne({ where: { key: 'minInsurance' } });
    return setting ? parseFloat(setting.value) : 50;
  }

  async setMinInsurance(amount: number): Promise<number> {
    if (amount < 0) {
      throw new BadRequestException('يجب أن يكون مبلغ التأمين أكبر من أو يساوي الصفر');
    }
    let setting = await this.systemSettingRepository.findOne({ where: { key: 'minInsurance' } });
    if (!setting) {
      setting = this.systemSettingRepository.create({ key: 'minInsurance', value: String(amount) });
    } else {
      setting.value = String(amount);
    }
    await this.systemSettingRepository.save(setting);
    return amount;
  }

  async createWithdrawalRequest(
    userId: string,
    amount: number,
    paymentMethod: string,
    recipientAccount: string,
    receiptImage?: string,
  ): Promise<Transaction> {
    if (amount <= 0) {
      throw new BadRequestException('يجب أن يكون مبلغ السحب أكبر من الصفر');
    }

    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }

    if (user.balance < amount) {
      throw new BadRequestException('الرصيد المتاح في محفظتك غير كافٍ لإتمام عملية السحب');
    }

    const transaction = this.transactionRepository.create({
      user,
      amount,
      type: TransactionType.WITHDRAW,
      status: TransactionStatus.PENDING,
      paymentMethod,
      transactionId: recipientAccount,
      receiptImage: receiptImage || undefined,
    });

    const savedTx = await this.transactionRepository.save(transaction);

    // Notify admins of new pending withdrawal request
    this.notificationsService.createNotification(
      null,
      'طلب سحب معلق 🏦',
      `طلب المستخدم ${user.name} سحب مبلغ بقيمة $${amount.toLocaleString()} عبر ${paymentMethod}.`,
      'NEW_WITHDRAWAL',
      true,
    ).catch(e => console.error('Notify admins of withdraw fail:', e));

    return savedTx as unknown as Transaction;
  }

  async getAdminWithdrawals(searchQuery?: string): Promise<Transaction[]> {
    const queryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .leftJoinAndSelect('transaction.user', 'user')
      .where('transaction.type = :type', { type: TransactionType.WITHDRAW })
      .orderBy('transaction.createdAt', 'DESC');

    if (searchQuery && searchQuery.trim() !== '') {
      const search = `%${searchQuery.trim()}%`;
      queryBuilder.andWhere(
        '(user.name ILIKE :search OR user.phone ILIKE :search OR transaction.transactionId ILIKE :search)',
        { search },
      );
    }

    return queryBuilder.getMany();
  }

  async approveWithdrawal(txId: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: txId },
      relations: ['user'],
    });

    if (!transaction) {
      throw new NotFoundException('المعاملة غير موجودة');
    }

    if (transaction.type !== TransactionType.WITHDRAW) {
      throw new BadRequestException('هذه المعاملة ليست طلب سحب');
    }

    if (transaction.status !== TransactionStatus.PENDING) {
      throw new BadRequestException('تمت معالجة هذه المعاملة مسبقاً');
    }

    const user = await this.userRepository.findOne({ where: { id: transaction.user.id } });
    if (!user) {
      throw new NotFoundException('المستخدِم المرتبط بهذه المعاملة غير موجود');
    }

    if (user.balance < transaction.amount) {
      throw new BadRequestException('رصيد المستخدم غير كافٍ لإتمام عملية السحب');
    }

    transaction.status = TransactionStatus.APPROVED;
    const savedTx = await this.transactionRepository.save(transaction);

    // Deduct from balance
    user.balance = Number(user.balance) - Number(transaction.amount);

    // If balance is now below the custom bid insurance, clear the override
    if (user.bidInsurance !== null && user.balance < user.bidInsurance) {
      user.bidInsurance = null;
    }

    await this.userRepository.save(user);

    // Notify user of approved withdrawal request
    this.notificationsService.createNotification(
      user.id,
      'اعتماد طلب السحب بنجاح ✅',
      `تم قبول طلب السحب الخاص بك بقيمة $${transaction.amount.toLocaleString()} وتحويله لحسابك بنجاح!`,
      'WITHDRAWAL',
      false,
    ).catch(e => console.error('Notify user of withdrawal approval fail:', e));

    return savedTx;
  }

  async rejectWithdrawal(txId: string): Promise<Transaction> {
    const transaction = await this.transactionRepository.findOne({
      where: { id: txId },
      relations: ['user'],
    });

    if (!transaction) {
      throw new NotFoundException('المعاملة غير موجودة');
    }

    if (transaction.type !== TransactionType.WITHDRAW) {
      throw new BadRequestException('هذه المعاملة ليست طلب سحب');
    }

    if (transaction.status !== TransactionStatus.PENDING) {
      throw new BadRequestException('تمت معالجة هذه المعاملة مسبقاً');
    }

    transaction.status = TransactionStatus.REJECTED;
    const savedTx = await this.transactionRepository.save(transaction);

    if (transaction.user) {
      // Notify user of rejected withdrawal request
      this.notificationsService.createNotification(
        transaction.user.id,
        'رفض طلب السحب الخاص بك ❌',
        `تم رفض طلب السحب بقيمة $${transaction.amount.toLocaleString()}، يرجى مراجعة بيانات الحساب المرسلة للتحقق.`,
        'WITHDRAWAL',
        false,
      ).catch(e => console.error('Notify user of withdrawal reject fail:', e));
    }

    return savedTx;
  }
}


