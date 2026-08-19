import { IsNotEmpty, IsString } from 'class-validator';
import { StrongPassword } from '../decorators/strong-password.decorator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword: string;

  @IsString()
  @IsNotEmpty()
  @StrongPassword()
  newPassword: string;
}