import { IsString, IsNotEmpty, IsOptional, IsDateString } from 'class-validator';

export class CreateBonusDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsOptional()
  content?: string;

  @IsDateString()
  @IsOptional()
  releaseDate?: string;
}
