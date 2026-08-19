import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly from: string;

  constructor(private readonly configService: ConfigService) {
    this.from = this.configService.get<string>('MAIL_FROM') || 'noreply@example.com';
    const host = this.configService.get<string>('MAIL_HOST');
    const user = this.configService.get<string>('MAIL_USER');
    const pass = this.configService.get<string>('MAIL_PASS');

    if (!host || !user || !pass) {
      this.logger.warn(
        'SMTP 未配置（MAIL_HOST/MAIL_USER/MAIL_PASS 缺失），验证码邮件将输出到日志。',
      );
      this.transporter = null;
      return;
    }

    this.transporter = nodemailer.createTransport({
      host,
      port: parseInt(this.configService.get<string>('MAIL_PORT') || '465', 10),
      secure: this.configService.get<string>('MAIL_SECURE', 'true') !== 'false',
      auth: { user, pass },
    });
  }

  private escapeHtml(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /**
   * 发送邮箱验证码
   */
  async sendVerificationCode(to: string, code: string): Promise<void> {
    const html = `
      <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="margin-top: 0;">萝卜子汉化组</h2>
        <p>您的邮箱验证码是：</p>
        <p style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #e91e63;">${this.escapeHtml(code)}</p>
        <p>验证码 10 分钟内有效，请勿泄露给他人。</p>
        <p style="color: #999; font-size: 12px;">如果您没有注册萝卜子汉化组，请忽略此邮件。</p>
      </div>
    `;

    await this.sendMail(to, '萝卜子汉化组 - 邮箱验证码', html, code);
  }

  /**
   * 发送密码重置邮件（含重置链接）
   */
  async sendPasswordResetEmail(to: string, token: string): Promise<void> {
    const frontendOrigin = this.configService.get<string>('FRONTEND_ORIGIN') || 'http://localhost:3000';
    const resetUrl = `${frontendOrigin}/reset-password?token=${encodeURIComponent(token)}`;

    const html = `
      <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #eee; border-radius: 8px;">
        <h2 style="margin-top: 0;">萝卜子汉化组</h2>
        <p>我们收到了您的密码重置请求：</p>
        <p style="text-align: center; margin: 24px 0;">
          <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #e91e63; color: #fff; text-decoration: none; border-radius: 8px;">重置密码</a>
        </p>
        <p>链接 15 分钟内有效。如果不是您本人操作，请忽略此邮件。</p>
        <p style="color: #999; font-size: 12px;">若按钮无法点击，请复制以下地址到浏览器：${resetUrl}</p>
      </div>
    `;

    await this.sendMail(to, '萝卜子汉化组 - 重置密码', html);
  }

  private async sendMail(to: string, subject: string, html: string, devCode?: string): Promise<void> {
    if (!this.transporter) {
      this.logger.log(`[SMTP 未配置] to=${to} subject=${subject}${devCode ? ` 验证码: ${devCode}` : ''}`);
      return;
    }

    try {
      await this.transporter.sendMail({
        from: this.from,
        to,
        subject,
        html,
      });
      this.logger.log(`邮件已发送: to=${to} subject=${subject}`);
    } catch (error) {
      // 邮件发送失败不阻断业务（注册/验证码仍可继续），记录日志便于排查
      this.logger.error(`邮件发送失败: to=${to} subject=${subject}${devCode ? ` 验证码: ${devCode}` : ''}`, error);
    }
  }
}
