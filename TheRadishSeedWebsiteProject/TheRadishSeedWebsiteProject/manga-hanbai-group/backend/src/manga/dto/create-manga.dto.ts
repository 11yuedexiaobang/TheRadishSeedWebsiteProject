import { IsString, IsNotEmpty, IsOptional, IsInt, Min } from 'class-validator';

export class CreateMangaDto {
  @IsString()
  @IsNotEmpty()
  title: string;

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
  @IsNotEmpty()
  genre: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsNotEmpty()
  projectId: string;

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
}