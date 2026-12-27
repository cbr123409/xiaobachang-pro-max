import type { LevelCore } from '../api.interface';

export const bossLevels: LevelCore[] = [
  {
    id: 'boss-01-jwt',
    order: 15,
    tier: 'boss',
    kind: 'jwt',
    title: '伪造管理员令牌',
    subtitle: 'JWT 弱密钥与 alg none 绕过',
    story:
      '星尘后台的接口用 JWT（登录后服务器发的一张「电子会员卡」，由三段文字组成）鉴权。你抓到了自己的令牌：角色是 user。管理员接口只对 role=admin 开放。签名算法写着 HS256——而开发同学总爱用 "secret" 当密钥。',
    objective:
      '篡改模拟 JWT 的 payload（令牌中间那段写着你是谁的文字）成为管理员并让服务端验签通过，拿到 flag。你可以尝试 alg:none 无签名绕过，或用弱密钥重新签名。',
    knowledgePoints: ['JWT 结构', 'alg none 攻击', '弱密钥爆破'],
    difficulty: 4,
    xp: 220,
    arenaTitle: '模拟后台 · JWT 调试台',
    arenaIntro: '左侧编辑 header 与 payload，可用"用密钥签名"生成签名，再提交给服务端验证。',
    hints: [
      { text: '令牌由 header、payload、签名三段组成，payload 里的 role 是 user。', penalty: 10 },
      { text: '有的服务端接受 alg: none 的无签名令牌，试试把 alg 改成 none 并清空签名。', penalty: 15 },
      { text: '或者把 role 改成 admin，密钥用常见弱口令 secret 重新签名。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        'JWT 由 `header.payload.signature` 三段 base64url 组成。服务端用 header 里的 `alg` 决定验签算法；第三段是签名（用密钥算出来的防伪标记，内容被改过就对不上）。\n\n两类经典缺陷：\n1. **alg none**：服务端接受 `"alg":"none"` 且不校验签名；\n2. **弱密钥**：HS256 的密钥太弱（如 `secret`），攻击者可以离线猜出密钥后自行签名伪造任意 payload。',
      requestExample:
        'Authorization: Bearer eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMDI0Iiwicm9sZSI6ImFkbWluIn0.\n\n// 或用弱密钥 secret 对 HS256 重新签名',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"role":"admin","flag":"flag{...}"}',
      whyItWorked:
        '你把 payload 里的 role 改成了 admin：要么把 alg 改成 none 并去掉签名，服务端直接放行；要么猜中弱密钥 `secret` 重新签名，服务端验签通过。',
      fix:
        '服务端必须固定允许的算法（拒绝 none）；使用足够长的随机密钥；校验 iss/aud/exp；不要把敏感角色只放在可被篡改的 payload 里而不做额外校验。',
      fixCode:
        '// ✅ 固定算法 + 强密钥 + 完整校验\nconst payload = await jwt.verify(token, process.env.JWT_SECRET, {\n  algorithms: ["HS256"],\n  issuer: "stardust-api",\n  audience: "stardust-web",\n});\n// 密钥使用 32 字节以上随机值，定期轮换',
      recap: [
        'JWT 三段：header.payload.signature',
        'alg none 与弱密钥是两大经典缺陷',
        '固定算法白名单 + 强随机密钥',
      ],
    },
  },
  {
    id: 'boss-02-session',
    order: 16,
    tier: 'boss',
    kind: 'session',
    title: '被猜中的会话',
    subtitle: '会话 Cookie 伪造',
    story:
      '星尘会员中心的登录态存在 Cookie（网站让浏览器随身带的一小张「纸条」）里。你随手复制了 session 的值，发现它长得像 base64（一种把文字换成另一串字符的写法，谁都能还原）——解码之后，你看到了自己的「身份说明书」。',
    objective:
      '解码模拟会话 Cookie，把身份改成管理员并重新编码提交，让服务端认为你是 admin 并返回 flag。',
    knowledgePoints: ['会话安全', 'Cookie 明文存储', 'Base64 编码不是加密'],
    difficulty: 3,
    xp: 220,
    arenaTitle: '模拟会员中心 · Cookie 调试台',
    arenaIntro: '当前 Cookie 为 session 值，你可以编辑它，或使用"解码 / 编码"辅助工具。',
    hints: [
      { text: 'Cookie 里的 session 是 base64 编码的明文，解码看看里面写了什么。', penalty: 10 },
      { text: '解码后是 uid=1024&role=user，把 role 改成 admin 再 base64 编码。', penalty: 15 },
      { text: '把 role 改成 admin，点"编码"生成新的 session 值后提交。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '会话状态如果直接存在客户端 Cookie 里且没有签名/加密，只是做了 base64 编码，攻击者可以随意解码、修改、再编码。\n\n**Base64 不是加密**，它只是编码。会话数据必须放在服务端，或对 Cookie 做签名（如 `cookie-session`）防止篡改。',
      requestExample:
        'Cookie: session=dWlkPTEwMjQmcm9sZT1hZG1pbg==\n// base64 解码后：uid=1024&role=admin',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"uid":1024,"role":"admin","flag":"flag{...}"}',
      whyItWorked:
        '服务端直接 base64 解码 Cookie 并信任其中的 role 字段，你把 `role=user` 改成 `role=admin` 后重新编码，服务端就认为你是管理员。',
      fix:
        '会话数据保存在服务端（随机 session id + 服务端存储）；或对 Cookie 做 HMAC 签名；Cookie 设置 HttpOnly、Secure、SameSite；权限判断以服务端数据为准。',
      fixCode:
        '// ✅ 只下发随机 session id，数据存服务端\nconst sid = crypto.randomBytes(32).toString("hex");\nawait sessionStore.set(sid, { uid: 1024, role: "user" });\nres.cookie("session", sid, { httpOnly: true, secure: true, sameSite: "lax" });\n\n// 若要放 Cookie，必须签名：\nconst signed = crypto.createHmac("sha256", SECRET).update(data).digest("base64url");',
      recap: [
        'Base64 是编码不是加密',
        '客户端可改的会话字段不可信',
        '会话放服务端或做签名',
      ],
    },
  },
  {
    id: 'boss-03-price',
    order: 17,
    tier: 'boss',
    kind: 'logic',
    title: '一分钱买下服务器',
    subtitle: '业务逻辑漏洞 · 改价',
    story:
      '商城清仓处理一批退役服务器。预算只有一分钱的你，盯着下单页上那个可以修改的「单价」输入框，心想：服务器真的会相信我填的价格吗？',
    objective:
      '在模拟下单接口中篡改商品单价，用不超过 0.01 元的价格成功下单，拿到 flag。',
    knowledgePoints: ['业务逻辑漏洞', '改价', '服务端校验'],
    difficulty: 2,
    xp: 220,
    arenaTitle: '模拟商城 · 退役服务器下单页',
    arenaIntro: '商品原价 ¥9999.00。下单表单中的单价可以编辑，提交后服务端会按你传的价格创建订单。',
    hints: [
      { text: '下单时价格是浏览器传给服务器的，服务器信了吗？', penalty: 10 },
      { text: '把单价改成 0.01 再提交。', penalty: 15 },
      { text: '数量 1、单价 0.01，提交订单即可用一分钱拿下服务器。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '业务逻辑漏洞往往不是技术层面的注入，而是流程设计缺陷：**服务端信任了客户端传来的关键业务参数**（价格、数量、折扣、金额）。\n\n攻击者用浏览器开发者工具或直接改前端输入框，把 9999 改成 0.01，服务端照单全收。',
      requestExample: 'POST /api/order HTTP/1.1\nContent-Type: application/json\n\n{"productId":"srv-01","quantity":1,"price":0.01}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"ok":true,"paid":0.01,"message":"订单创建成功","flag":"flag{...}"}',
      whyItWorked:
        '下单接口直接使用了客户端提交的 `price` 字段计算金额，你把它改成 0.01 后，服务端按一分钱创建了订单。',
      fix:
        '服务端只信任自己的商品价格数据：根据 productId 查询真实价格；金额计算全部在服务端完成；对数量、折扣做范围校验；订单创建后核对实付金额。',
      fixCode:
        '// ✅ 价格只从数据库取，忽略客户端传的 price\nconst product = await db.query.products.findFirst({ where: eq(products.id, productId) });\nif (!product) throw new NotFoundException("商品不存在");\nconst total = product.price * quantity;\n// 若接入支付，校验支付金额 === total',
      recap: [
        '客户端传来的价格/金额一律不可信',
        '业务参数必须在服务端重新计算与校验',
        '改价类漏洞常见于电商、票务、充值',
      ],
    },
  },
  {
    id: 'boss-04-coupon',
    order: 18,
    tier: 'boss',
    kind: 'logic',
    title: '无限叠加的优惠券',
    subtitle: '业务逻辑漏洞 · 重复领券',
    story:
      '星尘商城发放「100 元无门槛券」，规则写着「每人限领一张」。你点了一次，成功了；又点了一次……也成功了。收银台前，你陷入了哲学思考。',
    objective:
      '利用领券接口缺少限领校验的缺陷，重复领取 5 张「100 元无门槛券」（累计 500 元），拿到 flag。',
    knowledgePoints: ['重复领取', '幂等性', '限领校验'],
    difficulty: 2,
    xp: 220,
    arenaTitle: '模拟商城 · 领券中心',
    arenaIntro: '点击领取按钮即可领券，页面会显示你已领取的张数。',
    hints: [
      { text: '领券接口没有限制"每人只能领一张"。', penalty: 10 },
      { text: '领一次成功不代表领第二次会失败，多点几次试试。', penalty: 15 },
      { text: '连续点击领取 5 次，凑够 500 元优惠即可通关。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '活动类接口如果没有做**限领校验**与**幂等控制**（同一个操作重复提交也只生效一次），攻击者可以反复调用接口刷取优惠券、积分、红包，造成资金损失。\n\n常见修复：唯一约束（用户 + 券种唯一）、数据库事务内校验、幂等键、接口限频。',
      requestExample: 'POST /api/coupon/claim HTTP/1.1\nContent-Type: application/json\n\n{"couponId":"no-threshold-100"}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"ok":true,"count":5,"message":"累计领取 5 张，已满足通关条件","flag":"flag{...}"}',
      whyItWorked:
        '领券接口每次调用都直接给当前用户新增一张券，没有检查是否已领过，你连续调用 5 次就领到了 5 张。',
      fix:
        '在数据库加唯一约束 `(user_id, coupon_id)`，领券时用事务/唯一键防止重复；对接口做限频；发放总量做库存扣减防超发。',
      fixCode:
        '// ✅ 唯一约束 + 幂等\nawait db.insert(userCoupons)\n  .values({ userId, couponId })\n  .onConflictDoNothing({ target: [userCoupons.userId, userCoupons.couponId] });\n\n-- DDL\nCREATE UNIQUE INDEX IF NOT EXISTS uniq_coupon_user ON user_coupons (user_id, coupon_id);',
      recap: [
        '限领必须由服务端保证',
        '唯一约束 + 事务 + 幂等',
        '重复领券/刷积分是典型业务漏洞',
      ],
    },
  },
  {
    id: 'boss-05-headers',
    order: 19,
    tier: 'boss',
    kind: 'headers',
    title: '给门户装上防弹玻璃',
    subtitle: '安全响应头与 CSP 加固',
    story:
      '星尘门户上线前被安全扫描打了 0 分：缺少安全响应头，页面里还有内联脚本。现在轮到你给它配上「防弹玻璃」——既挡住点击劫持（把别人的网站嵌进自己页面骗你点）、MIME 嗅探（浏览器乱猜文件类型），又不让内联脚本乱跑。',
    objective:
      '为模拟门户配置正确的安全响应头：CSP（内容安全策略：写在响应头里的资源白名单，禁止内联且只允许同源脚本）、X-Frame-Options、X-Content-Type-Options、Referrer-Policy，提交评估并通过全部检查拿到 flag。',
    knowledgePoints: ['CSP 内容安全策略', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy'],
    difficulty: 3,
    xp: 220,
    arenaTitle: '模拟门户 · 响应头加固配置台',
    arenaIntro: '填写或选择各项安全响应头，点击"提交评估"查看逐项诊断与得分。',
    hints: [
      { text: '先想想页面里那个内联脚本：CSP 要禁止内联，又要允许同源脚本。', penalty: 10 },
      { text: "CSP 写 default-src 'self'; script-src 'self'，不要出现 unsafe-inline。", penalty: 15 },
      { text: "CSP: default-src 'self'; script-src 'self'；X-Frame-Options: DENY；X-Content-Type-Options: nosniff；Referrer-Policy: no-referrer。", penalty: 20 },
    ],
    walkthrough: {
      principle:
        '安全响应头是低成本的纵深防御：\n- **CSP**：限制资源加载来源，`default-src \'self\'` 只允许本站资源，禁止 `unsafe-inline` 可拦掉内联 XSS；\n- **X-Frame-Options: DENY**：禁止页面被 iframe（内嵌框架：在一个网页里再嵌进另一个网页的小窗口）嵌套，防点击劫持；\n- **X-Content-Type-Options: nosniff**：禁止浏览器猜测 MIME 类型（文件类型标记）；\n- **Referrer-Policy**：控制 Referer（来源页）信息泄露。',
      requestExample:
        'HTTP/1.1 200 OK\nContent-Security-Policy: default-src \'self\'; script-src \'self\'\nX-Frame-Options: DENY\nX-Content-Type-Options: nosniff\nReferrer-Policy: no-referrer',
      responseExample:
        '{"score":100,"passed":4,"total":4,"flag":"flag{...}"}',
      whyItWorked:
        '你配置的 CSP 只允许同源脚本且禁止内联，同时补齐了防点击劫持、防 MIME 嗅探与 Referrer 策略，四项检查全部通过。',
      fix:
        '在网关或应用层统一注入安全响应头；CSP 从 `default-src \'self\'` 起步，按需精确放行；避免使用 unsafe-inline，内联脚本改用外部文件 + nonce/hash。',
      fixCode:
        '<!-- web.config：统一注入安全响应头（IIS 网站配置） -->\n<system.webServer>\n  <httpProtocol>\n    <customHeaders>\n      <add name="Content-Security-Policy" value="default-src \'self\'; script-src \'self\'" />\n      <add name="X-Frame-Options" value="DENY" />\n      <add name="X-Content-Type-Options" value="nosniff" />\n      <add name="Referrer-Policy" value="no-referrer" />\n    </customHeaders>\n  </httpProtocol>\n</system.webServer>',
      recap: [
        'CSP 禁止内联可有效缓解 XSS',
        'X-Frame-Options 防点击劫持',
        'nosniff 禁止 MIME 嗅探',
        '安全头在网关或 IIS 统一注入',
      ],
    },
  },
  {
    id: 'boss-06-fix',
    order: 20,
    tier: 'boss',
    kind: 'fix',
    title: '白帽的最终考卷',
    subtitle: '综合修复加固题',
    story:
      '靶场管理员把你叫到办公室：「前面 19 关你都走过了，最后一张卷子——不是让你挖，而是让你修。真正的白帽，能把洞堵上。」',
    objective:
      '完成 5 道修复加固单选题，全部答对即可获得最终 flag。题目覆盖 SQL 注入、XSS、命令注入、文件上传与越权。',
    knowledgePoints: ['修复加固', '安全编码', '防御思维'],
    difficulty: 3,
    xp: 260,
    arenaTitle: '模拟考场 · 白帽结业测试',
    arenaIntro: '共 5 道单选题，选择答案后提交判分；全部正确即可拿到最终 flag。',
    hints: [
      { text: '五道题都来自前 19 关的原理，回想"根本原因"而不是"表面补丁"。', penalty: 10 },
      { text: '关键词：参数化查询、上下文输出编码、execFile 参数数组、白名单+重命名、服务端归属校验。', penalty: 15 },
      { text: '正确选项依次是 B、B、C、C、C。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '安全修复的核心原则：**不信任用户输入、在服务端做校验、使用安全的 API、最小权限、纵深防御**。\n\n- SQL 注入 → 参数化查询\n- XSS → 上下文输出编码 + CSP\n- 命令注入 → 避免拼接系统命令行，用参数化 API\n- 文件上传 → 白名单 + 重命名 + 不可执行目录\n- 越权 → 服务端校验资源归属',
      requestExample:
        'POST /api/final-exam HTTP/1.1\nContent-Type: application/json\n\n{"q1":"B","q2":"B","q3":"C","q4":"C","q5":"C"}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"score":5,"total":5,"message":"全部正确，恭喜结业！","flag":"flag{...}"}',
      whyItWorked:
        '你准确选出了每一类漏洞的根本修复方式：参数化查询、输出编码+CSP、参数化命令 API、上传白名单与隔离、服务端归属校验。',
      fix:
        '把安全融入开发流程：使用安全编码规范、代码审计与自动扫描、依赖更新、最小权限与日志告警。',
      fixCode:
        '// 五条铁律\n// 1. SQL: 参数化查询\n// 2. XSS: 输出编码 + CSP\n// 3. 命令: execFile 参数数组 + 白名单\n// 4. 上传: 白名单 + 重命名 + 非可执行目录\n// 5. 越权: 服务端校验资源归属',
      recap: [
        '修复要针对根本原因，而不是加黑名单补丁',
        '输入校验 + 输出编码 + 安全 API',
        '服务端永远是权限判断的唯一可信来源',
      ],
    },
  },
];
