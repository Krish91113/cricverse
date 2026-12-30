import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { PublicUser } from '@cricverse/shared-types';
import { AUTH_COOKIE_NAME, AuthService } from './auth.service';
import { extractCookieValue } from './jwt.util';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { user?: PublicUser }>();
    const authHeader = req.headers.authorization;
    const bearer =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : null;
    const cookieToken = extractCookieValue(req.headers.cookie, AUTH_COOKIE_NAME);
    const token = bearer || cookieToken;

    const user = await this.authService.verifyTokenToUser(token);
    if (!user) {
      throw new UnauthorizedException({
        code: 'UNAUTHORIZED',
        message: 'Please sign in to access this resource.',
      });
    }
    req.user = user;
    return true;
  }
}
