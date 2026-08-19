import { Controller, Post, UseInterceptors, UploadedFile, UploadedFiles, UseGuards, BadRequestException } from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { FileUploadService } from './file-upload.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

@Controller('upload')
@UseGuards(JwtAuthGuard)
export class UploadController {
  constructor(private readonly fileUploadService: FileUploadService) {}

  @Post('image')
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const service = new FileUploadService();
          cb(null, service.generateFileName(file.originalname));
        },
      }),
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    try {
      this.fileUploadService.validateFile(file);
      return {
        url: `/uploads/${file.filename}`,
        filename: file.filename,
        size: file.size,
      };
    } catch (error) {
      this.fileUploadService.removeUploadedFiles([file]);
      throw error;
    }
  }

  @Post('files')
  @UseInterceptors(
    FilesInterceptor('files', 5, {
      storage: diskStorage({
        destination: './uploads',
        filename: (req, file, cb) => {
          const service = new FileUploadService();
          cb(null, service.generateFileName(file.originalname));
        },
      }),
      limits: { fileSize: MAX_FILE_SIZE },
    }),
  )
  async uploadFiles(@UploadedFiles() files: Express.Multer.File[]) {
    try {
      this.fileUploadService.validateFiles(files);
      return {
        files: files.map((file) => ({
          url: `/uploads/${file.filename}`,
          filename: file.filename,
          originalName: file.originalname,
          size: file.size,
        })),
      };
    } catch (error) {
      this.fileUploadService.removeUploadedFiles(files);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException('文件上传失败');
    }
  }
}
