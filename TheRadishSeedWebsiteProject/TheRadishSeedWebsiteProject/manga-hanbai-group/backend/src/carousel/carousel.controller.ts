import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { CarouselService } from './carousel.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('carousel/items')
export class CarouselController {
  constructor(private readonly carouselService: CarouselService) {}

  @Get()
  async findAllActive() {
    return this.carouselService.findAllActive();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('admin')
  async findAllAdmin(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.carouselService.findAllAdmin(page, limit);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Post()
  async create(@Body() body: { title?: string; imageUrl: string; linkUrl?: string; sortOrder?: number }) {
    return this.carouselService.create(body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Put(':id')
  async update(
    @Param('id') id: string,
    @Body() body: { title?: string; imageUrl?: string; linkUrl?: string; sortOrder?: number; isActive?: boolean },
  ) {
    return this.carouselService.update(id, body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.carouselService.remove(id);
  }
}
