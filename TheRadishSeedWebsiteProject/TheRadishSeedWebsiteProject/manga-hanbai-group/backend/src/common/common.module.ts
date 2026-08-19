import { Module } from '@nestjs/common';
import { XssService } from './xss.service';
import { XssPipe } from './xss.pipe';
import { FileUploadService } from './file-upload.service';
import { UploadController } from './upload.controller';
import { CleanupService } from './cleanup.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [UploadController],
  providers: [XssService, XssPipe, FileUploadService, CleanupService, PrismaService],
  exports: [XssService, XssPipe, FileUploadService],
})
export class CommonModule {}