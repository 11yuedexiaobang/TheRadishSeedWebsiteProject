import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { SettingsService, PublicSettings } from './settings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  /** 公开设置：网站名称、描述、加入二维码（无需登录） */
  @Get('public')
  async getPublic() {
    return this.settingsService.getPublic();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Put()
  async update(@Body() body: Partial<PublicSettings>) {
    return this.settingsService.update(body);
  }
}
