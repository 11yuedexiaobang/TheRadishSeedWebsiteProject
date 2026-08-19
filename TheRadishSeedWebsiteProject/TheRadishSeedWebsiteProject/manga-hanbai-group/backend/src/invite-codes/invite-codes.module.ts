import { Module } from '@nestjs/common';
import { InviteCodesService } from './invite-codes.service';
import { InviteCodesController } from './invite-codes.controller';
import { PrismaService } from '../prisma/prisma.service';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
  controllers: [InviteCodesController],
  providers: [InviteCodesService, PrismaService, RolesGuard],
  exports: [InviteCodesService],
})
export class InviteCodesModule {}
