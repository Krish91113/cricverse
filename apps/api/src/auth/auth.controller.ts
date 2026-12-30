import { Body, Controller, HttpCode, Post, Req, Res, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { APP_ENV } from '../common/env';
import { RateLimitService } from '../common/rate-limit.service';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { AUTH_COOKIE_NAME, AuthService } from './auth.service';

const registerSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(6).max(128),
  displayName: z.string().min(2).max(28),
  avatar: z.string().max(40).optional(),
});

const loginSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(1).max(128),
});

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly rateLimit: RateLimitService,
  ) {}

  private setSessionCookie(res: Response, token: string): void {
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: APP_ENV.jwtExpiresInSeconds * 1000,
      path: '/',
    });
  }

  @Post('register')
  async register(
    @Body(new ZodValidationPipe(registerSchema)) body: z.infer<typeof registerSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ipKey = `auth:reg:${req.ip || 'local'}`;
    if (!this.rateLimit.check(ipKey, 20, 60_000)) {
      throw new UnauthorizedException({
        code: 'RATE_LIMITED',
        message: 'Too many registration attempts. Please wait a minute.',
      });
    }
    const result = await this.authService.register(body);
    this.setSessionCookie(res, result.token);
    return result;
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: z.infer<typeof loginSchema>,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const ipKey = `auth:login:${req.ip || 'local'}`;
    if (!this.rateLimit.check(ipKey, 40, 60_000)) {
      throw new UnauthorizedException({
        code: 'RATE_LIMITED',
        message: 'Too many login attempts. Please wait a minute.',
      });
    }
    const result = await this.authService.login(body);
    this.setSessionCookie(res, result.token);
    return result;
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie(AUTH_COOKIE_NAME, { path: '/' });
    return { ok: true };
  }
}
