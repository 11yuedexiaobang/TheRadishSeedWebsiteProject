import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateMemberDto } from './dto/update-member.dto';

@Injectable()
export class ProjectService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createProjectDto: CreateProjectDto) {
    const managerId = createProjectDto.managerId;
    return this.prisma.project.create({
      data: {
        name: createProjectDto.name,
        description: createProjectDto.description,
        managerId,
      },
    });
  }

  async findAll(page: number = 1, limit: number = 10) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where: any = { deletedAt: null };

    const [data, total] = await Promise.all([
      this.prisma.project.findMany({
        skip,
        take: l,
        where,
        include: {
          manager: { select: { id: true, username: true, name: true } },
          mangas: { where: { deletedAt: null } },
          members: { include: { user: { select: { id: true, username: true, name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({ where }),
    ]);
    return { data, total, page: p, limit: l, totalPages: Math.ceil(total / l) };
  }

  async findOne(id: string) {
    return this.prisma.project.findFirst({
      where: { id, deletedAt: null },
      include: {
        manager: { select: { id: true, username: true, name: true } },
        mangas: { where: { deletedAt: null } },
        members: { include: { user: { select: { id: true, username: true, name: true } } } },
      },
    });
  }

  async update(id: string, updateProjectDto: UpdateProjectDto) {
    const existing = await this.prisma.project.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('项目不存在');
    }

    // 乐观锁：传入 version 时校验一致，不一致说明已被他人修改
    const { version, ...data } = updateProjectDto;
    if (version !== undefined && version !== existing.version) {
      throw new ConflictException('项目已被其他用户修改，请刷新后重试');
    }

    return this.prisma.project.update({
      where: { id },
      data: { ...data, version: { increment: 1 } },
    });
  }

  async remove(id: string) {
    return this.prisma.project.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // ===================== 项目成员管理 =====================

  async getMembers(projectId: string) {
    return this.prisma.member.findMany({
      where: { projectId },
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addMember(projectId: string, userId: string, position = 'member') {
    return this.prisma.member.upsert({
      where: {
        projectId_userId: { projectId, userId },
      },
      update: {},
      create: {
        projectId,
        userId,
        position,
        firstContact: new Date(),
      },
      include: { user: { select: { id: true, username: true, name: true } } },
    });
  }

  async updateMember(projectId: string, memberId: string, updateMemberDto: UpdateMemberDto) {
    const existing = await this.prisma.member.findFirst({
      where: { id: memberId, projectId },
    });
    if (!existing) {
      throw new NotFoundException('成员不存在');
    }
    return this.prisma.member.update({
      where: { id: memberId },
      data: updateMemberDto,
    });
  }

  async removeMember(projectId: string, memberId: string) {
    const existing = await this.prisma.member.findFirst({
      where: { id: memberId, projectId },
    });
    if (!existing) {
      throw new NotFoundException('成员不存在');
    }
    return this.prisma.member.delete({ where: { id: memberId } });
  }
}
