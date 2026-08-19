import { Injectable } from '@nestjs/common';
import * as sanitizeHtml from 'sanitize-html';

@Injectable()
export class XssService {
  private readonly allowedTags = [
    'b', 'i', 'u', 'strong', 'em', 'span', 'p', 'br',
    'a', 'img', 'ul', 'ol', 'li', 'blockquote', 'code',
  ];

  sanitize(input: string): string {
    if (!input) return input;
    return sanitizeHtml(input, {
      allowedTags: this.allowedTags,
      allowedAttributes: {
        a: ['href', 'target', 'rel'],
        img: ['src', 'alt', 'title'],
        span: ['class'],
        code: ['class'],
      },
      allowedSchemes: ['http', 'https', 'mailto'],
      allowedSchemesByTag: {
        img: ['http', 'https'],
      },
      // sanitize-html 默认行为（无需显式配置）：
      // - 过滤所有 on* 事件属性（onclick/onerror/...）
      // - 过滤 javascript: 等非白名单协议
      // - 过滤 <script>/<style> 等非白名单标签
    });
  }

  stripTags(input: string): string {
    if (!input) return input;
    return sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} });
  }

  escapeHtml(input: string): string {
    if (!input) return input;
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
