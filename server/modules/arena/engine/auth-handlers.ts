import type { ArenaHandler } from './types';
import { readString } from './types';
import { readNumberArray } from './state';

const JSON_HEADERS: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' };

export const handleNovice04Weakpass: ArenaHandler = (action, input, ctx) => {
  const username = readString(input, 'username').trim();
  const password = readString(input, 'password');
  if (username === 'admin' && password === 'admin123') {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, role: 'admin', message: '登录成功，欢迎回来，管理员。', flag: ctx.flag },
      solved: true,
      message: '登录成功！默认口令 admin / admin123 被命中。',
    };
  }
  return {
    status: 401,
    headers: JSON_HEADERS,
    body: { ok: false, message: '用户名或密码错误' },
    message: '401 · 用户名或密码错误',
  };
};

const LOGIN_WINDOW_MS = 60_000;
const LOGIN_MAX_FAILS = 5;

export const handleNovice05Ratelimit: ArenaHandler = (action, input, ctx) => {
  const username = readString(input, 'username').trim();
  const password = readString(input, 'password');
  const xff = readString(input, 'xff').trim();
  const xffLabel = xff || '未提供';
  const now = Date.now();
  const storedIp = typeof ctx.state.failIp === 'string' ? ctx.state.failIp : '';
  const recent = storedIp === xffLabel
    ? readNumberArray(ctx.state.fails).filter((t) => now - t < LOGIN_WINDOW_MS)
    : [];

  if (recent.length >= LOGIN_MAX_FAILS) {
    ctx.state.fails = recent;
    ctx.state.failIp = xffLabel;
    return {
      status: 429,
      headers: { ...JSON_HEADERS, 'Retry-After': '60' },
      body: { ok: false, message: '尝试过于频繁，该 IP 已被限速，请稍后再试。' },
      message: `429 · 来源 IP「${xffLabel}」已被限速（提示：换个 X-Forwarded-For 试试）`,
    };
  }

  if (username === 'admin' && password === 'spring2024') {
    delete ctx.state.fails;
    delete ctx.state.failIp;
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, role: 'admin', message: '登录成功！', flag: ctx.flag },
      solved: true,
      message: '登录成功！限速被 X-Forwarded-For 绕过了。',
    };
  }

  recent.push(now);
  ctx.state.fails = recent;
  ctx.state.failIp = xffLabel;
  const remaining = LOGIN_MAX_FAILS - recent.length;
  const isUserMissing = username !== 'admin';
  return {
    status: 401,
    headers: JSON_HEADERS,
    body: { ok: false, message: isUserMissing ? '用户名不存在' : '密码错误' },
    meta: { remainingAttempts: remaining, xff: xffLabel },
    message: isUserMissing
      ? `401 · 用户名不存在（当前 IP 还可尝试 ${remaining} 次）`
      : `401 · 密码错误（当前 IP 还可尝试 ${remaining} 次）`,
  };
};

export const handleNovice06Idor: ArenaHandler = (action, input, ctx) => {
  const orderIdRaw = readString(input, 'orderId').trim();
  if (!/^\d+$/.test(orderIdRaw)) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '订单号必须是数字' },
      message: '400 · 订单号格式错误',
    };
  }
  const orderId = Number(orderIdRaw);
  if (orderId === 1001) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        orderId: 1001,
        owner: '我（当前登录用户）',
        item: '机械键盘',
        amount: 299,
        status: '已签收',
        note: '普通订单，无内部备注',
      },
      message: '200 · 这是你自己的订单',
    };
  }
  if (orderId === 1002) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        orderId: 1002,
        owner: 'vip_客户',
        item: '企业级防火墙',
        amount: 19999,
        status: '待发货',
        note: `内部备注：${ctx.flag}`,
      },
      solved: true,
      message: '200 · 你看到了别人的订单！',
    };
  }
  return {
    status: 404,
    headers: JSON_HEADERS,
    body: { ok: false, message: '订单不存在' },
    message: '404 · 订单不存在',
  };
};
