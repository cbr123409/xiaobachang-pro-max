import type { ArenaHandler } from './types';
import { handleNovice01Http, handleNovice02Robots, handleNovice03Source } from './http-handlers';
import { handleNovice04Weakpass, handleNovice05Ratelimit, handleNovice06Idor } from './auth-handlers';
import {
  handleAdvanced01SqliLogin,
  handleAdvanced02SqliUnion,
  handleAdvanced03Xss,
  handleAdvanced04Csrf,
} from './injection-handlers';
import {
  handleAdvanced05Ssrf,
  handleAdvanced06Upload,
  handleAdvanced07Traversal,
  handleAdvanced08Command,
} from './network-handlers';
import {
  handleBoss01Jwt,
  handleBoss02Session,
  handleBoss03Price,
  handleBoss04Coupon,
  handleBoss05Headers,
  handleBoss06Fix,
} from './boss-handlers';

export const ARENA_HANDLERS: Record<string, ArenaHandler> = {
  'novice-01-http': handleNovice01Http,
  'novice-02-robots': handleNovice02Robots,
  'novice-03-source': handleNovice03Source,
  'novice-04-weakpass': handleNovice04Weakpass,
  'novice-05-ratelimit': handleNovice05Ratelimit,
  'novice-06-idor': handleNovice06Idor,
  'advanced-01-sqli-login': handleAdvanced01SqliLogin,
  'advanced-02-sqli-union': handleAdvanced02SqliUnion,
  'advanced-03-xss': handleAdvanced03Xss,
  'advanced-04-csrf': handleAdvanced04Csrf,
  'advanced-05-ssrf': handleAdvanced05Ssrf,
  'advanced-06-upload': handleAdvanced06Upload,
  'advanced-07-traversal': handleAdvanced07Traversal,
  'advanced-08-command': handleAdvanced08Command,
  'boss-01-jwt': handleBoss01Jwt,
  'boss-02-session': handleBoss02Session,
  'boss-03-price': handleBoss03Price,
  'boss-04-coupon': handleBoss04Coupon,
  'boss-05-headers': handleBoss05Headers,
  'boss-06-fix': handleBoss06Fix,
};
