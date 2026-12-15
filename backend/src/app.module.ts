import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from './modules/users/users.module';
import { AuthModule } from './modules/auth/auth.module';
import { AuctionsModule } from './modules/auctions/auctions.module';
import { BidsModule } from './modules/bids/bids.module';
import { GatewayModule } from './modules/gateway/gateway.module';
import { CarsModule } from './modules/cars/cars.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { User } from './modules/users/user.entity';
import { Car } from './modules/cars/car.entity';
import { Bid } from './modules/bids/bid.entity';
import { AuctionQuestion } from './modules/cars/auction-question.entity';
import { Favorite } from './modules/favorites/favorite.entity';
import { Transaction } from './modules/wallet/transaction.entity';
import { SystemSetting } from './modules/wallet/system-setting.entity';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { UploadsModule } from './modules/uploads/uploads.module';
import { FavoritesModule } from './modules/favorites/favorites.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { Notification } from './modules/notifications/notification.entity';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ChatModule } from './modules/chat/chat.module';
import { Conversation } from './modules/chat/conversation.entity';
import { Message } from './modules/chat/message.entity';
import { Showroom } from './modules/showrooms/showroom.entity';
import { ShowroomsModule } from './modules/showrooms/showrooms.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5433,
      username: 'postgres',
      password: 'password',
      database: 'soom',
      entities: [User, Car, Bid, AuctionQuestion, Favorite, Transaction, SystemSetting, Notification, Conversation, Message, Showroom],
      synchronize: true, // Disable in production
    }),
    BullModule.forRoot({
      connection: {
        host: 'localhost',
        port: 6379,
      },
    }),
    UsersModule, 
    AuthModule, 
    AuctionsModule, 
    BidsModule, 
    GatewayModule,
    CarsModule,
    UploadsModule,
    FavoritesModule,
    WalletModule,
    NotificationsModule,
    ChatModule,
    ShowroomsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

