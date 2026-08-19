import { Module } from '@nestjs/common';
import { ApplicationService } from './application.service';
import { ApplicationController } from './application.controller';
import { PrismaService } from '../prisma/prisma.service';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
  controllers: [ApplicationController],
  providers: [ApplicationService, PrismaService, RolesGuard],
  exports: [ApplicationService],
})
export class ApplicationModule {}