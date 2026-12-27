import { createHmac, timingSafeEqual } from 'crypto';
import { ALL_LEVELS } from '@shared/levels';

const FLAG_SECRET: string = process.env.APP_SECRET || 'xiaobachang-arena-secret-v1';

export function generateFlag(userId: string, levelId: string): string {
  const digest = createHmac('sha256', FLAG_SECRET)
    .update(`${userId}:${levelId}`)
    .digest('hex')
    .slice(0, 20);
  return `flag{${digest}}`;
}

export function verifyFlag(userId: string, levelId: string, submitted: string): boolean {
  const expected = Buffer.from(generateFlag(userId, levelId));
  const actual = Buffer.from(submitted.trim());
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function buildCertificateCode(userId: string): string {
  const digest = createHmac('sha256', FLAG_SECRET).update(`cert:${userId}`).digest('hex').slice(0, 12);
  return `ARENA-${digest.toUpperCase()}`;
}

export function getShanghaiDate(now: Date = new Date()): string {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export function addDays(dateStr: string, delta: number): string {
  const date = new Date(`${dateStr}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function pickDailyLevelId(dateStr: string): string {
  let hash = 0;
  for (let i = 0; i < dateStr.length; i += 1) {
    hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
  }
  return ALL_LEVELS[hash % ALL_LEVELS.length].id;
}

export const DAILY_BONUS_XP = 50;

export function toIsoString(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}
