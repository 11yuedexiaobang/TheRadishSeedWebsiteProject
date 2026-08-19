import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export const DEFAULT_SETTINGS = {
  siteName: '萝卜子汉化组',
  siteDescription: '专注于优质漫画汉化的团队',
  joinQrImageUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=http%3A%2F%2Flocalhost%3A3000',
} as const;

export type PublicSettings = {
  siteName: string;
  siteDescription: string;
  joinQrImageUrl: string;
};

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublic(): Promise<PublicSettings> {
    const rows = await this.prisma.setting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return {
      siteName: map.get('siteName') || DEFAULT_SETTINGS.siteName,
      siteDescription: map.get('siteDescription') || DEFAULT_SETTINGS.siteDescription,
      joinQrImageUrl: map.get('joinQrImageUrl') || DEFAULT_SETTINGS.joinQrImageUrl,
    };
  }

  async update(dto: Partial<PublicSettings>) {
    const entries: [string, string][] = [];
    if (dto.siteName !== undefined) entries.push(['siteName', dto.siteName]);
    if (dto.siteDescription !== undefined) entries.push(['siteDescription', dto.siteDescription]);
    if (dto.joinQrImageUrl !== undefined) entries.push(['joinQrImageUrl', dto.joinQrImageUrl]);

    for (const [key, value] of entries) {
      await this.prisma.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }

    return this.getPublic();
  }
}
