import { IsString, IsNotEmpty, IsOptional, IsArray } from 'class-validator';

export class CreateApplicationDto {
  @IsString()
  @IsNotEmpty()
  projectId: string;

  @IsArray()
  @IsString({ each: true })
  skills: string[];

  @IsString()
  @IsOptional()
  experience?: string;
}