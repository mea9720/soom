import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { ChatService } from '../../chat/chat.service';
import { NotificationsService } from '../../notifications/notifications.service';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger('ChatGateway');

  // خريطة userId → socketId لتوجيه الرسائل للمستخدم المناسب
  private readonly userSocketMap = new Map<string, string>();

  constructor(
    private readonly chatService: ChatService,
    private readonly notificationsService: NotificationsService,
  ) {}

  handleConnection(client: Socket) {
    this.logger.log(`[Chat] Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    // إزالة المستخدم من الخريطة عند قطع الاتصال
    for (const [userId, socketId] of this.userSocketMap.entries()) {
      if (socketId === client.id) {
        this.userSocketMap.delete(userId);
        this.logger.log(`[Chat] User ${userId} disconnected`);
        break;
      }
    }
  }

  /**
   * المستخدم ينضم لغرفته الخاصة user_<id>
   */
  @SubscribeMessage('joinChat')
  handleJoinChat(
    @ConnectedSocket() client: Socket,
    @MessageBody('userId') userId: string,
  ) {
    const room = `user_${userId}`;
    client.join(room);
    this.userSocketMap.set(userId, client.id);
    this.logger.log(`[Chat] User ${userId} joined room ${room}`);
  }

  /**
   * إرسال رسالة في الوقت الفعلي
   */
  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      conversationId: string;
      senderId: string;
      receiverId: string;
      content?: string;
      imageUrl?: string;
    },
  ) {
    try {
      const { message, conversation } = await this.chatService.sendMessage(
        payload.conversationId,
        payload.senderId,
        payload.content,
        payload.imageUrl,
      );

      const eventPayload = { message, conversation };

      // إرسال الرسالة للمُرسِل
      const senderRoom = `user_${payload.senderId}`;
      this.server.to(senderRoom).emit('newMessage', eventPayload);

      // إرسال الرسالة للمُستقبِل
      const receiverRoom = `user_${payload.receiverId}`;
      this.server.to(receiverRoom).emit('newMessage', eventPayload);

      // إرسال تحديث عداد غير المقروء للمُستقبِل
      const unreadTotal = await this.chatService.getTotalUnread(payload.receiverId);
      this.server.to(receiverRoom).emit('unreadCount', { count: unreadTotal });

      // Push Notification إذا كان المُستقبِل غير متصل (بدون تخزين في قاعدة الإشعارات العامة)
      const isReceiverOnline = this.userSocketMap.has(payload.receiverId);
      if (!isReceiverOnline) {
        const preview = payload.imageUrl ? '📷 أرسل لك صورة' : (payload.content || '');
        await this.notificationsService.sendExpoPushNotification(
          payload.receiverId,
          '💬 رسالة جديدة',
          preview.length > 80 ? preview.substring(0, 80) + '...' : preview,
          { conversationId: payload.conversationId, type: 'chat' },
        ).catch(() => {});
      }

      return { status: 'success' };
    } catch (error) {
      this.logger.error(`[Chat] sendMessage error: ${error.message}`);
      return { status: 'error', message: error.message };
    }
  }

  /**
   * تعليم المحادثة كمقروءة وإخبار المُرسِل الأصلي
   */
  @SubscribeMessage('markRead')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { conversationId: string; userId: string; otherUserId: string },
  ) {
    await this.chatService.markConversationAsRead(payload.conversationId, payload.userId);

    // إخبار الطرف الآخر أن رسائله قُرئت
    const otherRoom = `user_${payload.otherUserId}`;
    this.server.to(otherRoom).emit('messageRead', {
      conversationId: payload.conversationId,
      readAt: new Date().toISOString(),
    });

    // إرسال تحديث عداد غير المقروء للمستخدم الذي علم كمقروء لمزامنة العداد الفوري
    const unreadTotal = await this.chatService.getTotalUnread(payload.userId);
    const userRoom = `user_${payload.userId}`;
    this.server.to(userRoom).emit('unreadCount', { count: unreadTotal });

    return { status: 'success' };
  }

  /**
   * مؤشر "يكتب..."
   */
  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() payload: { conversationId: string; senderId: string; receiverId: string },
  ) {
    const receiverRoom = `user_${payload.receiverId}`;
    this.server.to(receiverRoom).emit('typing', {
      conversationId: payload.conversationId,
      senderId: payload.senderId,
    });
  }

  @SubscribeMessage('stopTyping')
  handleStopTyping(
    @MessageBody() payload: { conversationId: string; senderId: string; receiverId: string },
  ) {
    const receiverRoom = `user_${payload.receiverId}`;
    this.server.to(receiverRoom).emit('stopTyping', {
      conversationId: payload.conversationId,
      senderId: payload.senderId,
    });
  }
}
