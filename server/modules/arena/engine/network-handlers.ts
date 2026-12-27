import { win32 } from 'path';
import type { ArenaHandler } from './types';
import { readString } from './types';
import { isRecord, readRecord } from './state';

const JSON_HEADERS: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' };

export const handleAdvanced05Ssrf: ArenaHandler = (action, input, ctx) => {
  const rawUrl = readString(input, 'url').trim();
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: 'URL 格式不正确，需要以 http:// 或 https:// 开头' },
      message: '400 · URL 格式不正确',
    };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '只支持 http/https 协议' },
      message: '400 · 只支持 http/https 协议',
    };
  }
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname || '/';
  const meta = { fetched: rawUrl, serverSideRequest: true };

  if (host === 'internal-admin.local' && pathname.startsWith('/secret')) {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { status: 200, body: `INTERNAL FLAG: ${ctx.flag}` },
      meta,
      solved: true,
      message: '服务端访问了内网管理服务，flag 到手！',
    };
  }
  if (host === 'internal-admin.local') {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { status: 200, body: '星尘内部管理后台 · 请访问 /secret' },
      meta,
      message: '200 · 访问到了内网管理后台首页',
    };
  }
  if (host === '169.254.169.254') {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: {
        status: 200,
        body: 'instance-id: i-8f2a91c\nrole: web-server\nsecret-path: http://internal-admin.local/secret',
      },
      meta,
      message: '200 · 拿到了云元数据（里面有线索）',
    };
  }
  if (host === '127.0.0.1' || host === 'localhost') {
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { status: 200, body: '本地调试服务运行中（无 flag）' },
      meta,
      message: '200 · 访问到了本机服务',
    };
  }
  return {
    status: 502,
    headers: JSON_HEADERS,
    body: { status: 502, body: '模拟环境：仅提供应用内模拟的内网服务，无法访问外部地址。' },
    meta,
    message: '502 · 模拟环境不访问外部网络',
  };
};

export const handleAdvanced06Upload: ArenaHandler = (action, input, ctx) => {
  const files = readRecord(ctx.state.files);
  if (action === 'access') {
    const path = readString(input, 'path').trim();
    const filename = path.replace(/^\/?uploads\//, '');
    const file = files[filename];
    if (!isRecord(file)) {
      return {
        status: 404,
        headers: JSON_HEADERS,
        body: { ok: false, message: '文件不存在，请先上传' },
        message: '404 · 文件不存在',
      };
    }
    const executable = /\.(asp|aspx|asa|cer)(\.|$)/i.test(filename);
    if (executable) {
      return {
        status: 200,
        headers: JSON_HEADERS,
        body: {
          ok: true,
          message: `服务器将 ${filename} 当作脚本解析执行了（模拟）：${ctx.flag}`,
          output: `模拟执行结果：${ctx.flag}`,
          flag: ctx.flag,
        },
        solved: true,
        message: '上传的脚本被 IIS 解析，flag 到手！',
      };
    }
    const fileContent = readString(file, 'content');
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, message: '文件以静态资源返回', content: fileContent.slice(0, 200) },
      message: '200 · 返回了静态文件内容（没有执行）',
    };
  }

  const filename = readString(input, 'filename').trim();
  const content = readString(input, 'content');
  const mime = readString(input, 'mime').trim() || 'application/octet-stream';

  if (!filename) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '请填写文件名' },
      message: '400 · 请填写文件名',
    };
  }
  if (filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '文件名包含非法字符' },
      message: '400 · 文件名非法',
    };
  }
  // 模拟漏洞：黑名单大小写敏感
  if (/\.(asp|aspx)$/.test(filename)) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '禁止上传可执行脚本文件（.asp）' },
      message: '400 · 黑名单拦截了 .asp',
    };
  }
  // 模拟漏洞：只校验客户端可伪造的 Content-Type
  if (!mime.startsWith('image/')) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '只允许上传图片类型（Content-Type 必须是 image/*）' },
      message: '400 · 只允许图片类型',
    };
  }
  files[filename] = { filename, content: content.slice(0, 2000), mime };
  const fileNames = Object.keys(files);
  if (fileNames.length > 20) {
    for (const staleName of fileNames.slice(0, fileNames.length - 20)) delete files[staleName];
  }
  ctx.state.files = files;
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: { ok: true, path: `/uploads/${filename}`, message: '上传成功！' },
    message: `上传成功：/uploads/${filename}（试试访问它）`,
  };
};

const VIRTUAL_FILES: Record<string, string> = {
  'C:\\inetpub\\wwwroot\\files\\report.txt': '2025 年度安全报告：一切正常（大概）。',
  'C:\\inetpub\\wwwroot\\files\\notes.txt':
    '运维备注：重要备份放在 C:\\inetpub\\wwwroot\\backup\\ 目录下。',
  'C:\\inetpub\\wwwroot\\backup\\flag.txt': '__FLAG__',
  'C:\\Windows\\win.ini':
    '; for 16-bit app support\n[fonts]\n[extensions]\n[mci extensions]\n[files]\n',
  'C:\\flag.txt': '__FLAG__',
};

// Windows 文件系统不区分大小写
const VIRTUAL_FILES_LOWER: Record<string, string> = Object.fromEntries(
  Object.entries(VIRTUAL_FILES).map(([key, value]) => [key.toLowerCase(), value]),
);

export const handleAdvanced07Traversal: ArenaHandler = (action, input, ctx) => {
  const file = readString(input, 'file').trim();
  if (!file) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '请填写要下载的文件名' },
      message: '400 · 请填写文件名',
    };
  }
  const normalizedInput = file.replace(/\//g, '\\');
  const resolved = win32.normalize(`C:\\inetpub\\wwwroot\\files\\${normalizedInput}`);
  const content = VIRTUAL_FILES_LOWER[resolved.toLowerCase()];
  if (content === undefined) {
    return {
      status: 404,
      headers: JSON_HEADERS,
      body: { ok: false, message: `文件不存在：${resolved}` },
      meta: { resolved },
      message: '404 · 文件不存在',
    };
  }
  if (content === '__FLAG__') {
    return {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      body: { ok: true, path: resolved, content: ctx.flag },
      meta: { resolved },
      solved: true,
      message: '200 · 你成功跳出了下载目录，读到了 flag 文件！',
    };
  }
  return {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: { ok: true, path: resolved, content },
    meta: { resolved },
    message: `200 · 读取成功：${resolved}`,
  };
};

export const handleAdvanced08Command: ArenaHandler = (action, input, ctx) => {
  const host = readString(input, 'host').trim();
  if (!host) {
    return {
      status: 400,
      headers: JSON_HEADERS,
      body: { ok: false, message: '请输入主机名或 IP' },
      output: ['> 请输入主机名或 IP'],
      message: '400 · 请输入主机名或 IP',
    };
  }
  const cmd = `ping -n 1 ${host}`;
  const hasInjection = /[;|&\u0060$()]/.test(host);
  if (hasInjection) {
    const output: string[] = [`> ${cmd}`];
    if (/flag\.txt/i.test(host)) {
      output.push('正在 Ping 127.0.0.1 具有 32 字节的数据:');
      output.push('来自 127.0.0.1 的回复: 字节=32 时间=12ms TTL=128');
      output.push('');
      output.push(`模拟命令执行结果：${ctx.flag}`);
      return {
        status: 200,
        headers: JSON_HEADERS,
        body: { ok: true, output },
        output,
        meta: { cmd },
        solved: true,
        message: '命令注入成功！你读到了 C:\\flag.txt',
      };
    }
    if (/\bdir\b/i.test(host)) {
      output.push('');
      output.push('C:\\ 的目录');
      output.push('');
      output.push('2025/01/01  09:00    <DIR>          Program Files');
      output.push('2025/01/01  09:00    <DIR>          Windows');
      output.push('2025/01/01  09:00               128 flag.txt');
      output.push('');
      output.push('模拟命令执行结果：C 盘根目录下有 flag.txt');
      return {
        status: 200,
        headers: JSON_HEADERS,
        body: { ok: true, output },
        output,
        meta: { cmd },
        message: '注入执行成功！C 盘根目录下有 flag.txt',
      };
    }
    if (/\bwhoami\b/i.test(host)) {
      output.push('模拟命令执行结果：desktop-8f2a91c\\webuser');
      return {
        status: 200,
        headers: JSON_HEADERS,
        body: { ok: true, output },
        output,
        meta: { cmd },
        message: '注入执行成功！当前 Windows 账号是 desktop-8f2a91c\\webuser',
      };
    }
    if (/\bipconfig\b/i.test(host)) {
      output.push('Windows IP 配置');
      output.push('IPv4 地址 . . . . . . . . . . . . : 10.0.0.8');
      return {
        status: 200,
        headers: JSON_HEADERS,
        body: { ok: true, output },
        output,
        meta: { cmd },
        message: '注入执行成功！看到了这台电脑的 IP 地址',
      };
    }
    output.push(
      "'cmd' 不是内部或外部命令，也不是可运行的程序或批处理文件。（提示：目标文件是 C:\\flag.txt）",
    );
    return {
      status: 200,
      headers: JSON_HEADERS,
      body: { ok: true, output },
      output,
      meta: { cmd },
      message: '注入被执行了，但没读到 flag',
    };
  }
  const output = [
    `> ${cmd}`,
    `正在 Ping ${host} [93.184.216.34] 具有 32 字节的数据:`,
    '来自 93.184.216.34 的回复: 字节=32 时间=12ms TTL=117',
    '',
    `${host} 的 Ping 统计信息:`,
    '    数据包: 已发送 = 1，已接收 = 1，丢失 = 0 (0% 丢失)，',
    '往返行程的估计时间(以毫秒为单位):',
    '    最短 = 12ms，最长 = 12ms，平均 = 12ms',
  ];
  return {
    status: 200,
    headers: JSON_HEADERS,
    body: { ok: true, output },
    output,
    meta: { cmd },
    message: '200 · ping 执行完成',
  };
};
