import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      users,
      projects,
      mangas,
      chapters,
      applications,
      submissions,
      members,
      chatMessages,
      inviteCodes,
      pendingApplications,
      pendingSubmissions,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.project.count({ where: { deletedAt: null } }),
      this.prisma.manga.count({ where: { deletedAt: null } }),
      this.prisma.chapter.count(),
      this.prisma.application.count({ where: { deletedAt: null } }),
      this.prisma.submission.count({ where: { deletedAt: null } }),
      this.prisma.member.count(),
      this.prisma.chatMessage.count(),
      this.prisma.inviteCode.count(),
      this.prisma.application.count({ where: { deletedAt: null, status: 'pending' } }),
      this.prisma.submission.count({ where: { deletedAt: null, status: 'pending' } }),
    ]);

    return {
      users,
      projects,
      mangas,
      chapters,
      applications,
      submissions,
      members,
      chatMessages,
      inviteCodes,
      pendingApplications,
      pendingSubmissions,
      updatedAt: new Date().toISOString(),
    };
  }

  async exportMangasCsv(): Promise<string> {
    const mangas = await this.prisma.manga.findMany({
      where: { deletedAt: null },
      include: { project: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const header = ['标题', '原名', '作者', '作画', '类型', '状态', '卷数', '话数', '所属项目', '创建时间'];
    const escape = (value: unknown): string => {
      const str = String(value ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = mangas.map((m) =>
      [
        m.title,
        m.originalTitle,
        m.author,
        m.artist,
        m.genre,
        m.status,
        m.volume,
        m.chapters,
        m.project?.name,
        m.createdAt.toISOString(),
      ]
        .map(escape)
        .join(','),
    );

    return [header.map(escape).join(','), ...rows].join('\r\n');
  }
}
