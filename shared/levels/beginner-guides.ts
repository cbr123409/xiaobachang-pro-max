import type { LevelBeginnerGuide } from '../api.interface';

// windowsTip 单独维护在 windows-tips.ts 里，这里只存基础引导内容
export const LEVEL_BEGINNER_GUIDES: Record<string, Omit<LevelBeginnerGuide, 'windowsTip'>> = {
  'novice-01-http': {
    analogy:
      '就像你给快递站打了个电话问「我的包裹到了吗」，对方会回你一句话。你上网时，浏览器也在跟服务器「打电话」：你发出去的是请求，收回来的是响应。',
    learnGoals: [
      '看懂上网时浏览器和服务器之间说了什么',
      '认识「响应」这张服务器回给你的回执单',
      '知道回执单的「抬头」（响应头）里也藏着信息',
      '知道在 Windows 的 Edge 里按 F12 可以打开开发者工具看响应头',
    ],
    steps: [
      { title: '点一下「发送」按钮', detail: '什么都不用改，直接点发送，看看服务器回了你什么。' },
      { title: '看右边「服务器响应」', detail: '这里会显示状态码、响应头和网页内容，三样都看一眼。' },
      { title: '点开「响应头」，找找以 X- 开头的那一行', detail: '响应头就是服务器附在网页前面的「小纸条」，flag 写在上面。' },
      { title: '把看到的 flag 抄进下面的提交框', detail: 'flag 长这样：flag{一串字母数字}，整串复制粘贴即可，不用自己写。' },
    ],
    terms: ['http', 'request', 'response', 'header', 'status-code', 'flag', 'server', 'browser'],
    gentleError: '别着急，flag 可能抄漏了一两个字符。回到右边「服务器响应」，把 X-Lab-Flag 那一行整串复制下来再提交一次。',
  },
  'novice-02-robots': {
    analogy:
      '很多小区门口会贴一张「谢绝推销」的告示，上面顺便写着「物业办公室在 3 号楼」。robots.txt 就是网站给搜索引擎看的这种告示——它不是门锁，只是一张写着「别进来」的纸。',
    learnGoals: ['知道网站会给搜索引擎留一张「告示」', '学会在网址后面加路径去看看', '明白「写着别访问」不等于「真的进不去」'],
    steps: [
      { title: '点积木块 /robots.txt，再点发送', detail: '也可以自己在路径框里输入 /robots.txt。' },
      { title: '读一读返回的 Disallow 列表', detail: 'Disallow 后面的路径，就是网站「不想被看到」的地方。' },
      { title: '把那个路径点进请求框，再发送一次', detail: '比如 /secret-backup-2024/，看看会发生什么。' },
      { title: '把页面里的 flag 复制到下面提交', detail: '整串复制粘贴即可。' },
    ],
    terms: ['url', 'source', 'flag', 'browser', 'status-code', 'server'],
    gentleError: '再检查一下路径有没有写错：要以 / 开头。可以直接点上面的积木块填进去，再点发送。',
  },
  'novice-03-source': {
    analogy:
      '就像别人只让你看橱窗里的蛋糕，但你绕到后厨，看到厨师贴在墙上的便签：「明天从后门进货」。网页源码就是浏览器拿到的「原始底稿」，上面常留着写代码的人忘记删的备注。',
    learnGoals: [
      '知道网页有「画面」和「底稿」两层',
      '学会在 Windows 的 Edge 里右键「查看网页源代码」读注释',
      '发现写代码的人不小心留下的入口',
    ],
    steps: [
      { title: '点积木块「/」再点发送，看首页源码', detail: '右边响应体就是首页的原始底稿。' },
      { title: '在源码里找 <!-- ... --> 这种注释', detail: '<!-- --> 里的字不会显示在页面上，但谁看源码都能看到。' },
      { title: '点积木块 /static/app.js 发送，看看脚本里有什么', detail: '这里也藏着一处线索。' },
      { title: '把注释里提到的入口路径填进请求框发送', detail: '找到入口后页面里就有 flag 了，复制提交。' },
    ],
    terms: ['source', 'html', 'url', 'flag', 'browser', 'script', 'admin'],
    gentleError: '注释藏在源码里，慢慢找：找 <!-- 开头、--> 结尾的那一行。里面写了一个以 / 开头的路径，把它填进请求框发送。',
  },
  'novice-04-weakpass': {
    analogy:
      '很多人给行李箱设的密码是 000 或者生日——好记，但别人一猜就中。网站后台的密码也一样，很多人懒得改默认密码。',
    learnGoals: ['知道什么叫弱口令（太好猜的密码）', '学会用常见密码去试登录框', '明白默认密码有多危险，以及多因素认证（MFA）为什么有用'],
    steps: [
      { title: '点积木块把用户名填成 admin', detail: '后台管理员最常用的名字就是 admin。' },
      { title: '点上面的常见密码积木试一个', detail: '先试 admin123，不行再换别的。' },
      { title: '登录成功后，把响应里的 flag 提交', detail: '响应里会直接出现 flag。' },
    ],
    terms: ['weakpass', 'backend', 'admin', 'flag', 'mfa'],
    gentleError: '用户名填 admin，密码点点上面的积木试试 admin123。一次不对就换一个，别气馁。',
  },
  'novice-05-ratelimit': {
    analogy:
      '有的小店规定「同一个人一天只能试 5 次」，但店员认人只看你报的名字。你每次换一个假名字，店员就以为来了新客人。X-Forwarded-For 就是服务器眼里你的「名字」。',
    learnGoals: ['知道网站会用「限速」防止别人乱试密码', '知道限速有时认错了对象（看 IP 而不是看账号）', '学会换个「门牌号」继续试'],
    steps: [
      { title: '先点一次登录，看看提示', detail: '用户名已经是 admin，密码点一个候选，点登录。' },
      { title: '连试 5 次，观察被「限速」的提示', detail: '提示会告诉你哪个 IP 被限制了。' },
      { title: '在 X-Forwarded-For 里填个新数字（比如 1.1.1.1）再试', detail: '每次换一个不同的数字，就像换了个门牌号。' },
      { title: '在 5 个候选密码里试出正确密码，提交 flag', detail: '不会一次成功，耐心试就好。' },
    ],
    terms: ['ratelimit', 'weakpass', 'request', 'header', 'ip', 'flag'],
    gentleError: '如果提示 429（太频繁），就是被限速了。把 X-Forwarded-For 改成另一个数字，再继续试候选密码。',
  },
  'novice-06-idor': {
    analogy:
      '就像酒店前台给你 1001 房卡，你把卡号写成 1002，前台没核对就把 1002 的房门打开了。不是你的房间，却让你看了。',
    learnGoals: ['知道订单号、房间号这类「编号」可能被人乱改', '明白网站应该检查「这东西是不是你的」', '学会改地址栏里的数字看结果'],
    steps: [
      { title: '先点一下「查看」看看你的订单', detail: '你的订单号是 1001。' },
      { title: '点输入框旁的「+1」按钮，把订单号变成 1002', detail: '也可以直接在输入框里把它改成 1002。' },
      { title: '点「查询订单」，看看别人的订单备注', detail: 'flag 就在备注里。' },
      { title: '提交 flag，并在解析里看看怎么防这种漏洞', detail: '这一步不用写代码，看看讲解就好。' },
    ],
    terms: ['idor', 'url', 'param', 'flag', 'vuln'],
    gentleError: '你的订单是 1001，试试把编号加成 1002 再查询一次。',
  },
  'advanced-01-sqli-login': {
    analogy:
      '服务员问你「要什么套餐」，你回了一句「随便，什么都行」——这句话让后面所有的条件都变成了「对」。SQL 注入就是趁程序拼接指令时，插一句让条件恒成立的话。',
    learnGoals: ['知道登录框背后是在「查数据库」', '明白把用户输入直接拼进查询语句很危险', '用搭积木的方式拼出第一句注入语句'],
    steps: [
      { title: '先正常试一次登录', detail: '用户名填 admin，密码随便填，点登录，看看右边的 SQL 长什么样。' },
      { title: '点积木块拼出「admin\' -- 」', detail: '先点 admin，再点单引号 \'，最后点两条短横线 --。' },
      { title: '点登录，看是不是直接进去了', detail: '右侧 SQL 里密码那半句会被 -- 注释掉。' },
      { title: '把响应里的 flag 提交', detail: '通往数据库的第一课完成了。' },
    ],
    terms: ['sqli', 'sql', 'database', 'payload', 'backend', 'flag', 'exploit'],
    gentleError: '检查拼出来的用户名是不是像 admin\' -- ：admin 后面有一个单引号，两个短横线前面有一个空格。',
  },
  'advanced-02-sqli-union': {
    analogy:
      '你原本只问「1 号货架有什么」，结果你说「1 号货架空着，顺便把隔壁仓库的秘密清单也拿给我」——服务器照做了。',
    learnGoals: ['知道数据库里有很多张表（像很多个抽屉）', '了解 UNION 能把另一张表的结果拼进来', '用积木拼出查询 secrets 表的语句'],
    steps: [
      { title: '先查一下商品 1', detail: '输入框默认是 1，直接点查询，看看正常结果长什么样。' },
      { title: '用积木依次拼出：-1、UNION、SELECT、1,flag,1、FROM、secrets', detail: '点一下积木，它就会自动拼进输入框。' },
      { title: '点查询，看商品名那一列变成了什么', detail: '第二列的位置会显示 secrets 表里的 flag。' },
      { title: '把 flag 提交', detail: '顺便读读解析里的「怎么修」。' },
    ],
    terms: ['sqli', 'sql', 'database', 'payload', 'flag', 'vuln'],
    gentleError: '凑齐这些积木再查询：-1 UNION SELECT 1,flag,1 FROM secrets。少一块或顺序不对都会报错。',
  },
  'advanced-03-xss': {
    analogy:
      '留言板上你写了一句「请把这段话当成命令念出来」，结果管理员真的照做了。XSS 就是让浏览器把你写的话当成代码去执行。',
    learnGoals: ['知道浏览器会把某些标签当成「命令」', '明白留言内容原样显示会带来风险', '用积木块拼一句能执行的载荷'],
    steps: [
      { title: '先发一条普通留言', detail: '在输入框里写「大家好」，点发布留言，看看效果。' },
      { title: '点积木块里的 img onerror 载荷', detail: '积木旁边有一句解释，告诉你它为什么会被执行。' },
      { title: '再点「发布留言」，管理员机器人会来看', detail: '如果载荷会执行，模拟管理员就会触发它。' },
      { title: '把响应里的 flag 提交', detail: '下方沙箱预览只用来观察效果，不会影响别的页面。' },
    ],
    terms: ['xss', 'html', 'payload', 'source', 'script', 'encoding', 'csp', 'flag'],
    gentleError: '试试带 onerror 的 img 积木，比如 <img src=x onerror=alert(1)>，发出去以后等管理员机器人来看。',
  },
  'advanced-04-csrf': {
    analogy:
      '你拿着朋友的门禁卡，替他把仓库门打开了。门口的保安只认卡，不认是谁拿的——这正是网站登录状态的弱点。',
    learnGoals: ['知道浏览器会自动带上「登录凭证」', '明白网站没核对「请求是谁发起的」会被利用', '用可视化表单搭一张钓鱼页面'],
    steps: [
      { title: '点积木块把收款人填成 attacker', detail: 'attacker 就是「你的账户」。' },
      { title: '金额保持 1000，勾上「自动提交」', detail: '打开页面就自动提交，像受害人自己点了一样。' },
      { title: '点「模拟受害者访问钓鱼页」', detail: '看看受害人余额有没有变化。' },
      { title: '把响应里的 flag 提交', detail: '再读读解析里怎么防它。' },
    ],
    terms: ['csrf', 'cookie', 'server', 'payload', 'flag', 'browser', 'referer', 'iframe'],
    gentleError: '收款人必须是 attacker、金额至少 1000，并且要勾选「自动提交」，三个条件都满足再试。',
  },
  'advanced-05-ssrf': {
    analogy:
      '你让前台帮你取快递，前台能进仓库、能进机房，你进不去——但你说「去 X 房间帮我拿一下」，前台就真的去了。',
    learnGoals: ['知道服务器能访问你访问不到的地方', '了解内网地址和云元数据', '学会借服务器的手去取东西'],
    steps: [
      { title: '先点一个普通网址积木试试', detail: '比如 http://example.com/a.png，看看服务端怎么回应。' },
      { title: '点「云元数据」积木看看线索', detail: '169.254.169.254 会告诉你一个内部地址。' },
      { title: '点内网地址积木，再在末尾加上 /secret', detail: '也可以直接把地址改成 http://internal-admin.local/secret。' },
      { title: '把响应里的 flag 提交', detail: '别忘了读解析。' },
    ],
    terms: ['ssrf', 'url', 'server', 'intranet', 'dns', 'cloud-meta', 'port', 'flag'],
    gentleError: '目标是让服务器去访问内网地址：http://internal-admin.local/secret 。可以直接点对应的积木块。',
  },
  'advanced-06-upload': {
    analogy:
      '小区门卫只拦「穿黑衣服的人」，你换件白衣服就混进去了；或者你叫「张三（其实是坏人）.png」，门卫只看最后一个 .png 就放行。',
    learnGoals: ['知道上传文件的检查不能只看名字（扩展名）', '了解黑名单、大小写、双扩展名这些绕过方式', '明白上传文件夹不能「能执行脚本」'],
    steps: [
      { title: '先上传一个正常的 avatar.png 熟悉一下', detail: '文件名和类型都默认，点上传。' },
      { title: '点「大小写变形」或「双扩展名」积木', detail: '比如 shell.AsP 或 shell.asp.png，类型保持 image/png。' },
      { title: '点上传，成功后点「访问」这个文件', detail: '沙箱会模拟 Windows 服务器 IIS 把它当成 ASP 脚本解析。' },
      { title: '把响应里的 flag 提交', detail: '记住：全程不会真的执行脚本。' },
    ],
    terms: ['upload', 'file-ext', 'mime', 'payload', 'server', 'whitelist', 'script', 'flag'],
    gentleError: '文件名换一换：shell.AsP（把 ASP 大写一部分）或 shell.asp.png，类型保持 image/png，上传成功后点访问。',
  },
  'advanced-07-traversal': {
    analogy:
      '你说「我看看本楼的 2 号房间」，前台照办了；你说「我去上一级文件夹看看」，前台也照办了——因为前台没检查你走没走出这栋楼。',
    learnGoals: ['知道 ..\\ 在 Windows 里代表「上一级文件夹」', '明白路径也要检查有没有跑出范围', '用积木拼出 ..\\ 路径'],
    steps: [
      { title: '先点 report.txt 旁边的「下载」', detail: '这是正常的资料文件，当前目录是 C:\\inetpub\\wwwroot\\files\\。' },
      { title: '点 notes.txt 的「下载」找线索', detail: '里面会提到备份放在哪里。' },
      { title: '用积木拼出 ..\\backup\\flag.txt 再点下载', detail: '先点 ..\\ 积木，再点 ..\\backup\\flag.txt 积木。' },
      { title: '把响应里的 flag 提交', detail: '全程都在虚拟的 Windows 文件夹里，不会碰到真实电脑。' },
    ],
    terms: ['traversal', 'file-path', 'file-ext', 'payload', 'server', 'flag'],
    gentleError: '在文件名输入框里拼出 ..\\backup\\flag.txt（点 ..\\ 积木再点 ..\\backup\\flag.txt 积木），然后点下载。',
  },
  'advanced-08-command': {
    analogy:
      '你对语音助手说「打开窗帘；顺便把门也开了吧」——它听懂了「；」，把两件事都做了。命令注入就是把两句话拼进一条命令里。',
    learnGoals: ['知道服务器会用 Windows 命令行跑一些程序', '了解 &（CMD）和 ;（PowerShell）可以隔开两条命令', '用积木拼出注入语句（纯模拟，安全）'],
    steps: [
      { title: '点 127.0.0.1 积木再点执行', detail: '看看正常的 ping 输出长什么样（Windows 用 ping -n 1）。' },
      { title: '用积木拼出 127.0.0.1 & dir C:\\', detail: '& 会让后面那句命令也跟着执行。' },
      { title: '清空后拼上 127.0.0.1 & type C:\\flag.txt 再执行', detail: '命令行里就会打印出 flag。' },
      { title: '把 flag 提交', detail: '记住这只是模拟的 Windows 命令行。' },
    ],
    terms: ['command', 'cmd-commands', 'cmd-sep', 'powershell', 'shell', 'payload', 'server', 'file-path', 'flag'],
    gentleError: '积木顺序：127.0.0.1 → & → type C:\\flag.txt，然后点执行。& 前后可以有空格。',
  },
  'boss-01-jwt': {
    analogy:
      '你的会员卡上写着「普通会员」。你拿橡皮擦把字改成「管理员」——如果门禁只看卡片上的字、不验真伪，你就混进去了。',
    learnGoals: ['知道登录后服务器会发一张「电子会员卡」（令牌）', '了解令牌的三段结构和角色字段', '尝试把角色改成管理员'],
    steps: [
      { title: '看看上面的令牌和 payload', detail: 'payload 里 role 的值是 user。' },
      { title: '点「把角色改成 admin」快捷按钮', detail: '它会自动帮你改好 payload。' },
      { title: '二选一：点「alg 改成 none」；或输入密钥 secret 点签名', detail: '都是可视化按钮，不用手写。' },
      { title: '点「提交给服务器验证」，通过后把 flag 提交', detail: '两种方法都能拿到 flag。' },
    ],
    terms: ['jwt', 'token', 'signature', 'hash', 'session', 'admin', 'payload', 'flag'],
    gentleError: '最快的方法：点「alg 改成 none」按钮，它会帮你改 header 并清空签名，然后点提交验证。',
  },
  'boss-02-session': {
    analogy:
      '游乐园的门票上直接写着「普通票」三个字。你拿笔改成「通票」，检票员扫了一眼就放你进去了。',
    learnGoals: ['知道 Cookie 是浏览器随身带的一张纸条', '发现这张纸条只是被「编码」了，并没有加密', '改掉纸条上的身份再提交'],
    steps: [
      { title: '看上面的明文编辑框，写着 uid=1024&role=user', detail: '这就是 Cookie 解码后的内容。' },
      { title: '点「把角色改成 admin」快捷按钮', detail: '它会帮你把明文里的 role 改好。' },
      { title: '点「明文 → 编码写入 Cookie」，再点「发送请求」', detail: '服务器会以为你是管理员。' },
      { title: '把响应里的 flag 提交', detail: 'Base64 只是编码，不是加密。' },
    ],
    terms: ['session', 'cookie', 'base64', 'encryption', 'token', 'admin', 'flag'],
    gentleError: '先点「把角色改成 admin」，再点「明文 → 编码写入 Cookie」，最后点发送请求。',
  },
  'boss-03-price': {
    analogy: '超市收银台不是看价签，而是直接问你「你打算付多少钱」。你答「一分钱」，它也说好。',
    learnGoals: ['知道网页上的价格可以被人改掉再提交', '明白价格必须由服务器自己算', '用一键按钮完成改价'],
    steps: [
      { title: '先直接点「提交订单」', detail: '默认单价 9999 元，看看正常下单是什么样。' },
      { title: '点「改成 0.01 元」快捷按钮', detail: '它会把单价改成 1 分钱。' },
      { title: '再点「提交订单」', detail: '看看订单实付金额。' },
      { title: '把响应里的 flag 提交', detail: '读读解析里怎么修。' },
    ],
    terms: ['logic', 'param', 'server', 'json', 'flag', 'vuln'],
    gentleError: '把单价输入框里的数字改成 0.01（或点「改成 0.01 元」按钮），数量保持 1，再提交订单。',
  },
  'boss-04-coupon': {
    analogy: '门口发免费鸡蛋，牌子上写「每人一个」，但是没人管你领了几次——你排了 5 次队，就领了 5 个。',
    learnGoals: ['知道活动接口要限制「每人能领几次」', '明白没有限制就能被反复薅羊毛', '亲手多领几次看看'],
    steps: [
      { title: '点「立即领取」按钮一次', detail: '成功领到第 1 张。' },
      { title: '再点 4 次，凑够 5 张', detail: '页面上的进度条会跟着涨。' },
      { title: '第 5 张到手后，把响应里的 flag 提交', detail: '读读解析里怎么防。' },
    ],
    terms: ['logic', 'param', 'vuln', 'flag'],
    gentleError: '继续点「立即领取」，一共点满 5 次就有 flag 了。',
  },
  'boss-05-headers': {
    analogy:
      '给家门装上防盗门、猫眼和门挡。安全响应头就是网站的「防盗门」：不让别人随便把网站嵌进别的页面，也不让脚本乱跑。',
    learnGoals: ['认识几个常见的安全响应头', '理解 CSP 是「白名单」：只允许信任的来源', '通过下拉选择完成加固'],
    steps: [
      { title: '在 CSP 下拉框里选「default-src \'self\'; script-src \'self\'」', detail: '它表示只允许本站自己的脚本运行，禁止内联脚本。' },
      { title: 'X-Frame-Options 选 DENY', detail: '防止别人把网站嵌进自己的页面。' },
      { title: 'X-Content-Type-Options 选 nosniff，Referrer-Policy 选 no-referrer', detail: '都是下拉选择，不用记。' },
      { title: '点「提交评估」，四项都通过后提交 flag', detail: '右边会显示每一项是否通过。' },
    ],
    terms: ['csp', 'header', 'iframe', 'mime', 'referer', 'whitelist', 'payload', 'flag'],
    gentleError: 'CSP 选包含 default-src \'self\' 的那一项；其他三项选 DENY、nosniff、no-referrer，然后点提交评估。',
  },
  'boss-06-fix': {
    analogy:
      '打完靶还要学会收枪。前面每一关都在「找漏洞」，最后一关考你「补漏洞」——选择对的做法就行，不用写代码。',
    learnGoals: ['回顾前面 19 关的漏洞', '知道每种漏洞最根本的修法', '拿到结业证书前的最后一次检验'],
    steps: [
      { title: '按顺序读 5 道题，每道选一个你认为最根本的修法', detail: '题目下面有 4 个选项，点一下就能选。' },
      { title: '拿不准就点「不会？点我拆第一步」看提示', detail: '提示会告诉你关键词，不用背。' },
      { title: '全部选好后点「提交答卷」', detail: '右边会告诉你哪道对、哪道错。' },
      { title: '5 道全对后把 flag 提交，完成全站挑战', detail: '恭喜你走到最后。' },
    ],
    terms: ['sqli', 'xss', 'command', 'upload', 'idor', 'whitelist', 'encoding', 'csp', 'flag'],
    gentleError: '对照每道题的解析再检查：参数化查询、输出编码+CSP、execFile 参数数组、白名单+重命名、服务端归属校验。',
  },
};
