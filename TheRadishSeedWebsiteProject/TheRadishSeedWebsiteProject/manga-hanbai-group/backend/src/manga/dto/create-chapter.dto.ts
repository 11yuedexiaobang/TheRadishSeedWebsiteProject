import { IsString, IsOptional, IsInt, Min, IsDateString } from 'class-validator';

export class CreateChapterDto {
  @IsInt()
  @Min(1)
  chapterNumber: number;

  @IsString()
  @IsOptional()
  title?: string;

  @IsDateString()
  @IsOptional()
  releaseDate?: string;
}
