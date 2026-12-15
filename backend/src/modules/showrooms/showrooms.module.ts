import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Showroom } from './showroom.entity';
import { User } from '../users/user.entity';
import { ShowroomsService } from './showrooms.service';
import { ShowroomsController } from './showrooms.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Showroom, User])],
  controllers: [ShowroomsController],
  providers: [ShowroomsService],
  exports: [ShowroomsService],
})
export class ShowroomsModule {}
