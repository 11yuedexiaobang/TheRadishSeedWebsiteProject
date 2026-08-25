import { IsString, IsOptional, IsNumber, Min, IsDateString } from 'class-validator';

export class CreateChapterDto {
  // 支持小数子话：3.1 / 3.2 / 2.5
  @IsNumber()
  @Min(0.1)
  chapterNumber: number;

  @IsString()
  @IsOptional()
  title?: string;

  @IsDateString()
  @IsOptional()
  releaseDate?: string;
}
