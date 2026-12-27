import type React from 'react';
import type { ArenaKind } from '@shared/api.interface';
import type { ArenaProps } from './types';
import {
  HttpConsoleArena,
  IdorArena,
  LoginArena,
  SqlArena,
} from './HttpLoginIdorArenas';
import {
  CommandArena,
  CsrfArena,
  SsrfArena,
  TraversalArena,
  UploadArena,
  XssArena,
} from './InjectionNetworkArenas';
import {
  FixArena,
  HeadersArena,
  JwtArena,
  LogicArena,
  SessionArena,
} from './BossArenas';

const ARENA_COMPONENTS: Record<ArenaKind, React.FC<ArenaProps>> = {
  http: HttpConsoleArena,
  login: LoginArena,
  idor: IdorArena,
  sql: SqlArena,
  xss: XssArena,
  csrf: CsrfArena,
  ssrf: SsrfArena,
  upload: UploadArena,
  traversal: TraversalArena,
  command: CommandArena,
  jwt: JwtArena,
  session: SessionArena,
  logic: LogicArena,
  headers: HeadersArena,
  fix: FixArena,
};

export function getArenaComponent(kind: ArenaKind): React.FC<ArenaProps> {
  return ARENA_COMPONENTS[kind];
}
