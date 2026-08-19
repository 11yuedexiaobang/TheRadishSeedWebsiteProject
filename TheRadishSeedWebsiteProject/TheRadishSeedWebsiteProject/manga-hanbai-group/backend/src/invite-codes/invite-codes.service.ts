import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InviteCodesService {
  constructor(private readonly prisma: PrismaService) {}

  private generateCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  async generate(count: number, createdByUserId: string) {
    const codes: string[] = [];
    let attempts = 0;
    while (codes.length < count && attempts < count * 20) {
      attempts++;
      const code = this.generateCode();
      try {
        await this.prisma.inviteCode.create({
          data: { code, createdByUserId },
        });
        codes.push(code);
      } catch (error) {
        if (error?.code !== 'P2002') {
          throw error;
        }
      }
    }
    if (codes.length === 0) {
      throw new BadRequestException('邀请码生成失败，请重试');
    }
    return { codes, count: codes.length };
  }

  async findAll(page: number = 1, limit: number = 20) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const [data, total] = await Promise.all([
      this.prisma.inviteCode.findMany({
        skip,
        take: l,
        include: { usedByUser: { select: { id: true, username: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.inviteCode.count(),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async remove(id: string) {
    const existing = await this.prisma.inviteCode.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('邀请码不存在');
    }
    return this.prisma.inviteCode.delete({ where: { id } });
  }

  async validate(code: string) {
    const record = await this.prisma.inviteCode.findUnique({ where: { code } });
    if (!record) {
      return { valid: false, message: '邀请码不存在' };
    }
    if (record.isUsed) {
      return { valid: false, message: '邀请码已被使用' };
    }
    if (record.expiresAt && record.expiresAt < new Date()) {
      return { valid: false, message: '邀请码已过期' };
    }
    return { valid: true, message: '邀请码有效' };
  }

  /** 原子消费邀请码：仅当有效且未使用时置为已用，返回是否成功 */
  async consume(code: string, userId: string): Promise<boolean> {
    const result = await this.prisma.inviteCode.updateMany({
      where: {
        code,
        isUsed: false,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      data: { isUsed: true, usedByUserId: userId, usedAt: new Date() },
    });
    return result.count === 1;
  }
}
