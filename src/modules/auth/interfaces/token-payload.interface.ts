export interface TokenPayload {
  sub: string; // user ID
  email: string;
  role: string;
  iat?: number;
  exp?: number;
  jti?: string; // token unique identifier
}

export interface RefreshTokenPayload extends TokenPayload {
  deviceId: string;
}