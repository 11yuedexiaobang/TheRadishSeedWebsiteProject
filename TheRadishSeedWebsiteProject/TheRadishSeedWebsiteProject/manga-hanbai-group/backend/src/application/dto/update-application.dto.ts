import { IsString, IsOptional } from 'class-validator';

export class UpdateApplicationDto {
  @IsString()
  @IsOptional()
  status?: string;

  @IsString()
  @IsOptional()
  feedback?: string;
}