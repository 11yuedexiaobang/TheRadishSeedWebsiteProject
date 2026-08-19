import { IsString, IsOptional, IsInt } from 'class-validator';

export class UpdateSubmissionDto {
  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  feedback?: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsString()
  @IsOptional()
  type?: string;

  /** 乐观锁版本号（可选；不传则跳过版本校验） */
  @IsInt()
  @IsOptional()
  version?: number;
}