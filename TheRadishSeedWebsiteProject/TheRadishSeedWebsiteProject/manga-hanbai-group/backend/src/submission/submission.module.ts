import { Module } from '@nestjs/common';
import { SubmissionService } from './submission.service';
import { SubmissionController } from './submission.controller';
import { PrismaService } from '../prisma/prisma.service';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
  controllers: [SubmissionController],
  providers: [SubmissionService, PrismaService, RolesGuard],
  exports: [SubmissionService],
})
export class SubmissionModule {}