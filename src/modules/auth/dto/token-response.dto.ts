// src/modules/auth/dto/token-response.dto.ts
import { Expose } from 'class-transformer';

export class TokenResponseDto {
  @Expose()
  accessToken: string;

  @Expose()
  refreshToken: string;

  @Expose()
  expiresIn: number;

  @Expose()
  tokenType: string;
}