import { Controller, Get, Put, Param, Query, Request, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  async findAll(
    @Request() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.notificationsService.findAll(req.user.id, page, limit);
  }

  @Get('unread-count')
  async unreadCount(@Request() req) {
    return this.notificationsService.unreadCount(req.user.id);
  }

  @Put(':id/read')
  async markRead(@Request() req, @Param('id') id: string) {
    return this.notificationsService.markRead(id, req.user.id);
  }

  @Put('read-all')
  async markAllRead(@Request() req) {
    return this.notificationsService.markAllRead(req.user.id);
  }
}
