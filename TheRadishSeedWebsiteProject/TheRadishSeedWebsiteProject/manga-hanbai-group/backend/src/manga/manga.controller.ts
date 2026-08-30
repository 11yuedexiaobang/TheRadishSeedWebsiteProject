import { Controller, Get, Post, Body, Param, Put, Delete, UseGuards, Query, NotFoundException, Request } from '@nestjs/common';
import { MangaService } from './manga.service';
import { CreateMangaDto } from './dto/create-manga.dto';
import { UpdateMangaDto } from './dto/update-manga.dto';
import { CreateChapterDto } from './dto/create-chapter.dto';
import { CreateBonusDto } from './dto/create-bonus.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ProjectOwnedGuard } from '../auth/guards/project-owned.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { ProjectOwned } from '../auth/decorators/project-owned.decorator';

@Controller('mangas')
export class MangaController {
  constructor(
    private readonly mangaService: MangaService,
    private readonly prisma: PrismaService,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'project', idSource: 'body', bodyField: 'projectId' })
  @Post()
  async create(@Body() createMangaDto: CreateMangaDto) {
    return this.mangaService.create(createMangaDto);
  }

  @Get()
  async findAll(
    @Query() pagination: PaginationDto,
    @Query('projectId') projectId?: string,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('genre') genre?: string,
  ) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 10;
    if (projectId) {
      return this.mangaService.findByProject(projectId, page, limit);
    }
    return this.mangaService.findAll(page, limit, search, status, genre);
  }

  // 我负责的漫画（登录用户所属项目下的漫画）
  @UseGuards(JwtAuthGuard)
  @Get('mine')
  async findMine(@Request() req, @Query() pagination: PaginationDto) {
    return this.mangaService.findMine(req.user.id, req.user.role, pagination.page ?? 1, pagination.limit ?? 100);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.mangaService.findOne(id);
  }

  @Get(':id/chapters')
  async findChapters(
    @Param('id') id: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ) {
    return this.mangaService.findChapters(id, page, limit);
  }

  @Get(':id/bonus')
  async findBonus(@Param('id') id: string) {
    return this.mangaService.findBonus(id);
  }

  @Get(':id/members')
  async findMembers(@Param('id') id: string) {
    const manga = await this.prisma.manga.findFirst({ where: { id, deletedAt: null } });
    if (!manga) {
      throw new NotFoundException('漫画不存在');
    }
    return this.prisma.member.findMany({
      where: { projectId: manga.projectId },
      include: {
        user: { select: { id: true, username: true, name: true, avatar: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'manga' })
  @Put(':id')
  async update(@Param('id') id: string, @Body() updateMangaDto: UpdateMangaDto) {
    return this.mangaService.update(id, updateMangaDto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'manga' })
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.mangaService.remove(id);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'manga' })
  @Post(':id/chapters')
  async createChapter(@Param('id') id: string, @Body() createChapterDto: CreateChapterDto) {
    return this.mangaService.createChapter(id, createChapterDto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard, ProjectOwnedGuard)
  @Roles('admin', 'manager')
  @ProjectOwned({ resource: 'manga' })
  @Post(':id/bonus')
  async createBonus(@Param('id') id: string, @Body() createBonusDto: CreateBonusDto) {
    return this.mangaService.createBonus(id, createBonusDto);
  }
}
