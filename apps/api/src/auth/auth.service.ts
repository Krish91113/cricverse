import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthResponse, PublicUser } from '@cricverse/shared-types';
import { PrismaService } from '../common/prisma.service';
import { signJwt, verifyJwt } from './jwt.util';
import { hashPassword, verifyPassword } from './password.util';

export const AUTH_COOKIE_NAME = 'cricverse_token';

export function toPublicUser(user: {
  id: string;
  email: string;
  displayName: string;
  avatar: string;
  role: string;
  disabled: boolean;
  createdAt: Date;
}): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    avatar: user.avatar,
    role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    disabled: user.disabled,
    createdAt: user.createdAt.toISOString(),
  };
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService) {}

  async register(input: {
    email: string;
    password: string;
    displayName: string;
    avatar?: string;
  }): Promise<AuthResponse> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException({
        code: 'EMAIL_EXISTS',
        message: 'An account with this email already exists.',
      });
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(input.password),
        displayName: input.displayName.trim(),
        avatar: input.avatar?.trim() || 'cricket-ball',
        role: 'USER',
      },
    });

    const token = signJwt({
      sub: user.id,
      email: user.email,
      role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    });

    return { token, user: toPublicUser(user) };
  }

  async login(input: { email: string; password: string }): Promise<AuthResponse> {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user || !verifyPassword(input.password, user.passwordHash)) {
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid email or password.',
      });
    }
    if (user.disabled) {
      throw new ForbiddenException({
        code: 'ACCOUNT_DISABLED',
        message: 'This account has been disabled by an administrator.',
      });
    }

    const token = signJwt({
      sub: user.id,
      email: user.email,
      role: user.role === 'ADMIN' ? 'ADMIN' : 'USER',
    });

    return { token, user: toPublicUser(user) };
  }

  async verifyTokenToUser(token: string | null | undefined): Promise<PublicUser | null> {
    if (!token) return null;
    const payload = verifyJwt(token);
    if (!payload) return null;
    const user = await this.prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || user.disabled) return null;
    return toPublicUser(user);
  }
}
