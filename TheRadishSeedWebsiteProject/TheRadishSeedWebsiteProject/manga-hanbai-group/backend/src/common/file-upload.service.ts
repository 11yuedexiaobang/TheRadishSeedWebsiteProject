import { Injectable, BadRequestException } from '@nestjs/common';
import { extname } from 'path';
import * as fs from 'fs';

@Injectable()
export class FileUploadService {
  private readonly allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.zip'];
  private readonly allowedMimeTypes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf', 'application/zip', 'application/x-zip-compressed',
  ];
  private readonly maxFileSize = 10 * 1024 * 1024;
  private readonly maxFiles = 5;

  validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new BadRequestException('未收到文件');
    }

    const extension = extname(file.originalname).toLowerCase();
    if (!this.allowedExtensions.includes(extension)) {
      throw new BadRequestException(`不支持的文件类型: ${extension || '未知'}。允许: ${this.allowedExtensions.join(', ')}`);
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(`非法的 MIME 类型: ${file.mimetype}`);
    }

    if (file.size > this.maxFileSize) {
      throw new BadRequestException(`文件超过大小上限 ${this.maxFileSize / 1024 / 1024}MB`);
    }
  }

  validateFiles(files: Express.Multer.File[]): void {
    if (!files || files.length === 0) {
      throw new BadRequestException('未收到文件');
    }
    if (files.length > this.maxFiles) {
      throw new BadRequestException(`一次最多上传 ${this.maxFiles} 个文件`);
    }
    for (const file of files) {
      this.validateFile(file);
    }
  }

  removeUploadedFiles(files: Express.Multer.File[]): void {
    for (const file of files || []) {
      try {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      } catch {
        // 忽略清理失败
      }
    }
  }

  generateFileName(originalName: string): string {
    const extension = extname(originalName);
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 15);
    return `${timestamp}-${random}${extension}`;
  }
}
