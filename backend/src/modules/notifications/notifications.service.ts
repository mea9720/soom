import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './notification.entity';
import { User } from '../users/user.entity';
import { NotificationsGateway } from './notifications.gateway';
import axios from 'axios';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('NotificationsService');

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly gateway: NotificationsGateway,
  ) {}

  async createNotification(
    userId: string | null,
    title: string,
    message: string,
    type: string,
    isAdminNotify: boolean,
    metadata?: any,
  ): Promise<Notification> {
    this.logger.log(
      `Creating notification: "${title}" for user: ${userId}, isAdminNotify: ${isAdminNotify}, metadata: ${JSON.stringify(metadata)}`,
    );

    // 1. Create and Save Notification in database
    const notification = this.notificationRepository.create({
      title,
      message,
      type,
      isAdminNotify,
      metadata,
      user: userId ? ({ id: userId } as any) : null,
    });

    const savedNotification = await this.notificationRepository.save(notification);

    // 2. Emit real-time WebSocket alert
    const eventPayload = {
      id: savedNotification.id,
      title: savedNotification.title,
      message: savedNotification.message,
      type: savedNotification.type,
      isAdminNotify: savedNotification.isAdminNotify,
      createdAt: savedNotification.createdAt.toISOString(),
      isRead: savedNotification.isRead,
      metadata: savedNotification.metadata,
    };

    if (isAdminNotify) {
      // Emit to all connected admins
      this.gateway.server.to('admins').emit('newNotification', eventPayload);
      this.logger.log(`Emitted live admin notification: ${savedNotification.id}`);
    }

    if (userId) {
      // Emit to the specific user's private room
      const userRoom = `user_${userId}`;
      this.gateway.server.to(userRoom).emit('newNotification', eventPayload);
      this.logger.log(`Emitted live user notification to room ${userRoom}: ${savedNotification.id}`);

      // 3. Dispatch native Expo push notification asynchronously
      this.sendExpoPushNotification(userId, title, message, eventPayload);
    } else if (isAdminNotify) {
      // Admin native push alerts: find all admins with pushToken
      this.sendAdminPushNotifications(title, message, eventPayload);
    }

    return savedNotification;
  }

  // Retrieve notifications depending on user role
  async getNotificationsForUser(userId: string, isAdmin: boolean): Promise<Notification[]> {
    if (isAdmin) {
      // Admins get administrative broadcasts plus their own personal notifications
      return this.notificationRepository.find({
        where: [{ isAdminNotify: true }, { user: { id: userId } }],
        order: { createdAt: 'DESC' },
        relations: ['user'],
      });
    }

    // Normal users get only their own notifications
    return this.notificationRepository.find({
      where: { user: { id: userId }, isAdminNotify: false },
      order: { createdAt: 'DESC' },
    });
  }

  async markAsRead(id: string, userId: string, isAdmin: boolean): Promise<Notification> {
    const query = this.notificationRepository.createQueryBuilder('n')
      .leftJoinAndSelect('n.user', 'user')
      .where('n.id = :id', { id });

    const notification = await query.getOne();
    if (!notification) {
      throw new Error('الإشعار غير موجود');
    }

    // Security check: ensure user owns the notification or they are admin for admin broadcasts
    if (notification.isAdminNotify && !isAdmin) {
      throw new Error('غير مصرح لك بتعديل هذا الإشعار');
    }
    if (!notification.isAdminNotify && notification.user?.id !== userId) {
      throw new Error('غير مصرح لك بتعديل هذا الإشعار');
    }

    notification.isRead = true;
    return this.notificationRepository.save(notification);
  }

  async markAllAsRead(userId: string, isAdmin: boolean): Promise<void> {
    if (isAdmin) {
      // Mark all admin broadcasts and own user notifications as read
      const adminNotifs = await this.notificationRepository.find({
        where: [{ isAdminNotify: true, isRead: false }, { user: { id: userId }, isRead: false }],
      });
      for (const n of adminNotifs) {
        n.isRead = true;
      }
      await this.notificationRepository.save(adminNotifs);
    } else {
      // Mark all own notifications as read
      const userNotifs = await this.notificationRepository.find({
        where: { user: { id: userId }, isRead: false },
      });
      for (const n of userNotifs) {
        n.isRead = true;
      }
      await this.notificationRepository.save(userNotifs);
    }
  }

  // Helper to fetch user pushToken and perform async HTTP push request
  async sendExpoPushNotification(
    userId: string,
    title: string,
    body: string,
    data: any,
  ): Promise<void> {
    try {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      if (!user || !user.pushToken) return;

      this.logger.log(`Dispatching Expo push notification to user ${userId} token: ${user.pushToken}`);
      await axios.post(
        'https://exp.host/--/api/v2/push/send',
        {
          to: user.pushToken,
          sound: 'default',
          title,
          body,
          data,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'accept-encoding': 'gzip, deflate',
          },
        },
      );
    } catch (error) {
      this.logger.error(`Failed to send Expo push notification to user ${userId}:`, error.message);
    }
  }

  // Helper to notify all registered admin devices
  private async sendAdminPushNotifications(
    title: string,
    body: string,
    data: any,
  ): Promise<void> {
    try {
      // Find all admins with a push token
      const admins = await this.userRepository.find({
        where: { role: 'ADMIN' as any },
      });
      const pushTokens = admins.map(a => a.pushToken).filter(t => !!t);

      if (pushTokens.length === 0) return;

      this.logger.log(`Dispatching Expo push notifications to ${pushTokens.length} admin devices`);
      
      const pushRequests = pushTokens.map(token => 
        axios.post(
          'https://exp.host/--/api/v2/push/send',
          {
            to: token,
            sound: 'default',
            title,
            body,
            data,
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'accept-encoding': 'gzip, deflate',
            },
          },
        )
      );

      await Promise.all(pushRequests);
    } catch (error) {
      this.logger.error('Failed to send admin push notifications:', error.message);
    }
  }
}
