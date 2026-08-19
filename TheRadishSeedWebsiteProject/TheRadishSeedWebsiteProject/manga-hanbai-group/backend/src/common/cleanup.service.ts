import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/**
 * 定期清理过期数据：
 * - 过期的 RefreshToken
 * - 过期的 AccountLock
 * - 超过保留期的 LoginAttempt（默认保留 7 天）
 */
@Injectable()
export class CleanupService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CleanupService.name);
  private timer: NodeJS.Timeout | null = null;

  private readonly CLEANUP_INTERVAL_MS = 60 * 60 * 1000; // 每小时
  private readonly LOGIN_ATTEMPT_RETENTION_DAYS = 7;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.runCleanup();
    this.timer = setInterval(() => this.runCleanup(), this.CLEANUP_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  private async runCleanup() {
    const now = new Date();
    const cutoff = new Date(Date.now() - this.LOGIN_ATTEMPT_RETENTION_DAYS * 24 * 60 * 60 * 1000);

    try {
      const [refreshDeleted, lockDeleted, attemptsDeleted] = await Promise.all([
        this.prisma.refreshToken.deleteMany({ where: { expiresAt: { lt: now } } }),
        this.prisma.accountLock.deleteMany({ where: { lockUntil: { lt: now } } }),
        this.prisma.loginAttempt.deleteMany({ where: { createdAt: { lt: cutoff } } }),
      ]);

      if (refreshDeleted.count + lockDeleted.count + attemptsDeleted.count > 0) {
        this.logger.log(
          `数据清理完成: refresh=${refreshDeleted.count} lock=${lockDeleted.count} loginAttempt=${attemptsDeleted.count}`,
        );
      }
    } catch (error) {
      this.logger.error('数据清理失败', error);
    }
  }
}
