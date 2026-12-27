# 小靶场 Pro Max

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)

面向**完全没有编程基础、只用 Windows 的普通人**设计的联网闯关式 Web 安全练习平台，也是《网安一本通》的配套实战靶场。不需要先学 Linux、不需要写代码，靠点击积木、看提示和提交 flag 就能逐步理解常见 Web 漏洞。

**在线体验：** https://4mk3t3tbp0uqz.doubaoapps.com/app/app_17mpm9ph80c

> 打开链接即可用游客身份直接游玩，无需注册或登录。登录/云同步是可选功能，不影响核心关卡。

## 内容与功能

- **8 步零基础热身营**：Windows 文件路径与扩展名、PowerShell / CMD 常用命令、上网发生了什么、网址与 HTTP 请求响应、网页源码、Cookie，全程点击式互动。
- **20 个关卡，三区递进**：
  - 新手村 6 关：HTTP 报文、robots.txt、源码注释、弱口令、限速绕过、IDOR。
  - 进阶实验室 8 关：SQL 注入、UNION 查询、XSS、CSRF、SSRF、文件上传、路径穿越、命令注入。
  - Boss 挑战 6 关：JWT、会话、价格篡改、优惠券叠加、响应头、安全修复。
- **人话翻译词典**：61 条术语解释，专业词首次出现即给白话说明。
- **闯关系统**：分级提示、flag 校验、错题本、XP / 等级、成就、每日挑战、排行榜、好友、连续学习天数和结业证书。
- **Windows 零基础友好**：所有示例、命令、路径和模拟环境均基于 Windows 10/11 与 IIS/ASP.NET，不要求使用 Linux 命令；目标界面提供零代码积木块与一键填入。
- **游客优先**：未登录也能完整打完热身营和 20 关，进度按浏览器游客标识保存；登录仅用于可选的云同步、排行榜和证书合并。

## 技术栈

- **前端**：React 19、Vite、Tailwind CSS v4、shadcn/ui、React Router v7、TanStack Query。
- **后端**：NestJS 10、Drizzle ORM、PostgreSQL（妙搭应用数据库）、JWT / 会话与游客身份解析。
- **运行环境**：Node.js >= 22.18.0，npm >= 10.0.0。

## 本地运行说明

源代码基于妙搭全栈应用模板构建，后端依赖 `@lark-apaas/fullstack-nestjs-core`、平台数据库及登录环境。完整启动需要先准备对应的平台环境变量与数据库，仅执行 `npm install` / `npm run dev` 不一定能在任意机器上直接跑通平台能力。

```bash
# 查看 Node / npm 版本
node -v
npm -v

# 安装依赖
npm install

# 配置环境变量（示例见 .env.example）
cp .env.example .env

# 本地开发（需要平台环境支持）
npm run dev
```

常用脚本见 `package.json`：`dev`、`build`、`build:prod`、`type:check`、`lint`、`stylelint`。

## 目录结构

```text
client/                 前端页面、组件、API 封装与状态
server/                 NestJS 后端服务、关卡引擎、flag 校验与数据库 schema
shared/                 前后端共享的类型、关卡元数据与术语词典
scripts/                开发、构建、检查等平台脚本
package.json            依赖与脚本入口
LICENSE                 MITNC-1.1 许可证全文
```

## 安全与数据说明

- 所有关卡均为服务端纯函数模拟，不执行真实系统命令、不读取本机文件、不向外部目标发起请求。
- flag 由服务端生成并校验，关卡答案不会下发到前端。
- 游客进度保存在浏览器游客标识对应的服务端档案中；清除当前浏览器站点数据后会生成新的游客身份，原游客进度无法自动找回。
- 部署到公网前请把 `APP_SECRET` 等运行环境变量配置为随机强密钥，并关闭生产环境的请求/响应正文日志。
- 本项目仅用于合法的 Web 安全学习和授权靶场练习，请勿用于未授权测试。

## 许可证

本项目采用 **MITNC-1.1（MIT + No Capture License）**，全文见根目录 [LICENSE](./LICENSE)。

- 这是 **source-available（源代码可用）** 许可证，不是 OSI 定义的开源许可证，也不是 FSF 定义的自由软件许可证；GitHub 会显示为 `Other`。
- `NC` 在 MITNC 中表示 **No Capture**，不是 Creative Commons 的 NonCommercial：非排除方可以自由使用、修改、分发甚至商用。
- 如果你使用、修改或再分发本项目，请保留 `LICENSE` 中的版权声明、许可证全文和 SPDX 标识。

Copyright (c) 2026 cbr123409