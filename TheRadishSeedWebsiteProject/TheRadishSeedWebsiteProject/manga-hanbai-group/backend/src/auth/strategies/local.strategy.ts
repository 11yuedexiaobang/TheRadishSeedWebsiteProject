import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';
import { Request } from 'express';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    super({ passReqToCallback: true });
  }

  async validate(req: Request, username: string, password: string): Promise<any> {
    const ipAddress = req.ip || req.connection?.remoteAddress || 'unknown';
    const user = await this.authService.validateUser(username, password, ipAddress);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return user;
  }
}