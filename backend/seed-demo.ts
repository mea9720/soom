import 'reflect-metadata';
import { createHash } from 'crypto';
import * as bcrypt from 'bcrypt';
import { DataSource } from 'typeorm';
import { User, UserRole } from './src/modules/users/user.entity';
import { Showroom, ShowroomStatus } from './src/modules/showrooms/showroom.entity';
import { Car, CarStatus } from './src/modules/cars/car.entity';
import { Bid } from './src/modules/bids/bid.entity';
import { AuctionQuestion } from './src/modules/cars/auction-question.entity';
import { Favorite } from './src/modules/favorites/favorite.entity';
import { Transaction, TransactionStatus, TransactionType } from './src/modules/wallet/transaction.entity';
import { SystemSetting } from './src/modules/wallet/system-setting.entity';
import { Notification } from './src/modules/notifications/notification.entity';
import { Conversation } from './src/modules/chat/conversation.entity';
import { Message } from './src/modules/chat/message.entity';

const DEMO_PREFIX = '[DEMO]';
const DEMO_PASSWORD = 'SoomDemo2026!';
const RECEIPT_IMAGE = 'https://placehold.co/640x900/png?text=SOOM+DEMO+RECEIPT';

const dataSource = new DataSource({
  type: 'postgres',
  host: '127.0.0.1',
  port: 5433,
  username: 'postgres',
  password: 'password',
  database: 'soom',
  entities: [
    User,
    Showroom,
    Car,
    Bid,
    AuctionQuestion,
    Favorite,
    Transaction,
    SystemSetting,
    Notification,
    Conversation,
    Message,
  ],
  synchronize: false,
});

function stableId(key: string): string {
  const hex = createHash('sha1').update(`soom-demo:${key}`).digest('hex').slice(0, 32).split('');
  hex[12] = '5';
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const value = hex.join('');
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}

async function main() {
  await dataSource.initialize();
  const runner = dataSource.createQueryRunner();
  await runner.connect();
  await runner.startTransaction();

  try {
    const usersRepo = runner.manager.getRepository(User);
    const showroomsRepo = runner.manager.getRepository(Showroom);
    const carsRepo = runner.manager.getRepository(Car);
    const bidsRepo = runner.manager.getRepository(Bid);
    const questionsRepo = runner.manager.getRepository(AuctionQuestion);
    const favoritesRepo = runner.manager.getRepository(Favorite);
    const transactionsRepo = runner.manager.getRepository(Transaction);
    const settingsRepo = runner.manager.getRepository(SystemSetting);
    const notificationsRepo = runner.manager.getRepository(Notification);
    const conversationsRepo = runner.manager.getRepository(Conversation);
    const messagesRepo = runner.manager.getRepository(Message);

    const admin = await usersRepo.findOneBy({ phone: '09999999999' });
    if (!admin || admin.role !== UserRole.ADMIN) {
      throw new Error('Expected the existing 09999999999 ADMIN account; no existing users will be changed.');
    }

    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const demoUsers = [
      {
        key: 'dealer-riyadh',
        phone: '09988000001',
        name: `${DEMO_PREFIX} معرض النخبة - الرياض`,
        role: UserRole.DEALER,
        isVerified: true,
        balance: 18000,
        bidInsurance: 500,
        avatar: 'https://images.unsplash.com/photo-1562141961-bc9a8e9a4e7a?auto=format&fit=crop&w=400&q=80',
      },
      {
        key: 'dealer-jeddah',
        phone: '09988000002',
        name: `${DEMO_PREFIX} معرض الطريق الذهبي - جدة`,
        role: UserRole.DEALER,
        isVerified: true,
        balance: 12500,
        bidInsurance: 500,
        avatar: 'https://images.unsplash.com/photo-1562519819-016930ada31b?auto=format&fit=crop&w=400&q=80',
      },
      {
        key: 'showroom-pending',
        phone: '09988000003',
        name: `${DEMO_PREFIX} مالك معرض قيد المراجعة`,
        role: UserRole.USER,
        isVerified: false,
        balance: 900,
        bidInsurance: 200,
        avatar: null,
      },
      {
        key: 'showroom-rejected',
        phone: '09988000004',
        name: `${DEMO_PREFIX} مالك معرض مرفوض`,
        role: UserRole.USER,
        isVerified: false,
        balance: 650,
        bidInsurance: 150,
        avatar: null,
      },
      {
        key: 'buyer-noura',
        phone: '09988000005',
        name: `${DEMO_PREFIX} نورة الحربي`,
        role: UserRole.USER,
        isVerified: false,
        balance: 4200,
        bidInsurance: 250,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      },
      {
        key: 'buyer-khaled',
        phone: '09988000006',
        name: `${DEMO_PREFIX} خالد العتيبي`,
        role: UserRole.USER,
        isVerified: false,
        balance: 7900,
        bidInsurance: 350,
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      },
      {
        key: 'buyer-fahad',
        phone: '09988000007',
        name: `${DEMO_PREFIX} فهد الشمري`,
        role: UserRole.USER,
        isVerified: false,
        balance: 2300,
        bidInsurance: 200,
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
      },
    ];

    const userByKey: Record<string, User> = {};
    for (const seed of demoUsers) {
      let user = await usersRepo.findOneBy({ phone: seed.phone });
      if (user && !user.name.startsWith(DEMO_PREFIX)) {
        throw new Error(`Phone ${seed.phone} is already used by a non-demo account; refusing to overwrite it.`);
      }

      const id = user?.id ?? stableId(`user:${seed.key}`);
      if (!user) {
        const occupiedId = await usersRepo.findOneBy({ id });
        if (occupiedId) {
          throw new Error(`Reserved demo ID collision for ${seed.key}; refusing to overwrite it.`);
        }
        user = usersRepo.create({ id });
      }

      Object.assign(user, {
        name: seed.name,
        phone: seed.phone,
        passwordHash,
        role: seed.role,
        isVerified: seed.isVerified,
        balance: seed.balance,
        bidInsurance: seed.bidInsurance,
        avatar: seed.avatar,
        coverImage: null,
        pushToken: null,
        isSuspended: false,
      });
      userByKey[seed.key] = await usersRepo.save(user);
    }

    const showroomSeeds = [
      {
        key: 'riyadh',
        ownerKey: 'dealer-riyadh',
        name: `${DEMO_PREFIX} معرض النخبة للسيارات`,
        status: ShowroomStatus.APPROVED,
        commercialRegister: 'DEMO-CR-1001',
        location: 'الرياض - حي الياسمين',
        logo: 'https://images.unsplash.com/photo-1562141961-bc9a8e9a4e7a?auto=format&fit=crop&w=400&q=80',
        coverImage: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80',
      },
      {
        key: 'jeddah',
        ownerKey: 'dealer-jeddah',
        name: `${DEMO_PREFIX} معرض الطريق الذهبي`,
        status: ShowroomStatus.APPROVED,
        commercialRegister: 'DEMO-CR-1002',
        location: 'جدة - طريق المدينة',
        logo: 'https://images.unsplash.com/photo-1562519819-016930ada31b?auto=format&fit=crop&w=400&q=80',
        coverImage: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1400&q=80',
      },
      {
        key: 'pending',
        ownerKey: 'showroom-pending',
        name: `${DEMO_PREFIX} معرض القمة - طلب جديد`,
        status: ShowroomStatus.PENDING,
        commercialRegister: 'DEMO-CR-1003',
        location: 'الدمام - الشاطئ',
        logo: null,
        coverImage: null,
      },
      {
        key: 'rejected',
        ownerKey: 'showroom-rejected',
        name: `${DEMO_PREFIX} معرض السيارات الحديثة`,
        status: ShowroomStatus.REJECTED,
        commercialRegister: 'DEMO-CR-1004',
        location: 'مكة - العزيزية',
        logo: null,
        coverImage: null,
      },
    ];

    const showroomByKey: Record<string, Showroom> = {};
    for (const seed of showroomSeeds) {
      const owner = userByKey[seed.ownerKey];
      let showroom = await showroomsRepo.findOne({ where: { owner: { id: owner.id } } });
      if (showroom && !showroom.name.startsWith(DEMO_PREFIX)) {
        throw new Error(`Owner ${owner.phone} already has a non-demo showroom; refusing to overwrite it.`);
      }

      const id = showroom?.id ?? stableId(`showroom:${seed.key}`);
      if (!showroom) {
        const occupiedId = await showroomsRepo.findOneBy({ id });
        if (occupiedId) {
          throw new Error(`Reserved demo showroom ID collision for ${seed.key}.`);
        }
        showroom = showroomsRepo.create({ id });
      }

      Object.assign(showroom, {
        name: seed.name,
        description: `${DEMO_PREFIX} بيانات تدريبية لا تمثل معرضًا حقيقيًا.`,
        logo: seed.logo,
        coverImage: seed.coverImage,
        commercialRegister: seed.commercialRegister,
        location: seed.location,
        status: seed.status,
        owner,
        lastNameChangeDate: null,
      });
      showroomByKey[seed.key] = await showroomsRepo.save(showroom);
    }

    const now = new Date();
    const carSeeds = [
      {
        key: 'camry-live', ownerKey: 'dealer-riyadh', showroomKey: 'riyadh', make: 'Toyota', model: 'Camry Grande', year: 2022, mileage: 38500, startingPrice: 18500,
        status: CarStatus.APPROVED, isAuction: true, start: hoursFromNow(-1), end: hoursFromNow(8), color: 'أبيض لؤلؤي', engineSize: '2.5L', location: 'الرياض',
        notes: 'سيارة نظيفة، صيانة منتظمة، مفتاحان متوفران.', images: ['photo-1621007947382-bb3c3994e3fb', 'photo-1492144534655-ae79c964c9d7'],
      },
      {
        key: 'sonata-live', ownerKey: 'dealer-jeddah', showroomKey: 'jeddah', make: 'Hyundai', model: 'Sonata Premium', year: 2023, mileage: 22000, startingPrice: 21000,
        status: CarStatus.APPROVED, isAuction: true, start: hoursFromNow(-2), end: hoursFromNow(12), color: 'أسود', engineSize: '2.5L', location: 'جدة',
        notes: 'حالة ممتازة، فحص حديث، جميع الأنظمة تعمل.', images: ['photo-1552519507-da3b142c6e3d', 'photo-1503376780353-7e6692767b70'],
      },
      {
        key: 'patrol-live', ownerKey: 'buyer-khaled', showroomKey: null, make: 'Nissan', model: 'Patrol LE Platinum', year: 2021, mileage: 61000, startingPrice: 46500,
        status: CarStatus.APPROVED, isAuction: true, start: hoursFromNow(-3), end: hoursFromNow(20), color: 'فضي', engineSize: '5.6L V8', location: 'الدمام',
        notes: 'دفع رباعي، استخدام عائلي، بدون حوادث حسب إفادة المالك.', images: ['photo-1519641471654-76ce0107ad1b', 'photo-1503736334956-4c8f8e92946d'],
      },
      {
        key: 'bmw-live', ownerKey: 'dealer-riyadh', showroomKey: 'riyadh', make: 'BMW', model: '520i Luxury', year: 2020, mileage: 54000, startingPrice: 27500,
        status: CarStatus.APPROVED, isAuction: true, start: hoursFromNow(-4), end: hoursFromNow(30), color: 'أزرق داكن', engineSize: '2.0L', location: 'الرياض',
        notes: 'سجل صيانة كامل لدى الوكيل.', images: ['photo-1555215695-3004980ad54e', 'photo-1492144534655-ae79c964c9d7'],
      },
      {
        key: 'kia-upcoming', ownerKey: 'dealer-jeddah', showroomKey: 'jeddah', make: 'Kia', model: 'K5 GT-Line', year: 2024, mileage: 9000, startingPrice: 19500,
        status: CarStatus.APPROVED, isAuction: true, start: hoursFromNow(3), end: hoursFromNow(27), color: 'أحمر', engineSize: '2.0L', location: 'جدة',
        notes: 'تبدأ المزايدة بعد ثلاث ساعات.', images: ['photo-1549317661-bd32c8ce0db2', 'photo-1552519507-da3b142c6e3d'],
      },
      {
        key: 'range-paused', ownerKey: 'dealer-riyadh', showroomKey: 'riyadh', make: 'Land Rover', model: 'Range Rover Sport', year: 2021, mileage: 47000, startingPrice: 52000,
        status: CarStatus.PAUSED, isAuction: true, start: hoursFromNow(-5), end: hoursFromNow(36), color: 'رمادي', engineSize: '3.0L', location: 'الرياض',
        notes: 'مزاد موقوف مؤقتًا لاختبار أدوات الإدارة.', images: ['photo-1519641471654-76ce0107ad1b', 'photo-1503736334956-4c8f8e92946d'],
      },
      {
        key: 'lexus-direct', ownerKey: 'dealer-riyadh', showroomKey: 'riyadh', make: 'Lexus', model: 'ES 350', year: 2022, mileage: 31000, startingPrice: 33500,
        status: CarStatus.APPROVED, isAuction: false, start: null, end: null, color: 'لؤلؤي', engineSize: '3.5L V6', location: 'الرياض',
        notes: 'بيع مباشر، السعر قابل للتفاوض بعد المعاينة.', images: ['photo-1492144534655-ae79c964c9d7', 'photo-1503376780353-7e6692767b70'],
      },
      {
        key: 'mercedes-direct', ownerKey: 'dealer-jeddah', showroomKey: 'jeddah', make: 'Mercedes-Benz', model: 'E 300', year: 2021, mileage: 42000, startingPrice: 38900,
        status: CarStatus.APPROVED, isAuction: false, start: null, end: null, color: 'أسود', engineSize: '2.0L', location: 'جدة',
        notes: 'سيارة للبيع المباشر مع ضمان على المحرك وناقل الحركة.', images: ['photo-1563720223185-11003d516935', 'photo-1552519507-da3b142c6e3d'],
      },
      {
        key: 'ford-pending', ownerKey: 'buyer-fahad', showroomKey: null, make: 'Ford', model: 'Explorer XLT', year: 2022, mileage: 29000, startingPrice: 24500,
        status: CarStatus.PENDING, isAuction: true, start: null, end: null, color: 'أبيض', engineSize: '2.3L', location: 'الخبر',
        notes: 'سيارة بانتظار اعتماد الإدارة.', images: ['photo-1503736334956-4c8f8e92946d', 'photo-1519641471654-76ce0107ad1b'],
      },
      {
        key: 'dodge-rejected', ownerKey: 'dealer-jeddah', showroomKey: 'jeddah', make: 'Dodge', model: 'Charger R/T', year: 2019, mileage: 79000, startingPrice: 17500,
        status: CarStatus.REJECTED, isAuction: true, start: null, end: null, color: 'أحمر', engineSize: '5.7L V8', location: 'جدة',
        notes: 'إعلان تجريبي مرفوض لاختبار سجل الإدارة.', images: ['photo-1552519507-da3b142c6e3d'],
      },
      {
        key: 'porsche-closed', ownerKey: 'dealer-riyadh', showroomKey: 'riyadh', make: 'Porsche', model: '911 Carrera', year: 2019, mileage: 36000, startingPrice: 61000,
        status: CarStatus.CLOSED, isAuction: true, start: hoursFromNow(-96), end: hoursFromNow(-72), color: 'أصفر', engineSize: '3.0L', location: 'الرياض',
        notes: 'مزاد مكتمل للتجربة، تم تأكيد البيع من الطرفين.', images: ['photo-1503376780353-7e6692767b70', 'photo-1492144534655-ae79c964c9d7'],
        isSoldApproved: true, isSellerConfirmed: true, isBuyerConfirmed: true,
      },
    ];

    const carByKey: Record<string, Car> = {};
    for (const seed of carSeeds) {
      const id = stableId(`car:${seed.key}`);
      let car = await carsRepo.findOneBy({ id });
      if (car && !car.vin?.startsWith('SOOM-DEMO-')) {
        throw new Error(`Reserved demo car ID collision for ${seed.key}; refusing to overwrite it.`);
      }
      car ??= carsRepo.create({ id });
      const images = seed.images.map((photo) =>
        `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1400&q=82`,
      );
      Object.assign(car, {
        make: seed.make,
        model: seed.model,
        year: seed.year,
        mileage: seed.mileage,
        vin: `SOOM-DEMO-${seed.key.toUpperCase()}`,
        transmission: 'automatic',
        notes: seed.notes,
        startingPrice: seed.startingPrice,
        images,
        status: seed.status,
        owner: userByKey[seed.ownerKey],
        showroom: seed.showroomKey ? showroomByKey[seed.showroomKey] : null,
        auctionStartTime: seed.start,
        auctionEndTime: seed.end,
        isHidden: false,
        isAuction: seed.isAuction,
        isSoldApproved: seed.isSoldApproved ?? null,
        seatsType: 'جلد',
        sunroof: 'بانوراما',
        tiresCondition: 'ممتازة',
        mirrors: 'كهربائية',
        color: seed.color,
        trunkType: 'كهربائي',
        engineSize: seed.engineSize,
        driveModes: 'اقتصادي / رياضي',
        usageType: 'شخصي',
        location: seed.location,
        isSellerConfirmed: seed.isSellerConfirmed ?? false,
        isBuyerConfirmed: seed.isBuyerConfirmed ?? false,
      });
      car.id = id;
      carByKey[seed.key] = await carsRepo.save(car);
    }

    const bidSeeds = [
      { key: 'camry-1', carKey: 'camry-live', bidderKey: 'buyer-noura', amount: 19200, minutesAgo: 42 },
      { key: 'camry-2', carKey: 'camry-live', bidderKey: 'buyer-khaled', amount: 19800, minutesAgo: 27 },
      { key: 'camry-3', carKey: 'camry-live', bidderKey: 'buyer-noura', amount: 20500, minutesAgo: 8 },
      { key: 'sonata-1', carKey: 'sonata-live', bidderKey: 'buyer-fahad', amount: 21500, minutesAgo: 19 },
      { key: 'sonata-2', carKey: 'sonata-live', bidderKey: 'buyer-khaled', amount: 22100, minutesAgo: 5 },
      { key: 'patrol-1', carKey: 'patrol-live', bidderKey: 'buyer-noura', amount: 48000, minutesAgo: 13 },
      { key: 'bmw-closed-1', carKey: 'porsche-closed', bidderKey: 'buyer-khaled', amount: 62500, minutesAgo: 5000 },
      { key: 'bmw-closed-2', carKey: 'porsche-closed', bidderKey: 'buyer-fahad', amount: 64100, minutesAgo: 4900 },
    ];
    for (const seed of bidSeeds) {
      const id = stableId(`bid:${seed.key}`);
      let bid = await bidsRepo.findOneBy({ id });
      bid ??= bidsRepo.create({ id });
      Object.assign(bid, {
        amount: seed.amount,
        car: carByKey[seed.carKey],
        bidder: userByKey[seed.bidderKey],
        createdAt: new Date(now.getTime() - seed.minutesAgo * 60 * 1000),
      });
      bid.id = id;
      await bidsRepo.save(bid);
    }

    const questionSeeds = [
      { key: 'camry-history', carKey: 'camry-live', userKey: 'buyer-noura', content: 'هل يوجد سجل صيانة حديث؟', reply: 'نعم، آخر صيانة قبل شهر لدى الوكيل.', repliedAt: new Date(now.getTime() - 25 * 60 * 1000), minutesAgo: 50 },
      { key: 'camry-inspection', carKey: 'camry-live', userKey: 'buyer-khaled', content: 'هل السعر يشمل نقل الملكية؟', reply: null, repliedAt: null, minutesAgo: 12 },
      { key: 'sonata-warranty', carKey: 'sonata-live', userKey: 'buyer-fahad', content: 'هل ما زالت السيارة تحت الضمان؟', reply: 'الضمان ساري حتى نهاية هذا العام.', repliedAt: new Date(now.getTime() - 15 * 60 * 1000), minutesAgo: 35 },
    ];
    for (const seed of questionSeeds) {
      const id = stableId(`question:${seed.key}`);
      let question = await questionsRepo.findOneBy({ id });
      question ??= questionsRepo.create({ id });
      Object.assign(question, {
        content: seed.content,
        reply: seed.reply,
        repliedAt: seed.repliedAt,
        car: carByKey[seed.carKey],
        user: userByKey[seed.userKey],
        createdAt: new Date(now.getTime() - seed.minutesAgo * 60 * 1000),
      });
      question.id = id;
      await questionsRepo.save(question);
    }

    const transactionSeeds = [
      { key: 'deposit-pending', userKey: 'buyer-noura', amount: 750, type: TransactionType.DEPOSIT, status: TransactionStatus.PENDING, paymentMethod: 'تحويل بنكي', transactionId: 'DEMO-DEP-001', receiptImage: RECEIPT_IMAGE },
      { key: 'deposit-approved', userKey: 'buyer-khaled', amount: 1500, type: TransactionType.DEPOSIT, status: TransactionStatus.APPROVED, paymentMethod: 'شام كاش', transactionId: 'DEMO-DEP-002', receiptImage: RECEIPT_IMAGE },
      { key: 'deposit-rejected', userKey: 'buyer-fahad', amount: 300, type: TransactionType.DEPOSIT, status: TransactionStatus.REJECTED, paymentMethod: 'تحويل بنكي', transactionId: 'DEMO-DEP-003', receiptImage: RECEIPT_IMAGE },
      { key: 'withdraw-pending', userKey: 'buyer-khaled', amount: 220, type: TransactionType.WITHDRAW, status: TransactionStatus.PENDING, paymentMethod: 'شام كاش', transactionId: 'DEMO-ACCOUNT-001', receiptImage: null },
      { key: 'withdraw-approved', userKey: 'buyer-noura', amount: 120, type: TransactionType.WITHDRAW, status: TransactionStatus.APPROVED, paymentMethod: 'حوالة مصرفية', transactionId: 'DEMO-ACCOUNT-002', receiptImage: null },
      { key: 'auction-lock', userKey: 'buyer-noura', amount: 250, type: TransactionType.AUCTION_DEPOSIT_LOCK, status: TransactionStatus.APPROVED, paymentMethod: 'تأمين مزايدة', transactionId: 'DEMO-LOCK-001', receiptImage: null },
      { key: 'auction-release', userKey: 'buyer-fahad', amount: 200, type: TransactionType.AUCTION_DEPOSIT_RELEASE, status: TransactionStatus.APPROVED, paymentMethod: 'فك تأمين مزايدة', transactionId: 'DEMO-RELEASE-001', receiptImage: null },
      { key: 'commission', userKey: 'dealer-riyadh', amount: 300, type: TransactionType.COMMISSION, status: TransactionStatus.APPROVED, paymentMethod: 'عمولة منصة', transactionId: 'DEMO-COMMISSION-001', receiptImage: null },
    ];
    for (const seed of transactionSeeds) {
      const id = stableId(`transaction:${seed.key}`);
      let transaction = await transactionsRepo.findOneBy({ id });
      transaction ??= transactionsRepo.create({ id });
      Object.assign(transaction, {
        user: userByKey[seed.userKey],
        amount: seed.amount,
        type: seed.type,
        status: seed.status,
        paymentMethod: seed.paymentMethod,
        transactionId: seed.transactionId,
        receiptImage: seed.receiptImage,
      });
      transaction.id = id;
      await transactionsRepo.save(transaction);
    }

    const settingSeeds = [
      { key: 'isFreeMode', value: 'false' },
      { key: 'minInsurance', value: '50' },
    ];
    for (const seed of settingSeeds) {
      const existing = await settingsRepo.findOneBy({ key: seed.key });
      if (!existing) await settingsRepo.save(settingsRepo.create(seed));
    }

    const notificationSeeds = [
      { key: 'admin-deposit', userKey: null, title: `${DEMO_PREFIX} طلب شحن جديد`, message: 'يوجد طلب شحن تجريبي بانتظار المراجعة.', type: 'NEW_DEPOSIT', isAdminNotify: true, metadata: { demo: true } },
      { key: 'admin-withdraw', userKey: null, title: `${DEMO_PREFIX} طلب سحب جديد`, message: 'يوجد طلب سحب تجريبي بانتظار المراجعة.', type: 'NEW_WITHDRAWAL', isAdminNotify: true, metadata: { demo: true } },
      { key: 'admin-car', userKey: null, title: `${DEMO_PREFIX} سيارة بانتظار الاعتماد`, message: 'طلب إضافة Ford Explorer تجريبي بانتظار المراجعة.', type: 'NEW_CAR', isAdminNotify: true, metadata: { carId: carByKey['ford-pending'].id, demo: true } },
      { key: 'noura-outbid', userKey: 'buyer-noura', title: `${DEMO_PREFIX} مزايدة جديدة`, message: 'تم تقديم عرض أعلى على سيارة Hyundai Sonata.', type: 'OUTBID', isAdminNotify: false, metadata: { carId: carByKey['sonata-live'].id, demo: true } },
      { key: 'noura-deposit', userKey: 'buyer-noura', title: `${DEMO_PREFIX} طلب الشحن قيد المراجعة`, message: 'طلب الشحن التجريبي بقيمة 750 قيد المراجعة.', type: 'DEPOSIT', isAdminNotify: false, metadata: { demo: true } },
      { key: 'khaled-car', userKey: 'buyer-khaled', title: `${DEMO_PREFIX} سيارتك معتمدة`, message: 'تم اعتماد Nissan Patrol وإدراجه في المزاد.', type: 'CAR_APPROVAL', isAdminNotify: false, metadata: { carId: carByKey['patrol-live'].id, demo: true } },
      { key: 'fahad-general', userKey: 'buyer-fahad', title: `${DEMO_PREFIX} أهلاً بك في سوم`, message: 'هذه رسالة تجريبية لاختبار مركز الإشعارات.', type: 'GENERAL', isAdminNotify: false, metadata: { demo: true } },
    ];
    for (const seed of notificationSeeds) {
      const id = stableId(`notification:${seed.key}`);
      let notification = await notificationsRepo.findOneBy({ id });
      notification ??= notificationsRepo.create({ id });
      Object.assign(notification, {
        title: seed.title,
        message: seed.message,
        type: seed.type,
        isRead: false,
        isAdminNotify: seed.isAdminNotify,
        metadata: seed.metadata,
        user: seed.userKey ? userByKey[seed.userKey] : null,
      });
      notification.id = id;
      await notificationsRepo.save(notification);
    }

    const conversationSeeds = [
      {
        key: 'noura-riyadh', userKey: 'buyer-noura', dealerKey: 'dealer-riyadh',
        messages: [
          { senderKey: 'buyer-noura', content: 'السلام عليكم، هل يمكن معاينة الكامري اليوم؟', minutesAgo: 38, isRead: true },
          { senderKey: 'dealer-riyadh', content: 'وعليكم السلام، نعم المعرض مفتوح حتى التاسعة.', minutesAgo: 27, isRead: true },
          { senderKey: 'buyer-noura', content: 'ممتاز، سأزوركم بعد العصر.', minutesAgo: 6, isRead: false },
        ],
      },
      {
        key: 'khaled-jeddah', userKey: 'buyer-khaled', dealerKey: 'dealer-jeddah',
        messages: [
          { senderKey: 'buyer-khaled', content: 'هل يوجد تقرير فحص للسوناتا؟', minutesAgo: 32, isRead: true },
          { senderKey: 'dealer-jeddah', content: 'نعم، أرسلناه لك ضمن صور السيارة.', minutesAgo: 18, isRead: false },
        ],
      },
    ];
    for (const seed of conversationSeeds) {
      const first = userByKey[seed.userKey];
      const second = userByKey[seed.dealerKey];
      const [participant1Id, participant2Id] = [first.id, second.id].sort();
      let conversation = await conversationsRepo.findOneBy({ participant1Id, participant2Id });
      conversation ??= conversationsRepo.create({ id: stableId(`conversation:${seed.key}`) });
      const lastMessage = seed.messages[seed.messages.length - 1];
      const lastSender = userByKey[lastMessage.senderKey];
      const lastMessageAt = new Date(now.getTime() - lastMessage.minutesAgo * 60 * 1000);
      Object.assign(conversation, {
        participant1Id,
        participant2Id,
        lastMessageContent: lastMessage.content,
        lastMessageSenderId: lastSender.id,
        lastMessageAt,
        unreadCount1: lastSender.id === participant1Id ? 0 : 1,
        unreadCount2: lastSender.id === participant2Id ? 0 : 1,
      });
      conversation.id = conversation.id || stableId(`conversation:${seed.key}`);
      conversation = await conversationsRepo.save(conversation);

      for (let index = 0; index < seed.messages.length; index += 1) {
        const item = seed.messages[index];
        const id = stableId(`message:${seed.key}:${index + 1}`);
        let message = await messagesRepo.findOneBy({ id });
        message ??= messagesRepo.create({ id });
        Object.assign(message, {
          conversationId: conversation.id,
          senderId: userByKey[item.senderKey].id,
          content: item.content,
          imageUrl: null,
          isRead: item.isRead,
          createdAt: new Date(now.getTime() - item.minutesAgo * 60 * 1000),
        });
        message.id = id;
        await messagesRepo.save(message);
      }
    }

    const favoriteSeeds = [
      { userKey: 'buyer-noura', carKey: 'camry-live' },
      { userKey: 'buyer-noura', carKey: 'lexus-direct' },
      { userKey: 'buyer-khaled', carKey: 'patrol-live' },
      { userKey: 'buyer-fahad', carKey: 'sonata-live' },
    ];
    for (const seed of favoriteSeeds) {
      const user = userByKey[seed.userKey];
      const car = carByKey[seed.carKey];
      let favorite = await favoritesRepo.findOne({ where: { user: { id: user.id }, car: { id: car.id } } });
      favorite ??= favoritesRepo.create({ id: stableId(`favorite:${seed.userKey}:${seed.carKey}`) });
      favorite.user = user;
      favorite.car = car;
      await favoritesRepo.save(favorite);
    }

    await runner.commitTransaction();

    console.log(JSON.stringify({
      database: 'soom@127.0.0.1:5433',
      createdOrUpdated: {
        demoUsers: demoUsers.length,
        showrooms: showroomSeeds.length,
        cars: carSeeds.length,
        bids: bidSeeds.length,
        auctionQuestions: questionSeeds.length,
        transactions: transactionSeeds.length,
        notifications: notificationSeeds.length,
        conversations: conversationSeeds.length,
        messages: conversationSeeds.reduce((count, item) => count + item.messages.length, 0),
        favorites: favoriteSeeds.length,
      },
      demoPassword: DEMO_PASSWORD,
      demoPhones: demoUsers.map(({ phone, name, role }) => ({ phone, name, role })),
      preservedAdmin: { name: admin.name, phone: admin.phone, role: admin.role },
    }, null, 2));
  } catch (error) {
    await runner.rollbackTransaction();
    throw error;
  } finally {
    await runner.release();
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Demo seed failed; transaction rolled back.');
  console.error(error);
  process.exitCode = 1;
});
