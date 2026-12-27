import type { ArenaHandler } from './types';
import { normalizePath, readString } from './types';

const HTML_HEADERS: Record<string, string> = {
  'Content-Type': 'text/html; charset=utf-8',
  Server: 'Microsoft-IIS/10.0',
  'X-Powered-By': 'ASP.NET',
  'Cache-Control': 'no-cache',
};

const HOME_HTML = [
  '<!DOCTYPE html>',
  '<html lang="zh-CN">',
  '<head>',
  '  <meta charset="utf-8" />',
  '  <title>星尘科技 · 让数据闪耀</title>',
  '</head>',
  '<body>',
  '  <h1>星尘科技</h1>',
  '  <p>专注企业级数据服务的可靠伙伴。</p>',
  '  <nav><a href="/about">关于我们</a> · <a href="/contact">联系我们</a></nav>',
  '</body>',
  '</html>',
].join('\n');

const HOME_WITH_COMMENT = [
  '<!DOCTYPE html>',
  '<html lang="zh-CN">',
  '<head>',
  '  <meta charset="utf-8" />',
  '  <title>星尘科技 · 让数据闪耀</title>',
  '  <!-- TODO(老张): 临时管理入口 /admin-portal-7f3a 上线前记得删掉 -->',
  '</head>',
  '<body>',
  '  <h1>星尘科技</h1>',
  '  <p>专注企业级数据服务的可靠伙伴。</p>',
  '  <script src="/static/app.js"></script>',
  '</body>',
  '</html>',
].join('\n');

export const handleNovice01Http: ArenaHandler = (action, input, ctx) => {
  const method = (readString(input, 'method') || 'GET').toUpperCase();
  const targetPath = normalizePath(readString(input, 'path'));
  if (method !== 'GET') {
    return {
      status: 405,
      headers: { Allow: 'GET', 'Content-Type': 'text/plain; charset=utf-8' },
      body: '405 Method Not Allowed',
      message: '405 · 这个模拟站点只接受 GET 请求',
    };
  }
  if (targetPath === '/') {
    return {
      status: 200,
      headers: { ...HTML_HEADERS, 'X-Lab-Flag': ctx.flag },
      body: HOME_HTML,
      solved: true,
      message: '200 OK · 首页返回了，仔细看看响应头。',
    };
  }
  return {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: '<h1>404 Not Found</h1><p>页面不存在</p>',
    message: '404 · 页面不存在',
  };
};

export const handleNovice02Robots: ArenaHandler = (action, input, ctx) => {
  const targetPath = normalizePath(readString(input, 'path'));
  if (targetPath === '/robots.txt') {
    return {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: 'User-agent: *\nDisallow: /secret-backup-2024/\nDisallow: /admin/\n',
      message: '200 OK · robots.txt 返回了，看看 Disallow 列表。',
    };
  }
  if (
    targetPath === '/secret-backup-2024' ||
    targetPath === '/secret-backup-2024/index.html'
  ) {
    return {
      status: 200,
      headers: HTML_HEADERS,
      body: [
        '<!DOCTYPE html>',
        '<html><head><title>星尘科技 · 备份目录</title></head><body>',
        '  <h1>2024 年度备份索引</h1>',
        '  <p>该目录不应被公开访问。</p>',
        `  <pre>内部口令：${ctx.flag}</pre>`,
        '</body></html>',
      ].join('\n'),
      solved: true,
      message: '200 OK · 你找到了被 robots.txt 隐藏的备份目录！',
    };
  }
  if (targetPath === '/admin') {
    return {
      status: 403,
      headers: HTML_HEADERS,
      body: '<h1>403 Forbidden</h1><p>管理员区域，禁止访问</p>',
      message: '403 · 管理员区域禁止访问',
    };
  }
  if (targetPath === '/') {
    return {
      status: 200,
      headers: HTML_HEADERS,
      body: HOME_HTML,
      message: '200 OK · 这是官网首页，没有更多线索。',
    };
  }
  return {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: '<h1>404 Not Found</h1>',
    message: '404 · 页面不存在',
  };
};

export const handleNovice03Source: ArenaHandler = (action, input, ctx) => {
  const targetPath = normalizePath(readString(input, 'path'));
  if (targetPath === '/') {
    return {
      status: 200,
      headers: HTML_HEADERS,
      body: HOME_WITH_COMMENT,
      message: '200 OK · 首页源码返回了，逐行读一读。',
    };
  }
  if (targetPath === '/static/app.js') {
    return {
      status: 200,
      headers: { 'Content-Type': 'application/javascript; charset=utf-8' },
      body: [
        '// 星尘科技官网脚本',
        '// 管理后台入口: /admin-portal-7f3a',
        "console.log('stardust site loaded');",
      ].join('\n'),
      message: '200 OK · 拿到前端脚本了。',
    };
  }
  if (targetPath === '/admin-portal-7f3a') {
    return {
      status: 200,
      headers: HTML_HEADERS,
      body: [
        '<!DOCTYPE html>',
        '<html><head><title>星尘科技 · 临时管理入口</title></head><body>',
        '  <h1>欢迎回来，管理员</h1>',
        `  <p>内部审计口令：${ctx.flag}</p>`,
        '</body></html>',
      ].join('\n'),
      solved: true,
      message: '200 OK · 你找到了被注释隐藏的管理入口！',
    };
  }
  return {
    status: 404,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    body: '<h1>404 Not Found</h1>',
    message: '404 · 页面不存在',
  };
};
