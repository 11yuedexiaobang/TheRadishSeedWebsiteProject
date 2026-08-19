import { Module } from '@nestjs/common';
import { Gateway } from './gateway';
import { PrismaService } from '../prisma/prisma.service';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || '15m' },
    }),
  ],
  providers: [Gateway, PrismaService],
  exports: [Gateway],
})
export class GatewayModule {}
