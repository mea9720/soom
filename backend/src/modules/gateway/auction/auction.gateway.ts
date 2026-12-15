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
import { PlaceBidDTO } from '../../../shared/types';
import { BidsService } from '../../bids/bids.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: '/auctions',
})
export class AuctionGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('AuctionGateway');

  constructor(private readonly bidsService: BidsService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);

    // Set up disconnect listener on connection to calculate remaining room sizes
    client.on('disconnecting', () => {
      for (const roomName of client.rooms) {
        if (roomName.startsWith('auction_')) {
          const clients = (this.server as any).adapter.rooms.get(roomName);
          const size = clients ? clients.size : 0;
          const newSize = Math.max(0, size - 1);
          // Broadcast updated count to all other clients in the room
          client.to(roomName).emit('liveViewers', { count: newSize });
        }
      }
    });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinAuction')
  async handleJoinAuction(
    @ConnectedSocket() client: Socket,
    @MessageBody('auctionId') auctionId: string,
  ) {
    const roomName = `auction_${auctionId}`;
    client.join(roomName);
    this.logger.log(`Client ${client.id} joined ${roomName}`);
    
    // Broadcast new live viewers count
    const clients = (this.server as any).adapter.rooms.get(roomName);
    const numClients = clients ? clients.size : 0;
    this.server.to(roomName).emit('liveViewers', { count: numClients });
    
    // Emit current bid from DB
    const currentBid = await this.bidsService.getCurrentHighestBid(auctionId);
    client.emit('currentBid', { amount: currentBid });
  }

  @SubscribeMessage('leaveAuction')
  handleLeaveAuction(
    @ConnectedSocket() client: Socket,
    @MessageBody('auctionId') auctionId: string,
  ) {
    const roomName = `auction_${auctionId}`;
    client.leave(roomName);
    this.logger.log(`Client ${client.id} left ${roomName}`);

    // Broadcast updated live viewers count
    const clients = (this.server as any).adapter.rooms.get(roomName);
    const numClients = clients ? clients.size : 0;
    this.server.to(roomName).emit('liveViewers', { count: numClients });
  }

  @SubscribeMessage('placeBid')
  async handlePlaceBid(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { auctionId: string, amount: number, userId: string },
  ) {
    try {
      this.logger.log(`Received bid: ${payload.amount} for auction ${payload.auctionId}`);

      // Save bid to DB
      const bid = await this.bidsService.placeBid(payload.auctionId, payload.userId, payload.amount);

      // Broadcast the new high bid to everyone in the room
      this.server.to(`auction_${payload.auctionId}`).emit('bidUpdated', {
        auctionId: payload.auctionId,
        newBidAmount: payload.amount,
        bidderId: payload.userId,
        timestamp: new Date().toISOString(),
      });

      return { status: 'success', data: { amount: payload.amount } };
    } catch (error) {
      return { status: 'error', message: error.message || 'فشلت عملية المزايدة' };
    }
  }
}
