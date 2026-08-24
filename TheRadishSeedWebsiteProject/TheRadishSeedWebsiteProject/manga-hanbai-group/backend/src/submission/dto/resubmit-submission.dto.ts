import { IsString, IsOptional, IsArray, IsNumber } from 'class-validator';

export class ResubmitSubmissionDto {
  @IsString()
  @IsOptional()
  type?: string;

  @IsNumber()
  @IsOptional()
  chapter?: number;

  @IsString()
  @IsOptional()
  content?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  files?: string[];
}
