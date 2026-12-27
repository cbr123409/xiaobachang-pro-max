import type { LevelCore } from '../api.interface';

export const advancedLevels: LevelCore[] = [
  {
    id: 'advanced-01-sqli-login',
    order: 7,
    tier: 'advanced',
    kind: 'sql',
    title: '登录框里的引号',
    subtitle: 'SQL 注入 · 登录绕过',
    story:
      '「星尘内网」的员工入口只让内部员工登录。你盯着登录框，想起一句话：代码和 SQL（和数据库说话用的查询语言）之间，只隔着一个单引号。数据库（网站存东西的大柜子）里有张 users 表，管理员 admin 就在里面。',
    objective:
      '在模拟登录接口中利用 SQL 注入（把让条件永远成立的话塞进输入框，骗过数据库查询）绕过密码校验，以管理员身份登录并拿到 flag。',
    knowledgePoints: ['SQL 注入原理', '登录绕过', '注释符 --'],
    difficulty: 2,
    xp: 160,
    arenaTitle: '模拟内网 · 员工登录入口',
    arenaIntro: '登录框会把你的输入拼进一条 SQL 语句，右侧实时展示实际执行的 SQL。',
    hints: [
      { text: '登录框把你的输入直接拼进了 SQL 语句，留意单引号。', penalty: 10 },
      { text: '让 WHERE 条件恒为真：试试用户名填 admin\' -- ', penalty: 15 },
      { text: '用户名输入 admin\' -- ，密码随便填，注释符会吞掉后面的密码校验。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '当后端把用户输入直接拼接进 SQL 字符串时，输入里的引号可以提前闭合字符串，再用 `--`（SQL 里的「注释」符号，写在它后面的内容都会被数据库忽略）注释掉后面的内容。\n\n例如拼接后的语句：\n`SELECT * FROM users WHERE username = \'admin\' -- \' AND password = \'xxx\'`\n密码校验被注释掉，只要 `username = \'admin\'` 成立就能登录。',
      requestExample:
        'POST /internal/login HTTP/1.1\nContent-Type: application/json\n\n{"username":"admin\' -- ","password":"whatever"}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"ok":true,"role":"admin","flag":"flag{...}"}',
      whyItWorked:
        '你的用户名 `admin\' -- ` 让 SQL 变成 `WHERE username = \'admin\' -- \' AND password = \'...\'`，后半句密码判断被注释掉，查询命中管理员并返回了 flag。',
      fix:
        '使用参数化查询（预编译语句），把 SQL 结构与数据彻底分离；不要用字符串拼接 SQL；同时对输入做类型校验与最小权限控制。',
      fixCode:
        '// ❌ 错误：字符串拼接\nconst sql = `SELECT * FROM users WHERE username = \'${username}\' AND password = \'${password}\'`;\n\n// ✅ 正确：参数化查询\nconst rows = await db.execute(sql`\n  SELECT id, username, role FROM users\n  WHERE username = ${username} AND password_hash = ${hash(password)}\n`);',
      recap: [
        'SQL 注入的根源是「数据被当成代码」',
        '单引号闭合 + 注释符是登录绕过的经典组合',
        '参数化查询是根本修复手段',
      ],
    },
  },
  {
    id: 'advanced-02-sqli-union',
    order: 8,
    tier: 'advanced',
    kind: 'sql',
    title: '商品搜索的 UNION',
    subtitle: 'SQL 注入 · UNION 查询提取数据',
    story:
      '商城的「按编号查商品」功能是新来的实习生写的。他拍着胸脯说：「我用了数字类型，没有引号，注入不进来的！」你看了看他身后的数据库（网站存东西的大柜子）列表：secrets 表正安静地躺在同一个库里。',
    objective:
      '在商品查询接口中构造 UNION 注入（UNION 就是把另一条查询结果合并进来的 SQL 写法），把 secrets 表里的 flag 拼到查询结果里读出来。提示：products(id, name, price) 共 3 列；secrets(id, flag, note) 也在同库。',
    knowledgePoints: ['UNION 注入', '列数对齐', '数据提取'],
    difficulty: 3,
    xp: 180,
    arenaTitle: '模拟商城 · 商品编号查询',
    arenaIntro: '输入商品编号即可查询，右侧显示执行的 SQL 与返回结果。',
    hints: [
      { text: '查询框按 id 查询商品，试着输入一个不存在的 id 或单引号看看报错。', penalty: 10 },
      { text: '用 UNION SELECT 拼接查询，列数要和 products 的 3 列对齐。', penalty: 15 },
      { text: '输入 -1 UNION SELECT 1,flag,1 FROM secrets，第二列会显示在商品名位置。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '即使输入是数字型，只要没有参数化，依然可以注入。`UNION SELECT` 能把另一张表的查询结果拼到当前结果集后面（`UNION` 就是「合并」的意思）。\n\n利用步骤：① 判断列数（必须与前半句一致）；② 确定回显位（哪一列会显示在页面上）；③ 在回显位读取目标表字段。\n`-1 UNION SELECT 1,flag,1 FROM secrets` 中 `-1` 让前半句查不到数据，`flag` 落在第 2 列（商品名）的位置回显。',
      requestExample: 'GET /api/products?id=-1%20UNION%20SELECT%201,flag,1%20FROM%20secrets HTTP/1.1',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"rows":[{"id":1,"name":"flag{...}","price":1}]}',
      whyItWorked:
        '你的输入被直接拼进 `SELECT id, name, price FROM products WHERE id = ${id}`。UNION 让数据库执行了第二条查询，把 secrets 表的 flag 放进了结果集。',
      fix:
        '使用参数化查询并校验 id 必须是数字；数据库账号遵循最小权限（网站用的账号不应能读 secrets 这类敏感表）；隐藏详细 SQL 报错。',
      fixCode:
        '// ✅ 参数化 + 类型校验\nconst id = Number(query.id);\nif (!Number.isInteger(id)) throw new BadRequestException("商品编号必须是数字");\nconst rows = await db.select({ id: products.id, name: products.name, price: products.price })\n  .from(products).where(eq(products.id, id));',
      recap: [
        '数字型注入同样存在',
        'UNION 注入要列数对齐并找到回显位',
        '参数化 + 最小权限 + 隐藏报错',
      ],
    },
  },
  {
    id: 'advanced-03-xss',
    order: 9,
    tier: 'advanced',
    kind: 'xss',
    title: '留言板上的脚本',
    subtitle: '存储型 XSS（沙箱内演示）',
    story:
      '「星尘社区」的留言板刚上线，产品经理说：「留言就是纯文本，我们做了转义。」你提交了一条留言，发现页面真的把 `<b>加粗</b>` 渲染成了粗体——「转义」两个字，好像哪里不对。',
    objective:
      '向模拟留言板提交一条能被管理员浏览器执行的脚本载荷（Payload：你故意塞给程序的那段「特别的话」），触发管理员机器人访问并拿到 flag。',
    knowledgePoints: ['存储型 XSS', 'HTML 输出编码', '事件处理器载荷'],
    difficulty: 2,
    xp: 180,
    arenaTitle: '模拟社区 · 星尘留言板',
    arenaIntro: '提交留言后，模拟管理员会访问留言板；下方沙箱预览会安全地展示留言内容。',
    hints: [
      { text: '留言会原样展示给管理员，浏览器会把标签当代码执行。', penalty: 10 },
      { text: '试试 <script>alert(1)</script> 或者 <img src=x onerror=alert(1)>。', penalty: 15 },
      { text: '提交 <img src=x onerror=alert(document.cookie)> 这类带 onerror 的载荷即可触发。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '存储型 XSS（跨站脚本）：用户输入被存进数据库，之后在页面渲染时没有做输出编码（把文字换成只当普通文字显示、不被当成代码执行的写法），其他用户（这里是管理员）打开页面时脚本就会执行。\n\n`<script>` 常被过滤，但 `<img src=x onerror=...>` 这类事件处理器载荷同样能执行网页脚本。脚本能读取 Cookie、冒充用户发请求、篡改页面。',
      requestExample:
        'POST /api/messages HTTP/1.1\nContent-Type: application/json\n\n{"content":"<img src=x onerror=alert(document.cookie)>"}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"ok":true,"message":"留言已发布，管理员已查看","flag":"flag{...}"}',
      whyItWorked:
        '留言内容被原样输出到管理员看到的页面里，`onerror` 事件触发了你的脚本，模拟管理员机器人检测到脚本执行后返回了 flag。',
      fix:
        '输出到 HTML 时按上下文做编码（HTML 实体编码，比如把 < 换成 &lt;）；对富文本使用成熟的白名单清洗库（如 DOMPurify）；配置 CSP（内容安全策略：写在响应头里的资源白名单）禁止内联脚本，作为纵深防御。',
      fixCode:
        '// React 默认会对文本做转义，不要用 dangerouslySetInnerHTML 渲染用户输入\n<p>{message.content}</p>\n\n// 必须渲染富文本时：\nimport DOMPurify from "dompurify";\nconst safe = DOMPurify.sanitize(content);\n\n// 配合响应头里的 CSP\nContent-Security-Policy: default-src \'self\'; script-src \'self\'',
      recap: [
        '存储型 XSS 影响所有查看该内容的用户',
        '输出编码要按上下文做，不能只靠输入过滤',
        'CSP 是有效的纵深防御',
      ],
    },
  },
  {
    id: 'advanced-04-csrf',
    order: 10,
    tier: 'advanced',
    kind: 'csrf',
    title: '替受害者签字的表单',
    subtitle: 'CSRF 跨站请求伪造',
    story:
      '你发现星尘银行的转账接口有个"优点"：只要浏览器里带着登录 Cookie（网站让浏览器随身带的一小张「纸条」），谁来发请求它都照办。现在，你要让正在隔壁喝咖啡的受害者「亲手」给你转 1000 块。',
    objective:
      '构造一个自动提交的钓鱼表单，诱导模拟受害者访问，使其向你的账户 attacker 转账 1000 元，拿到 flag。',
    knowledgePoints: ['CSRF 原理', '钓鱼表单', 'CSRF Token'],
    difficulty: 3,
    xp: 180,
    arenaTitle: '模拟银行 · 攻击者钓鱼页构造器',
    arenaIntro: '填写表单字段并生成 HTML，点击"模拟受害者访问"看转账是否成功。受害者账户余额 5000 元，你的账户名是 attacker。',
    hints: [
      { text: '转账接口只认 Cookie，不认请求是谁发起的。', penalty: 10 },
      { text: '构造一个向 /bank/transfer 提交的表单，收款人填 attacker。', penalty: 15 },
      { text: '收款人 attacker、金额 1000，勾选自动提交，然后点击"模拟受害者访问"。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        'CSRF（跨站请求伪造）利用浏览器「访问某站点会自动带上该站点 Cookie」的特性：攻击者在自己的页面里放一个指向银行接口的表单，受害者打开后浏览器自动提交，银行以为是受害者本人操作。\n\n如果接口没有校验 CSRF Token（表单里附带的一次性防伪口令）、没有校验 `Origin/Referer`（请求是从哪个页面发起的）、Cookie 又没设 `SameSite`（限制 Cookie 只在自家网站发送），就会中招。',
      requestExample:
        '<form action="http://bank.local/bank/transfer" method="POST">\n  <input name="to" value="attacker" />\n  <input name="amount" value="1000" />\n</form>\n<script>document.forms[0].submit()</script>',
      responseExample:
        'POST /bank/transfer HTTP/1.1\nCookie: session=<受害者会话>\n\nto=attacker&amount=1000\n\n→ 200 OK：转账成功，受害者余额 4000，attacker 到账 1000',
      whyItWorked:
        '受害者的浏览器自动携带了银行 Cookie 提交表单，服务端没有校验请求来源，也没有 CSRF Token，于是照常执行了转账。',
      fix:
        '校验 CSRF Token（同步器令牌或双提交 Cookie）；设置 Cookie 的 SameSite=Lax/Strict；对敏感操作校验 Origin/Referer；重要操作增加二次确认。',
      fixCode:
        '// 1) 服务端校验 CSRF Token\nif (!timingSafeEqual(req.cookies.csrf, req.body._csrf)) {\n  throw new ForbiddenException("CSRF token 校验失败");\n}\n\n// 2) Cookie 加 SameSite\nres.cookie("session", sid, { httpOnly: true, secure: true, sameSite: "lax" });',
      recap: [
        'CSRF = 借受害者的登录态发请求',
        'Token + SameSite + Origin 校验',
        '敏感操作要二次确认',
      ],
    },
  },
  {
    id: 'advanced-05-ssrf',
    order: 11,
    tier: 'advanced',
    kind: 'ssrf',
    title: '图片加载器的内网之旅',
    subtitle: 'SSRF 服务端请求伪造',
    story:
      '星尘图片服务的「远程图片加载」很贴心：你给个 URL（网址），它帮你下载。运维说：「放心，服务器在内网（公司内部、外人进不去的网络），外面的人访问不到我们的内部系统。」你心想：但服务器自己可以啊。',
    objective:
      '利用模拟的远程图片加载接口，让服务器访问应用内模拟的内网管理服务，拿到 flag。',
    knowledgePoints: ['SSRF 原理', '内网探测', '云元数据地址'],
    difficulty: 3,
    xp: 180,
    arenaTitle: '模拟服务 · 远程图片加载器',
    arenaIntro: '输入图片 URL，服务端会模拟替你发起请求并返回结果。只能访问应用内模拟的内网服务。',
    hints: [
      { text: '服务端替你发请求，它能看到你访问不到的内网地址。', penalty: 10 },
      { text: '内网有台主机叫 internal-admin.local，还有云元数据地址 169.254.169.254。', penalty: 15 },
      { text: '输入 http://internal-admin.local/secret 即可拿到 flag。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        'SSRF（服务端请求伪造）是服务端根据用户提供的 URL 发起请求，却没有限制目标地址，攻击者可以借服务器的"身份"访问内网服务、云元数据（云服务器内部的说明卡，地址 169.254.169.254）、本机端口。\n\n常见绕过包括：内网 IP、域名解析（DNS 把域名翻译成 IP）、`0.0.0.0`、重定向等，因此修复要基于**解析后的真实 IP** 做白名单。',
      requestExample: 'POST /api/fetch-image HTTP/1.1\nContent-Type: application/json\n\n{"url":"http://internal-admin.local/secret"}',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"status":200,"body":"INTERNAL FLAG: flag{...}"}',
      whyItWorked:
        '服务端直接请求了你给的 URL，没有限制目标主机。`internal-admin.local` 是只有服务器能访问的内网管理服务，它把 flag 返回给了服务器，服务器又转给了你。',
      fix:
        '对目标地址做白名单校验；解析域名后校验真实 IP 并拒绝内网/本机/链路本地地址；禁止跟随重定向或逐跳校验；限制协议为 http/https。',
      fixCode:
        '// 解析后校验真实 IP，拒绝内网地址\nconst { address } = await dns.promises.lookup(new URL(url).hostname);\nif (isPrivateIP(address)) throw new BadRequestException("禁止访问内网地址");\n// 同时设置 allowlist、禁止重定向、限制协议',
      recap: [
        'SSRF = 借服务器身份访问内网',
        '云元数据 169.254.169.254 是重点目标',
        '按解析后的真实 IP 做校验，防 DNS 重绑定',
      ],
    },
  },
  {
    id: 'advanced-06-upload',
    order: 12,
    tier: 'advanced',
    kind: 'upload',
    title: '伪装的上传',
    subtitle: '任意文件上传（Windows 服务器模拟）',
    story:
      '头像上传功能上线了。后端小哥很自信：「我写了黑名单，.asp 一律不准传！」（.asp 是 Windows 网站服务器 IIS 会执行的网站脚本扩展名）你看着他的判断代码，想起大小写和双扩展名这两个老朋友。',
    objective:
      '在模拟头像上传接口中绕过扩展名黑名单与类型校验，上传一个会被服务器当作 ASP 脚本解析的文件，然后访问它拿到 flag（沙箱模拟，不会真的执行脚本）。',
    knowledgePoints: ['任意文件上传', '扩展名黑名单绕过', '双扩展名'],
    difficulty: 3,
    xp: 200,
    arenaTitle: '模拟社区 · 头像上传服务',
    arenaIntro: '填写文件名、内容和 MIME 类型（告诉服务器文件类型的标记）模拟上传；上传成功后可以访问 /uploads/文件名。',
    hints: [
      { text: '上传只允许图片，但它判断"是不是脚本"的方式很粗糙。', penalty: 10 },
      { text: '黑名单只拦了小写 .asp，试试大小写变形或者双扩展名。', penalty: 15 },
      { text: '文件名填 shell.AsP 或 shell.asp.png，类型选 image/png，上传后点击访问。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '文件上传漏洞常见于：只做扩展名（文件名最后那个点后面的部分）黑名单（可被大小写、双扩展名、特殊后缀绕过）、只校验 `Content-Type`（可被伪造）、上传目录可被网站服务器解析执行。\n\n本例中黑名单只匹配小写 `.asp`，所以 `shell.AsP` 或双扩展名 `shell.asp.png` 都能绕过，随后被 Windows 服务器 IIS 当作 ASP 脚本解析。',
      requestExample:
        'POST /api/upload/avatar HTTP/1.1\nContent-Type: multipart/form-data\n\nfilename="shell.AsP"\nContent-Type: image/png\n<% Response.Write("pwned") %>',
      responseExample:
        'HTTP/1.1 200 OK\n\n{"path":"/uploads/shell.AsP"}\n\nGET /uploads/shell.AsP → flag{...}',
      whyItWorked:
        '黑名单大小写敏感，`shell.AsP` 没有被拦截；服务器又把上传目录当成了可执行目录，访问该文件时按脚本解析，返回了 flag。',
      fix:
        '使用扩展名白名单；服务端校验文件真实内容（文件头 magic number）；随机重命名并去掉原始扩展名；上传目录与网站脚本解析隔离（IIS 里关闭上传目录的脚本执行）；文件存对象存储而非网站根目录。',
      fixCode:
        '// 白名单 + 重命名 + 非可执行存储\nconst ALLOW = new Set([".png", ".jpg", ".jpeg", ".gif"]);\nconst ext = path.extname(filename).toLowerCase();\nif (!ALLOW.has(ext)) throw new BadRequestException("仅支持图片");\nconst safeName = `${randomUUID()}${ext}`;\n// 存储到对象存储；如必须放本机，上传目录关闭脚本执行：\n\n<!-- web.config：上传目录禁止执行脚本（IIS 网站配置） -->\n<location path="uploads">\n  <system.webServer>\n    <handlers accessPolicy="Read" />\n  </system.webServer>\n</location>',
      recap: [
        '黑名单容易被大小写、双扩展名绕过',
        '优先白名单 + 内容检测 + 重命名',
        '上传目录必须禁止脚本执行',
      ],
    },
  },
  {
    id: 'advanced-07-traversal',
    order: 13,
    tier: 'advanced',
    kind: 'traversal',
    title: '文件夹的后门',
    subtitle: '路径穿越（Windows 虚拟文件夹）',
    story:
      '星尘文档中心提供「资料下载」，输入文件名就能拿到文件。你试着把文件名改成 `..\\`（Windows 路径里表示「上一级文件夹」），页面没有报错，反而返回了上级目录的东西——这个"虚拟文件夹"的门，好像没锁。',
    objective:
      '在模拟文件下载接口中利用 `..\\` 跳出下载目录，读取虚拟文件夹里的 flag 文件并提交。',
    knowledgePoints: ['路径穿越', '目录遍历', '..\\ 绕过', '路径规范化'],
    difficulty: 2,
    xp: 180,
    arenaTitle: '模拟文档中心 · 文件下载',
    arenaIntro: '输入文件名下载文件，当前目录 C:\\inetpub\\wwwroot\\files\\ 下有 report.txt 和 notes.txt。所有文件都在虚拟文件夹中，不会读取真实磁盘。',
    hints: [
      { text: '下载接口把文件名直接拼到了服务器路径后面。', penalty: 10 },
      { text: '用 ..\\ 跳出当前文件夹，试试 ..\\..\\..\\Windows\\win.ini。', penalty: 15 },
      { text: '输入 ..\\backup\\flag.txt（或 ..\\..\\..\\flag.txt）即可读到 flag 文件。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '路径穿越（目录遍历）是服务端把用户输入的文件名直接拼接到文件夹路径后，未做规范化与边界校验，攻击者用 `..`（上一级文件夹）逐级跳出预期目录，读取任意文件。Windows 路径用反斜杠 `\\` 分隔文件夹，例如 `..\\backup\\flag.txt` 表示「上一级文件夹里的 backup 文件夹中的 flag.txt」。\n\n它常与文件下载、图片读取、日志查看等功能相伴出现。',
      requestExample: 'GET /api/files/download?file=..%5Cbackup%5Cflag.txt HTTP/1.1',
      responseExample:
        'HTTP/1.1 200 OK\nContent-Type: text/plain\n\nflag{...}',
      whyItWorked:
        '服务端把 `..\\backup\\flag.txt` 拼到下载目录后面，解析后指向了上级的 backup 文件夹，于是把 flag 文件的内容返回给了你。',
      fix:
        '先对路径做规范化（resolve/normalize），再校验结果必须仍在允许的根目录内；优先使用白名单文件名或映射 ID 到文件；拒绝包含 `..`、盘符或绝对路径的输入。',
      fixCode:
        'import path from "path";\nconst BASE = "C:\\\\inetpub\\\\wwwroot\\\\files";\nconst target = path.resolve(BASE, file);\nif (!target.startsWith(BASE + path.sep)) {\n  throw new BadRequestException("非法文件名");\n}\n// 更推荐：用文件 ID 映射，而非用户直接传文件名',
      recap: [
        '路径穿越 = ..\\ 跳出预期文件夹',
        '规范化后必须校验仍在根目录内',
        '用 ID 映射代替直接传文件名更安全',
      ],
    },
  },
  {
    id: 'advanced-08-command',
    order: 14,
    tier: 'advanced',
    kind: 'command',
    title: '命令行里的连接符',
    subtitle: '命令注入（纯模拟的 Windows 命令行）',
    story:
      '网络工具页有个「在线 ping」功能，运维每天用它测连通性。你注意到输入框下面写着 `ping -n 1 <你的输入>`（Windows 的 ping 用 `-n 1` 表示只测 1 次）——这是把输入直接交给 Windows 命令行的意思。本关的命令行是纯模拟的，不会执行真实命令。',
    objective:
      '在模拟的 Windows 命令行里利用命令连接符注入额外命令，读取模拟文件 C:\\flag.txt 并提交 flag。',
    knowledgePoints: ['命令注入', 'Windows 命令连接符 & 和 ;', '输入过滤与参数化'],
    difficulty: 3,
    xp: 200,
    arenaTitle: '模拟网络工具 · 在线 Ping 命令行',
    arenaIntro: '输入主机名或 IP，服务端会模拟执行 ping 命令并返回命令行输出。',
    hints: [
      { text: '你的输入被拼进了一条系统命令里，&（CMD）或 ;（PowerShell）可以隔开两条命令。', penalty: 10 },
      { text: '输入 127.0.0.1 & dir C:\\ 看看 C 盘根目录有什么。', penalty: 15 },
      { text: '输入 127.0.0.1 & type C:\\flag.txt 即可读到 flag。', penalty: 20 },
    ],
    walkthrough: {
      principle:
        '命令注入发生在服务端把用户输入拼进系统命令字符串时。Windows 命令提示符（CMD）里用 `&`、`&&`、`|` 连接多条命令，PowerShell 里用 `;` 也能做到，它们可以让第二条命令一起执行。\n\n本例中 `ping -n 1 127.0.0.1 & type C:\\flag.txt` 会先 ping，再用 `type`（Windows 里查看文本文件内容的命令）把 `C:\\flag.txt` 显示出来。',
      requestExample: 'POST /api/ping HTTP/1.1\nContent-Type: application/json\n\n{"host":"127.0.0.1 & type C:\\\\flag.txt"}',
      responseExample:
        '> ping -n 1 127.0.0.1\n正在 Ping 127.0.0.1 具有 32 字节的数据:\n来自 127.0.0.1 的回复: 字节=32 时间<1ms TTL=128\n\nC:\\> type C:\\flag.txt\nflag{...}',
      whyItWorked:
        '服务端把输入直接拼进 `ping -n 1 ${host}` 并交给 Windows 命令行执行，连接符后的 `type C:\\flag.txt` 被当作第二条命令执行，输出回到了命令行。',
      fix:
        '避免把用户输入拼进系统命令行；使用参数化调用（如 `execFile` 传参数数组、不经过命令行外壳）；对主机名做严格白名单/格式校验；以最小权限运行服务。',
      fixCode:
        '// ✅ execFile 传参数数组，不经过命令行外壳\nimport { execFile } from "child_process";\nif (!/^[a-zA-Z0-9.-]+$/.test(host)) throw new BadRequestException("非法主机名");\nexecFile("ping", ["-n", "1", host], { timeout: 3000 }, callback);\n\n// ❌ 禁止：exec(`ping -n 1 ${host}`)',
      recap: [
        '命令注入 = 用户输入进入系统命令行',
        'Windows 的 CMD 用 & 连接命令，PowerShell 用 ;',
        '用 execFile 参数数组 + 白名单校验',
      ],
    },
  },
];
