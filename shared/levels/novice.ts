import type { LevelCore } from '../api.interface';

export const noviceLevels: LevelCore[] = [
  {
    id: 'novice-01-http',
    order: 1,
    tier: 'novice',
    kind: 'http',
    title: '首屏里的暗号',
    subtitle: 'HTTP 报文观察与响应头信息泄露',
    story:
      '你刚加入「星尘科技」当安全实习生，第一天就接到任务：给公司官网做一次例行体检。运维老张拍着胸脯说：「我们首页干净得很，没什么好看的。」你用的是 Windows 电脑，打开自带的 Edge 浏览器就能干活。你决定不急着下结论——先给服务器（那台一直开着、专门回你网页的电脑）发一个请求（你向网站问的一句话），看看它到底回了些什么。',
    objective:
      '向模拟站点发送一个 GET / 请求，观察 HTTP（浏览器和网站之间说话的规矩）响应报文的结构，从响应头（服务器回信时贴在外面的小纸条）里找到并提交本关 flag（靶场里证明你通关的小旗子）。',
    knowledgePoints: ['HTTP 请求与响应结构', '响应头字段', '信息泄露'],
    difficulty: 1,
    xp: 100,
    arenaTitle: '模拟站点 · 星尘科技官网',
    arenaIntro: '一个迷你 HTTP 请求控制台：填好请求方法和路径，点击发送，右侧会显示服务器返回的完整响应。',
    hints: [
      { text: '目标不是看页面正文，而是看服务器回复你的"信封"——响应头。', penalty: 10 },
      { text: '响应头和响应体是分开显示的，留意以 X- 开头的自定义响应头。', penalty: 15 },
      { text: '发送 GET / 后逐行检查响应头，X-Lab-Flag 的值就是本关 flag。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '一次 HTTP 响应由**状态行**、**响应头**、**空行**和**响应体**四部分组成。浏览器通常只把响应体渲染成页面，响应头藏在开发者工具里——在 Windows 上按 F12 打开 Edge 或 Chrome 的开发者工具，点「网络」就能看到每次请求的响应头。\n\n很多服务器会在响应头里暴露额外信息：`Server`（服务器软件）和 `X-Powered-By`（后台用的技术）会泄露服务器环境，自定义头（如 `X-Lab-Flag`）则可能泄露调试信息、内部路径甚至口令。',
      requestExample: 'GET / HTTP/1.1\nHost: target.local',
      responseExample:
        'HTTP/1.1 200 OK\nServer: Microsoft-IIS/10.0\nX-Powered-By: ASP.NET\nX-Lab-Flag: flag{...}\nContent-Type: text/html; charset=utf-8\n\n<!DOCTYPE html>...',
      whyItWorked:
        '你请求首页时，服务器把 flag 放在了自定义响应头 `X-Lab-Flag` 里。页面正文看不出任何异常，但响应头完整地暴露了它——这就是最基础的信息泄露。',
      fix:
        '生产环境应移除调试用的自定义响应头，并精简暴露服务器环境的响应头，避免向攻击者泄露服务器软件与内部信息。',
      fixCode:
        '<!-- web.config：去掉泄露信息的响应头（IIS 网站配置） -->\n<system.webServer>\n  <httpProtocol>\n    <customHeaders>\n      <remove name="X-Powered-By" />\n      <remove name="X-Lab-Flag" />\n    </customHeaders>\n  </httpProtocol>\n</system.webServer>\n\n// 或在应用层移除：\n// res.removeHeader("X-Powered-By");',
      recap: [
        'HTTP 响应 = 状态行 + 响应头 + 空行 + 响应体',
        '响应头是信息泄露的常见位置',
        '检查响应要逐行看，不只看页面正文',
      ],
    },
  },
  {
    id: 'novice-02-robots',
    order: 2,
    tier: 'novice',
    kind: 'http',
    title: 'robots 里的暗门',
    subtitle: 'robots.txt 与敏感目录泄露',
    story:
      '官网首页干干净净。老张顺嘴提了一句：「我们给搜索引擎留了张小纸条，告诉它哪些地方别爬。」你眼睛一亮——robots.txt（网站放在根目录、给搜索引擎爬虫看的「访问规则」纸条）从来不是保密协议，它更像一张写着「这里有好东西」的藏宝图。',
    objective:
      '找到并访问被 robots.txt 隐藏的备份目录，拿到目录里的 flag 并提交。',
    knowledgePoints: ['robots.txt', '目录探测', '敏感文件泄露'],
    difficulty: 1,
    xp: 100,
    arenaTitle: '模拟站点 · 星尘科技官网',
    arenaIntro: '和上一关一样的请求控制台，你可以请求站点的任意路径。',
    hints: [
      { text: '爬虫协议文件里，常常写着网站不想被搜索引擎看到的路径。', penalty: 10 },
      { text: '试着请求 /robots.txt。', penalty: 15 },
      { text: '访问 Disallow 列表里那个备份目录 /secret-backup-2024/。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '`robots.txt` 是给搜索引擎爬虫看的「访问规则」，放在网站根目录。它经常出现 `Disallow` 条目，把后台、备份、测试目录写出来——本意是"别抓取"，结果反而成了攻击者的目录字典。\n\n**robots.txt 不是访问控制**：它只是君子协定，任何人依然可以直接访问被 Disallow 的路径。',
      requestExample: 'GET /robots.txt HTTP/1.1\nHost: target.local',
      responseExample:
        'HTTP/1.1 200 OK\nContent-Type: text/plain\n\nUser-agent: *\nDisallow: /secret-backup-2024/\nDisallow: /admin/',
      whyItWorked:
        '你从 `robots.txt` 的 `Disallow` 里读到了备份目录 `/secret-backup-2024/`，直接访问后服务器返回了带 flag 的备份页面。',
      fix:
        '不要把敏感路径写进 robots.txt 当作保护手段；真正的访问控制应放在服务端鉴权。同时应禁止公网访问备份目录，并避免将备份文件放在网站可公开访问的目录下。',
      fixCode:
        '<!-- web.config：禁止公网访问备份目录（IIS 网站配置） -->\n<system.webServer>\n  <security>\n    <requestFiltering>\n      <hiddenSegments>\n        <add segment="secret-backup-2024" />\n        <add segment="backup" />\n      </hiddenSegments>\n    </requestFiltering>\n  </security>\n</system.webServer>\n\n<!-- 真正的权限控制：后台页面必须校验登录态与服务端权限，而不是靠"搜索引擎别爬" -->',
      recap: [
        'robots.txt 是线索来源，不是安全措施',
        'Disallow 列表是目录探测的字典',
        '备份文件、.git、.env 等不应放在网站可公开访问的目录',
      ],
    },
  },
  {
    id: 'novice-03-source',
    order: 3,
    tier: 'novice',
    kind: 'http',
    title: '被遗忘的注释',
    subtitle: '源码、前端脚本与注释泄露',
    story:
      '首页看起来毫无破绽。但老张有个全公司都知道的习惯：把待办写在代码注释里，然后忘记删。你决定不再只看页面渲染出来的样子，而是把服务器返回的原始源码（网页的「底稿」）翻一遍——在 Windows 的 Edge 里右键页面点「查看网页源代码」就能看到。',
    objective:
      '检查首页 HTML 源码与前端脚本，找到被注释隐藏的管理入口，访问它并获取 flag。',
    knowledgePoints: ['HTML 注释', '前端源码审计', 'JS 文件信息泄露'],
    difficulty: 1,
    xp: 100,
    arenaTitle: '模拟站点 · 星尘科技官网',
    arenaIntro: '请求控制台会原样显示响应体源码，注释和隐藏路径都藏在这里。',
    hints: [
      { text: '页面上看不到的东西，可能还留在服务器返回给你的源码里。', penalty: 10 },
      { text: '仔细读首页 HTML 的注释，或者看看 /static/app.js。', penalty: 15 },
      { text: '注释里写着管理入口 /admin-portal-7f3a，去访问它。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '开发者常把调试信息、临时入口、TODO 写进 HTML 注释或前端脚本，这些内容会被浏览器完整接收，任何用户都能看到。\n\n「查看网页源代码」与看响应是信息收集的基本功：在 Windows 的 Edge 或 Chrome 里按 F12 打开开发者工具、或右键点「查看网页源代码」，注释、隐藏表单字段、脚本里的接口路径与硬编码密钥，都是常见泄露点。',
      requestExample: 'GET / HTTP/1.1\nHost: target.local\n\nGET /static/app.js HTTP/1.1',
      responseExample:
        'HTTP/1.1 200 OK\n\n<html>\n  <!-- TODO(老张): 临时管理入口 /admin-portal-7f3a 上线前记得删掉 -->\n  <body>星尘科技官网</body>\n</html>',
      whyItWorked:
        '首页注释和 `/static/app.js` 都提到了 `/admin-portal-7f3a`。你直接访问这个临时入口，服务器把内部审计口令（flag）返回给了你。',
      fix:
        '上线前清理注释与调试代码；管理入口不要使用可猜测的临时路径，应配合鉴权与访问限制；前端构建时开启压缩与注释剥离。',
      fixCode:
        '// 上线前清理注释与调试代码；生产构建默认会剥离注释，不要把敏感 TODO 写进源码\n\n<!-- web.config：管理入口只允许内网访问（IIS 网站配置） -->\n<location path="admin-portal">\n  <system.webServer>\n    <security>\n      <ipSecurity allowUnlisted="false">\n        <add allowed="true" ipAddress="10.0.0.0" subnetMask="255.0.0.0" />\n      </ipSecurity>\n    </security>\n  </system.webServer>\n</location>',
      recap: [
        '查看源代码是信息收集第一步',
        'HTML 注释、脚本文件常泄露路径与密钥',
        '临时入口必须删除或加鉴权',
      ],
    },
  },
  {
    id: 'novice-04-weakpass',
    order: 4,
    tier: 'novice',
    kind: 'login',
    title: '守门人的弱口令',
    subtitle: '弱口令与默认凭证',
    story:
      '你顺着线索摸到了后台登录页。门卫大叔拍着胸脯保证：「这系统我亲自设了密码，绝对安全！」你看着他贴在显示器边框上的那张便签，陷入了沉思。',
    objective:
      '在模拟后台登录页尝试常见弱口令（太好猜的密码，比如默认密码、123456），登录成功并拿到后台的 flag。',
    knowledgePoints: ['弱口令', '默认凭证', '登录爆破思路'],
    difficulty: 1,
    xp: 100,
    arenaTitle: '模拟后台 · 星尘管理系统',
    arenaIntro: '一个模拟登录表单，输入用户名和密码提交即可看到服务端响应。',
    hints: [
      { text: '管理员账号往往就叫 admin，密码常常是"默认口令"。', penalty: 10 },
      { text: '在 admin123、123456、admin888 里试一个。', penalty: 15 },
      { text: '用户名填 admin，密码填 admin123。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '弱口令是指容易被猜到的密码：默认密码、常见组合、公司名+年份、纯数字等。攻击者会用常见口令字典对登录接口做自动化尝试。\n\n只要用户名可枚举、密码强度无要求、又没有验证码/限速，弱口令几乎必然被攻破。',
      requestExample: 'POST /admin/login HTTP/1.1\nContent-Type: application/json\n\n{"username":"admin","password":"admin123"}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"ok":true,"role":"admin","flag":"flag{...}"}',
      whyItWorked:
        '后台管理员使用了最经典的默认凭证 `admin / admin123`。你提交后服务端校验通过，返回了管理员会话与 flag。',
      fix:
        '强制修改默认密码；设置密码复杂度与长度要求；对登录失败做限速与告警；管理员账号开启多因素认证（MFA：登录时除了密码还要再验一次，比如手机验证码）。',
      fixCode:
        '// 校验密码强度（示例）\nconst strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{10,}$/.test(password);\nif (!strong) throw new BadRequestException("密码至少 10 位且包含大小写与数字");\n\n// 登录失败限速（如 5 次/分钟）+ 记录审计日志 + 管理员开启多因素认证（MFA）',
      recap: [
        '默认口令是最常见的突破口',
        '弱口令 = 可被字典命中的口令',
        '登录接口要限速 + 强密码 + 多因素认证（MFA）',
      ],
    },
  },
  {
    id: 'novice-05-ratelimit',
    order: 5,
    tier: 'novice',
    kind: 'login',
    title: '限速器的盲区',
    subtitle: '登录限速绕过与用户名枚举',
    story:
      '登录页上写着：「连续失败 5 次将锁定 IP（上网设备的门牌号）」。同事摊手：「锁定就锁定呗，反正你只有一个 IP。」你盯着请求头里的 `X-Forwarded-For`（浏览器告诉服务器「我是从哪个 IP 来的」的一条说明），笑了笑——服务器的限速器，好像有点太信任这个头了。',
    objective:
      '在模拟登录接口上绕过 IP 限速，猜出 admin 的密码并登录，拿到 flag。密码候选字典：123456、admin123、qwerty、spring2024、password。',
    knowledgePoints: ['登录限速', 'X-Forwarded-For 伪造', '用户名枚举'],
    difficulty: 2,
    xp: 120,
    arenaTitle: '模拟后台 · 星尘管理系统',
    arenaIntro: '登录表单下方可以编辑 X-Forwarded-For 请求头，用来模拟来自不同 IP 的请求。',
    hints: [
      { text: '先确认 admin 这个用户名是否存在，再想办法多试几次密码。', penalty: 10 },
      { text: '限速是按 IP 计数的，而服务器判断 IP 的依据是请求头 X-Forwarded-For。', penalty: 15 },
      { text: '每次请求把 X-Forwarded-For 改成不同的 IP，再试候选密码 spring2024。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '登录限速常以「来源 IP」为维度计数。如果服务端直接信任客户端可控的 `X-Forwarded-For` 头来判断来源 IP，攻击者每次换一个伪造 IP 就能绕过限速，继续爆破。\n\n另外，登录接口对「用户名不存在」和「密码错误」返回不同提示，会帮助攻击者先枚举出有效用户名。',
      requestExample:
        'POST /admin/login HTTP/1.1\nX-Forwarded-For: 203.0.113.7\nContent-Type: application/json\n\n{"username":"admin","password":"spring2024"}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"ok":true,"role":"admin","flag":"flag{...}"}',
      whyItWorked:
        '限速计数按 `X-Forwarded-For` 分组，你每试一次就换一个伪造 IP，限速器每次看到「新访客」于是重新计数，最终试中密码 `spring2024`。',
      fix:
        '限速维度应基于服务端可信来源（真实连接 IP、账号维度、设备指纹），不要信任客户端可伪造的头；IIS 或反向代理层应清洗并覆盖来源 IP 头；登录失败统一返回模糊提示，避免用户名枚举。',
      fixCode:
        '// 应用层按「账号 + 真实连接 IP」双维度限速\n// 真实连接 IP 从服务器连接信息里取，不要直接相信客户端发来的 X-Forwarded-For\nconst realIp = req.socket.remoteAddress;\nconst key = `login:${username}:${realIp}`;\nif (await attempts(key) >= 5) throw new HttpException("尝试过于频繁", 429);\n\n// 如果站点前面有 IIS 反向代理，由代理层统一清洗并覆盖来源 IP 头',
      recap: [
        '限速要基于可信来源，不能信任客户端头',
        'X-Forwarded-For 可被伪造',
        '登录提示要模糊，避免用户名枚举',
      ],
    },
  },
  {
    id: 'novice-06-idor',
    order: 6,
    tier: 'novice',
    kind: 'idor',
    title: '别人的订单',
    subtitle: 'IDOR 越权访问',
    story:
      '你在「星尘商城」的个人中心看到了自己的订单 #1001。你随手把查询的订单号改成了 1002……页面居然真的打开了。原来服务器只检查了「你有没有登录」，却没检查「这单是不是你的」。',
    objective:
      '在模拟订单查询页里查看不属于你的订单（IDOR 越权访问：把编号改一改就能看到别人的数据），找到订单备注中的 flag 并提交。',
    knowledgePoints: ['IDOR 越权', '水平越权', '资源归属校验'],
    difficulty: 1,
    xp: 100,
    arenaTitle: '模拟商城 · 星尘商城个人中心',
    arenaIntro: '输入订单号即可查询订单详情，你的订单号是 1001。',
    hints: [
      { text: '订单号是连续数字，服务器只检查了"有没有登录"，没检查"是不是你的"。', penalty: 10 },
      { text: '把订单号改成 1002。', penalty: 15 },
      { text: '直接查询订单 1002，就能看到别人的内部备注。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        'IDOR（Insecure Direct Object Reference，不安全的直接对象引用）指服务端用用户可控的对象标识（订单号、用户 ID、文件 ID）直接查询数据，却没有校验该对象是否属于当前登录用户。\n\n它属于**水平越权**：同样是普通用户，却能读到别人的数据。',
      requestExample: 'GET /api/order/1002 HTTP/1.1\nCookie: session=...',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"orderId":1002,"owner":"vip_客户","item":"企业级防火墙","amount":19999,"note":"内部备注：flag{...}"}',
      whyItWorked:
        '服务端收到 `orderId=1002` 后直接按主键查询并返回，没有比对订单的归属人是否为当前登录用户。',
      fix:
        '所有涉及资源读取/修改的接口，都必须在服务端校验资源归属当前用户（或具备相应权限），不能只依赖前端隐藏或登录态。',
      fixCode:
        '// 修复：查询时带上归属条件\nconst order = await db.select().from(orders)\n  .where(and(eq(orders.id, orderId), eq(orders.userId, currentUserId)));\nif (!order) throw new NotFoundException("订单不存在");',
      recap: [
        'IDOR = 用可控 ID 直接访问对象且缺少归属校验',
        '登录态 ≠ 资源权限',
        '服务端必须校验资源归属',
      ],
    },
  },
];
