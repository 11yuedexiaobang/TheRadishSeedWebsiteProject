import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CarouselService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllActive() {
    return this.prisma.carouselItem.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findAllAdmin(page: number = 1, limit: number = 20) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const [data, total] = await Promise.all([
      this.prisma.carouselItem.findMany({
        skip,
        take: l,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.carouselItem.count(),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async create(dto: { title?: string; imageUrl: string; linkUrl?: string; sortOrder?: number }) {
    return this.prisma.carouselItem.create({
      data: {
        title: dto.title,
        imageUrl: dto.imageUrl,
        linkUrl: dto.linkUrl,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async update(id: string, dto: { title?: string; imageUrl?: string; linkUrl?: string; sortOrder?: number; isActive?: boolean }) {
    const existing = await this.prisma.carouselItem.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('轮播图不存在');
    }
    return this.prisma.carouselItem.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    const existing = await this.prisma.carouselItem.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('轮播图不存在');
    }
    return this.prisma.carouselItem.delete({ where: { id } });
  }
}
