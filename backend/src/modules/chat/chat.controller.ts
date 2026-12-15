import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { AuthGuard } from '@nestjs/passport';

@Controller('chat')
@UseGuards(AuthGuard('jwt'))
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  /**
   * GET /chat/conversations
   * قائمة محادثاتي
   */
  @Get('conversations')
  getConversations(@Request() req) {
    return this.chatService.getConversations(req.user.id);
  }

  /**
   * GET /chat/unread
   * إجمالي الرسائل غير المقروءة
   */
  @Get('unread')
  async getTotalUnread(@Request() req) {
    const count = await this.chatService.getTotalUnread(req.user.id);
    return { count };
  }

  /**
   * POST /chat/conversations/start/:targetUserId
   * بدء أو استئناف محادثة
   */
  @Post('conversations/start/:targetUserId')
  startConversation(@Request() req, @Param('targetUserId') targetUserId: string) {
    console.log('[ChatController] startConversation targetUserId:', targetUserId, 'by userId:', req.user.id);
    return this.chatService.startOrGetConversation(req.user.id, targetUserId);
  }

  /**
   * GET /chat/conversations/:id/messages
   * رسائل محادثة مع Pagination
   */
  @Get('conversations/:id/messages')
  getMessages(
    @Request() req,
    @Param('id') id: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    console.log('[ChatController] getMessages conversationId:', id, 'userId:', req.user.id, 'page:', page, 'limit:', limit);
    return this.chatService.getMessages(
      id,
      req.user.id,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 30,
    );
  }

  /**
   * POST /chat/conversations/:id/messages
   * إرسال رسالة عبر REST (fallback عن WebSocket)
   */
  @Post('conversations/:id/messages')
  sendMessage(
    @Request() req,
    @Param('id') id: string,
    @Body() body: { content?: string; imageUrl?: string },
  ) {
    return this.chatService.sendMessage(id, req.user.id, body.content, body.imageUrl);
  }

  /**
   * PATCH /chat/conversations/:id/read
   * تعليم المحادثة كمقروءة
   */
  @Patch('conversations/:id/read')
  markAsRead(@Request() req, @Param('id') id: string) {
    return this.chatService.markConversationAsRead(id, req.user.id);
  }
}
