import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { ProjectModule } from './project/project.module';
import { ApplicationModule } from './application/application.module';
import { SubmissionModule } from './submission/submission.module';
import { MangaModule } from './manga/manga.module';
import { GatewayModule } from './gateway/gateway.module';
import { PrismaModule } from './prisma/prisma.module';
import { CommonModule } from './common/common.module';
import { HealthModule } from './health/health.module';
import { MailModule } from './mail/mail.module';
import { InviteCodesModule } from './invite-codes/invite-codes.module';
import { CarouselModule } from './carousel/carousel.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SettingsModule } from './settings/settings.module';
import { StatsModule } from './stats/stats.module';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { CsrfGuard } from './auth/csrf.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // 环境变量分层：优先加载 .env.<NODE_ENV>（如 .env.production），回退到 .env（本地开发）
      envFilePath: [`.env.${process.env.NODE_ENV || 'development'}`, '.env'],
    }),
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100,
    }]),
    PrismaModule,
    CommonModule,
    HealthModule,
    MailModule,
    AuthModule,
    UserModule,
    ProjectModule,
    ApplicationModule,
    SubmissionModule,
    MangaModule,
    GatewayModule,
    InviteCodesModule,
    CarouselModule,
    NotificationsModule,
    SettingsModule,
    StatsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: CsrfGuard,
    },
  ],
})
export class AppModule {}