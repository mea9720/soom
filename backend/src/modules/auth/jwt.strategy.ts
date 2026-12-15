import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private usersService: UsersService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: 'super-secret-key-soom-2026',
    });
  }

  async validate(payload: any) {
    const user = await this.usersService.findOneById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('المستخدم غير موجود');
    }
    if (user.isSuspended) {
      throw new UnauthorizedException('عذراً، هذا الحساب معلق من قبل الإدارة.');
    }
    // Resolve authorization from the current database record so role changes
    // take effect immediately, even for tokens issued before the change.
    return { id: user.id, userId: user.id, phone: user.phone, role: user.role };
  }
}
