import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { ProjectService } from './project.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { UpdateMemberDto } from './dto/update-member.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ProjectOwnedGuard } from '../auth/guards/project-owned.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProjectOwned } from '../auth/decorators/project-owned.decorator';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectController {
  constructor(private readonly projectService: ProjectService) {}

  @UseGuards(RolesGuard)
  @Roles('admin', 'manager')
  @Post()
  async create(@Request() req, @Body() createProjectDto: CreateProjectDto) {
    const managerId = createProjectDto.managerId || req.user.id;
    return this.projectService.create({ ...createProjectDto, managerId });
  }

  @Get()
  async findAll(@Query() pagination: PaginationDto) {
    return this.projectService.findAll(pagination.page ?? 1, pagination.limit ?? 10);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.projectService.findOne(id);
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'project' })
  @Put(':id')
  async update(@Param('id') id: string, @Body() updateProjectDto: UpdateProjectDto) {
    return this.projectService.update(id, updateProjectDto);
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'project' })
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.projectService.remove(id);
  }

  // ===================== 项目成员管理 =====================

  @Get(':id/members')
  async getMembers(@Param('id') id: string) {
    return this.projectService.getMembers(id);
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'project' })
  @Post(':id/members')
  async addMember(
    @Param('id') id: string,
    @Body() body: { userId: string; position?: string },
  ) {
    return this.projectService.addMember(id, body.userId, body.position || 'member');
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'project' })
  @Put(':id/members/:memberId')
  async updateMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Body() updateMemberDto: UpdateMemberDto,
  ) {
    return this.projectService.updateMember(id, memberId, updateMemberDto);
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'project' })
  @Delete(':id/members/:memberId')
  async removeMember(@Param('id') id: string, @Param('memberId') memberId: string) {
    return this.projectService.removeMember(id, memberId);
  }
}