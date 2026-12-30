import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../auth/password.util';
import { signJwt, verifyJwt } from '../auth/jwt.util';

describe('API auth utilities', () => {
  it('hashes and verifies passwords with scrypt and random salt', () => {
    const h1 = hashPassword('Cricket@2026');
    const h2 = hashPassword('Cricket@2026');
    expect(h1).not.toBe(h2);
    expect(verifyPassword('Cricket@2026', h1)).toBe(true);
    expect(verifyPassword('WrongPass', h1)).toBe(false);
  });

  it('signs and verifies HS256 JWT tokens and rejects tampering', () => {
    const token = signJwt({ sub: 'user-1', email: 'a@b.com', role: 'USER' }, 60);
    const decoded = verifyJwt(token);
    expect(decoded?.sub).toBe('user-1');
    expect(decoded?.role).toBe('USER');

    const tampered = `${token.slice(0, -2)}xx`;
    expect(verifyJwt(tampered)).toBeNull();

    const expired = signJwt({ sub: 'user-2', email: 'a@b.com', role: 'USER' }, -10);
    expect(verifyJwt(expired)).toBeNull();
  });
});
