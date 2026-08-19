import { IsString, IsOptional, IsInt, Min } from 'class-validator';
export class UpdateMangaDto {
  @IsString()
  @IsOptional()
  title?: string;

  @IsString()
  @IsOptional()
  originalTitle?: string;

  @IsString()
  @IsOptional()
  author?: string;

  @IsString()
  @IsOptional()
  artist?: string;

  @IsString()
  @IsOptional()
  genre?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  chapters?: number;

  @IsInt()
  @Min(0)
  @IsOptional()
  volume?: number;

  @IsString()
  @IsOptional()
  coverImage?: string;

  @IsString()
  @IsOptional()
  synopsis?: string;

  @IsString()
  @IsOptional()
  originalUrl?: string;

  @IsString()
  @IsOptional()
  magazine?: string;

  @IsString()
  @IsOptional()
  length?: string;

  /** 乐观锁版本号（可选；不传则跳过版本校验） */
  @IsInt()
  @IsOptional()
  version?: number;
}