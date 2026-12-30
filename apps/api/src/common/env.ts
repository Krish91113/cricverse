import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Lightweight zero-dependency .env loader for local development.
 * Existing process.env variables always take precedence.
 */
export function loadLocalEnv(): void {
  const candidates = [
    resolve(process.cwd(), '.env'),
    resolve(process.cwd(), '../../.env'),
  ];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    const raw = readFileSync(file, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
    break;
  }
}

export const APP_ENV = {
  get port(): number {
    return Number(process.env.PORT || 4000);
  },
  get frontendOrigin(): string {
    return process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
  },
  get jwtSecret(): string {
    return process.env.JWT_SECRET || 'cricverse-dev-secret-change-me-in-production-32chars';
  },
  get jwtExpiresInSeconds(): number {
    return Number(process.env.JWT_EXPIRES_IN_SECONDS || 604800);
  },
  get roomExpiryMinutes(): number {
    return Number(process.env.ROOM_EXPIRY_MINUTES || 120);
  },
};
