import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { ApplicationService } from './application.service';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ProjectOwnedGuard } from '../auth/guards/project-owned.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProjectOwned } from '../auth/decorators/project-owned.decorator';

@Controller('applications')
@UseGuards(JwtAuthGuard)
export class ApplicationController {
  constructor(private readonly applicationService: ApplicationService) {}

  @Post()
  async create(@Request() req, @Body() createApplicationDto: CreateApplicationDto) {
    return this.applicationService.create(req.user.id, createApplicationDto);
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'manager')
  @Get()
  async findAll(
    @Request() req,
    @Query() pagination: PaginationDto,
    @Query('status') status?: string,
  ) {
    return this.applicationService.findAll(pagination.page ?? 1, pagination.limit ?? 10, status, req.user);
  }

  @Get('mine')
  async findMine(
    @Request() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.applicationService.findMy(req.user.id, page, limit);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.applicationService.findOne(id);
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'application' })
  @Put(':id')
  async update(@Param('id') id: string, @Body() updateApplicationDto: UpdateApplicationDto) {
    return this.applicationService.update(id, updateApplicationDto);
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'application' })
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.applicationService.remove(id);
  }
}