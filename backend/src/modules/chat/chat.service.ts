import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Conversation } from './conversation.entity';
import { Message } from './message.entity';
import { Showroom } from '../showrooms/showroom.entity';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Conversation)
    private readonly convRepo: Repository<Conversation>,

    @InjectRepository(Message)
    private readonly msgRepo: Repository<Message>,

    @InjectRepository(Showroom)
    private readonly showroomRepo: Repository<Showroom>,
  ) {}

  // ─── المحادثات ───────────────────────────────────────────────

  /**
   * إرجاع قائمة محادثات المستخدم مرتبة بالأحدث
   */
  async getConversations(userId: string) {
    console.log('[ChatService] getConversations called for userId:', userId);
    const conversations = await this.convRepo.find({
      where: [{ participant1Id: userId }, { participant2Id: userId }],
      relations: ['participant1', 'participant2'],
      order: { lastMessageAt: 'DESC', createdAt: 'DESC' },
    });
    console.log('[ChatService] DB conversations found count:', conversations.length);

    const mapped = await Promise.all(
      conversations.map(async (c) => {
        const isParticipant1 = c.participant1Id === userId;
        const otherUser = isParticipant1 ? c.participant2 : c.participant1;
        const unread = isParticipant1 ? c.unreadCount1 : c.unreadCount2;

        if (otherUser && otherUser.role === 'DEALER') {
          const showroom = await this.showroomRepo.findOne({
            where: { owner: { id: otherUser.id } },
          });
          if (showroom) {
            otherUser.name = showroom.name;
            if (showroom.logo) {
              otherUser.avatar = showroom.logo;
            }
          }
        }

        return {
          id: c.id,
          otherUser,
          lastMessageContent: c.lastMessageContent,
          lastMessageSenderId: c.lastMessageSenderId,
          lastMessageAt: c.lastMessageAt,
          unreadCount: unread,
          createdAt: c.createdAt,
        };
      })
    );

    console.log('[ChatService] getConversations mapped result:', JSON.stringify(mapped, null, 2));
    return mapped;
  }

  /**
   * بدء محادثة جديدة أو استئناف موجودة
   */
  async startOrGetConversation(userId: string, targetUserId: string) {
    if (userId === targetUserId) {
      throw new ForbiddenException('لا يمكنك مراسلة نفسك');
    }

    // ترتيب ثابت للـ IDs لضمان الـ Unique constraint
    const [p1, p2] = [userId, targetUserId].sort();

    let conv = await this.convRepo.findOne({
      where: { participant1Id: p1, participant2Id: p2 },
      relations: ['participant1', 'participant2'],
    });

    if (!conv) {
      conv = this.convRepo.create({
        participant1Id: p1,
        participant2Id: p2,
        unreadCount1: 0,
        unreadCount2: 0,
      });
      await this.convRepo.save(conv);
      
      // Reload to ensure relations are eagerly populated!
      conv = await this.convRepo.findOne({
        where: { id: conv.id },
        relations: ['participant1', 'participant2'],
      });
    }

    if (!conv) {
      throw new NotFoundException('المحادثة غير موجودة');
    }

    const isParticipant1 = conv.participant1Id === userId;
    const otherUser = isParticipant1 ? conv.participant2 : conv.participant1;

    if (otherUser && otherUser.role === 'DEALER') {
      const showroom = await this.showroomRepo.findOne({
        where: { owner: { id: otherUser.id } },
      });
      if (showroom) {
        otherUser.name = showroom.name;
        if (showroom.logo) {
          otherUser.avatar = showroom.logo;
        }
      }
    }

    return { ...conv, otherUser };
  }

  /**
   * جلب رسائل محادثة مع Pagination
   */
  async getMessages(conversationId: string, userId: string, page = 1, limit = 30) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(conversationId)) {
      throw new NotFoundException('المحادثة غير موجودة');
    }

    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('المحادثة غير موجودة');

    const isParticipant = conv.participant1Id === userId || conv.participant2Id === userId;
    if (!isParticipant) throw new ForbiddenException('ليس لديك صلاحية لعرض هذه المحادثة');

    const [messages, total] = await this.msgRepo.findAndCount({
      where: { conversationId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      messages: messages.reverse(),
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  // ─── الرسائل ─────────────────────────────────────────────────

  /**
   * إرسال رسالة وتحديث الـ conversation
   */
  async sendMessage(
    conversationId: string,
    senderId: string,
    content?: string,
    imageUrl?: string,
  ): Promise<{ message: Message; conversation: Conversation }> {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(conversationId)) {
      throw new NotFoundException('المحادثة غير موجودة');
    }

    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('المحادثة غير موجودة');

    const isParticipant = conv.participant1Id === senderId || conv.participant2Id === senderId;
    if (!isParticipant) throw new ForbiddenException('ليس لديك صلاحية لإرسال رسالة في هذه المحادثة');

    if (!content && !imageUrl) {
      throw new ForbiddenException('يجب إرسال نص أو صورة');
    }

    // إنشاء الرسالة
    const message = await this.msgRepo.save(
      this.msgRepo.create({ conversationId, senderId, content: content || null, imageUrl: imageUrl || null }),
    );

    // تحديث الـ conversation
    const isParticipant1 = conv.participant1Id === senderId;
    conv.lastMessageContent = imageUrl ? '📷 صورة' : (content || '');
    conv.lastMessageSenderId = senderId;
    conv.lastMessageAt = new Date();

    if (isParticipant1) {
      conv.unreadCount2 += 1;
    } else {
      conv.unreadCount1 += 1;
    }

    const updatedConv = await this.convRepo.save(conv);

    const reloadedConv = await this.convRepo.findOne({
      where: { id: conversationId },
      relations: ['participant1', 'participant2'],
    });

    if (reloadedConv) {
      if (reloadedConv.participant1 && reloadedConv.participant1.role === 'DEALER') {
        const showroom1 = await this.showroomRepo.findOne({
          where: { owner: { id: reloadedConv.participant1.id } },
        });
        if (showroom1) {
          reloadedConv.participant1.name = showroom1.name;
          if (showroom1.logo) {
            reloadedConv.participant1.avatar = showroom1.logo;
          }
        }
      }
      if (reloadedConv.participant2 && reloadedConv.participant2.role === 'DEALER') {
        const showroom2 = await this.showroomRepo.findOne({
          where: { owner: { id: reloadedConv.participant2.id } },
        });
        if (showroom2) {
          reloadedConv.participant2.name = showroom2.name;
          if (showroom2.logo) {
            reloadedConv.participant2.avatar = showroom2.logo;
          }
        }
      }
      return { message, conversation: reloadedConv };
    }

    return { message, conversation: updatedConv };
  }

  /**
   * تعليم جميع رسائل المحادثة كمقروءة للمستخدم الحالي
   */
  async markConversationAsRead(conversationId: string, userId: string) {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(conversationId)) {
      throw new NotFoundException('المحادثة غير موجودة');
    }

    const conv = await this.convRepo.findOne({ where: { id: conversationId } });
    if (!conv) throw new NotFoundException('المحادثة غير موجودة');

    await this.msgRepo
      .createQueryBuilder()
      .update(Message)
      .set({ isRead: true })
      .where('conversationId = :conversationId AND senderId != :userId AND isRead = false', {
        conversationId,
        userId,
      })
      .execute();

    const isParticipant1 = conv.participant1Id === userId;
    if (isParticipant1) {
      conv.unreadCount1 = 0;
    } else {
      conv.unreadCount2 = 0;
    }

    await this.convRepo.save(conv);
    return { success: true };
  }

  /**
   * إجمالي الرسائل غير المقروءة للمستخدم
   */
  async getTotalUnread(userId: string): Promise<number> {
    const convs = await this.convRepo.find({
      where: [{ participant1Id: userId }, { participant2Id: userId }],
    });

    return convs.reduce((sum, c) => {
      return sum + (c.participant1Id === userId ? c.unreadCount1 : c.unreadCount2);
    }, 0);
  }

  // ─── Cleanup ─────────────────────────────────────────────────

  /**
   * حذف الرسائل الأقدم من 30 يوم (يُستدعى من Cron)
   */
  async deleteOldMessages() {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 30);

    const result = await this.msgRepo.delete({ createdAt: LessThan(cutoffDate) });

    // تنظيف lastMessage في المحادثات التي قد تكون مرتبطة برسائل محذوفة
    await this.convRepo
      .createQueryBuilder()
      .update(Conversation)
      .set({
        lastMessageContent: null,
        lastMessageSenderId: null,
        lastMessageAt: null,
      })
      .where('lastMessageAt < :cutoffDate', { cutoffDate })
      .execute();

    return result.affected || 0;
  }
}
