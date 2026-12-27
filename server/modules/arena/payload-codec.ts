import { ARENA_INPUT_ENCODED_PREFIX } from '@shared/api.interface';

const BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;

export function decodeArenaText(value: string): string {
  if (!value.startsWith(ARENA_INPUT_ENCODED_PREFIX)) return value;
  const raw = value.slice(ARENA_INPUT_ENCODED_PREFIX.length);
  if (raw.length === 0 || !BASE64_PATTERN.test(raw)) return value;
  return Buffer.from(raw, 'base64').toString('utf8');
}

export function decodeArenaInput(input: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!input) return {};
  const decoded: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    decoded[key] = typeof value === 'string' ? decodeArenaText(value) : value;
  }
  return decoded;
}
