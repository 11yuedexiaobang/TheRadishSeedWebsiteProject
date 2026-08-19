import { IsString, IsOptional, IsInt } from 'class-validator';

export class UpdateProjectDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  managerId?: string;

  /** 乐观锁版本号（可选；不传则跳过版本校验） */
  @IsInt()
  @IsOptional()
  version?: number;
}