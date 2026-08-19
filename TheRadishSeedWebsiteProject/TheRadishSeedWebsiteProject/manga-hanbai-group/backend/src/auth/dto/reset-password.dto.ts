import { IsNotEmpty, IsString } from 'class-validator';
import { StrongPassword } from '../decorators/strong-password.decorator';

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  @IsNotEmpty()
  @StrongPassword()
  newPassword: string;
}