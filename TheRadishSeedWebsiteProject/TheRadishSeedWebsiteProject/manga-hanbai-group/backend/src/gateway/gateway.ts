import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter((o) => o);
const ALLOWED_ORIGINS = corsOrigins.length > 0 ? corsOrigins : ['http://localhost:3000', 'http://localhost:3001'];

@WebSocketGateway({
  cors: {
    origin: ALLOWED_ORIGINS,
    credentials: true,
  },
})
export class Gateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  private async authenticate(client: Socket): Promise<any | null> {
    try {
      let token = client.handshake.auth?.token;
      if (!token) {
        const cookieHeader = client.handshake.headers.cookie;
        if (cookieHeader) {
          const match = cookieHeader.match(/(?:^|;\s*)access_token=([^;]+)/);
          token = match ? decodeURIComponent(match[1]) : undefined;
        }
      }
      if (!token) {
        return null;
      }
      const payload = await this.jwtService.verifyAsync(token, {
        secret: process.env.JWT_SECRET,
      });
      return { id: payload.sub, username: payload.username, role: payload.role };
    } catch {
      return null;
    }
  }

  async handleConnection(client: Socket) {
    const user = await this.authenticate(client);
    if (!user) {
      client.disconnect();
      return;
    }
    client.data.user = user;
  }

  handleDisconnect(client: Socket) {
    this.server.emit('userLeft', { userId: client.data.user?.id || client.id });
  }

  @SubscribeMessage('joinProject')
  async handleJoinProject(client: Socket, payload: { projectId: string }) {
    const user = client.data.user;
    if (!user || !payload.projectId) return;
    if (!(await this.canAccessProject(user, payload.projectId))) {
      client.emit('error', { message: '您不是该项目成员，无法加入项目聊天' });
      return;
    }
    client.join(payload.projectId);
  }

  @SubscribeMessage('leaveProject')
  handleLeaveProject(client: Socket, payload: { projectId: string }) {
    if (!client.data.user) return;
    client.leave(payload.projectId);
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(client: Socket, payload: { projectId: string; message: string }) {
    const user = client.data.user;
    if (!user || !payload.projectId || !payload.message?.trim()) return;
    // 仅项目成员/负责人/admin 可发言
    if (!(await this.canAccessProject(user, payload.projectId))) return;

    const saved = await this.prisma.chatMessage.create({
      data: {
        projectId: payload.projectId,
        userId: user.id,
        message: payload.message.trim().slice(0, 2000),
      },
      include: {
        user: { select: { id: true, username: true, name: true } },
      },
    });

    this.server.to(payload.projectId).emit('newMessage', saved);
  }

  @SubscribeMessage('getHistory')
  async handleGetHistory(client: Socket, payload: { projectId: string }) {
    const user = client.data.user;
    if (!user || !payload.projectId) return;
    // 仅项目成员/负责人/admin 可读历史
    if (!(await this.canAccessProject(user, payload.projectId))) return;

    const messages = await this.prisma.chatMessage.findMany({
      where: { projectId: payload.projectId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        user: { select: { id: true, username: true, name: true } },
      },
    });

    return messages.reverse();
  }

  @SubscribeMessage('submissionUpdated')
  handleSubmissionUpdated(client: Socket, payload: { projectId: string; submission: any }) {
    if (!client.data.user) return;
    this.server.to(payload.projectId).emit('submissionUpdated', payload);
  }

  @SubscribeMessage('applicationSubmitted')
  handleApplicationSubmitted(client: Socket, payload: { projectId: string; application: any }) {
    if (!client.data.user) return;
    this.server.to(payload.projectId).emit('applicationSubmitted', payload);
  }

  /**
   * 项目访问校验：admin 全权限；项目负责人（managerId）或 Member 表中的成员可访问。
   */
  private async canAccessProject(
    user: { id: string; role: string },
    projectId: string,
  ): Promise<boolean> {
    if (user.role === 'admin') return true;

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
      select: { managerId: true },
    });
    if (!project) return false;
    if (project.managerId === user.id) return true;

    const member = await this.prisma.member.findFirst({
      where: { projectId, userId: user.id },
      select: { id: true },
    });
    return !!member;
  }
}
