import { IsString, IsNotEmpty, IsEmail, Length, IsOptional } from 'class-validator';
import { StrongPassword } from '../../auth/decorators/strong-password.decorator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @Length(3, 50)
  username: string;

  @IsString()
  @IsNotEmpty()
  @IsEmail()
  email: string;

  @IsString()
  @IsNotEmpty()
  @StrongPassword()
  password: string;

  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  avatar?: string;

  @IsString()
  @IsOptional()
  inviteCode?: string;
}