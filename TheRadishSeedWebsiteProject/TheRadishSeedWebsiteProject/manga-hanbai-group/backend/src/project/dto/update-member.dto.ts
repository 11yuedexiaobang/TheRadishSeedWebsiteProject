import { IsString, IsOptional } from 'class-validator';

export class UpdateMemberDto {
  @IsString()
  @IsOptional()
  position?: string;

  @IsString()
  @IsOptional()
  role?: string;
}
