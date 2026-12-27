import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cookie,
  FileCode2,
  FolderOpen,
  Globe,
  GraduationCap,
  Send,
  ShieldAlert,
  Sparkles,
  Target,
  TerminalSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@client/src/components/ui/button';
import { Badge } from '@client/src/components/ui/badge';
import { Term } from '@client/src/components/glossary/GlossaryDrawer';
import { useAuthState } from '@client/src/contexts/AuthContext';
import { useCompleteWarmup } from '@client/src/hooks/useArena';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { cn } from '@client/src/lib/utils';
import { LEVEL_BEGINNER_GUIDES } from '@shared/levels/beginner-guides';

const TOTAL_STEPS = 8;

const PATH_SEGMENTS = [
  { key: 'drive', label: 'C:\\', name: '盘符', desc: '盘符，比如 C 盘、D 盘。' },
  {
    key: 'folders',
    label: 'Users\\小明\\Desktop\\',
    name: '文件夹',
    desc: '文件夹，用反斜杠 \\ 一层层隔开。',
  },
  { key: 'name', label: '作业', name: '文件名', desc: '文件名。' },
  {
    key: 'ext',
    label: '.txt',
    name: '扩展名',
    desc: '扩展名，告诉 Windows 这是什么类型的文件。',
  },
];

const EXT_CARDS = [
  { key: '.txt', name: '文本文件', desc: '记事本打开。' },
  { key: '.jpg', name: '图片', desc: '照片查看器打开。' },
  { key: '.exe', name: '程序', desc: '双击运行。' },
  { key: '.docx', name: 'Word 文档', desc: '用 Word 打开。' },
  { key: '.asp', name: '网站脚本', desc: '网站服务器 IIS 会执行它，第 12 关会遇到。' },
];

interface PsCommand {
  key: string;
  cmd: string;
  plain: string;
  output: string[];
}

const PS_COMMANDS: PsCommand[] = [
  {
    key: 'dir',
    cmd: 'dir',
    plain: '看看当前文件夹里有什么',
    output: [
      '',
      '    目录: C:\\Users\\小明',
      '',
      'Mode    LastWriteTime       Length Name',
      '----    -------------       ------ ----',
      'd----   2026/1/5 10:20             Desktop',
      'd----   2026/1/5 10:20             Documents',
      '-a---   2026/1/5 10:25        128 作业.txt',
    ],
  },
  {
    key: 'type',
    cmd: 'type 作业.txt',
    plain: 'CMD 写法：把文本文件内容念出来',
    output: ['我的第一份作业：今天学会了看文件路径。'],
  },
  {
    key: 'get-content',
    cmd: 'Get-Content 作业.txt',
    plain: 'PowerShell 写法：同样看文件内容',
    output: ['我的第一份作业：今天学会了看文件路径。'],
  },
  {
    key: 'ping',
    cmd: 'ping -n 2 example.com',
    plain: '测试能不能连上某个网站，Windows 用 -n 2 表示测 2 次',
    output: [
      '',
      '正在 Ping example.com [93.184.216.34] 具有 32 字节的数据:',
      '来自 93.184.216.34 的回复: 字节=32 时间=28ms TTL=54',
      '来自 93.184.216.34 的回复: 字节=32 时间=27ms TTL=54',
    ],
  },
  {
    key: 'ipconfig',
    cmd: 'ipconfig',
    plain: '看这台电脑的 IP 地址（网络里的门牌号）',
    output: [
      '',
      'Windows IP 配置',
      '',
      '以太网适配器 以太网:',
      '',
      '   连接特定的 DNS 后缀 . . . . . . . :',
      '   IPv4 地址 . . . . . . . . . . . . : 192.168.1.23',
    ],
  },
];

const FLOW_CARDS = [
  { icon: Globe, title: '你的浏览器', desc: '你点了「打开网页」，浏览器就去问服务器' },
  { icon: Send, title: '发出请求', desc: '「你好，我要看首页」——这就是请求' },
  { icon: Target, title: '服务器', desc: '一直开着的电脑，帮你把内容找出来' },
  { icon: Sparkles, title: '返回响应', desc: '状态码 + 响应头 + 网页内容，一起送回来' },
  { icon: CheckCircle2, title: '你看到网页', desc: '浏览器把回信画成页面' },
];

const URL_PARTS = [
  { key: 'proto', label: 'https://', name: '说话方式', desc: '规定用哪种方式交流，http 或 https。' },
  { key: 'domain', label: 'shop.example.com', name: '域名', desc: '网站的名字，就像小区名字，帮电脑找到那台服务器。' },
  { key: 'path', label: '/goods', name: '路径', desc: '网站里具体哪个页面或文件，就像「3 号楼」。' },
  { key: 'param', label: '?id=2', name: '参数', desc: '给网站带的额外信息：「我要看 2 号商品」。这个可以被人手动改。' },
];

const WarmupPage: React.FC = () => {
  const navigate = useNavigate();
  const { me, refresh } = useAuthState();
  const completeWarmup = useCompleteWarmup();
  const [step, setStep] = useState(0);
  const [pathClicked, setPathClicked] = useState<string[]>([]);
  const [activePathPart, setActivePathPart] = useState<string | null>(null);
  const [clickedExts, setClickedExts] = useState<string[]>([]);
  const [activeExt, setActiveExt] = useState<string | null>(null);
  const [psOpen, setPsOpen] = useState(false);
  const [commandsRun, setCommandsRun] = useState<string[]>([]);
  const [flowShown, setFlowShown] = useState(false);
  const [clickedParts, setClickedParts] = useState<string[]>([]);
  const [activePart, setActivePart] = useState<string | null>(null);
  const [goodsId, setGoodsId] = useState(2);
  const [requestSent, setRequestSent] = useState(false);
  const [sourceShown, setSourceShown] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [cookieSent, setCookieSent] = useState(false);

  const warmupDone = me?.profile.warmupDone ?? false;
  const firstLevelGuide = LEVEL_BEGINNER_GUIDES['novice-01-http'];

  const activePathPartInfo = PATH_SEGMENTS.find((item) => item.key === activePathPart) ?? null;
  const activeExtCard = EXT_CARDS.find((item) => item.key === activeExt) ?? null;

  const canNext = useMemo(() => {
    if (step === 0) return true;
    if (step === 1) {
      return pathClicked.length === PATH_SEGMENTS.length && clickedExts.length > 0;
    }
    if (step === 2) return psOpen && commandsRun.length >= 2;
    if (step === 3) return flowShown;
    if (step === 4) return clickedParts.length === URL_PARTS.length;
    if (step === 5) return requestSent;
    if (step === 6) return sourceShown;
    if (step === 7) return loggedIn && cookieSent;
    return true;
  }, [
    step,
    pathClicked.length,
    clickedExts.length,
    psOpen,
    commandsRun.length,
    flowShown,
    clickedParts.length,
    requestSent,
    sourceShown,
    loggedIn,
    cookieSent,
  ]);

  const handlePathClick = (key: string) => {
    setActivePathPart(key);
    setPathClicked((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const handleExtClick = (key: string) => {
    setActiveExt(key);
    setClickedExts((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const handleCommandClick = (key: string) => {
    setCommandsRun((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const handlePartClick = (key: string) => {
    setActivePart(key);
    setClickedParts((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const finish = async (target: 'level' | 'home') => {
    try {
      if (!warmupDone) {
        await completeWarmup.mutateAsync();
        await refresh();
      }
      toast.success('热身完成，出发打靶！');
      navigate(target === 'level' ? '/level/novice-01-http' : '/');
    } catch (error) {
      toast.error(getApiErrorMessage(error, '保存热身进度失败，请再试一次'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 md:px-6 py-6 md:py-8 space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            <ArrowLeft className="size-4" />
            返回学习地图
          </Link>
        </Button>
        {warmupDone && (
          <Badge variant="outline" className="border-success text-success">
            热身营已完成 · 可随时复习
          </Badge>
        )}
      </div>

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-primary">
          <GraduationCap className="size-5" />
          <span className="text-sm font-medium">零基础热身营</span>
        </div>
        <h1 className="font-display text-2xl md:text-3xl">每次点一点，5 分钟看懂上网这件事</h1>
        <p className="text-sm text-muted-foreground">
          全程不用打字、不用写代码。跟着点就行，遇到蓝色虚线的词可以点开看人话解释。
        </p>
      </header>

      <div className="flex items-center gap-2" aria-hidden="true">
        {Array.from({ length: TOTAL_STEPS }).map((_, index) => (
          <div
            key={index}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-colors',
              index < step ? 'bg-primary' : index === step ? 'bg-primary/50' : 'bg-muted',
            )}
          />
        ))}
      </div>

      <section className="rise rounded-lg border border-border bg-card p-4 md:p-6 space-y-4">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">准备好了吗？先把三个词说明白</h2>
            <ul className="space-y-2 text-sm leading-relaxed">
              <li className="flex gap-2">
                <span className="text-primary font-bold">①</span>
                <span>
                  你在浏览器输入<strong>网址</strong>，浏览器就去问<strong>服务器</strong>要东西，这叫一次
                  <Term id="request">请求</Term>；服务器回你的那张回执，叫 <Term id="response">响应</Term>。
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold">②</span>
                <span>
                  每关的目标，是找到一个叫 <Term id="flag">flag</Term> 的小旗子，复制回来提交就算通关。
                </span>
              </li>
              <li className="flex gap-2">
                <span className="text-primary font-bold">③</span>
                <span>
                  这里是 <Term id="arena">靶场</Term>：所有漏洞场景都是模拟出来的，随便点、随便试，不会弄坏任何东西。
                </span>
              </li>
            </ul>
            <p className="rounded-md border border-border bg-background p-3 text-sm leading-relaxed">
              这个热身营按 Windows 10/11 电脑来讲：全程只点鼠标，不用打字；所有命令都是模拟的，不会真的操作你的电脑。
            </p>
            <Button size="lg" onClick={() => setStep(1)}>
              开始热身
              <ArrowRight className="size-4" />
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">第 1 步：Windows 的文件路径和扩展名</h2>
            <p className="text-sm leading-relaxed">
              Windows 电脑里每个文件都有自己的「住址」，这叫 <Term id="file-path">文件路径</Term>
              。把下面这条路径的四段都点一遍，就懂了。
            </p>
            <div className="rounded-lg border border-border bg-background p-3 font-mono text-sm md:text-base break-all">
              {PATH_SEGMENTS.map((segment) => (
                <button
                  key={segment.key}
                  type="button"
                  onClick={() => handlePathClick(segment.key)}
                  className={cn(
                    'rounded px-0.5 transition-colors',
                    activePathPart === segment.key
                      ? 'bg-primary text-primary-foreground'
                      : pathClicked.includes(segment.key)
                        ? 'bg-primary/20 text-primary'
                        : 'text-foreground hover:bg-accent',
                  )}
                >
                  {segment.label}
                </button>
              ))}
            </div>
            {activePathPartInfo && (
              <div className="rise rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
                <span className="font-medium">{activePathPartInfo.name}：</span>
                {activePathPartInfo.desc}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              已点过的片段：{pathClicked.length} / {PATH_SEGMENTS.length}（四段都点一下才能继续）
            </p>

            <div className="space-y-2">
              <div className="text-sm font-medium">
                文件名最后那个点后面的字母，叫 <Term id="file-ext">扩展名</Term>
                ，它告诉 Windows 这是什么类型的文件。点开看看：
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                {EXT_CARDS.map((card) => (
                  <button
                    key={card.key}
                    type="button"
                    onClick={() => handleExtClick(card.key)}
                    className={cn(
                      'rounded-md border p-3 text-left transition-colors space-y-1',
                      activeExt === card.key
                        ? 'border-primary bg-primary/10'
                        : clickedExts.includes(card.key)
                          ? 'border-primary/50 bg-primary/5'
                          : 'border-border bg-background hover:border-primary hover:bg-accent',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <FolderOpen className="size-3.5 text-primary shrink-0" />
                      <span className="font-mono text-sm text-primary">{card.key}</span>
                    </div>
                    <div className="text-xs font-medium">{card.name}</div>
                  </button>
                ))}
              </div>
              {activeExtCard && (
                <div className="rise rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
                  <span className="font-mono font-medium text-primary">{activeExtCard.key}</span>
                  <span className="font-medium"> {activeExtCard.name}：</span>
                  {activeExtCard.desc}
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                已点过的扩展名：{clickedExts.length} / 至少点 1 个
              </p>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              提示：Windows 默认会藏起扩展名：打开「文件资源管理器」→ 顶部「查看」→「显示」→ 勾选「文件扩展名」，就能看到了。
            </p>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">第 2 步：打开 PowerShell，认识几个常用命令</h2>
            <p className="text-sm leading-relaxed">
              Windows 自带两个能「打字指挥电脑」的窗口：命令提示符（CMD）和{' '}
              <Term id="powershell">PowerShell</Term>
              。打开方法：按键盘上的 Win 键，输入 PowerShell 或 cmd 点打开；或按 Win+R 输入 cmd 回车。
            </p>
            <Button onClick={() => setPsOpen(true)} disabled={psOpen}>
              <TerminalSquare className="size-4" />
              {psOpen ? '模拟 PowerShell 已打开' : '点我打开 PowerShell（模拟窗口）'}
            </Button>
            {psOpen && (
              <div className="rise rounded-lg border border-border bg-background p-3 font-mono text-xs leading-relaxed space-y-1">
                <div className="text-[11px] text-muted-foreground">
                  Windows PowerShell（模拟窗口，不会真的操作你的电脑）
                </div>
                <div className="text-foreground">PS C:\Users\小明&gt;</div>
                {commandsRun.map((key) => {
                  const command = PS_COMMANDS.find((item) => item.key === key);
                  if (!command) return null;
                  return (
                    <div key={key} className="space-y-0.5">
                      <div className="text-primary">PS C:\Users\小明&gt; {command.cmd}</div>
                      {command.output.map((line, index) => (
                        <div
                          key={index}
                          className="whitespace-pre-wrap break-words text-muted-foreground"
                        >
                          {line === '' ? '\u00A0' : line}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            )}
            <p className="text-sm leading-relaxed">
              下面这些叫 <Term id="cmd-commands">常用命令</Term>
              ，点一下积木，就会把命令和模拟结果送进上面的窗口：
            </p>
            <div className="grid gap-2 sm:grid-cols-2">
              {PS_COMMANDS.map((command) => (
                <button
                  key={command.key}
                  type="button"
                  onClick={() => handleCommandClick(command.key)}
                  disabled={!psOpen || commandsRun.includes(command.key)}
                  className={cn(
                    'rounded-md border p-3 text-left transition-colors space-y-1 disabled:cursor-not-allowed',
                    commandsRun.includes(command.key)
                      ? 'border-primary bg-primary/10'
                      : 'border-border bg-background hover:border-primary hover:bg-accent disabled:opacity-60',
                  )}
                >
                  <div className="flex items-center gap-2 font-mono text-xs">
                    {commandsRun.includes(command.key) ? (
                      <CheckCircle2 className="size-3.5 text-primary shrink-0" />
                    ) : (
                      <TerminalSquare className="size-3.5 text-muted-foreground shrink-0" />
                    )}
                    <span className="break-all">{command.cmd}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground leading-relaxed">
                    {command.plain}
                  </div>
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              已点过的命令：{commandsRun.length} / 至少点 2 个（先打开上面的模拟窗口，再点命令积木）
            </p>
            <p className="text-xs text-muted-foreground leading-relaxed">
              ipconfig 里那行「IPv4 地址」就是 <Term id="ip">IP 地址</Term>
              ，也就是这台电脑在网络里的门牌号。提示：这些命令只是查看信息，不会改坏电脑；在本站里全部是模拟输出。
            </p>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">第 3 步：你上网时，发生了什么？</h2>
            <p className="text-sm leading-relaxed">
              你打开网页的那一刻，其实是你的 <Term id="browser">浏览器</Term>（Windows 自带的 Edge 或 Chrome）和网站的{' '}
              <Term id="server">服务器</Term> 在「一问一答」：浏览器发过去的叫 <Term id="request">请求</Term>，服务器回过来的叫{' '}
              <Term id="response">响应</Term>。
            </p>
            <Button onClick={() => setFlowShown(true)} disabled={flowShown}>
              <Globe className="size-4" />
              {flowShown ? '已访问，看看下面的过程' : '点我访问一次网站'}
            </Button>
            {flowShown && (
              <div className="grid gap-2 sm:grid-cols-5">
                {FLOW_CARDS.map((card, index) => (
                  <div
                    key={card.title}
                    className="rise rounded-md border border-border bg-background p-3 text-center space-y-1"
                    style={{ animationDelay: `${index * 80}ms` }}
                  >
                    <card.icon className="size-5 text-primary mx-auto" />
                    <div className="text-xs font-medium">{card.title}</div>
                    <div className="text-[11px] text-muted-foreground leading-tight">{card.desc}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">第 4 步：网址到底写了些什么？</h2>
            <p className="text-sm leading-relaxed">
              下面这串 <Term id="url">网址</Term> 看起来很长，其实分成四段。把四段都点一遍，就懂了。
            </p>
            <div className="rounded-lg border border-border bg-background p-3 font-mono text-sm md:text-base break-all">
              {URL_PARTS.map((part) => (
                <button
                  key={part.key}
                  type="button"
                  onClick={() => handlePartClick(part.key)}
                  className={cn(
                    'rounded px-0.5 transition-colors',
                    activePart === part.key
                      ? 'bg-primary text-primary-foreground'
                      : clickedParts.includes(part.key)
                        ? 'bg-primary/20 text-primary'
                        : 'text-foreground hover:bg-accent',
                  )}
                >
                  {part.label}
                </button>
              ))}
            </div>
            {activePart && (
              <div className="rise rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
                <span className="font-medium">
                  {URL_PARTS.find((item) => item.key === activePart)?.name}：
                </span>
                {URL_PARTS.find((item) => item.key === activePart)?.desc}
              </div>
            )}
            <div className="rounded-md border border-border p-3 space-y-2">
              <div className="text-xs text-muted-foreground">
                试一试：把网址里的 <span className="font-mono">id=2</span> 改成别的数字，页面内容就变了。
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant={goodsId === 2 ? 'default' : 'outline'}
                  onClick={() => setGoodsId(2)}
                >
                  我要看 2 号商品
                </Button>
                <Button
                  size="sm"
                  variant={goodsId === 3 ? 'default' : 'outline'}
                  onClick={() => setGoodsId(3)}
                >
                  我要看 3 号商品
                </Button>
                <span className="text-sm">
                  当前网址：<span className="font-mono text-primary">/goods?id={goodsId}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  → {goodsId === 2 ? '机械键盘 ¥299' : '人体工学椅 ¥899'}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              已点过的部分：{clickedParts.length} / {URL_PARTS.length}（四段都点一下才能继续）
            </p>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">第 5 步：请求和响应长什么样？</h2>
            <p className="text-sm leading-relaxed">
              一次上网，就是寄出一封短信、收回一张回执。点一下按钮，看看这两样东西。
            </p>
            <Button onClick={() => setRequestSent(true)} disabled={requestSent}>
              <Send className="size-4" />
              {requestSent ? '已经发出去了' : '点我发送一次请求'}
            </Button>
            {requestSent && (
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rise rounded-lg border border-primary/40 bg-background p-3 space-y-2">
                  <div className="text-xs font-medium text-primary">你发出去的：请求</div>
                  <pre className="font-mono text-xs whitespace-pre-wrap break-words">
                    {'GET /goods?id=2 HTTP/1.1\nHost: shop.example.com\nCookie: session=abc123'}
                  </pre>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    GET 表示「我要看」，Host 是要找哪个网站，Cookie 是你随身带的小纸条（第 7 步讲）。
                  </p>
                </div>
                <div className="rise rounded-lg border border-border bg-background p-3 space-y-2">
                  <div className="text-xs font-medium text-warning">服务器回你的：响应</div>
                  <pre className="font-mono text-xs whitespace-pre-wrap break-words">
                    {'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>机械键盘 ¥299</h1>'}
                  </pre>
                  <ul className="text-[11px] text-muted-foreground space-y-1 leading-relaxed">
                    <li>
                      <span className="text-foreground">200 OK</span>：<Term id="status-code">状态码</Term>，200 就是「办成了」。
                    </li>
                    <li>
                      <span className="text-foreground">Content-Type…</span>：<Term id="header">响应头</Term>，像贴在包裹外面的小纸条。
                    </li>
                    <li>
                      <span className="text-foreground">&lt;h1&gt;…</span>：正文，也就是网页内容。
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">第 6 步：网页还有一份「底稿」</h2>
            <p className="text-sm leading-relaxed">
              你看到的页面是浏览器「画」出来的。而它拿到的原始文字叫 <Term id="source">网页源码</Term>，上面常常留着写代码的人忘记删的备注。
            </p>
            <Button onClick={() => setSourceShown(true)} disabled={sourceShown}>
              <FileCode2 className="size-4" />
              {sourceShown ? '已查看源码' : '点我查看网页源码'}
            </Button>
            {sourceShown && (
              <div className="rise rounded-lg border border-border bg-background p-3 space-y-2">
                <pre className="font-mono text-xs whitespace-pre-wrap break-words leading-relaxed">
                  {`<html>\n  <body>\n    <h1>欢迎来到小店</h1>\n    `}
                  <span className="rounded bg-warning/20 px-1 text-warning">{'<!-- TODO: 临时入口 /admin 上线前删掉 -->'}</span>
                  {`\n    <p>商品列表：...</p>\n  </body>\n</html>`}
                </pre>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  橙色那一行就是「注释」：页面上看不见，但谁看源码都能看到。很多关卡的线索就藏在这种地方。
                </p>
              </div>
            )}
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">第 7 步：Cookie 是你的「随身纸条」</h2>
            <p className="text-sm leading-relaxed">
              你登录之后，服务器会让浏览器随身带一张 <Term id="cookie">Cookie</Term> 小纸条，上面写着你是谁。之后你每点一下，浏览器都会自动把这张纸条带上。
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => setLoggedIn(true)} disabled={loggedIn}>
                <Cookie className="size-4" />
                {loggedIn ? '已登录，拿到纸条' : '点我模拟登录'}
              </Button>
              <Button variant="outline" onClick={() => setCookieSent(true)} disabled={!loggedIn || cookieSent}>
                {cookieSent ? '已经自动带上了' : '再点开另一个页面'}
              </Button>
            </div>
            {loggedIn && (
              <div className="rise rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
                服务器发来的小纸条：<span className="font-mono text-primary">session=abc123（你已登录）</span>
              </div>
            )}
            {cookieSent && (
              <div className="rise rounded-md border border-border bg-background p-3 text-sm space-y-1">
                <div>
                  浏览器去问下一个页面时，<strong>自动带上</strong>了这张纸条：<span className="font-mono">Cookie: session=abc123</span>
                </div>
                <div className="text-xs text-muted-foreground">
                  所以网站才认得你。也正因为「会自动带上」，坏人才会想办法骗你的浏览器替他们发请求（后面 CSRF 那关会讲）。
                </div>
              </div>
            )}
          </div>
        )}

        {step === 8 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl">热身完成，可以上场了</h2>
            <p className="text-sm leading-relaxed">
              你已经认识了 Windows 文件路径、扩展名、PowerShell 与常用命令，也看懂了上网发生了什么。
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-border bg-background p-3 text-sm leading-relaxed">
                <div className="font-medium mb-1">接下来你会遇到</div>
                网页里的小线索、要改的编号、会骗人的登录框……每一关都会先告诉你「这一关学什么、目标是什么」，再给一份一步一步的任务清单。
              </div>
              <div className="rounded-md border border-border bg-background p-3 text-sm leading-relaxed">
                <div className="font-medium mb-1">不会怎么办</div>
                每关都有「不会？点我拆第一步」的提示，点了只会扣一点点分，不会把你拦在门外；界面上还有「人话翻译」按钮，随时查不懂的词。
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-md bg-muted p-3 text-xs text-muted-foreground leading-relaxed">
              <ShieldAlert className="size-4 text-primary shrink-0 mt-0.5" />
              <span>
                安全边界提醒：本站是隔离靶场，所有漏洞环境都是应用内模拟，不会执行真实命令、读取本机文件或访问外网。只用于授权学习与练习，禁止拿这些手法去测试任何未授权的网站。
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button size="lg" onClick={() => void finish('level')} disabled={completeWarmup.isPending}>
                <Target className="size-4" />
                完成热身，挑战第 1 关
              </Button>
              <Button size="lg" variant="outline" onClick={() => void finish('home')} disabled={completeWarmup.isPending}>
                先去看看学习地图
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              第 1 关预告：{firstLevelGuide.analogy}
            </p>
          </div>
        )}
      </section>

      {step > 0 && step < TOTAL_STEPS && (
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => setStep((prev) => Math.max(0, prev - 1))}>
            <ArrowLeft className="size-4" />
            上一步
          </Button>
          <Button onClick={() => setStep((prev) => Math.min(TOTAL_STEPS, prev + 1))} disabled={!canNext}>
            {canNext ? '我明白了，下一步' : '先点一下上面的按钮试试'}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      )}

      <div className="text-center">
        <Link to="/" className="text-xs text-muted-foreground hover:text-primary transition-colors">
          跳过热身，直接去学习地图
        </Link>
      </div>
    </div>
  );
};

export default WarmupPage;
