import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../prisma/prisma.service';
import {
  PROJECT_OWNED_KEY,
  ProjectOwnedOptions,
} from '../decorators/project-owned.decorator';

/**
 * 资源归属守卫：admin 全权限；manager 仅可操作自己负责的项目（Project.managerId）及其
 * 下属漫画/稿件/申请。用于修复 manager 可越权操作任意项目的问题。
 * 依赖：需在 JwtAuthGuard 之后执行（req.user 可用）。
 */
@Injectable()
export class ProjectOwnedGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<ProjectOwnedOptions>(
      PROJECT_OWNED_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!options) return true;

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user || !user.id) {
      throw new UnauthorizedException('未登录');
    }
    // admin 拥有全部项目权限
    if (user.role === 'admin') return true;

    let projectId: string | null;
    if (options.idSource === 'body') {
      projectId = request.body?.[options.bodyField ?? 'projectId'] ?? null;
    } else {
      const resourceId = request.params?.id;
      if (!resourceId) {
        throw new ForbiddenException('缺少资源 ID');
      }
      projectId = await this.resolveProjectId(options.resource, resourceId);
    }
    if (!projectId) {
      throw new ForbiddenException('无法定位所属项目');
    }

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: { managerId: true },
    });
    if (!project) {
      throw new ForbiddenException('项目不存在或已删除');
    }
    if (project.managerId === user.id) {
      return true;
    }

    throw new ForbiddenException('您不是该项目的负责人，无权执行此操作');
  }

  private async resolveProjectId(
    resource: string,
    id: string,
  ): Promise<string | null> {
    switch (resource) {
      case 'project':
        return id;
      case 'manga': {
        const manga = await this.prisma.manga.findFirst({
          where: { id, deletedAt: null },
          select: { projectId: true },
        });
        return manga?.projectId ?? null;
      }
      case 'submission': {
        const submission = await this.prisma.submission.findFirst({
          where: { id, deletedAt: null },
          select: { projectId: true },
        });
        return submission?.projectId ?? null;
      }
      case 'application': {
        const application = await this.prisma.application.findFirst({
          where: { id, deletedAt: null },
          select: { projectId: true },
        });
        return application?.projectId ?? null;
      }
      default:
        return null;
    }
  }
}
