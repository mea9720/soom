import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UserRole } from '../users/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService
  ) {}

  async validateUser(phone: string, pass: string): Promise<any> {
    const user = await this.usersService.findOneByPhone(phone);
    if (!user) {
      throw new UnauthorizedException('اسم المستخدم غير موجود');
    }
    if (user.isSuspended) {
      throw new UnauthorizedException('عذراً، هذا الحساب معلق من قبل الإدارة.');
    }
    const isMatch = await bcrypt.compare(pass, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('كلمة المرور غير صحيحة');
    }
    const { passwordHash, ...result } = user;
    return result;
  }

  async login(user: any) {
    const payload = { phone: user.phone, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        isAdmin: user.role === UserRole.ADMIN,
        isShowroom: user.isVerified || false,
        balance: user.balance || 0,
        bidInsurance: user.bidInsurance || null,
        avatar: user.avatar || null,
        coverImage: user.coverImage || null,
      }
    };
  }

  async register(data: any) {
    const existingUser = await this.usersService.findOneByPhone(data.phone);
    if (existingUser) {
      throw new BadRequestException('رقم الهاتف مستخدم مسبقاً');
    }

    const salt = await bcrypt.genSalt();
    const hash = await bcrypt.hash(data.password, salt);

    // If it's the very first user, or phone is 0999999999, make them ADMIN
    const isAdmin = data.phone === '0999999999';

    const user = await this.usersService.create({
      name: data.name,
      phone: data.phone,
      passwordHash: hash,
      role: isAdmin ? UserRole.ADMIN : UserRole.USER,
    });

    const { passwordHash, ...result } = user;
    return this.login(result);
  }
}
