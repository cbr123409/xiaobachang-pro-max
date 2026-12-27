export type ArenaInput = Record<string, unknown>;

export interface ArenaContext {
  userId: string;
  flag: string;
  /** 每个用户每关一份的持久化状态（由 ArenaService 存取到 arena_state 表），跨实例有效 */
  state: Record<string, unknown>;
}

export interface ArenaResult {
  status: number;
  headers?: Record<string, string>;
  body?: unknown;
  output?: string[];
  solved?: boolean;
  message?: string;
  meta?: Record<string, unknown>;
}

export type ArenaHandler = (action: string, input: ArenaInput, ctx: ArenaContext) => ArenaResult;

export function readString(input: ArenaInput, key: string): string {
  const value = input[key];
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return '';
}

export function readNumber(input: ArenaInput, key: string): number {
  const raw = readString(input, key).trim();
  if (raw === '') return Number.NaN;
  return Number(raw);
}

export function readBoolean(input: ArenaInput, key: string): boolean {
  const value = input[key];
  if (typeof value === 'boolean') return value;
  return readString(input, key) === 'true';
}

export function normalizePath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '/';
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : withSlash;
}
