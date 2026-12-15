import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { Showroom, ShowroomStatus } from './showroom.entity';
import { User, UserRole } from '../users/user.entity';

@Injectable()
export class ShowroomsService {
  constructor(
    @InjectRepository(Showroom)
    private readonly showroomsRepository: Repository<Showroom>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async createShowroomRequest(userId: string, data: any): Promise<Showroom> {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const existing = await this.showroomsRepository.findOne({ where: { owner: { id: userId } } });
    if (existing) {
      throw new BadRequestException('You already have a showroom request or an active showroom.');
    }

    const showroom = new Showroom();
    showroom.name = data.name;
    showroom.commercialRegister = data.commercialRegister;
    showroom.location = data.location;
    showroom.owner = user;
    showroom.status = ShowroomStatus.PENDING;

    return this.showroomsRepository.save(showroom);
  }

  async getMyShowroom(userId: string): Promise<Showroom> {
    const showroom = await this.showroomsRepository.findOne({
      where: { owner: { id: userId } },
      relations: ['owner', 'cars'],
    });
    if (!showroom) {
      throw new NotFoundException('Showroom not found for this user');
    }
    return showroom;
  }

  async updateMyShowroom(userId: string, data: any): Promise<Showroom> {
    const showroom = await this.getMyShowroom(userId);
    if (data.coverImage !== undefined) showroom.coverImage = data.coverImage;
    if (data.logo !== undefined) showroom.logo = data.logo;
    
    if (data.name !== undefined && data.name !== showroom.name) {
      // Check monthly restriction
      if (showroom.lastNameChangeDate) {
        const nextAllowedDate = new Date(showroom.lastNameChangeDate);
        nextAllowedDate.setDate(nextAllowedDate.getDate() + 30);
        if (new Date() < nextAllowedDate) {
          const diffTime = Math.abs(nextAllowedDate.getTime() - new Date().getTime());
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          throw new BadRequestException(
            `عذراً، يمكنك تغيير اسم المعرض مرة واحدة كل 30 يوماً فقط. يرجى الانتظار ${diffDays} يوم لتتمكن من التغيير مجدداً.`
          );
        }
      }
      showroom.name = data.name;
      showroom.lastNameChangeDate = new Date();
    }
    
    if (data.description !== undefined) showroom.description = data.description;
    if (data.location !== undefined) showroom.location = data.location;
    return this.showroomsRepository.save(showroom);
  }

  async getShowroomById(id: string): Promise<Showroom> {
    const showroom = await this.showroomsRepository.findOne({
      where: { id, status: ShowroomStatus.APPROVED },
      relations: ['owner'],
    });
    if (!showroom) {
      throw new NotFoundException('Showroom not found or not approved');
    }
    return showroom;
  }

  async getAllApprovedShowrooms(): Promise<Showroom[]> {
    return this.showroomsRepository.find({
      where: { status: ShowroomStatus.APPROVED },
      relations: ['owner'],
      order: { createdAt: 'DESC' },
    });
  }

  // Admin Methods
  async getAllShowroomRequests(): Promise<Showroom[]> {
    return this.showroomsRepository.find({
      where: { status: Not(ShowroomStatus.APPROVED) },
      relations: ['owner'],
      order: { createdAt: 'DESC' },
    });
  }

  async getAllShowroomsForAdmin(): Promise<Showroom[]> {
    return this.showroomsRepository.find({
      relations: ['owner'],
      order: { createdAt: 'DESC' },
    });
  }

  async getShowroomByIdForAdmin(id: string): Promise<Showroom> {
    const showroom = await this.showroomsRepository.findOne({
      where: { id },
      relations: ['owner'],
    });
    if (!showroom) throw new NotFoundException('Showroom not found');
    return showroom;
  }


  async approveShowroom(id: string): Promise<Showroom> {
    const showroom = await this.showroomsRepository.findOne({ where: { id }, relations: ['owner'] });
    if (!showroom) throw new NotFoundException('Showroom not found');

    showroom.status = ShowroomStatus.APPROVED;
    await this.showroomsRepository.save(showroom);

    // Update user role to DEALER and mark as verified
    const user = showroom.owner;
    if (user && user.role !== UserRole.ADMIN) {
      user.role = UserRole.DEALER;
      user.isVerified = true;
      await this.usersRepository.save(user);
    }

    return showroom;
  }

  async rejectShowroom(id: string): Promise<Showroom> {
    const showroom = await this.showroomsRepository.findOne({ where: { id } });
    if (!showroom) throw new NotFoundException('Showroom not found');

    showroom.status = ShowroomStatus.REJECTED;
    return this.showroomsRepository.save(showroom);
  }
}
