import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, Query, Request } from '@nestjs/common';
import { SubmissionService } from './submission.service';
import { CreateSubmissionDto } from './dto/create-submission.dto';
import { UpdateSubmissionDto } from './dto/update-submission.dto';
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

  @Post()
  async create(@Request() req, @Body() createSubmissionDto: CreateSubmissionDto) {
    return this.submissionService.create(req.user.id, createSubmissionDto);
  }

  @UseGuards(RolesGuard)
  @Roles('admin', 'manager')
  @Get()
  async findAll(
    @Request() req,
    @Query() pagination: PaginationDto,
    @Query('status') status?: string,
  ) {
    return this.submissionService.findAll(pagination.page ?? 1, pagination.limit ?? 10, status, req.user);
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