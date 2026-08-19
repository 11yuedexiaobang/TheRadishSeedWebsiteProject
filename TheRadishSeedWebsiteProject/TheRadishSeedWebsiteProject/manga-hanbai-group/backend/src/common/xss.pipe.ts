import { Injectable, PipeTransform, ArgumentMetadata } from '@nestjs/common';
import { XssService } from './xss.service';

@Injectable()
export class XssPipe implements PipeTransform {
  private readonly SENSITIVE_FIELDS = [
    'password',
    'confirmPassword',
    'currentPassword',
    'newPassword',
    'token',
    'url',      // 避免破坏 URL（& 转义会导致链接失效）
    'avatar',
    'cover',
  ];

  constructor(private readonly xssService: XssService) {}

  transform(value: any, metadata: ArgumentMetadata) {
    if (typeof value === 'string') {
      return this.xssService.sanitize(value);
    }
    if (value && typeof value === 'object') {
      return this.sanitizeObject(value);
    }
    return value;
  }

  private isSensitiveField(key: string): boolean {
    const normalized = key.toLowerCase();
    return this.SENSITIVE_FIELDS.some((field) => normalized.includes(field));
  }

  private sanitizeObject(obj: any): any {
    // 数组保持数组结构（逐个元素清理），避免被转成对象
    if (Array.isArray(obj)) {
      return obj.map((item) => {
        if (typeof item === 'string') {
          return this.xssService.sanitize(item);
        }
        if (item && typeof item === 'object') {
          return this.sanitizeObject(item);
        }
        return item;
      });
    }

    const sanitized: any = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        const value = obj[key];
        if (this.isSensitiveField(key)) {
          sanitized[key] = value;
        } else if (typeof value === 'string') {
          sanitized[key] = this.xssService.sanitize(value);
        } else if (value && typeof value === 'object') {
          sanitized[key] = this.sanitizeObject(value);
        } else {
          sanitized[key] = value;
        }
      }
    }
    return sanitized;
  }
}