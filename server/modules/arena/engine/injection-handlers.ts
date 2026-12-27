import type { ArenaHandler } from './types';
import { readBoolean, readNumber, readString } from './types';
import { readStringArray } from './state';

const JSON_HEADERS: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' };

function isSqlLoginBypass(username: string, password: string): boolean {
  const combined = `${username} ${password}`;
  const tautology =
    /\bor\b\s+['"]?1['"]?\s*=\s*['"]?1\b/i.test(combined) ||
    /\bor\b\s+'[^']*'\s*=\s*'[^']*'/i.test(combined) ||
    /\bor\b\s+"[^"]*"\s*=\s*"[^"]*"/i.test(combined);
  const commentBypass = /admin\s*'\s*(--|#)/i.test(username) || /admin'\s*(--|#)/i.test(username);
  return tautology || commentBypass;
}

export const handleAdvanced01SqliLogin: ArenaHandler = (action, input, ctx) => {
  const username = readString(input, 'username');
  const password = readString(input, 'password');
  const sql = `SELECT id, username, role FROM users WHERE username = '${username}' AND password = '${password}'`;
  if (isSqlLoginBypass(username, password)) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, role: 'admin', message: '登录成功！欢迎管理员。', flag: ctx.flag },
      meta: { sql },
      solved: true,
      message: '登录成功！密码校验被你的注入绕过了。',
    };
  }
  return {
    status: 401,
    headers: JSON_HEADERS,
    body: { ok: false, message: '用户名或密码错误' },
    meta: { sql },
    message: '401 · 用户名或密码错误（右侧看看实际执行的 SQL）',
  };
};

const PRODUCTS: Record<string, { id: number; name: string; price: number }> = {
  '1': { id: 1, name: '机械键盘', price: 299 },
  '2': { id: 2, name: '人体工学椅', price: 899 },
  '3': { id: 3, name: '显示器支架', price: 159 },
};

export const handleAdvanced02SqliUnion: ArenaHandler = (action, input, ctx) => {
  const raw = readString(input, 'id').trim();
  const sql = `SELECT id, name, price FROM products WHERE id = ${raw}`;
  if (/union\s+(all\s+)?select/i.test(raw) && /secrets/i.test(raw)) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { rows: [{ id: 1, name: ctx.flag, price: 1 }] },
      meta: { sql, rowCount: 1 },
      solved: true,
      message: '查询返回 1 条记录——flag 出现在商品名位置！',
    };
  }
  if (/^\d+$/.test(raw)) {
    const row = PRODUCTS[raw];
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { rows: row ? [row] : [] },
      meta: { sql, rowCount: row ? 1 : 0 },
      message: row ? '200 · 查询成功' : '200 · 没有找到该商品',
    };
  }
  if (/union/i.test(raw)) {
    return {
      status: 500,
      headers: JSON_HEADERS,
      body: { error: 'SQL 错误：UNION 查询的列数不匹配' },
      meta: { sql },
      message: '500 · 列数不匹配（提示：products 表是 3 列）',
    };
  }
  return {
    status: 500,
    headers: JSON_HEADERS,
    body: { error: 'SQL 错误：syntax error at or near input' },
    meta: { sql },
    message: '500 · SQL 语法错误（提示：你的输入被直接拼进了 SQL）',
  };
};

const XSS_PATTERN = /<script[\s>]|on[a-z]+\s*=|javascript:|<svg[\s>]|srcdoc\s*=/i;

export const handleAdvanced03Xss: ArenaHandler = (action, input, ctx) => {
  const content = readString(input, 'content').trim();
  if (!content) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '留言内容不能为空' },
      message: '400 · 留言内容不能为空',
    };
  }
  if (content.length > 300) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '留言不能超过 300 个字符' },
      message: '400 · 留言太长',
    };
  }
  const list = [...readStringArray(ctx.state.messages), content];
  const trimmed = list.slice(-20);
  ctx.state.messages = trimmed;

  if (XSS_PATTERN.test(content)) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        ok: true,
        message: '留言已发布。管理员机器人访问了留言板，你的脚本被执行了！',
        messages: trimmed,
        flag: ctx.flag,
      },
      solved: true,
      message: '管理员已查看留言，XSS 触发成功！',
    };
  }
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: {
      ok: true,
      message: '留言已发布。管理员机器人访问了留言板，但没有执行任何脚本。',
      messages: trimmed,
    },
    message: '留言已发布，但管理员没有执行脚本',
  };
};

export const handleAdvanced04Csrf: ArenaHandler = (action, input, ctx) => {
  const to = readString(input, 'to').trim();
  const amount = readNumber(input, 'amount');
  const autoSubmit = readBoolean(input, 'autoSubmit');
  const safeTo = to.replace(/[<>&"]/g, '');
  const safeAmount = Number.isFinite(amount) ? String(amount) : '';
  const html = [
    '<form action="/bank/transfer" method="POST" id="csrf-form">',
    `  <input name="to" value="${safeTo}" />`,
    `  <input name="amount" value="${safeAmount}" />`,
    '</form>',
    autoSubmit ? '<script>document.getElementById("csrf-form").submit()</script>' : '<!-- 需要受害者手动点击提交 -->',
  ].join('\n');

  if (!to || !Number.isFinite(amount)) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '请填写收款人和转账金额' },
      meta: { html },
      message: '400 · 表单参数不完整',
    };
  }

  if (to === 'attacker' && amount >= 1000 && autoSubmit) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        ok: true,
        message: `受害者已向 ${to} 转账 ¥${amount}（余额 5000 → ${5000 - amount}）`,
        victimBalance: 5000 - amount,
        flag: ctx.flag,
      },
      meta: { html },
      solved: true,
      message: 'CSRF 攻击成功！受害者替你签了字。',
    };
  }

  if (to === 'attacker' && amount >= 1000) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        ok: false,
        message: '表单已渲染，但受害者没有自动提交（试试勾选「自动提交」）。',
        victimBalance: 5000,
      },
      meta: { html },
      message: '没有发生转账：表单需要自动提交',
    };
  }

  return {
    status: 200,
    headers: JSON_HEADERS,
    body: {
      ok: false,
      message: '受害者打开页面后没有发生有效转账（收款人需为 attacker，金额需 ≥ 1000）。',
      victimBalance: 5000,
    },
    meta: { html },
    message: '没有发生有效转账',
  };
};
