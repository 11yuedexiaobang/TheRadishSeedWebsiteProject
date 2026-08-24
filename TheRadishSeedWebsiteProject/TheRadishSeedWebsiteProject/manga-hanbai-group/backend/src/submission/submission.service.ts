import { Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { UpdateSubmissionDto } from './dto/update-submission.dto';
import { ReviewSubmissionDto } from './dto/review-submission.dto';
import { ResubmitSubmissionDto } from './dto/resubmit-submission.dto';

// ==================== 五级流水线定义 ====================
// 流程：翻译提交(translation) → 校对通过(typesetting) → 嵌字完成(supervision) → 监修通过(admin_review) → 管理员终审(approved)
interface StageDef {
  label: string;          // 当前阶段显示名（等待谁处理）
  next?: string;          // 通过后进入的阶段
  actorPosition?: string; // 该阶段操作者所需岗位（管理员始终可操作）
}

export const SUBMISSION_STAGES: Record<string, StageDef> = {
  translation: { label: '待校对', next: 'typesetting', actorPosition: '校对' },
  typesetting: { label: '待嵌字', next: 'supervision', actorPosition: '嵌字' },
  supervision: { label: '待监修', next: 'admin_review', actorPosition: '监修' },
  admin_review: { label: '待管理员终审', next: 'approved' },
  approved: { label: '已通过' },
  rejected: { label: '已驳回' },
};

@Injectable()
export class SubmissionService {
  constructor(private readonly prisma: PrismaService) {}

  // ==================== 创建（翻译提交） ====================
  async create(userId: string, createSubmissionDto: CreateSubmissionDto) {
    const history = [
      {
        stage: 'translation',
        label: SUBMISSION_STAGES.translation.label,
        action: '提交',
        actorId: userId,
        actorName: await this.getUserName(userId),
        feedback: '',
        at: new Date().toISOString(),
      },
    ];

    return this.prisma.submission.create({
      data: {
        userId,
        projectId: createSubmissionDto.projectId,
        type: createSubmissionDto.type,
        chapter: createSubmissionDto.chapter,
        content: createSubmissionDto.content,
        files: createSubmissionDto.files as any,
        status: 'translation',
        stageHistory: history as any,
      },
      include: {
        user: { select: { id: true, username: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
  }

  // ==================== 列表 ====================
  async findAll(
    page: number = 1,
    limit: number = 10,
    status?: string,
    user?: { id: string; role: string },
    projectId?: string,
  ) {
    const p = Math.max(1, Number(page) || 1);
    const l = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (p - 1) * l;
    const where: any = { deletedAt: null };

    if (status) {
      where.status = status;
    }
    if (projectId) {
      where.projectId = projectId;
    }

    // 可见范围：admin 全量；manager 自己负责的项目；member 自己加入的项目
    if (user && user.role === 'manager') {
      where.project = { managerId: user.id };
    } else if (user && user.role === 'member') {
      const memberships = await this.prisma.member.findMany({
        where: { userId: user.id },
        select: { projectId: true },
      });
      const ids = memberships.map((m) => m.projectId);
      where.AND = where.AND || [];
      where.AND.push({ projectId: { in: ids } });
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

  // ==================== 流水线审核（通过 → 下一阶段；驳回 → rejected） ====================
  async review(id: string, userId: string, dto: ReviewSubmissionDto, role: string) {
    const submission = await this.prisma.submission.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, username: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
    if (!submission) {
      throw new NotFoundException('稿件不存在');
    }
    if (submission.status === 'approved' || submission.status === 'rejected') {
      throw new BadRequestException('该稿件流程已结束');
    }

    // 阶段权限校验（管理员可操作任意阶段）
    const permission = await this.canActOnStage(submission, userId, role);
    if (!permission.ok) {
      throw new ForbiddenException(permission.reason);
    }

    const history = Array.isArray(submission.stageHistory) ? submission.stageHistory : [];
    const actorName = await this.getUserName(userId);
    const now = new Date().toISOString();

    if (dto.approve) {
      const stageDef = SUBMISSION_STAGES[submission.status];
      const next = stageDef?.next;
      if (!next) {
        throw new BadRequestException('当前阶段不可执行通过操作');
      }
      history.push({
        stage: next,
        label: SUBMISSION_STAGES[next].label,
        action: '通过',
        actorId: userId,
        actorName,
        feedback: dto.feedback || '',
        at: now,
      });

      const updated = await this.prisma.submission.update({
        where: { id },
        data: { status: next, stageHistory: history as any, version: { increment: 1 } },
      });

      if (next === 'approved') {
        // 终审通过 → 更新提交人上次交稿时间 + 通知提交人
        await this.prisma.member.updateMany({
          where: { projectId: submission.projectId, userId: submission.userId },
          data: { lastSubmission: new Date() },
        });
        await this.createNotification(
          submission.userId,
          'submission',
          '稿件已通过',
          `您提交的「${submission.project.name}」第${submission.chapter}话${this.typeLabel(submission.type)}稿件已通过全部审核。`,
        );
      } else {
        // 通知下一阶段处理人
        await this.notifyStageMembers(submission, next);
      }
      return updated;
    }

    // 驳回
    history.push({
      stage: 'rejected',
      label: SUBMISSION_STAGES.rejected.label,
      action: '驳回',
      actorId: userId,
      actorName,
      feedback: dto.feedback || '',
      at: now,
    });
    const updated = await this.prisma.submission.update({
      where: { id },
      data: {
        status: 'rejected',
        stageHistory: history as any,
        feedback: dto.feedback || null,
        version: { increment: 1 },
      },
    });
    await this.createNotification(
      submission.userId,
      'submission',
      '稿件被驳回',
      `您提交的「${submission.project.name}」第${submission.chapter}话${this.typeLabel(submission.type)}稿件被${this.stageActorLabel(submission.status)}驳回。${dto.feedback ? ` 反馈：${dto.feedback}` : ''}`,
    );
    return updated;
  }

  // ==================== 稿件重提（驳回后重新进入流水线，历史保留） ====================
  async resubmit(id: string, userId: string, dto: ResubmitSubmissionDto, role: string) {
    const submission = await this.prisma.submission.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, username: true, name: true } },
        project: { select: { id: true, name: true } },
      },
    });
    if (!submission) {
      throw new NotFoundException('稿件不存在');
    }
    if (submission.status !== 'rejected') {
      throw new BadRequestException('仅被驳回的稿件可以重提');
    }
    if (submission.userId !== userId && role !== 'admin') {
      throw new ForbiddenException('仅提交人本人可以重提稿件');
    }

    const history = Array.isArray(submission.stageHistory) ? submission.stageHistory : [];
    history.push({
      stage: 'translation',
      label: SUBMISSION_STAGES.translation.label,
      action: '重提',
      actorId: userId,
      actorName: await this.getUserName(userId),
      feedback: '',
      at: new Date().toISOString(),
    });

    const updated = await this.prisma.submission.update({
      where: { id },
      data: {
        status: 'translation',
        stageHistory: history as any,
        feedback: null,
        ...(dto.type !== undefined ? { type: dto.type } : {}),
        ...(dto.chapter !== undefined ? { chapter: dto.chapter } : {}),
        ...(dto.content !== undefined ? { content: dto.content } : {}),
        ...(dto.files !== undefined ? { files: dto.files as any } : {}),
        version: { increment: 1 },
      },
    });

    // 重新进入流水线 → 通知校对人员处理
    await this.notifyStageMembers(submission, 'translation');
    return updated;
  }

  // ==================== 内容更新（状态流转请走 review） ====================
  async update(id: string, updateSubmissionDto: UpdateSubmissionDto) {
    const existing = await this.prisma.submission.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      throw new NotFoundException('稿件不存在');
    }

    // 乐观锁：传入 version 时校验一致，不一致说明已被他人修改
    const { version, status, feedback, ...data } = updateSubmissionDto as any;
    if (version !== undefined && version !== existing.version) {
      throw new ConflictException('稿件已被其他用户修改，请刷新后重试');
    }

    return this.prisma.submission.update({
      where: { id },
      data: { ...data, version: { increment: 1 } },
    });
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

  // ==================== 辅助 ====================

  // 阶段权限：admin 全通；其余需项目内对应岗位
  private async canActOnStage(
    submission: { projectId: string; status: string },
    userId: string,
    role: string,
  ): Promise<{ ok: boolean; reason?: string }> {
    if (role === 'admin') return { ok: true };
    const stageDef = SUBMISSION_STAGES[submission.status];
    if (!stageDef || !stageDef.actorPosition) {
      return { ok: false, reason: '当前阶段仅管理员可操作' };
    }
    const member = await this.prisma.member.findFirst({
      where: {
        projectId: submission.projectId,
        userId,
        position: { contains: stageDef.actorPosition },
      },
    });
    if (!member) {
      return { ok: false, reason: `当前阶段需要「${stageDef.actorPosition}」岗位权限` };
    }
    return { ok: true };
  }

  // 通知下一阶段处理人（admin_review 阶段通知所有管理员）
  private async notifyStageMembers(
    submission: { projectId: string; project?: any; chapter: number; type: string },
    stage: string,
  ) {
    const stageDef = SUBMISSION_STAGES[stage];
    if (!stageDef) return;
    const title = '有稿件待处理';
    const content = `「${submission.project?.name || ''}」第${submission.chapter}话${this.typeLabel(submission.type)}稿件已进入「${stageDef.label}」阶段，请及时处理。`;

    if (stageDef.actorPosition) {
      const members = await this.prisma.member.findMany({
        where: { projectId: submission.projectId, position: { contains: stageDef.actorPosition } },
        select: { userId: true },
      });
      for (const m of members) {
        await this.createNotification(m.userId, 'submission', title, content);
      }
    } else {
      const admins = await this.prisma.user.findMany({
        where: { role: 'admin' },
        select: { id: true },
      });
      for (const a of admins) {
        await this.createNotification(a.id, 'submission', title, content);
      }
    }
  }

  private async getUserName(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { username: true, name: true },
    });
    return user?.name || user?.username || userId;
  }

  private stageActorLabel(status: string): string {
    return SUBMISSION_STAGES[status]?.actorPosition || '管理员';
  }

  private typeLabel(type: string): string {
    const map: Record<string, string> = {
      translation: '翻译',
      proofreading: '校对',
      typesetting: '排版',
      cleaning: '修图',
      supervision: '监修',
    };
    return map[type] || type;
  }

  private async createNotification(userId: string, type: string, title: string, content: string) {
    await this.prisma.notification.create({
      data: { userId, type, title, content },
    });
  }
}
