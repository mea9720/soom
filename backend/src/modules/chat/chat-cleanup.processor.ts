import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { ChatService } from './chat.service';

export const CHAT_CLEANUP_QUEUE = 'chat-cleanup';

@Processor(CHAT_CLEANUP_QUEUE)
export class ChatCleanupProcessor extends WorkerHost {
  private readonly logger = new Logger('ChatCleanupProcessor');

  constructor(private readonly chatService: ChatService) {
    super();
  }

  async process(job: Job) {
    this.logger.log('[Cleanup] بدء حذف رسائل الدردشة القديمة (أكثر من 30 يوم)...');
    const deleted = await this.chatService.deleteOldMessages();
    this.logger.log(`[Cleanup] تم حذف ${deleted} رسالة قديمة`);
    return { deleted };
  }
}
