import { BadRequestException } from '@nestjs/common';
import type { Request } from 'express';
import { ARENA_GUEST_HEADER } from '@shared/api.interface';

const GUEST_PREFIX = 'guest:';
const GUEST_ID_PATTERN = /^[A-Za-z0-9-]{8,64}$/;

export function isGuestUserId(userId: string): boolean {
  return userId.startsWith(GUEST_PREFIX);
}

export function toGuestUserId(raw: string): string | null {
  const value = raw.trim();
  const bare = value.startsWith(GUEST_PREFIX) ? value.slice(GUEST_PREFIX.length) : value;
  if (!GUEST_ID_PATTERN.test(bare)) return null;
  return `${GUEST_PREFIX}${bare}`;
}

export function resolveArenaUserId(req: Request): string {
  const platformUserId: string | undefined = req.userContext?.userId || undefined;
  if (platformUserId) return platformUserId;
  const headerValue = req.headers[ARENA_GUEST_HEADER.toLowerCase()];
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const guestId = typeof raw === 'string' ? toGuestUserId(raw) : null;
  if (guestId) return guestId;
  throw new BadRequestException('缺少游客标识，请刷新页面后重试');
}
