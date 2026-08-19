import { Injectable, ConflictException, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserService } from '../user/user.service';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { InviteCodesService } from '../invite-codes/invite-codes.service';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'crypto';

@Injectable()
export class AuthService {
  private readonly MAX_LOGIN_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_MINUTES = 15;
  private readonly VERIFICATION_CODE_EXPIRY_MINUTES = 10;

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly inviteCodesService: InviteCodesService,
  ) {}

  async validateUser(username: string, password: string, ipAddress: string): Promise<any> {
    await this.checkAccountLock(username);

    const user = await this.userService.findByUsername(username);
    
    if (user && await bcrypt.compare(password, user.password)) {
      if (process.env.REQUIRE_EMAIL_VERIFICATION === 'true' && !user.isVerified) {
        await this.recordLoginAttempt(username, ipAddress, true);
        throw new UnauthorizedException('您的邮箱尚未验证，请先完成邮箱验证后再登录');
      }

      await this.recordLoginAttempt(username, ipAddress, true);
      await this.clearAccountLock(username);
      const { password, ...result } = user;
      return result;
    }

    await this.recordLoginAttempt(username, ipAddress, false);
    await this.handleFailedAttempt(username);
    
    return null;
  }

  private async checkAccountLock(username: string): Promise<void> {
    const lock = await this.prisma.accountLock.findFirst({
      where: { username, lockUntil: { gt: new Date() } },
    });

    if (lock) {
      const remainingTime = Math.ceil((lock.lockUntil.getTime() - Date.now()) / 60000);
      throw new UnauthorizedException(`Account locked. Please try again in ${remainingTime} minutes.`);
    }
  }

  private async recordLoginAttempt(username: string, ipAddress: string, success: boolean): Promise<void> {
    await this.prisma.loginAttempt.create({
      data: { username, ipAddress, success },
    });
  }

  private async handleFailedAttempt(username: string): Promise<void> {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentAttempts = await this.prisma.loginAttempt.count({
      where: {
        username,
        success: false,
        createdAt: { gt: oneHourAgo },
      },
    });

    if (recentAttempts >= this.MAX_LOGIN_ATTEMPTS) {
      const lockUntil = new Date(Date.now() + this.LOCKOUT_DURATION_MINUTES * 60 * 1000);
      
      await this.prisma.accountLock.deleteMany({ where: { username } });
      await this.prisma.accountLock.create({
        data: {
          username,
          lockUntil,
          isHourlyLimit: true,
        },
      });

      throw new UnauthorizedException(`Too many failed attempts. Account locked for ${this.LOCKOUT_DURATION_MINUTES} minutes.`);
    }
  }

  private async clearAccountLock(username: string): Promise<void> {
    await this.prisma.accountLock.deleteMany({
      where: { username },
    });
  }

  async login(user: any) {
    const payload = { username: user.username, sub: user.id, role: user.role };
    const accessToken = this.jwtService.sign(payload);
    const refreshToken = await this.generateRefreshToken(user.id);
    
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user,
    };
  }

  private async generateRefreshToken(userId: string): Promise<string> {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });

    const token = uuidv4();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        token,
        expiresAt,
      },
    });

    return token;
  }

  async refreshToken(refreshToken: string): Promise<{ access_token: string; refresh_token: string }> {
    const tokenRecord = await this.prisma.refreshToken.findUnique({ where: { token: refreshToken } });

    if (!tokenRecord) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (new Date() > tokenRecord.expiresAt) {
      await this.prisma.refreshToken.delete({ where: { token: refreshToken } });
      throw new UnauthorizedException('Refresh token has expired');
    }

    const user = await this.prisma.user.findUnique({ where: { id: tokenRecord.userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const payload = { username: user.username, sub: user.id, role: user.role };
    const newAccessToken = this.jwtService.sign(payload);

    // 轮换 refresh token：撤销旧 token，签发新 token（generateRefreshToken 会清理该用户旧记录）
    const newRefreshToken = await this.generateRefreshToken(user.id);

    return { access_token: newAccessToken, refresh_token: newRefreshToken };
  }

  async invalidateRefreshToken(userId: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
  }

  async invalidateRefreshTokenByToken(token: string): Promise<void> {
    await this.prisma.refreshToken.deleteMany({ where: { token } });
  }

  async register(createUserDto: CreateUserDto) {
    const existingUser = await this.userService.findByUsername(createUserDto.username);
    if (existingUser) {
      throw new ConflictException('Username already exists');
    }

    const existingEmail = await this.prisma.user.findFirst({
      where: { email: createUserDto.email, deletedAt: null },
    });
    if (existingEmail) {
      throw new ConflictException('Email already registered');
    }

    // 邀请码校验（配置 REQUIRE_INVITE_CODE=true 时必填）
    const requireInvite = process.env.REQUIRE_INVITE_CODE === 'true';
    if (requireInvite && !createUserDto.inviteCode) {
      throw new BadRequestException('请输入邀请码');
    }
    if (createUserDto.inviteCode) {
      const check = await this.inviteCodesService.validate(createUserDto.inviteCode);
      if (!check.valid) {
        throw new BadRequestException(check.message);
      }
    }

    const createdUser = await this.userService.create(createUserDto);
    const { password, ...user } = createdUser;

    if (createUserDto.inviteCode) {
      const consumed = await this.inviteCodesService.consume(createUserDto.inviteCode, createdUser.id);
      if (!consumed) {
        await this.userService.remove(createdUser.id);
        throw new BadRequestException('邀请码无效或已被使用');
      }
    }

    await this.generateEmailVerificationToken(user.id, user.email);

    return {
      user,
      message: '注册成功，验证码已发送到您的邮箱',
    };
  }

  private generateVerificationCode(): string {
    return String(Math.floor(100000 + Math.random() * 900000));
  }

  private hashVerificationCode(code: string): string {
    return createHash('sha256').update(code).digest('hex');
  }

  private async generateEmailVerificationToken(userId: string, email: string): Promise<void> {
    await this.prisma.emailVerificationToken.deleteMany({ where: { userId } });

    const expiresAt = new Date(Date.now() + this.VERIFICATION_CODE_EXPIRY_MINUTES * 60 * 1000);

    // 6位数字验证码，sha256 存储；hash 冲突（同一验证码）时重试
    for (let attempt = 0; attempt < 3; attempt++) {
      const code = this.generateVerificationCode();
      try {
        await this.prisma.emailVerificationToken.create({
          data: {
            userId,
            token: this.hashVerificationCode(code),
            expiresAt,
          },
        });

        await this.mailService.sendVerificationCode(email, code);
        return;
      } catch (error) {
        if (error?.code === 'P2002') {
          continue;
        }
        throw error;
      }
    }

    throw new BadRequestException('验证码生成失败，请稍后重试');
  }

  async verifyEmail(code: string): Promise<void> {
    const hashedCode = this.hashVerificationCode(code);
    const verificationToken = await this.prisma.emailVerificationToken.findUnique({ where: { token: hashedCode } });

    if (!verificationToken) {
      throw new BadRequestException('验证码无效或已过期');
    }

    if (new Date() > verificationToken.expiresAt) {
      await this.prisma.emailVerificationToken.delete({ where: { token: hashedCode } });
      throw new BadRequestException('验证码已过期，请重新获取');
    }

    await this.prisma.user.update({
      where: { id: verificationToken.userId },
      data: { isVerified: true },
    });

    await this.prisma.emailVerificationToken.delete({ where: { token: hashedCode } });
  }

  async resendVerificationEmail(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      return;
    }
    if (user.isVerified) {
      throw new BadRequestException('该邮箱已验证，无需重复验证');
    }
    await this.generateEmailVerificationToken(user.id, user.email);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findFirst({ where: { email, deletedAt: null } });
    if (!user) {
      return;
    }

    await this.prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

    const resetToken = uuidv4();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await this.prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token: resetToken,
        expiresAt,
      },
    });

    await this.mailService.sendPasswordResetEmail(user.email, resetToken);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const resetToken = await this.prisma.passwordResetToken.findUnique({ where: { token } });

    if (!resetToken) {
      throw new BadRequestException('Invalid or expired token');
    }

    if (new Date() > resetToken.expiresAt) {
      await this.prisma.passwordResetToken.delete({ where: { token } });
      throw new BadRequestException('Token has expired');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.user.update({
      where: { id: resetToken.userId },
      data: { password: hashedPassword },
    });

    await this.prisma.passwordResetToken.delete({ where: { token } });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  }
}