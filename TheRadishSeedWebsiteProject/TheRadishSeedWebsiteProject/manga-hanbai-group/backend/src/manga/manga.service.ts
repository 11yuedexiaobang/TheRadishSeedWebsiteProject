import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMangaDto } from './dto/create-manga.dto';
import { UpdateMangaDto } from './dto/update-manga.dto';
import { CreateChapterDto } from './dto/create-chapter.dto';
import { CreateBonusDto } from './dto/create-bonus.dto';

@Injectable()
export class MangaService {
  constructor(private readonly prisma: PrismaService) {}

  // 我负责的漫画：管理员全量；普通用户=其负责项目(任负责人) + 作为成员加入的项目 下的漫画
  async findMine(userId: string, role: string, page: number = 1, limit: number = 100) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;

    if (role === 'admin') {
      return this.findAll(p, l);
    }

    const [memberships, managed] = await Promise.all([
      this.prisma.member.findMany({ where: { userId }, select: { projectId: true } }),
      this.prisma.project.findMany({ where: { managerId: userId }, select: { id: true } }),
    ]);
    const projectIds = [...new Set([...memberships.map((m) => m.projectId), ...managed.map((m) => m.id)])];
    if (projectIds.length === 0) {
      return { data: [], total: 0, page: p, limit: l, totalPages: 0 };
    }

    const where: any = { deletedAt: null, projectId: { in: projectIds } };
    const [data, total] = await Promise.all([
      this.prisma.manga.findMany({
        skip,
        take: l,
        where,
        include: { project: { select: { id: true, name: true } } },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.manga.count({ where }),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async create(createMangaDto: CreateMangaDto) {
    return this.prisma.manga.create({
      data: createMangaDto as any,
    });
  }

  async findAll(page: number = 1, limit: number = 10, search?: string, status?: string, genre?: string) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where: any = { deletedAt: null };

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { originalTitle: { contains: search } },
        { author: { contains: search } },
        { artist: { contains: search } },
      ];
    }

    if (status) {
      where.status = status;
    }

    if (genre) {
      where.genre = { contains: genre };
    }

    const [data, total] = await Promise.all([
      this.prisma.manga.findMany({
        skip,
        take: l,
        where,
        include: {
          project: { select: { id: true, name: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.manga.count({ where }),
    ]);
    return {
      data,
      total,
      page: p,
      limit: l,
      totalPages: Math.ceil(total / l),
    };
  }

  async findOne(id: string) {
    return this.prisma.manga.findFirst({
      where: { id, deletedAt: null },
      include: {
        project: { select: { id: true, name: true } },
        chapterList: { orderBy: { chapterNumber: 'asc' } },
        bonus: { orderBy: { createdAt: 'desc' } },
      },
    });
  }

  async findByProject(projectId: string, page: number = 1, limit: number = 10) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where: any = { projectId, deletedAt: null };
    const [data, total] = await Promise.all([
      this.prisma.manga.findMany({
        where,
        skip,
        take: l,
        include: {
          project: { select: { id: true, name: true } },
        },
      }),
      this.prisma.manga.count({ where }),
    ]);
    return {
      data,
      total,
      page: p,
      limit: l,
      totalPages: Math.ceil(total / l),
    };
  }

  async update(id: string, updateMangaDto: UpdateMangaDto) {
    const existing = await this.prisma.manga.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('漫画不存在');
    }

    // 乐观锁：传入 version 时校验一致，不一致说明已被他人修改
    const { version, ...data } = updateMangaDto;
    if (version !== undefined && version !== existing.version) {
      throw new ConflictException('漫画已被其他用户修改，请刷新后重试');
    }

    return this.prisma.manga.update({
      where: { id },
      data: { ...data, version: { increment: 1 } },
    });
  }

  async remove(id: string) {
    return this.prisma.manga.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // ===================== 绔犺妭绠＄悊 =====================

  async findChapters(mangaId: string, page: number = 1, limit: number = 20) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where = { mangaId };
    const [data, total] = await Promise.all([
      this.prisma.chapter.findMany({
        where,
        skip,
        take: l,
        orderBy: { chapterNumber: 'asc' },
      }),
      this.prisma.chapter.count({ where }),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async createChapter(mangaId: string, createChapterDto: CreateChapterDto) {
    const manga = await this.prisma.manga.findFirst({ where: { id: mangaId, deletedAt: null } });
    if (!manga) {
      throw new NotFoundException('漫画不存在');
    }

    const chapter = await this.prisma.chapter.create({
      data: {
        mangaId,
        chapterNumber: createChapterDto.chapterNumber,
        title: createChapterDto.title,
        releaseDate: createChapterDto.releaseDate ? new Date(createChapterDto.releaseDate) : null,
      },
    });

    // 鍚屾婕敾绔犺妭鎬绘暟
    await this.prisma.manga.update({
      where: { id: mangaId },
      data: { chapters: { increment: 1 } },
    });

    return chapter;
  }

  // ===================== 鐗瑰吀绠＄悊 =====================

  async findBonus(mangaId: string) {
    return this.prisma.bonus.findMany({
      where: { mangaId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createBonus(mangaId: string, createBonusDto: CreateBonusDto) {
    const manga = await this.prisma.manga.findFirst({ where: { id: mangaId, deletedAt: null } });
    if (!manga) {
      throw new NotFoundException('漫画不存在');
    }
    return this.prisma.bonus.create({
      data: {
        mangaId,
        title: createBonusDto.title,
        content: createBonusDto.content,
        releaseDate: createBonusDto.releaseDate ? new Date(createBonusDto.releaseDate) : null,
      },
    });
  }
}
