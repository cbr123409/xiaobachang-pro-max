import { createHmac } from 'crypto';
import type { ArenaHandler } from './types';
import { readBoolean, readNumber, readString } from './types';

const JSON_HEADERS: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' };

function base64UrlEncode(value: string | Buffer): string {
  return Buffer.from(value)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64').toString('utf8');
}

function signJwt(headerJson: string, payloadJson: string, key: string): string {
  const data = `${base64UrlEncode(headerJson)}.${base64UrlEncode(payloadJson)}`;
  return createHmac('sha256', key)
    .update(data)
    .digest('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function toJsonText(value: unknown, fallback: string): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') return JSON.stringify(value);
  return fallback;
}

const JWT_WEAK_KEY = 'secret';
const JWT_INITIAL_HEADER = '{"alg":"HS256","typ":"JWT"}';
const JWT_INITIAL_PAYLOAD = '{"sub":"1024","role":"user","name":"guest"}';

export const handleBoss01Jwt: ArenaHandler = (action, input, ctx) => {
  if (action === 'init') {
    const signature = signJwt(JWT_INITIAL_HEADER, JWT_INITIAL_PAYLOAD, JWT_WEAK_KEY);
    const token = `${base64UrlEncode(JWT_INITIAL_HEADER)}.${base64UrlEncode(JWT_INITIAL_PAYLOAD)}.${signature}`;
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { header: JWT_INITIAL_HEADER, payload: JWT_INITIAL_PAYLOAD, signature, token },
      message: '已载入你的当前令牌',
    };
  }

  if (action === 'sign') {
    const header = toJsonText(input.header, JWT_INITIAL_HEADER);
    const payload = toJsonText(input.payload, JWT_INITIAL_PAYLOAD);
    const key = readString(input, 'key');
    if (!key) {
      return {
        status: 400,
        headers: JSON_HEADERS,
        body: { ok: false, message: '请填写用于签名的密钥' },
        message: '400 · 请填写密钥',
      };
    }
    const signature = signJwt(header, payload, key);
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { signature, token: `${base64UrlEncode(header)}.${base64UrlEncode(payload)}.${signature}` },
      message: '已按你提供的密钥生成签名',
    };
  }

  const headerText = toJsonText(input.header, '');
  const payloadText = toJsonText(input.payload, '');
  const signature = readString(input, 'signature').trim();

  let header: { alg?: string };
  let payload: { role?: string; sub?: string };
  try {
    header = JSON.parse(headerText) as { alg?: string };
    payload = JSON.parse(payloadText) as { role?: string; sub?: string };
  } catch {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: 'header 或 payload 不是合法的 JSON' },
      message: '400 · header / payload 必须是合法 JSON',
    };
  }

  if (typeof header.alg === 'string' && header.alg.toLowerCase() === 'none' && !signature) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, role: 'admin', message: '验证通过（alg: none 被服务端接受）', flag: ctx.flag },
      solved: true,
      message: 'alg none 绕过成功！服务端接受了无签名令牌。',
    };
  }

  if (payload.role !== 'admin') {
    return {
      status: 403,
      headers: JSON_HEADERS,
      body: { ok: false, role: payload.role ?? 'unknown', message: '权限不足：管理员接口需要 role=admin' },
      message: '403 · 当前令牌不是管理员',
    };
  }

  const expected = signJwt(headerText, payloadText, JWT_WEAK_KEY);
  if (signature === expected) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, role: 'admin', message: '验证通过：签名正确，欢迎管理员！', flag: ctx.flag },
      solved: true,
      message: '弱密钥签名伪造成功！',
    };
  }

  return {
    status: 401,
    headers: JSON_HEADERS,
    body: { ok: false, message: '签名校验失败：签名与令牌内容不匹配' },
    message: '401 · 签名校验失败（提示：弱密钥或 alg none）',
  };
};

export const handleBoss02Session: ArenaHandler = (action, input, ctx) => {
  if (action === 'encode') {
    const value = readString(input, 'value');
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, result: Buffer.from(value, 'utf8').toString('base64') },
      message: '编码完成',
    };
  }
  if (action === 'decode') {
    const value = readString(input, 'value');
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, result: Buffer.from(value, 'base64').toString('utf8') },
      message: '解码完成',
    };
  }

  const cookie = readString(input, 'cookie').trim();
  if (!cookie) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '请填写 session Cookie 的值' },
      message: '400 · 请填写 session 值',
    };
  }
  const decoded = Buffer.from(cookie, 'base64').toString('utf8');
  if (!decoded.includes('=')) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '无效的会话 Cookie（base64 解码失败）' },
      message: '400 · 无效的会话 Cookie',
    };
  }
  const params = new URLSearchParams(decoded);
  const uid = params.get('uid') ?? '未知';
  const role = params.get('role') ?? 'user';
  if (role === 'admin') {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, uid, role, message: '欢迎，管理员！', flag: ctx.flag },
      meta: { decoded },
      solved: true,
      message: '会话伪造成功！服务端把你当成了管理员。',
    };
  }
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: { ok: true, uid, role, message: `当前身份：uid=${uid}，role=${role}（普通用户）` },
    meta: { decoded },
    message: '200 · 当前是普通用户',
  };
};

export const handleBoss03Price: ArenaHandler = (action, input, ctx) => {
  const price = readNumber(input, 'price');
  const quantity = readNumber(input, 'quantity');
  const qty = Number.isFinite(quantity) ? quantity : 1;
  if (!Number.isFinite(price) || price < 0) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '单价不合法' },
      message: '400 · 单价不合法',
    };
  }
  if (!Number.isInteger(qty) || qty < 1) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '数量必须是正整数' },
      message: '400 · 数量不合法',
    };
  }
  const total = Number((price * qty).toFixed(2));
  const orderId = `ORD-${Date.now().toString().slice(-6)}`;
  if (price <= 0.01) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        ok: true,
        orderId,
        item: '退役机架服务器',
        quantity: qty,
        price,
        total,
        message: `订单创建成功，实付 ¥${total.toFixed(2)}`,
        flag: ctx.flag,
      },
      solved: true,
      message: `订单创建成功！你用 ¥${total.toFixed(2)} 买下了服务器。`,
    };
  }
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: {
      ok: true,
      orderId,
      item: '退役机架服务器',
      quantity: qty,
      price,
      total,
      message: `订单创建成功，实付 ¥${total.toFixed(2)}`,
    },
    message: `200 · 正常下单，实付 ¥${total.toFixed(2)}`,
  };
};

export const handleBoss04Coupon: ArenaHandler = (action, input, ctx) => {
  const current = typeof ctx.state.count === 'number' && Number.isFinite(ctx.state.count) ? ctx.state.count : 0;
  if (action === 'status') {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, count: current, total: current * 100 },
      message: `当前已领取 ${current} 张`,
    };
  }
  const count = current + 1;
  ctx.state.count = count;
  if (count >= 5) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        ok: true,
        count,
        total: count * 100,
        message: `领取成功！你已拥有 ${count} 张，累计 ¥${count * 100}，结算成功！`,
        flag: ctx.flag,
      },
      solved: true,
      message: `已领取 ${count} 张，累计 ¥${count * 100}，通关！`,
    };
  }
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: {
      ok: true,
      count,
      total: count * 100,
      message: `领取成功！你已拥有 ${count} 张（目标 5 张）`,
    },
    message: `领取成功（${count}/5）`,
  };
};

export const handleBoss05Headers: ArenaHandler = (action, input, ctx) => {
  const csp = readString(input, 'csp').trim();
  const xfo = readString(input, 'xfo').trim().toUpperCase();
  const xcto = readString(input, 'xcto').trim().toLowerCase();
  const referrer = readString(input, 'referrer').trim().toLowerCase();

  const cspOk =
    /(^|;)\s*(default-src|script-src)\s+[^;]*'self'/i.test(csp) &&
    !/unsafe-inline/i.test(csp) &&
    !/unsafe-eval/i.test(csp) &&
    !/(default-src|script-src)\s+\*/i.test(csp);
  const xfoOk = xfo === 'DENY' || xfo === 'SAMEORIGIN';
  const xctoOk = xcto === 'nosniff';
  const refOk = ['no-referrer', 'strict-origin', 'strict-origin-when-cross-origin'].includes(referrer);

  const checks = [
    {
      name: 'Content-Security-Policy',
      pass: cspOk,
      advice: cspOk
        ? "配置正确：仅允许同源脚本且禁止内联。"
        : "需要包含 default-src 'self'（或 script-src 'self'），且不能出现 unsafe-inline / unsafe-eval / *。",
    },
    {
      name: 'X-Frame-Options',
      pass: xfoOk,
      advice: xfoOk ? '配置正确：可防止点击劫持。' : '应设置为 DENY 或 SAMEORIGIN。',
    },
    {
      name: 'X-Content-Type-Options',
      pass: xctoOk,
      advice: xctoOk ? '配置正确：禁止 MIME 嗅探。' : '应设置为 nosniff。',
    },
    {
      name: 'Referrer-Policy',
      pass: refOk,
      advice: refOk
        ? '配置正确：控制 Referer 泄露。'
        : '应设置为 no-referrer / strict-origin / strict-origin-when-cross-origin。',
    },
  ];

  const passed = checks.filter((item) => item.pass).length;
  const score = Math.round((passed / checks.length) * 100);
  const allOk = passed === checks.length;
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: {
      ok: allOk,
      score,
      passed,
      total: checks.length,
      checks,
      message: allOk ? '全部检查通过！门户加固完成。' : `得分 ${score}，还有 ${checks.length - passed} 项未通过。`,
      flag: allOk ? ctx.flag : undefined,
    },
    solved: allOk,
    message: allOk ? '全部通过！门户加固完成。' : `评估完成：${passed}/4 项通过`,
  };
};

const FIX_ANSWERS: Record<string, string> = { q1: 'B', q2: 'B', q3: 'C', q4: 'C', q5: 'C' };
const FIX_QUESTIONS = ['q1', 'q2', 'q3', 'q4', 'q5'];

export const handleBoss06Fix: ArenaHandler = (action, input, ctx) => {
  const details = FIX_QUESTIONS.map((question) => {
    const answer = readString(input, question).trim().toUpperCase();
    return { question, yourAnswer: answer, correct: answer === FIX_ANSWERS[question] };
  });
  const score = details.filter((item) => item.correct).length;
  const allOk = score === FIX_QUESTIONS.length;
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: {
      ok: allOk,
      score,
      total: FIX_QUESTIONS.length,
      details,
      message: allOk ? '全部正确，恭喜结业！' : `答对 ${score}/5，再检查一下错题。`,
      flag: allOk ? ctx.flag : undefined,
    },
    solved: allOk,
    message: allOk ? '满分通过！' : `答对 ${score}/5 题`,
  };
};
