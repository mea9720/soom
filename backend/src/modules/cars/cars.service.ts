import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Car, CarStatus } from './car.entity';
import { CreateCarDto } from './dto/create-car.dto';
import { User, UserRole } from '../users/user.entity';
import { AuctionsService } from '../auctions/auctions.service';
import { Bid } from '../bids/bid.entity';
import { AuctionQuestion } from './auction-question.entity';
import { AuctionGateway } from '../gateway/auction/auction.gateway';
import { NotificationsService } from '../notifications/notifications.service';
import { SystemSetting } from '../wallet/system-setting.entity';
import { Transaction, TransactionType, TransactionStatus } from '../wallet/transaction.entity';
import { Showroom } from '../showrooms/showroom.entity';

@Injectable()
export class CarsService {
  constructor(
    @InjectRepository(Car)
    private carsRepository: Repository<Car>,
    @InjectRepository(AuctionQuestion)
    private questionsRepository: Repository<AuctionQuestion>,
    private auctionsService: AuctionsService,
    private notificationsService: NotificationsService,
    private auctionGateway: AuctionGateway,
  ) {}
  async create(dto: CreateCarDto, owner: User): Promise<Car> {
    const isAuctionVal = dto.isAuction === 'false' || dto.isAuction === false ? false : true;

    // Fetch showroom if owner is a dealer
    const showroomRepo = this.carsRepository.manager.getRepository(Showroom);
    const showroom = await showroomRepo.findOne({ where: { owner: { id: owner.id } } });

    if (isAuctionVal) {
      const settingRepo = this.carsRepository.manager.getRepository(SystemSetting);
      const freeModeSetting = await settingRepo.findOne({ where: { key: 'isFreeMode' } });
      const isFreeMode = freeModeSetting ? freeModeSetting.value === 'true' : false;

      if (!isFreeMode) {
        const minInsuranceSetting = await settingRepo.findOne({ where: { key: 'minInsurance' } });
        const minInsurance = minInsuranceSetting ? parseFloat(minInsuranceSetting.value) : 50;

        // Fetch fresh user from DB to avoid stale JWT token state
        const freshUser = await this.carsRepository.manager.getRepository(User).findOne({ where: { id: owner.id } });
        if (!freshUser) throw new BadRequestException('المستخدم غير موجود');

        const activeInsurance = freshUser.bidInsurance !== null && freshUser.bidInsurance !== undefined
          ? freshUser.bidInsurance
          : (freshUser.balance >= minInsurance ? minInsurance : 0);

        if (activeInsurance < minInsurance) {
          throw new BadRequestException(`عذراً، يجب أن يتوفر تأمين لا يقل عن $${minInsurance} في محفظتك لتتمكن من طرح سيارة في المزاد.`);
        }
      }
    }
    const result = await this.carsRepository
      .createQueryBuilder()
      .insert()
      .into(Car)
      .values({
        make: dto.make,
        model: dto.model,
        year: dto.year,
        mileage: dto.mileage,
        vin: dto.vin,
        transmission: dto.transmission,
        notes: dto.notes,
        startingPrice: dto.startingPrice,
        images: dto.images || [],
        status: isAuctionVal ? CarStatus.PENDING : CarStatus.APPROVED,
        owner: { id: owner.id } as any,
        isAuction: isAuctionVal,
        seatsType: dto.seatsType,
        sunroof: dto.sunroof,
        tiresCondition: dto.tiresCondition,
        mirrors: dto.mirrors,
        color: dto.color,
        trunkType: dto.trunkType,
        engineSize: dto.engineSize,
        driveModes: dto.driveModes,
        usageType: dto.usageType,
        location: dto.location,
        showroom: showroom ? { id: showroom.id } : undefined,
      })
      .execute();

    const insertedId = result.identifiers[0].id;
    const car = await this.carsRepository.findOne({ 
      where: { id: insertedId }, 
      relations: ['owner'] 
    });
    if (car) {
      if (isAuctionVal) {
        await this.notificationsService.createNotification(
          null,
          'طلب إضافة سيارة جديد 🚗',
          `تمت إضافة سيارة جديدة ${car.make} ${car.model} ${car.year} بانتظار المراجعة.`,
          'NEW_CAR',
          true,
        );
      } else {
        await this.notificationsService.createNotification(
          null,
          'إضافة سيارة للبيع المباشر 🏷️',
          `تمت إضافة سيارة جديدة ${car.make} ${car.model} ${car.year} للبيع المباشر.`,
          'NEW_CAR',
          true,
        );
      }
    }
    return car as Car;
  }

  async findAll(): Promise<Car[]> {
    return this.carsRepository.find({ 
      where: { status: CarStatus.APPROVED, isHidden: false },
      order: { createdAt: 'DESC' },
      relations: ['owner'] 
    });
  }

  async findOne(id: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ 
      where: { id },
      relations: ['owner'] 
    });
    if (!car) throw new NotFoundException('Car not found');
    return car;
  }

  async findPending(): Promise<Car[]> {
    return this.carsRepository.find({
      where: { status: CarStatus.PENDING },
      order: { createdAt: 'DESC' },
      relations: ['owner']
    });
  }

  async findByOwner(ownerId: string): Promise<any[]> {
    const cars = await this.carsRepository.find({
      where: { owner: { id: ownerId } },
      order: { createdAt: 'DESC' },
      relations: ['owner']
    });

    const result: any[] = [];
    for (const car of cars) {
      const bids = await this.carsRepository.manager.getRepository(Bid).find({
        where: { car: { id: car.id } },
        relations: ['bidder']
      });
      const currentBid = bids.reduce((max, b: any) => b.amount > max ? b.amount : max, car.startingPrice);
      result.push({
        ...car,
        currentBid,
        bidCount: bids.length,
      });
    }
    return result;
  }

  async findPublicByShowroom(showroomId: string): Promise<Car[]> {
    return this.carsRepository.find({
      where: { 
        showroom: { id: showroomId },
        status: In([CarStatus.APPROVED, CarStatus.CLOSED])
      },
      order: { createdAt: 'DESC' },
    });
  }
  async requestAuction(id: string, owner: User): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('Car not found');
    if (car.owner.id !== owner.id) throw new BadRequestException('لا يمكنك تعديل هذه السيارة');
    if (car.isAuction) throw new BadRequestException('السيارة معروضة كمزاد بالفعل');

    const settingRepo = this.carsRepository.manager.getRepository(SystemSetting);
    const freeModeSetting = await settingRepo.findOne({ where: { key: 'isFreeMode' } });
    const isFreeMode = freeModeSetting ? freeModeSetting.value === 'true' : false;

    if (!isFreeMode) {
      const minInsuranceSetting = await settingRepo.findOne({ where: { key: 'minInsurance' } });
      const minInsurance = minInsuranceSetting ? parseFloat(minInsuranceSetting.value) : 50;

      // Fetch fresh user from DB to avoid stale JWT token state
      const freshUser = await this.carsRepository.manager.getRepository(User).findOne({ where: { id: owner.id } });
      if (!freshUser) throw new BadRequestException('المستخدم غير موجود');

      const activeInsurance = freshUser.bidInsurance !== null && freshUser.bidInsurance !== undefined
        ? freshUser.bidInsurance
        : (freshUser.balance >= minInsurance ? minInsurance : 0);

      if (activeInsurance < minInsurance) {
        throw new BadRequestException(`عذراً، يجب أن يتوفر تأمين لا يقل عن $${minInsurance} في محفظتك لتتمكن من طرح سيارة في المزاد.`);
      }
    }
    car.isAuction = true;
    car.status = CarStatus.PENDING;
    const savedCar = await this.carsRepository.save(car);

    await this.notificationsService.createNotification(
      null,
      'طلب تحويل سيارة لمزاد 🚗',
      `طلب المستخدم تحويل سيارته ${car.make} ${car.model} ${car.year} إلى مزاد. بانتظار المراجعة.`,
      'NEW_CAR',
      true,
    );

    return savedCar;
  }

  async approve(id: string, startTime?: Date, endTime?: Date): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('Car not found');
    car.status = CarStatus.APPROVED;
    
    if (car.isAuction) {
      car.auctionStartTime = startTime || new Date();
      car.auctionEndTime = endTime || new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now
    } else {
      car.auctionStartTime = null;
      car.auctionEndTime = null;
    }

    const savedCar = await this.carsRepository.save(car);

    // Schedule auction end background job using BullMQ only if it is an auction!
    if (savedCar.isAuction && savedCar.auctionEndTime) {
      const delay = savedCar.auctionEndTime.getTime() - Date.now();
      if (delay > 0) {
        await this.auctionsService.scheduleAuctionEnd(savedCar.id, delay);
      }
    }

    if (savedCar.owner) {
      const title = savedCar.isAuction ? 'تمت الموافقة على سيارتك للمزاد 🟢' : 'تمت الموافقة على سيارتك للبيع المباشر 🟢';
      const body = savedCar.isAuction 
        ? `تمت الموافقة على سيارتك ${savedCar.make} ${savedCar.model} وجدولتها وبدء المزاد بنجاح!`
        : `تمت الموافقة على عرض سيارتك ${savedCar.make} ${savedCar.model} للبيع المباشر بنجاح!`;
      await this.notificationsService.createNotification(
        savedCar.owner.id,
        title,
        body,
        'CAR_APPROVAL',
        false,
      );
    }

    return savedCar;
  }

  async reject(id: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('Car not found');
    car.status = CarStatus.REJECTED;
    const savedCar = await this.carsRepository.save(car);

    if (savedCar.owner) {
      await this.notificationsService.createNotification(
        savedCar.owner.id,
        'رفض طلب إضافة السيارة 🔴',
        `عذراً، تم رفض طلب إضافة سيارتك ${savedCar.make} ${savedCar.model} للمزاد.`,
        'CAR_APPROVAL',
        false,
      );
    }

    return savedCar;
  }

  async findActive(): Promise<any[]> {
    const cars = await this.carsRepository.find({
      where: [
        { status: CarStatus.APPROVED },
        { status: CarStatus.PAUSED }
      ],
      relations: ['owner']
    });

    const result: any[] = [];
    for (const car of cars) {
      const bids = await this.carsRepository.manager.getRepository(Bid).find({
        where: { car: { id: car.id } },
        relations: ['bidder']
      });
      const currentBid = bids.reduce((max, b: any) => b.amount > max ? b.amount : max, car.startingPrice);
      
      // Calculate active participants
      const participants = new Set(bids.map((b: any) => b.bidder?.id || b.bidderId)).size;

      result.push({
        ...car,
        currentBid,
        bidCount: bids.length,
        participants: participants || bids.length
      });
    }
    return result;
  }

  async pause(id: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id } });
    if (!car) throw new NotFoundException('Car not found');
    car.status = CarStatus.PAUSED;
    return this.carsRepository.save(car);
  }

  async resume(id: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id } });
    if (!car) throw new NotFoundException('Car not found');
    car.status = CarStatus.APPROVED;
    return this.carsRepository.save(car);
  }

  async cancel(id: string): Promise<any> {
    const car = await this.carsRepository.findOne({ where: { id } });
    if (!car) throw new NotFoundException('Car not found');

    const bidsRepo = this.carsRepository.manager.getRepository(Bid);
    const highestBid = await bidsRepo.findOne({
      where: { car: { id } },
      order: { amount: 'DESC' },
      relations: ['bidder'],
    });

    car.status = CarStatus.CLOSED;
    car.auctionEndTime = new Date();
    const savedCar = await this.carsRepository.save(car);

    return {
      car: savedCar,
      winner: highestBid ? {
        name: highestBid.bidder.name,
        amount: highestBid.amount,
      } : null
    };
  }

  async findAllAdmin(): Promise<Car[]> {
    return this.carsRepository.find({
      order: { createdAt: 'DESC' },
      relations: ['owner']
    });
  }

  async hide(id: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id } });
    if (!car) throw new NotFoundException('Car not found');
    car.isHidden = true;
    return this.carsRepository.save(car);
  }

  async show(id: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id } });
    if (!car) throw new NotFoundException('Car not found');
    car.isHidden = false;
    return this.carsRepository.save(car);
  }

  async deletePermanent(id: string): Promise<any> {
    const car = await this.carsRepository.findOne({ where: { id } });
    if (!car) throw new NotFoundException('Car not found');
    
    // Delete bids related to the car first to prevent foreign key constraint violations
    await this.carsRepository.manager.getRepository(Bid).delete({ car: { id } });

    await this.carsRepository.remove(car);
    return { success: true, message: 'تم حذف السيارة والمزايدات المتعلقة بها نهائياً' };
  }

  async getStats(): Promise<any> {
    const bidsRepo = this.carsRepository.manager.getRepository(Bid);
    const usersRepo = this.carsRepository.manager.getRepository(User);

    const bidsSumResult = await bidsRepo.createQueryBuilder('bid')
      .select('SUM(bid.amount)', 'sum')
      .getRawOne();
    const bidVolume = parseFloat(bidsSumResult?.sum) || 0;

    const activeAuctions = await this.carsRepository.count({
      where: [
        { status: CarStatus.APPROVED },
        { status: CarStatus.PAUSED }
      ]
    });

    const usersCount = await usersRepo.count();

    const pendingCount = await this.carsRepository.count({
      where: { status: CarStatus.PENDING }
    });

    return {
      bidVolume,
      activeAuctions,
      usersCount,
      pendingCount,
    };
  }

  async getCarQuestions(carId: string): Promise<AuctionQuestion[]> {
    return this.questionsRepository.find({
      where: { car: { id: carId } },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });
  }

  async addQuestion(carId: string, user: User, content: string): Promise<AuctionQuestion> {
    const car = await this.carsRepository.findOne({ where: { id: carId } });
    if (!car) throw new NotFoundException('السيارة غير موجودة');

    const question = this.questionsRepository.create({
      content,
      car,
      user,
    });

    const saved = await this.questionsRepository.save(question);

    // Broadcast in real-time to everyone in the room
    this.auctionGateway.server.to(`auction_${carId}`).emit('questionAdded', saved);

    return saved;
  }

  async replyQuestion(carId: string, questionId: string, ownerId: string, reply: string): Promise<AuctionQuestion> {
    const car = await this.carsRepository.findOne({ where: { id: carId }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');

    if (car.owner.id !== ownerId) {
      throw new BadRequestException('غير مصرح لك بالرد، أنت لست المالك لهذه السيارة');
    }

    const question = await this.questionsRepository.findOne({ where: { id: questionId } });
    if (!question) throw new NotFoundException('السؤال غير موجود');

    question.reply = reply;
    question.repliedAt = new Date();

    const saved = await this.questionsRepository.save(question);

    // Broadcast in real-time to everyone in the room
    this.auctionGateway.server.to(`auction_${carId}`).emit('questionReplied', saved);

    return saved;
  }

  async confirmAuctionSale(id: string, ownerId: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');
    if (car.owner.id !== ownerId) {
      throw new BadRequestException('غير مصرح لك بتعديل حالة هذه السيارة');
    }
    if (!car.isAuction) {
      throw new BadRequestException('هذه العملية مخصصة لسيارات المزادات فقط');
    }
    if (car.status !== CarStatus.CLOSED || car.isSoldApproved === true) {
      throw new BadRequestException('المزاد لم ينتهِ بعد، أو تم بالفعل تأكيد وإتمام البيع');
    }
    if (car.isSellerConfirmed) {
      throw new BadRequestException('لقد قمت بالفعل بتأكيد إتمام المعاملة كبائع');
    }

    // Verify seller's wallet balance >= 50
    const seller = await this.carsRepository.manager.getRepository(User).findOne({ where: { id: ownerId } });
    if (!seller) throw new NotFoundException('البائع غير موجود');
    if (Number(seller.balance) < 50) {
      throw new BadRequestException('عذراً، يجب توفر رصيد لا يقل عن 50$ في محفظتك لدفع عمولة إتمام الصفقة.');
    }

    // Set seller confirmed to true
    car.isSellerConfirmed = true;
    const savedCar = await this.carsRepository.save(car);

    // Find the highest bid (buyer)
    const highestBid = await this.carsRepository.manager.getRepository(Bid).findOne({
      where: { car: { id } },
      order: { amount: 'DESC' },
      relations: ['bidder'],
    });

    if (!highestBid) {
      throw new BadRequestException('لا توجد مزايدات على هذه السيارة لتأكيد بيعها');
    }

    // If buyer has also confirmed, finalize transaction!
    if (savedCar.isBuyerConfirmed) {
      await this.executeCommissionAndFinalize(savedCar.id);
      return (await this.carsRepository.findOne({ where: { id }, relations: ['owner'] }))!;
    } else {
      // Notify the winning bidder to confirm from their end
      await this.notificationsService.createNotification(
        highestBid.bidder.id,
        'بانتظار تأكيدك لإتمام الصفقة ⏳',
        `وافق البائع على إتمام بيع السيارة ${car.make} ${car.model}. يرجى الدخول لصفحة مزاداتي وتأكيد الشراء لدفع الرسوم وإتمام الصفقة.`,
        'CAR_APPROVAL',
        false,
        { carId: car.id },
      );
    }

    return savedCar;
  }

  async confirmBuyerAuctionSale(id: string, buyerId: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');
    if (!car.isAuction) {
      throw new BadRequestException('هذه العملية مخصصة لسيارات المزادات فقط');
    }
    if (car.status !== CarStatus.CLOSED || car.isSoldApproved === true) {
      throw new BadRequestException('المزاد لم ينتهِ بعد، أو تم بالفعل تأكيد وإتمام البيع');
    }
    if (car.isBuyerConfirmed) {
      throw new BadRequestException('لقد قمت بالفعل بتأكيد إتمام المعاملة كمشتري');
    }

    // Find the highest bid (buyer)
    const highestBid = await this.carsRepository.manager.getRepository(Bid).findOne({
      where: { car: { id } },
      order: { amount: 'DESC' },
      relations: ['bidder'],
    });

    if (!highestBid || highestBid.bidder.id !== buyerId) {
      throw new BadRequestException('غير مصرح لك، أنت لست المشتري الفائز بهذا المزاد');
    }

    // Verify buyer's wallet balance >= 50
    const buyer = await this.carsRepository.manager.getRepository(User).findOne({ where: { id: buyerId } });
    if (!buyer) throw new NotFoundException('المشتري غير موجود');
    if (Number(buyer.balance) < 50) {
      throw new BadRequestException('عذراً، يجب توفر رصيد لا يقل عن 50$ في محفظتك لدفع عمولة إتمام الصفقة.');
    }

    // Set buyer confirmed to true
    car.isBuyerConfirmed = true;
    const savedCar = await this.carsRepository.save(car);

    // If seller has also confirmed, finalize transaction!
    if (savedCar.isSellerConfirmed) {
      await this.executeCommissionAndFinalize(savedCar.id);
      return (await this.carsRepository.findOne({ where: { id }, relations: ['owner'] }))!;
    } else {
      // Notify the seller to confirm from their end
      await this.notificationsService.createNotification(
        car.owner.id,
        'المشتري أكد إتمام الصفقة ⏳',
        `أكد المشتري الفائز استلامه ورغبته في إتمام معاملة السيارة ${car.make} ${car.model}. يرجى تأكيد الصفقة من طرفك لتفعيل النقل والعمولة.`,
        'CAR_APPROVAL',
        false,
        { carId: car.id },
      );
    }

    return savedCar;
  }

  async endAuctionEarly(id: string, ownerId: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');
    if (car.owner.id !== ownerId) {
      throw new BadRequestException('غير مصرح لك بإنهاء هذا المزاد');
    }
    if (!car.isAuction) {
      throw new BadRequestException('هذه السيارة ليست جزءاً من مزاد نشط');
    }
    if (car.status !== CarStatus.APPROVED) {
      throw new BadRequestException('لا يمكن إنهاء هذا المزاد، المزاد مغلق أو لم يتم تفعيله بعد');
    }

    // Verify there is at least one bid
    const highestBid = await this.carsRepository.manager.getRepository(Bid).findOne({
      where: { car: { id } },
      order: { amount: 'DESC' },
      relations: ['bidder'],
    });

    if (!highestBid) {
      throw new BadRequestException('لا توجد مزايدات على هذه السيارة لإنهائها والبيع لأعلى سومة');
    }

    // Verify seller's wallet balance >= 50
    const seller = await this.carsRepository.manager.getRepository(User).findOne({ where: { id: ownerId } });
    if (!seller) throw new NotFoundException('البائع غير موجود');
    if (Number(seller.balance) < 50) {
      throw new BadRequestException('عذراً، يجب توفر رصيد لا يقل عن 50$ في محفظتك لدفع عمولة إتمام الصفقة.');
    }

    // End auction early & set seller confirmed to true
    car.status = CarStatus.CLOSED;
    car.auctionEndTime = new Date();
    car.isSellerConfirmed = true;

    const savedCar = await this.carsRepository.save(car);

    // Send notification to the winning bidder
    await this.notificationsService.createNotification(
      highestBid.bidder.id,
      'تم قبول عرضك وإنهاء المزاد مبكراً! 🏆',
      `وافق البائع على عرض السعر الخاص بك بقيمة $${highestBid.amount.toLocaleString()} وقام بإنهاء المزاد مبكراً للسيارة ${car.make} ${car.model}. يرجى الدخول لصفحة مزاداتي وتأكيد الشراء لدفع الرسوم وإتمام الصفقة.`,
      'CAR_APPROVAL',
      false,
      { carId: car.id },
    );

    return savedCar;
  }

  async executeCommissionAndFinalize(id: string): Promise<void> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) return;

    // Find highest bid
    const highestBid = await this.carsRepository.manager.getRepository(Bid).findOne({
      where: { car: { id } },
      order: { amount: 'DESC' },
      relations: ['bidder'],
    });
    if (!highestBid) return;

    const userRepo = this.carsRepository.manager.getRepository(User);
    const txRepo = this.carsRepository.manager.getRepository(Transaction);

    const seller = await userRepo.findOne({ where: { id: car.owner.id } });
    const buyer = await userRepo.findOne({ where: { id: highestBid.bidder.id } });
    const admin = await userRepo.findOne({ where: { role: UserRole.ADMIN } });

    if (!seller || !buyer) return;

    // Deduct balances safely
    seller.balance = Math.max(0, Number(seller.balance) - 50);
    buyer.balance = Math.max(0, Number(buyer.balance) - 50);

    // If balance is now below custom bid insurance, clear it
    if (seller.bidInsurance !== null && seller.balance < seller.bidInsurance) {
      seller.bidInsurance = null;
    }
    if (buyer.bidInsurance !== null && buyer.balance < buyer.bidInsurance) {
      buyer.bidInsurance = null;
    }

    await userRepo.save(seller);
    await userRepo.save(buyer);

    // Add to Admin
    if (admin) {
      admin.balance = Number(admin.balance) + 100;
      await userRepo.save(admin);
    }

    // Create 3 transaction logs
    const sellerTx = txRepo.create({
      user: seller,
      amount: 50,
      type: TransactionType.COMMISSION,
      status: TransactionStatus.APPROVED,
      paymentMethod: 'محفظة سووم',
      transactionId: `FEE-SELL-${Date.now()}`,
    });

    const buyerTx = txRepo.create({
      user: buyer,
      amount: 50,
      type: TransactionType.COMMISSION,
      status: TransactionStatus.APPROVED,
      paymentMethod: 'محفظة سووم',
      transactionId: `FEE-BUY-${Date.now()}`,
    });

    await txRepo.save(sellerTx);
    await txRepo.save(buyerTx);

    if (admin) {
      const adminTx = txRepo.create({
        user: admin,
        amount: 100,
        type: TransactionType.COMMISSION,
        status: TransactionStatus.APPROVED,
        paymentMethod: 'إيراد عمولات',
        transactionId: `FEE-EARN-${Date.now()}`,
      });
      await txRepo.save(adminTx);
    }

    // Finalize car sold approval
    car.isSoldApproved = true;
    await this.carsRepository.save(car);

    // Send notifications to both parties
    await this.notificationsService.createNotification(
      seller.id,
      'تم بيع السيارة بنجاح 🎉',
      `تم إتمام عملية بيع السيارة ${car.make} ${car.model} بنجاح. تم اقتطاع مبلغ عمولة إتمام الصفقة بقيمة $50. شكراً لك!`,
      'DEPOSIT',
      false,
      { carId: car.id },
    );

    await this.notificationsService.createNotification(
      buyer.id,
      'تم إتمام الشراء بنجاح 🏆',
      `مبارك لك! تم إتمام شراء السيارة ${car.make} ${car.model} بنجاح. تم اقتطاع مبلغ عمولة إتمام الصفقة بقيمة $50.`,
      'DEPOSIT',
      false,
      { carId: car.id },
    );

    // Broadcast update via Gateway
    this.auctionGateway.server.to(`auction_${id}`).emit('auctionFinalized', car);
  }

  async rejectAuctionSale(id: string, ownerId: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');
    if (car.owner.id !== ownerId) {
      throw new BadRequestException('غير مصرح لك بتعديل حالة هذه السيارة');
    }
    if (!car.isAuction) {
      throw new BadRequestException('هذه العملية مخصصة لسيارات المزادات فقط');
    }
    if (car.status !== CarStatus.CLOSED || car.isSoldApproved !== null) {
      throw new BadRequestException('المزاد لم ينتهِ بعد، أو تم بالفعل تحديد حالة البيع');
    }
    if (car.isSellerConfirmed || car.isBuyerConfirmed) {
      throw new BadRequestException('لا يمكن إلغاء البيع أو إعادة طرح السيارة بعد بدء أحد الأطراف تأكيد إتمام المعاملة.');
    }

    // Reset status to APPROVED
    car.status = CarStatus.APPROVED;
    car.isSoldApproved = false;
    
    // Reset auction times
    car.auctionStartTime = new Date();
    car.auctionEndTime = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours from now

    // Clear bids for this car
    await this.carsRepository.manager.getRepository(Bid).delete({ car: { id } });

    const savedCar = await this.carsRepository.save(car);

    // Re-schedule auction end using BullMQ
    if (savedCar.auctionEndTime) {
      const delay = savedCar.auctionEndTime.getTime() - Date.now();
      if (delay > 0) {
        await this.auctionsService.scheduleAuctionEnd(savedCar.id, delay);
      }
    }

    return savedCar;
  }

  async convertToDirectSale(id: string, ownerId: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');
    if (car.owner.id !== ownerId) {
      throw new BadRequestException('غير مصرح لك بتعديل هذه السيارة');
    }
    if (car.isSellerConfirmed || car.isBuyerConfirmed) {
      throw new BadRequestException('لا يمكن تحويل السيارة لبيع مباشر بعد بدء تأكيد إتمام المعاملة.');
    }

    car.isAuction = false;
    car.status = CarStatus.APPROVED;
    car.isSoldApproved = null;
    car.auctionStartTime = null;
    car.auctionEndTime = null;

    // Clear bids for this car
    await this.carsRepository.manager.getRepository(Bid).delete({ car: { id } });

    return this.carsRepository.save(car);
  }

  async toggleSold(id: string, ownerId: string): Promise<Car> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');
    if (car.owner.id !== ownerId) {
      throw new BadRequestException('غير مصرح لك بتعديل حالة هذه السيارة');
    }
    if (car.isAuction) {
      throw new BadRequestException('لا يمكن تغيير حالة سيارات المزاد يدوياً');
    }

    if (car.status === CarStatus.APPROVED) {
      car.status = CarStatus.CLOSED;
    } else if (car.status === CarStatus.CLOSED) {
      car.status = CarStatus.APPROVED;
    } else {
      throw new BadRequestException('لا يمكنك تغيير حالة سيارة غير معتمدة بعد');
    }

    return this.carsRepository.save(car);
  }

  async ownerDeleteCar(id: string, ownerId: string): Promise<{ message: string }> {
    const car = await this.carsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!car) throw new NotFoundException('السيارة غير موجودة');
    if (car.owner.id !== ownerId) {
      throw new BadRequestException('غير مصرح لك بحذف هذه السيارة');
    }
    if (car.isSellerConfirmed || car.isBuyerConfirmed) {
      throw new BadRequestException('لا يمكن حذف السيارة بعد بدء أحد الأطراف تأكيد إتمام المعاملة.');
    }
    // Block deletion of live active auctions
    if (car.isAuction && car.status === CarStatus.APPROVED) {
      throw new BadRequestException('لا يمكن حذف سيارة وهي في مزاد نشط. يرجى انتظار انتهاء المزاد أولاً.');
    }

    // Delete related bids
    await this.carsRepository.manager.getRepository(Bid).delete({ car: { id } });
    // Delete related questions
    await this.questionsRepository.delete({ car: { id } });
    // Delete the car
    await this.carsRepository.delete(id);

    return { message: 'تم حذف السيارة نهائياً بنجاح' };
  }
}
