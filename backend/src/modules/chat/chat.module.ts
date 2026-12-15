import { Module, OnModuleInit, Injectable } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule, InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Conversation } from './conversation.entity';
import { Message } from './message.entity';
import { Showroom } from '../showrooms/showroom.entity';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ChatCleanupProcessor, CHAT_CLEANUP_QUEUE } from './chat-cleanup.processor';
import { ChatGateway } from '../gateway/chat/chat.gateway';

// ─── جدولة Cron يومي لحذف الرسائل القديمة ──────────────────────
@Injectable()
export class ChatModuleInit implements OnModuleInit {
  constructor(@InjectQueue(CHAT_CLEANUP_QUEUE) private readonly cleanupQueue: Queue) {}

  async onModuleInit() {
    await this.cleanupQueue.add(
      'daily-cleanup',
      {},
      {
        repeat: {
          pattern: '0 3 * * *', // كل يوم الساعة 3:00 صباحاً
        },
        removeOnComplete: true,
      },
    );
  }
}

// ─── ChatModule ──────────────────────────────────────────────────
@Module({
  imports: [
    TypeOrmModule.forFeature([Conversation, Message, Showroom]),
    BullModule.registerQueue({ name: CHAT_CLEANUP_QUEUE }),
  ],
  providers: [ChatService, ChatGateway, ChatCleanupProcessor, ChatModuleInit],
  controllers: [ChatController],
  exports: [ChatService],
})
export class ChatModule {}
