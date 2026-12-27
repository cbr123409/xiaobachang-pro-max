import type { LevelBookRef } from '../api.interface';

/**
 * 每一关对应的《网安一本通》（Windows 零基础版）章节。
 * 与电子书「附录 F：小靶场 Pro Max 关卡 × 本书章节对照表」保持一致。
 */
export const LEVEL_BOOK_REFS: Record<string, LevelBookRef> = {
  'novice-01-http': { chapter: '第二章', chapterTitle: '网络与 HTTP 基础：看懂每一次“对话”', sections: '2.2 HTTP 请求报文、2.3 状态码' },
  'novice-02-robots': { chapter: '第六章', chapterTitle: '渗透测试方法论：像侦探一样查案', sections: '6.2 被动信息收集、6.3 主动探测' },
  'novice-03-source': { chapter: '第四章 / 第九章', chapterTitle: 'Web 应用基础速通 / 工具箱', sections: '4.1 前端：浏览器里发生了什么、9.1 浏览器开发者工具（F12）' },
  'novice-04-weakpass': { chapter: '第八章', chapterTitle: '漏洞图鉴（下）：文件、权限与逻辑', sections: '8.5 身份认证缺陷' },
  'novice-05-ratelimit': { chapter: '第八章', chapterTitle: '漏洞图鉴（下）：文件、权限与逻辑', sections: '8.5 身份认证缺陷' },
  'novice-06-idor': { chapter: '第八章', chapterTitle: '漏洞图鉴（下）：文件、权限与逻辑', sections: '8.4 越权访问与 IDOR' },
  'advanced-01-sqli-login': { chapter: '第七章', chapterTitle: '漏洞图鉴（上）：注入与跨站', sections: '7.1 SQL 注入' },
  'advanced-02-sqli-union': { chapter: '第七章', chapterTitle: '漏洞图鉴（上）：注入与跨站', sections: '7.1 SQL 注入（UNION 查询）' },
  'advanced-03-xss': { chapter: '第七章', chapterTitle: '漏洞图鉴（上）：注入与跨站', sections: '7.2 XSS 跨站脚本' },
  'advanced-04-csrf': { chapter: '第七章', chapterTitle: '漏洞图鉴（上）：注入与跨站', sections: '7.3 CSRF 跨站请求伪造' },
  'advanced-05-ssrf': { chapter: '第七章', chapterTitle: '漏洞图鉴（上）：注入与跨站', sections: '7.4 SSRF 服务端请求伪造' },
  'advanced-06-upload': { chapter: '第八章', chapterTitle: '漏洞图鉴（下）：文件、权限与逻辑', sections: '8.1 任意文件上传' },
  'advanced-07-traversal': { chapter: '第八章', chapterTitle: '漏洞图鉴（下）：文件、权限与逻辑', sections: '8.2 路径穿越与任意文件读取' },
  'advanced-08-command': { chapter: '第八章 / 第三章', chapterTitle: '漏洞图鉴（下）/ Windows 命令行与系统生存课', sections: '8.3 命令注入、3.5 必会命令速查' },
  'boss-01-jwt': { chapter: '第二章 / 第八章', chapterTitle: '网络与 HTTP 基础 / 漏洞图鉴（下）', sections: '2.5 Cookie、Session、Token、8.5 身份认证缺陷' },
  'boss-02-session': { chapter: '第二章', chapterTitle: '网络与 HTTP 基础：看懂每一次“对话”', sections: '2.5 Cookie、Session、Token' },
  'boss-03-price': { chapter: '第八章', chapterTitle: '漏洞图鉴（下）：文件、权限与逻辑', sections: '8.6 其他常见类型（业务逻辑漏洞）' },
  'boss-04-coupon': { chapter: '第八章', chapterTitle: '漏洞图鉴（下）：文件、权限与逻辑', sections: '8.6 其他常见类型（业务逻辑漏洞）' },
  'boss-05-headers': { chapter: '第十三章', chapterTitle: '防守视角：从破坏者变成建设者', sections: '13.3 HTTP 安全响应头' },
  'boss-06-fix': { chapter: '第十三章', chapterTitle: '防守视角：从破坏者变成建设者', sections: '13.2 常见漏洞的正确修复代码速查' },
};

export const FALLBACK_BOOK_REF: LevelBookRef = {
  chapter: '第二章',
  chapterTitle: '网络与 HTTP 基础：看懂每一次“对话”',
  sections: '2.2 HTTP 请求报文、2.3 状态码',
};
