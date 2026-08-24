import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { SubmissionService } from './submission.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { UpdateSubmissionDto } from './dto/update-submission.dto';
import { ReviewSubmissionDto } from './dto/review-submission.dto';
import { ResubmitSubmissionDto } from './dto/resubmit-submission.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ProjectOwnedGuard } from '../auth/guards/project-owned.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProjectOwned } from '../auth/decorators/project-owned.decorator';

@Controller('submissions')
@UseGuards(JwtAuthGuard)
export class SubmissionController {
  constructor(private readonly submissionService: SubmissionService) {}

  // 翻译提交稿件 → 进入「待校对」阶段
  @Post()
  async create(@Request() req, @Body() createSubmissionDto: CreateSubmissionDto) {
    return this.submissionService.create(req.user.id, createSubmissionDto);
  }

  // 所有登录用户可见（可见范围在 service 内按角色限定），支持按项目/状态过滤
  @Get()
  async findAll(
    @Request() req,
    @Query() pagination: PaginationDto,
    @Query('status') status?: string,
    @Query('projectId') projectId?: string,
  ) {
    return this.submissionService.findAll(
      pagination.page ?? 1,
      pagination.limit ?? 10,
      status,
      req.user,
      projectId,
    );
  }

  @Get('mine')
  async findMine(
    @Request() req,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ) {
    return this.submissionService.findMy(req.user.id, page, limit);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.submissionService.findOne(id);
  }

  // 五级流水线审核：通过 → 下一阶段；驳回 → rejected（权限在 service 内按阶段校验）
  @Put(':id/review')
  async review(
    @Param('id') id: string,
    @Request() req,
    @Body() reviewSubmissionDto: ReviewSubmissionDto,
  ) {
    return this.submissionService.review(id, req.user.id, reviewSubmissionDto, req.user.role);
  }

  // 稿件重提：被驳回的稿件由提交人修改后重新进入流水线（历史保留）
  @Put(':id/resubmit')
  async resubmit(
    @Param('id') id: string,
    @Request() req,
    @Body() resubmitSubmissionDto: ResubmitSubmissionDto,
  ) {
    return this.submissionService.resubmit(id, req.user.id, resubmitSubmissionDto, req.user.role);
  }

  // 内容编辑（状态流转请走 review 接口）
  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'submission' })
  @Put(':id')
  async update(@Param('id') id: string, @Body() updateSubmissionDto: UpdateSubmissionDto) {
    return this.submissionService.update(id, updateSubmissionDto);
  }

  @UseGuards(RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'submission' })
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.submissionService.remove(id);
  }
}
