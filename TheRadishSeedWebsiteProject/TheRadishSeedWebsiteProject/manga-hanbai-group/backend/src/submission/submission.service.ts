import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { UpdateSubmissionDto } from './dto/update-submission.dto';

@Injectable()
export class SubmissionService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, createSubmissionDto: CreateSubmissionDto) {
    return this.prisma.submission.create({
      data: {
        userId,
        projectId: createSubmissionDto.projectId,
        type: createSubmissionDto.type,
        chapter: createSubmissionDto.chapter,
        content: createSubmissionDto.content,
        files: createSubmissionDto.files as any,
      },
      include: {
        user: { select: { id: true, username: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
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
    // manager 仅可查看自己负责项目的稿件，防止信息越权
    if (user && user.role === 'manager') {
      where.project = { managerId: user.id };
    }

    const [data, total] = await Promise.all([
      this.prisma.submission.findMany({
        skip,
        take: l,
        where,
        include: {
          user: { select: { id: true, username: true, name: true } },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.submission.count({ where }),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async findMy(userId: string, page: number = 1, limit: number = 10) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where: any = { userId, deletedAt: null };

    const [data, total] = await Promise.all([
      this.prisma.submission.findMany({
        skip,
        take: l,
        where,
        include: { project: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.submission.count({ where }),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async findOne(id: string) {
    return this.prisma.submission.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, username: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
  }

  async update(id: string, updateSubmissionDto: UpdateSubmissionDto) {
    const existing = await this.prisma.submission.findFirst({
      where: { id, deletedAt: null },
      include: { project: true },
    });
    if (!existing) {
      throw new NotFoundException('稿件不存在');
    }

    // 乐观锁：传入 version 时校验一致，不一致说明已被他人修改
    const { version, ...data } = updateSubmissionDto;
    if (version !== undefined && version !== existing.version) {
      throw new ConflictException('稿件已被其他用户修改，请刷新后重试');
    }

    const updated = await this.prisma.submission.update({
      where: { id },
      data: { ...data, version: { increment: 1 } },
    });

    if (updateSubmissionDto.status === 'approved') {
      // 稿件通过 → 更新成员上次交稿时间
      await this.prisma.member.updateMany({
        where: { projectId: existing.projectId, userId: existing.userId },
        data: { lastSubmission: new Date() },
      });

      await this.createNotification(
        existing.userId,
        'submission',
        '稿件已通过',
        `您提交的「${existing.project.name}」第${existing.chapter}话${this.typeLabel(existing.type)}稿件已通过审核。`,
      );
    } else if (updateSubmissionDto.status === 'rejected') {
      await this.createNotification(
        existing.userId,
        'submission',
        '稿件未通过',
        `您提交的「${existing.project.name}」第${existing.chapter}话${this.typeLabel(existing.type)}稿件未通过审核。${updateSubmissionDto.feedback ? ` 反馈：${updateSubmissionDto.feedback}` : ''}`,
      );
    }

    return updated;
  }

  async remove(id: string) {
    const existing = await this.prisma.submission.findFirst({ where: { id, deletedAt: null } });
    if (!existing) {
      throw new NotFoundException('稿件不存在');
    }
    return this.prisma.submission.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  private typeLabel(type: string): string {
    const map: Record<string, string> = {
      translation: '翻译',
      proofreading: '校对',
      typesetting: '排版',
      cleaning: '修图',
    };
    return map[type] || type;
  }

  private async createNotification(userId: string, type: string, title: string, content: string) {
    await this.prisma.notification.create({
      data: { userId, type, title, content },
    });
  }
}
