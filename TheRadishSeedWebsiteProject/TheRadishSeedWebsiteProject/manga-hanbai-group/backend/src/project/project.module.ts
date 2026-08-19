import { Module } from '@nestjs/common';
import { ProjectService } from './project.service';
import { ProjectController } from './project.controller';
import { PrismaService } from '../prisma/prisma.service';
import { RolesGuard } from '../auth/guards/roles.guard';

@Module({
  controllers: [ProjectController],
  providers: [ProjectService, PrismaService, RolesGuard],
  exports: [ProjectService],
})
export class ProjectModule {}