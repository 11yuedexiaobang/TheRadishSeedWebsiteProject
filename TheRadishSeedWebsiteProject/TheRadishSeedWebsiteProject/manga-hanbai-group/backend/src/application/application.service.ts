import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';

@Injectable()
export class ApplicationService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createApplicationDto: CreateApplicationDto) {
    try {
      return await this.prisma.application.create({
        data: {
          userId,
          projectId: createApplicationDto.projectId,
          skills: createApplicationDto.skills as any,
          experience: createApplicationDto.experience,
        },
        include: {
          user: { select: { id: true, username: true, name: true, avatar: true } },
          project: { select: { id: true, name: true } },
        },
      });
    } catch (error) {
      if (error?.code === 'P2002') {
        throw new ConflictException('您已申请过该项目，请勿重复申请');
      }
      throw error;
    }
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    status?: string,
    user?: { id: string; role: string },
  ) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where: any = { deletedAt: null };
    if (status) {
      where.status = status;
    }
    // manager 仅可查看自己负责项目的申请，防止信息越权
    if (user && user.role === 'manager') {
      where.project = { managerId: user.id };
    }

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        skip,
        take: l,
        where,
        include: {
          user: { select: { id: true, username: true, name: true, avatar: true } },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.application.count({ where }),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async findMy(userId: string, page: number = 1, limit: number = 10) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where: any = { userId, deletedAt: null };

    const [data, total] = await Promise.all([
      this.prisma.application.findMany({
        skip,
        take: l,
        where,
        include: { project: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.application.count({ where }),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async findOne(id: string) {
    return this.prisma.application.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
        project: { select: { id: true, name: true } },
      },
    });
  }

  async update(id: string, updateApplicationDto: UpdateApplicationDto) {
    const existing = await this.prisma.application.findFirst({
      where: { id, deletedAt: null },
      include: { project: true },
    });
    if (!existing) {
      throw new NotFoundException('申请不存在');
    }

    // 乐观锁：传入 version 时校验一致，不一致说明已被他人修改
    const { version, ...data } = updateApplicationDto;
    if (version !== undefined && version !== existing.version) {
      throw new ConflictException('申请已被其他用户修改，请刷新后重试');
    }

    const updated = await this.prisma.application.update({
      where: { id },
      data: { ...data, version: { increment: 1 } },
    });

    if (updateApplicationDto.status === 'approved') {
      // 申请通过 → 自动落库为项目成员
      await this.prisma.member.upsert({
        where: {
          projectId_userId: { projectId: existing.projectId, userId: existing.userId },
        },
        update: {},
        create: {
          projectId: existing.projectId,
          userId: existing.userId,
          position: 'member',
        },
      });

      await this.createNotification(
        existing.userId,
        'application',
        '申请已通过',
        `您对项目「${existing.project.name}」的申请已通过，欢迎加入！`,
      );
    } else if (updateApplicationDto.status === 'rejected') {
      await this.createNotification(
        existing.userId,
        'application',
        '申请未通过',
        `您对项目「${existing.project.name}」的申请未通过。`,
      );
    }

    return updated;
  }

  async remove(id: string) {
    const existing = await this.prisma.application.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new NotFoundException('申请不存在');
    }
    return this.prisma.application.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  private async createNotification(userId: string, type: string, title: string, content: string) {
    await this.prisma.notification.create({
      data: { userId, type, title, content },
    });
  }
}
