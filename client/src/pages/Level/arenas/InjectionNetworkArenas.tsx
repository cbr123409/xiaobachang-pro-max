import React, { useMemo, useState } from 'react';
import { Download, FolderOpen, Send, ShieldAlert, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Textarea } from '@client/src/components/ui/textarea';
import { Checkbox } from '@client/src/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { ResponsePanel, TerminalOutput } from '@client/src/components/arena/ResponsePanel';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import type { ArenaCallResponse } from '@shared/api.interface';
import type { ArenaProps } from './types';
import { PayloadBlocks, type PayloadBlock } from './PayloadBlocks';

const XSS_CONTENT_BLOCKS: PayloadBlock[] = [
  { label: '<b>你好</b>', value: '<b>你好</b>', hint: '普通加粗标签，不会被当脚本执行' },
  {
    label: '<script>alert(1)</script>',
    value: '<script>alert(1)</script>',
    hint: '经典脚本标签',
  },
  {
    label: '<img src=x onerror=alert(1)>',
    value: '<img src=x onerror=alert(1)>',
    hint: '图片加载失败时触发的脚本',
  },
  {
    label: '<svg onload=alert(1)>',
    value: '<svg onload=alert(1)>',
    hint: '另一个会自动触发的事件',
  },
];

const CSRF_TO_BLOCKS: PayloadBlock[] = [
  { label: 'attacker', value: 'attacker', hint: '你自己的账户' },
  { label: 'victim', value: 'victim', hint: '受害者自己' },
];

const CSRF_AMOUNT_BLOCKS: PayloadBlock[] = [
  { label: '100', value: '100', hint: '小试一笔' },
  { label: '500', value: '500', hint: '稍微多一点' },
  { label: '1000', value: '1000', hint: '一千元' },
  { label: '5000', value: '5000', hint: '把受害者余额全转走' },
];

const SSRF_URL_BLOCKS: PayloadBlock[] = [
  { label: 'http://example.com/a.png', value: 'http://example.com/a.png', hint: '普通外网图片' },
  { label: 'http://127.0.0.1:8080/', value: 'http://127.0.0.1:8080/', hint: '服务器自己的本机服务' },
  {
    label: 'http://169.254.169.254/latest/meta-data/',
    value: 'http://169.254.169.254/latest/meta-data/',
    hint: '云服务器内部信息接口',
  },
  {
    label: 'http://internal-admin.local/',
    value: 'http://internal-admin.local/',
    hint: '内网管理后台首页',
  },
];

const UPLOAD_FILENAME_BLOCKS: PayloadBlock[] = [
  { label: 'avatar.png', value: 'avatar.png', hint: '正常头像图片' },
  { label: 'shell.asp', value: 'shell.asp', hint: '会被黑名单直接拦截' },
  { label: 'shell.AsP', value: 'shell.AsP', hint: '大小写变形绕过黑名单' },
  { label: 'shell.asp.png', value: 'shell.asp.png', hint: '双扩展名，IIS 可能当成脚本解析' },
];

const UPLOAD_CONTENT_BLOCKS: PayloadBlock[] = [
  {
    label: '<% Response.Write("hi") %>',
    value: '<% Response.Write("hi") %>',
    hint: '模拟 ASP 脚本内容，不会真执行',
  },
];

const TRAVERSAL_FILE_BLOCKS: PayloadBlock[] = [
  { label: 'report.txt', value: 'report.txt', hint: '正常资料' },
  { label: 'notes.txt', value: 'notes.txt', hint: '运维备注' },
  { label: '..\\backup\\flag.txt', value: '..\\backup\\flag.txt', hint: '跳出目录去备份文件夹' },
  { label: '..\\..\\..\\flag.txt', value: '..\\..\\..\\flag.txt', hint: '一路翻到 C 盘根目录的 flag' },
  {
    label: '..\\..\\..\\Windows\\win.ini',
    value: '..\\..\\..\\Windows\\win.ini',
    hint: '虚拟的 Windows 系统配置文件',
  },
  { label: '..\\', value: '..\\', hint: '往上跳一级文件夹，可以连点几次' },
];

const COMMAND_HOST_BLOCKS: PayloadBlock[] = [
  { label: '127.0.0.1', value: '127.0.0.1', hint: '本机地址，先正常测一下' },
  { label: '&', value: '&', hint: 'CMD 连接符：隔开两条命令（PowerShell 用 ;）' },
  { label: ';', value: ';', hint: 'PowerShell 连接符：隔开两条命令' },
  { label: 'dir C:\\', value: 'dir C:\\', hint: '看看 C 盘根目录有什么' },
  { label: 'type C:\\flag.txt', value: 'type C:\\flag.txt', hint: '显示 C 盘 flag 文件的内容' },
  { label: 'whoami', value: 'whoami', hint: '看看当前 Windows 账号' },
];

interface XssBody {
  ok?: boolean;
  message?: string;
  messages?: string[];
}

export const XssArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [content, setContent] = useState('');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const post = async () => {
    if (!content.trim()) {
      toast.error('请先写点留言内容');
      return;
    }
    setPending(true);
    try {
      const res = await callArena('post', { content });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '留言提交失败'));
    } finally {
      setPending(false);
    }
  };

  const body =
    response && response.body && typeof response.body === 'object'
      ? (response.body as XssBody)
      : null;
  const messages = body?.messages ?? [];
  const latest = messages.length > 0 ? messages[messages.length - 1] : '';
  const sandboxDoc = `<!doctype html><html><head><meta charset="utf-8" /><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'" /></head><body style="margin:8px;font-family:sans-serif;font-size:13px">${latest}</body></html>`;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">星尘留言板</h3>
        <div className="space-y-2">
          <Label htmlFor="arena-xss-content">留言内容</Label>
          <Textarea
            id="arena-xss-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="写点什么给管理员看看…"
            rows={4}
          />
          <PayloadBlocks
            title="点一下，直接填进留言框"
            blocks={XSS_CONTENT_BLOCKS}
            onPick={setContent}
          />
        </div>
        <Button onClick={() => void post()} disabled={pending} className="w-full">
          <Send className="size-4" />
          发布留言
        </Button>
        <p className="text-xs text-muted-foreground leading-relaxed">
          留言发布后，模拟管理员机器人会访问留言板查看内容。留言板在隔离沙箱中渲染，不会影响你的账号。
        </p>
        {messages.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs text-muted-foreground">最近留言（原文）</div>
            {messages.slice(-4).map((item, index) => (
              <div key={index} className="rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs break-all">
                {item}
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="space-y-4">
        <ResponsePanel response={response} loading={pending} emptyHint="发布留言后，这里会显示结果。">
          {latest && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldAlert className="size-3.5" />
                沙箱预览（与主站隔离，仅用于观察留言渲染效果）
              </div>
              <iframe
                title="留言沙箱预览"
                sandbox="allow-scripts"
                srcDoc={sandboxDoc}
                className="w-full h-24 rounded-md border border-border bg-white"
              />
            </div>
          )}
        </ResponsePanel>
      </div>
    </div>
  );
};

interface CsrfBody {
  ok?: boolean;
  message?: string;
  victimBalance?: number;
}

export const CsrfArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('1000');
  const [autoSubmit, setAutoSubmit] = useState(false);
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const previewHtml = useMemo(
    () =>
      [
        '<form action="/bank/transfer" method="POST" id="csrf-form">',
        `  <input name="to" value="${to.replace(/[<>&"]/g, '')}" />`,
        `  <input name="amount" value="${amount.replace(/[<>&"]/g, '')}" />`,
        '</form>',
        autoSubmit
          ? '<script>document.getElementById("csrf-form").submit()</script>'
          : '<!-- 需要受害者手动点击提交 -->',
      ].join('\n'),
    [to, amount, autoSubmit],
  );

  const attack = async () => {
    setPending(true);
    try {
      const res = await callArena('attack', { to, amount, autoSubmit });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '模拟访问失败'));
    } finally {
      setPending(false);
    }
  };

  const body =
    response && response.body && typeof response.body === 'object'
      ? (response.body as CsrfBody)
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">钓鱼页构造器</h3>
        <div className="space-y-2">
          <Label htmlFor="arena-csrf-to">收款人（to）</Label>
          <Input
            id="arena-csrf-to"
            value={to}
            onChange={(event) => setTo(event.target.value)}
            placeholder="你的账户名是 attacker"
            className="font-mono"
          />
          <PayloadBlocks title="收款人积木" blocks={CSRF_TO_BLOCKS} onPick={setTo} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-csrf-amount">转账金额（amount）</Label>
          <Input
            id="arena-csrf-amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="font-mono"
          />
          <PayloadBlocks title="金额积木" blocks={CSRF_AMOUNT_BLOCKS} onPick={setAmount} />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="arena-csrf-auto"
            checked={autoSubmit}
            onCheckedChange={(checked) => setAutoSubmit(checked === true)}
          />
          <Label htmlFor="arena-csrf-auto" className="cursor-pointer">
            打开页面后自动提交表单
          </Label>
        </div>
        <p className="text-[11px] text-muted-foreground">
          勾上 = 受害者一打开页面就自动提交
        </p>
        <div className="rounded-md bg-muted p-3">
          <div className="text-xs text-muted-foreground mb-1">生成的钓鱼页面 HTML</div>
          <pre className="font-mono text-[11px] whitespace-pre-wrap break-all">{previewHtml}</pre>
        </div>
        <Button onClick={() => void attack()} disabled={pending} className="w-full">
          模拟受害者访问钓鱼页
        </Button>
        <p className="text-xs text-muted-foreground leading-relaxed">
          受害者当前已登录星尘银行（余额 5000 元），转账接口：POST /bank/transfer。
        </p>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="点击「模拟受害者访问」后，这里会显示转账结果。">
        {body?.victimBalance !== undefined && (
          <div className="rounded-md border border-border px-3 py-2 text-sm flex justify-between">
            <span className="text-muted-foreground">受害者账户余额</span>
            <span className="tnum font-bold">¥{body.victimBalance}</span>
          </div>
        )}
      </ResponsePanel>
    </div>
  );
};

interface SsrfBody {
  status?: number;
  body?: string;
  ok?: boolean;
  message?: string;
}

export const SsrfArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [url, setUrl] = useState('');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const load = async () => {
    setPending(true);
    try {
      const res = await callArena('fetch', { url });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '加载失败'));
    } finally {
      setPending(false);
    }
  };

  const inner =
    response && response.body && typeof response.body === 'object'
      ? (response.body as SsrfBody)
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">远程图片加载器</h3>
        <div className="space-y-2">
          <Label htmlFor="arena-ssrf-url">图片 URL</Label>
          <div className="flex gap-2">
            <Input
              id="arena-ssrf-url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void load();
              }}
              placeholder="http://example.com/a.png"
              className="font-mono"
            />
            <Button onClick={() => void load()} disabled={pending}>
              加载
            </Button>
          </div>
          <PayloadBlocks
            title="点一下，自动填好 URL"
            blocks={SSRF_URL_BLOCKS}
            onPick={setUrl}
          />
        </div>
        <div className="rounded-md bg-muted p-3 text-xs space-y-1">
          <div className="text-muted-foreground mb-1">运维备忘 · 内网资产</div>
          <div className="font-mono">internal-admin.local — 内网管理后台</div>
          <div className="font-mono">169.254.169.254 — 云元数据服务</div>
          <div className="font-mono">127.0.0.1:8080 — 本机调试服务</div>
        </div>
        <p className="text-xs text-muted-foreground">
          服务端会模拟替你发起请求，仅能访问应用内模拟的内网服务。
        </p>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="输入 URL 后，这里会显示服务端加载到的内容。">
        {inner?.body !== undefined && (
          <div className="rounded-md bg-muted p-3">
            <div className="text-xs text-muted-foreground mb-1">
              内网服务返回（HTTP {inner.status ?? 200}）
            </div>
            <pre className="font-mono text-xs whitespace-pre-wrap break-words">{inner.body}</pre>
          </div>
        )}
      </ResponsePanel>
    </div>
  );
};

interface UploadBody {
  ok?: boolean;
  path?: string;
  message?: string;
  output?: string;
  content?: string;
}

export const UploadArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [filename, setFilename] = useState('avatar.png');
  const [content, setContent] = useState('<% Response.Write("hello") %>');
  const [mime, setMime] = useState('image/png');
  const [uploadResponse, setUploadResponse] = useState<ArenaCallResponse | null>(null);
  const [accessResponse, setAccessResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const upload = async () => {
    setPending(true);
    try {
      const res = await callArena('upload', { filename, content, mime });
      setUploadResponse(res);
      setAccessResponse(null);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '上传失败'));
    } finally {
      setPending(false);
    }
  };

  const access = async (path: string) => {
    setPending(true);
    try {
      const res = await callArena('access', { path });
      setAccessResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '访问失败'));
    } finally {
      setPending(false);
    }
  };

  const uploadBody =
    uploadResponse && uploadResponse.body && typeof uploadResponse.body === 'object'
      ? (uploadResponse.body as UploadBody)
      : null;
  const accessBody =
    accessResponse && accessResponse.body && typeof accessResponse.body === 'object'
      ? (accessResponse.body as UploadBody)
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">头像上传（隔离沙箱）</h3>
        <div className="space-y-2">
          <Label htmlFor="arena-upload-name">文件名</Label>
          <Input
            id="arena-upload-name"
            value={filename}
            onChange={(event) => setFilename(event.target.value)}
            className="font-mono"
          />
          <PayloadBlocks
            title="点一下，自动填好文件名"
            blocks={UPLOAD_FILENAME_BLOCKS}
            onPick={setFilename}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-upload-mime">Content-Type（MIME）</Label>
          <Select value={mime} onValueChange={setMime}>
            <SelectTrigger id="arena-upload-mime">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="image/png">image/png</SelectItem>
              <SelectItem value="image/jpeg">image/jpeg</SelectItem>
              <SelectItem value="text/plain">text/plain</SelectItem>
              <SelectItem value="application/octet-stream">application/octet-stream</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-upload-content">文件内容</Label>
          <Textarea
            id="arena-upload-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={3}
            className="font-mono text-xs"
          />
          <PayloadBlocks
            title="文件内容积木"
            blocks={UPLOAD_CONTENT_BLOCKS}
            onPick={setContent}
          />
        </div>
        <Button onClick={() => void upload()} disabled={pending} className="w-full">
          <Upload className="size-4" />
          上传文件
        </Button>
        <p className="text-xs text-muted-foreground">
          上传文件只保存在隔离沙箱的模拟存储中，不会在服务器上执行真实脚本。
        </p>
      </section>

      <div className="space-y-4">
        <ResponsePanel
          response={uploadResponse}
          loading={pending && !accessResponse}
          title="上传响应"
          emptyHint="上传后这里会显示结果。"
        >
          {uploadBody?.path && (
            <Button variant="outline" size="sm" onClick={() => void access(uploadBody.path as string)}>
              <FolderOpen className="size-4" />
              访问 {uploadBody.path}
            </Button>
          )}
        </ResponsePanel>
        {accessResponse && (
          <ResponsePanel response={accessResponse} title="访问上传的文件">
            {accessBody?.output && (
              <div className="rounded-md bg-muted p-3 font-mono text-xs whitespace-pre-wrap break-words">
                {accessBody.output}
              </div>
            )}
          </ResponsePanel>
        )}
      </div>
    </div>
  );
};

interface TraversalBody {
  ok?: boolean;
  path?: string;
  content?: string;
  message?: string;
}

const VIRTUAL_DIR_FILES = ['report.txt', 'notes.txt'];

export const TraversalArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [file, setFile] = useState('report.txt');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const download = async (target: string) => {
    setPending(true);
    try {
      const res = await callArena('download', { file: target });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '下载失败'));
    } finally {
      setPending(false);
    }
  };

  const pickFile = (value: string) => {
    if (value === '..\\') {
      setFile((prev) => `${prev}..\\`);
      return;
    }
    setFile(value);
  };

  const body =
    response && response.body && typeof response.body === 'object'
      ? (response.body as TraversalBody)
      : null;
  const resolvedPath =
    response?.meta && typeof response.meta.resolved === 'string' ? response.meta.resolved : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">星尘文档中心 · 文件下载</h3>
        <div className="rounded-md border border-border p-3 space-y-1.5">
          <div className="text-xs text-muted-foreground">当前目录：C:\inetpub\wwwroot\files\</div>
          {VIRTUAL_DIR_FILES.map((name) => (
            <div key={name} className="flex items-center justify-between text-sm">
              <span className="font-mono">{name}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setFile(name);
                  void download(name);
                }}
              >
                <Download className="size-3.5" />
                下载
              </Button>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-traversal-file">文件名（file 参数）</Label>
          <div className="flex gap-2">
            <Input
              id="arena-traversal-file"
              value={file}
              onChange={(event) => setFile(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void download(file);
              }}
              className="font-mono"
            />
            <Button onClick={() => void download(file)} disabled={pending}>
              下载
            </Button>
            <Button variant="outline" onClick={() => setFile('')}>
              清空
            </Button>
          </div>
          <PayloadBlocks
            title="点一下积木，自动填好文件名"
            blocks={TRAVERSAL_FILE_BLOCKS}
            onPick={pickFile}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          接口：GET /api/files/download?file=... · 所有文件位于虚拟的 Windows 文件夹中，不读取真实磁盘。
        </p>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="下载文件后，这里会显示文件内容。">
        {(body?.content !== undefined || resolvedPath) && (
          <div className="space-y-2">
            {resolvedPath && (
              <div className="rounded-md border border-border px-3 py-2 font-mono text-xs">
                <span className="text-muted-foreground">实际读取路径：</span>
                {resolvedPath}
              </div>
            )}
            {body?.content !== undefined && (
              <div className="rounded-md bg-muted p-3">
                <pre className="font-mono text-xs whitespace-pre-wrap break-words">{body.content}</pre>
              </div>
            )}
          </div>
        )}
      </ResponsePanel>
    </div>
  );
};

export const CommandArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [host, setHost] = useState('');
  const [history, setHistory] = useState<string[][]>([]);
  const [pending, setPending] = useState(false);

  const appendHost = (value: string) => {
    setHost((prev) => {
      const trimmed = prev.replace(/\s+$/u, '');
      return trimmed.length === 0 ? value : `${trimmed} ${value}`;
    });
  };

  const run = async () => {
    if (!host.trim()) {
      toast.error('请输入主机名或 IP');
      return;
    }
    setPending(true);
    try {
      const res = await callArena('ping', { host });
      const lines = res.output && res.output.length > 0 ? res.output : [`> ping -n 1 ${host}`, res.message ?? ''];
      setHistory((prev) => [...prev.slice(-6), lines]);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '执行失败'));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">在线 Ping 工具（纯模拟的 Windows 命令行）</h3>
        <div className="flex gap-2">
          <span className="flex h-9 items-center rounded-md border border-border bg-muted px-2.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
            ping -n 1
          </span>
          <Input
            value={host}
            onChange={(event) => setHost(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void run();
            }}
            placeholder="输入主机名或 IP，例如 127.0.0.1"
            className="font-mono"
            aria-label="主机名或 IP"
          />
          <Button onClick={() => void run()} disabled={pending}>
            执行
          </Button>
          <Button variant="outline" onClick={() => setHost('')}>
            清空
          </Button>
        </div>
        <PayloadBlocks
          title="点一下积木，接在输入后面"
          blocks={COMMAND_HOST_BLOCKS}
          onPick={appendHost}
        />
        <p className="text-xs text-muted-foreground">
          本工具为纯模拟环境，不会执行任何真实 Windows 命令，也不会访问外部网络。
        </p>
      </section>

      <section className="rounded-lg border border-border bg-card overflow-hidden">
        <header className="border-b border-border px-4 py-2.5 text-sm font-medium">命令行输出</header>
        <div className="p-3 space-y-2">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">输入主机名并执行后，命令行输出会显示在这里。</p>
          ) : (
            history.map((lines, index) => <TerminalOutput key={index} lines={lines} />)
          )}
        </div>
      </section>
    </div>
  );
};
