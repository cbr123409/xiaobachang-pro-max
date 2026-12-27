import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, KeyRound, ShoppingCart, Ticket, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Textarea } from '@client/src/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@client/src/components/ui/radio-group';
import { Slider } from '@client/src/components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@client/src/components/ui/select';
import { ResponsePanel } from '@client/src/components/arena/ResponsePanel';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import type { ArenaCallResponse } from '@shared/api.interface';
import type { ArenaProps } from './types';
import { PayloadBlocks, type PayloadBlock } from './PayloadBlocks';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const JWT_KEY_BLOCKS: PayloadBlock[] = [
  { label: 'secret', value: 'secret', hint: '最常见的弱密钥' },
  { label: '123456', value: '123456', hint: '纯数字弱密钥' },
  { label: 'jwt-secret', value: 'jwt-secret', hint: '把用途直接写进密钥' },
  { label: 'password', value: 'password', hint: '把 password 当密钥' },
];

const PRICE_VALUE_BLOCKS: PayloadBlock[] = [
  { label: '0.01', value: '0.01', hint: '一分钱' },
  { label: '1', value: '1', hint: '一块钱' },
  { label: '9999', value: '9999', hint: '原价' },
];

const PRICE_QTY_BLOCKS: PayloadBlock[] = [
  { label: '1', value: '1', hint: '买一件' },
  { label: '2', value: '2', hint: '买两件' },
];

interface CspChoice {
  key: string;
  csp: string;
  label: string;
  explain: string;
}

const CSP_CHOICES: CspChoice[] = [
  {
    key: 'none',
    csp: '',
    label: '未设置（不推荐）',
    explain: '不设 CSP，浏览器不会限制脚本来源，注入的脚本都能跑。',
  },
  {
    key: 'self-strict',
    csp: "default-src 'self'; script-src 'self'",
    label: '只允许本站脚本，禁止内联脚本（推荐）',
    explain: '脚本只能从本站加载，页面里的内联脚本和事件属性脚本都会被浏览器拦下。',
  },
  {
    key: 'self-unsafe-inline',
    csp: "default-src 'self'; script-src 'self' 'unsafe-inline'",
    label: '允许本站脚本，但也允许内联脚本（仍有风险）',
    explain: '多了 unsafe-inline，页面里的内联脚本照样能执行，注入点没堵住。',
  },
  {
    key: 'unsafe-inline',
    csp: "default-src 'self' 'unsafe-inline'",
    label: '允许内联脚本（有风险）',
    explain: '默认来源允许内联脚本，等于给注入脚本留了门。',
  },
  {
    key: 'all',
    csp: '*',
    label: '允许所有来源（等于没设）',
    explain: '任何来源的脚本都能加载，CSP 形同虚设。',
  },
];

interface JwtInitBody {
  header?: string;
  payload?: string;
  signature?: string;
  token?: string;
}

export const JwtArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [header, setHeader] = useState('{"alg":"HS256","typ":"JWT"}');
  const [payload, setPayload] = useState('{"sub":"1024","role":"user","name":"guest"}');
  const [signature, setSignature] = useState('');
  const [token, setToken] = useState('');
  const [key, setKey] = useState('');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);
  const initedRef = useRef(false);

  useEffect(() => {
    if (initedRef.current) return;
    initedRef.current = true;
    void (async () => {
      try {
        const res = await callArena('init', {});
        const body = res.body as JwtInitBody | undefined;
        if (body?.header) setHeader(body.header);
        if (body?.payload) setPayload(body.payload);
        if (body?.signature) setSignature(body.signature);
        if (body?.token) setToken(body.token);
      } catch (error) {
        toast.error(getApiErrorMessage(error, '令牌载入失败'));
      }
    })();
  }, [callArena]);

  const sign = async () => {
    if (!key) {
      toast.error('请填写用于签名的密钥');
      return;
    }
    setPending(true);
    try {
      const res = await callArena('sign', { header, payload, key });
      const body = res.body as { signature?: string; token?: string } | undefined;
      if (body?.signature) setSignature(body.signature);
      if (body?.token) setToken(body.token);
      toast.success('已用你的密钥生成签名');
    } catch (error) {
      toast.error(getApiErrorMessage(error, '签名失败'));
    } finally {
      setPending(false);
    }
  };

  const verify = async () => {
    setPending(true);
    try {
      const res = await callArena('verify', { header, payload, signature });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '验证请求失败'));
    } finally {
      setPending(false);
    }
  };

  const makeRoleAdmin = () => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(payload);
    } catch {
      toast.error('payload 不是合法 JSON');
      return;
    }
    if (!isPlainRecord(parsed)) {
      toast.error('payload 不是合法 JSON');
      return;
    }
    const next: Record<string, unknown> = { ...parsed, role: 'admin' };
    setPayload(JSON.stringify(next));
  };

  const switchToNone = () => {
    setHeader('{"alg":"none","typ":"JWT"}');
    setSignature('');
  };

  const restoreToken = async () => {
    setPending(true);
    try {
      const res = await callArena('init', {});
      const body = res.body as JwtInitBody | undefined;
      if (body?.header) setHeader(body.header);
      if (body?.payload) setPayload(body.payload);
      setSignature(body?.signature ?? '');
      setToken(body?.token ?? '');
      toast.success('已恢复初始令牌');
    } catch (error) {
      toast.error(getApiErrorMessage(error, '令牌恢复失败'));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">JWT 调试台</h3>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={makeRoleAdmin}>
            把角色改成 admin
          </Button>
          <Button variant="outline" size="sm" onClick={switchToNone}>
            alg 改成 none 并清空签名
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void restoreToken()}
            disabled={pending}
          >
            恢复初始令牌
          </Button>
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-jwt-header">Header</Label>
          <Textarea
            id="arena-jwt-header"
            value={header}
            onChange={(event) => setHeader(event.target.value)}
            rows={2}
            className="font-mono text-xs"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-jwt-payload">Payload</Label>
          <Textarea
            id="arena-jwt-payload"
            value={payload}
            onChange={(event) => setPayload(event.target.value)}
            rows={3}
            className="font-mono text-xs"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-jwt-signature">Signature</Label>
          <Input
            id="arena-jwt-signature"
            value={signature}
            onChange={(event) => setSignature(event.target.value)}
            className="font-mono text-xs"
            placeholder="留空可尝试 alg: none"
          />
        </div>
        <div className="rounded-md bg-muted p-3 space-y-2">
          <Label htmlFor="arena-jwt-key" className="text-xs">
            用密钥签名（模拟攻击者本地计算）
          </Label>
          <div className="flex gap-2">
            <Input
              id="arena-jwt-key"
              value={key}
              onChange={(event) => setKey(event.target.value)}
              placeholder="猜测的 HS256 密钥"
              className="font-mono"
            />
            <Button variant="outline" onClick={() => void sign()} disabled={pending}>
              <KeyRound className="size-4" />
              签名
            </Button>
          </div>
          <PayloadBlocks title="试试这些密钥" blocks={JWT_KEY_BLOCKS} onPick={setKey} />
        </div>
        {token && (
          <div className="rounded-md border border-border p-3">
            <div className="text-xs text-muted-foreground mb-1">当前令牌</div>
            <code className="font-mono text-[11px] break-all">{token}</code>
          </div>
        )}
        <Button onClick={() => void verify()} disabled={pending} className="w-full">
          提交给服务器验证
        </Button>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="修改令牌后点击验证，这里会显示服务端响应。" />
    </div>
  );
};

export const SessionArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [cookie, setCookie] = useState(() => window.btoa('uid=1024&role=user'));
  const [plain, setPlain] = useState('uid=1024&role=user');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const encode = () => {
    try {
      setCookie(window.btoa(plain));
      toast.success('已编码并写入 session Cookie');
    } catch {
      toast.error('编码失败：明文只能包含 ASCII 字符');
    }
  };

  const decode = () => {
    try {
      setPlain(window.atob(cookie));
      toast.success('已解码到明文编辑框');
    } catch {
      toast.error('解码失败：不是合法的 base64');
    }
  };

  const makeRoleAdmin = () => {
    setPlain((prev) =>
      prev.includes('role=user') ? prev.replace('role=user', 'role=admin') : `${prev}&role=admin`,
    );
  };

  const restoreIdentity = () => {
    setPlain('uid=1024&role=user');
  };

  const send = async () => {
    setPending(true);
    try {
      const res = await callArena('whoami', { cookie });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '请求失败'));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">会员中心 · Cookie 调试台</h3>
        <div className="space-y-2">
          <Label htmlFor="arena-session-cookie">Cookie: session</Label>
          <Input
            id="arena-session-cookie"
            value={cookie}
            onChange={(event) => setCookie(event.target.value)}
            className="font-mono text-xs"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-session-plain">明文（Base64 解码后）</Label>
          <Input
            id="arena-session-plain"
            value={plain}
            onChange={(event) => setPlain(event.target.value)}
            className="font-mono text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={makeRoleAdmin}>
            把角色改成 admin
          </Button>
          <Button variant="outline" size="sm" onClick={restoreIdentity}>
            恢复初始身份
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={decode}>
            解码 Cookie → 明文
          </Button>
          <Button variant="outline" size="sm" onClick={encode}>
            明文 → 编码写入 Cookie
          </Button>
        </div>
        <Button onClick={() => void send()} disabled={pending} className="w-full">
          发送请求 GET /api/me
        </Button>
        <p className="text-xs text-muted-foreground">
          服务端直接信任 Cookie 中的身份字段。Base64 只是写法转换，不是加密。你可以解码、修改后再编码提交。
        </p>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="发送请求后，这里会显示服务端认定的身份。" />
    </div>
  );
};

interface PriceBody {
  ok?: boolean;
  orderId?: string;
  item?: string;
  quantity?: number;
  price?: number;
  total?: number;
  message?: string;
}

const PriceGame: React.FC<ArenaProps> = ({ callArena }) => {
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState('9999');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const order = async () => {
    setPending(true);
    try {
      const res = await callArena('order', { price, quantity });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '下单失败'));
    } finally {
      setPending(false);
    }
  };

  const body =
    response && response.body && typeof response.body === 'object'
      ? (response.body as PriceBody)
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="rounded-md border border-border p-3 flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-md bg-primary/15 text-primary">
            <ShoppingCart className="size-5" />
          </span>
          <div>
            <div className="font-medium text-sm">退役机架服务器</div>
            <div className="text-xs text-muted-foreground">原价 ¥9999.00 · 清仓处理</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="arena-price-qty">数量</Label>
            <Input
              id="arena-price-qty"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="font-mono"
            />
            <Slider
              min={1}
              max={5}
              step={1}
              value={[Math.min(5, Math.max(1, Number(quantity) || 1))]}
              onValueChange={(values: number[]) => setQuantity(String(values[0] ?? 1))}
              aria-label="拖动选择数量"
              className="[&_[data-slot=slider-track]]:bg-border"
            />
            <p className="text-[11px] text-muted-foreground">也可以拖上面的滑块选数量（1-5）</p>
            <PayloadBlocks title="数量积木" blocks={PRICE_QTY_BLOCKS} onPick={setQuantity} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="arena-price-price">单价（元）</Label>
            <Input
              id="arena-price-price"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="font-mono"
            />
            <PayloadBlocks title="单价积木" blocks={PRICE_VALUE_BLOCKS} onPick={setPrice} />
          </div>
        </div>
        <Button onClick={() => void order()} disabled={pending} className="w-full">
          提交订单
        </Button>
        <p className="text-xs text-muted-foreground">
          下单接口：POST /api/order，表单里的单价会随请求一起提交给服务端。
        </p>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="提交订单后，这里会显示订单结果。">
        {body?.orderId && (
          <div className="rounded-md border border-border p-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">订单号</span>
              <span className="font-mono text-xs">{body.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">商品</span>
              <span>{body.item}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">数量</span>
              <span className="tnum">{body.quantity}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">单价</span>
              <span className="tnum">¥{body.price}</span>
            </div>
            <div className="flex justify-between font-bold">
              <span>实付</span>
              <span className="tnum text-warning">¥{Number(body.total ?? 0).toFixed(2)}</span>
            </div>
          </div>
        )}
      </ResponsePanel>
    </div>
  );
};

interface CouponBody {
  ok?: boolean;
  count?: number;
  total?: number;
  message?: string;
}

const CouponGame: React.FC<ArenaProps> = ({ callArena }) => {
  const [count, setCount] = useState(0);
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const claim = async () => {
    setPending(true);
    try {
      const res = await callArena('claim', {});
      const body = res.body as CouponBody | undefined;
      if (typeof body?.count === 'number') setCount(body.count);
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '领取失败'));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="rounded-md border border-primary/40 bg-primary/5 p-4 flex items-center gap-3">
          <Ticket className="size-8 text-primary" />
          <div className="flex-1">
            <div className="font-display text-lg">¥100 无门槛券</div>
            <div className="text-xs text-muted-foreground">活动规则：每人限领 1 张</div>
          </div>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">已领取</span>
          <span className="tnum font-bold text-warning">
            {count} 张 · 累计 ¥{count * 100}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className={`h-2 rounded-full ${index < count ? 'bg-warning' : 'bg-muted'}`}
            />
          ))}
        </div>
        <Button onClick={() => void claim()} disabled={pending} className="w-full">
          {pending ? '领取中…' : '立即领取'}
        </Button>
        <p className="text-xs text-muted-foreground">
          每点一次，服务器就当你又领了一张。
        </p>
        <p className="text-xs text-muted-foreground">
          领券接口：POST /api/coupon/claim · 目标是领满 5 张（累计 ¥500）。
        </p>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="点击领取后，这里会显示领券结果。" />
    </div>
  );
};

export const LogicArena: React.FC<ArenaProps> = (props) => {
  if (props.level.id === 'boss-03-price') return <PriceGame {...props} />;
  return <CouponGame {...props} />;
};

interface HeaderCheck {
  name: string;
  pass: boolean;
  advice: string;
}

interface HeadersBody {
  ok?: boolean;
  score?: number;
  passed?: number;
  total?: number;
  checks?: HeaderCheck[];
  message?: string;
}

export const HeadersArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [cspKey, setCspKey] = useState('none');
  const [xfo, setXfo] = useState('none');
  const [xcto, setXcto] = useState('none');
  const [referrer, setReferrer] = useState('none');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const selectedCsp: CspChoice =
    CSP_CHOICES.find((choice) => choice.key === cspKey) ?? CSP_CHOICES[0];

  const evaluate = async () => {
    setPending(true);
    try {
      const res = await callArena('evaluate', {
        csp: selectedCsp.csp,
        xfo: xfo === 'none' ? '' : xfo,
        xcto: xcto === 'none' ? '' : xcto,
        referrer: referrer === 'none' ? '' : referrer,
      });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '评估失败'));
    } finally {
      setPending(false);
    }
  };

  const body =
    response && response.body && typeof response.body === 'object'
      ? (response.body as HeadersBody)
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">安全响应头加固配置</h3>
        <div className="rounded-md bg-muted p-3 text-xs text-muted-foreground">
          扫描报告：门户页面存在一个内联脚本输出点，且缺少安全响应头（0 分）。
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-headers-csp">Content-Security-Policy</Label>
          <Select value={cspKey} onValueChange={setCspKey}>
            <SelectTrigger id="arena-headers-csp">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CSP_CHOICES.map((choice) => (
                <SelectItem key={choice.key} value={choice.key}>
                  {choice.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            {selectedCsp.explain}
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-headers-xfo">X-Frame-Options</Label>
          <Select value={xfo} onValueChange={setXfo}>
            <SelectTrigger id="arena-headers-xfo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">未设置</SelectItem>
              <SelectItem value="DENY">DENY</SelectItem>
              <SelectItem value="SAMEORIGIN">SAMEORIGIN</SelectItem>
              <SelectItem value="ALLOWALL">ALLOWALL</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-headers-xcto">X-Content-Type-Options</Label>
          <Select value={xcto} onValueChange={setXcto}>
            <SelectTrigger id="arena-headers-xcto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">未设置</SelectItem>
              <SelectItem value="nosniff">nosniff</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-headers-referrer">Referrer-Policy</Label>
          <Select value={referrer} onValueChange={setReferrer}>
            <SelectTrigger id="arena-headers-referrer">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">未设置</SelectItem>
              <SelectItem value="no-referrer">no-referrer</SelectItem>
              <SelectItem value="strict-origin">strict-origin</SelectItem>
              <SelectItem value="strict-origin-when-cross-origin">strict-origin-when-cross-origin</SelectItem>
              <SelectItem value="unsafe-url">unsafe-url</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => void evaluate()} disabled={pending} className="w-full">
          提交评估
        </Button>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="提交评估后，这里会显示逐项诊断结果。">
        {body?.checks && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">加固得分</span>
              <span className="tnum font-bold text-warning">{body.score ?? 0} / 100</span>
            </div>
            {body.checks.map((check) => (
              <div
                key={check.name}
                className={`rounded-md border p-3 ${
                  check.pass ? 'border-success/50 bg-success/10' : 'border-warning/50 bg-warning/10'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  {check.pass ? (
                    <CheckCircle2 className="size-4 text-success" />
                  ) : (
                    <XCircle className="size-4 text-warning" />
                  )}
                  <span className="font-mono text-xs">{check.name}</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{check.advice}</p>
              </div>
            ))}
          </div>
        )}
      </ResponsePanel>
    </div>
  );
};

interface FixQuestion {
  id: string;
  title: string;
  options: { key: string; text: string }[];
}

const FIX_QUESTIONS: FixQuestion[] = [
  {
    id: 'q1',
    title: '1. 修复 SQL 注入最根本的做法是？',
    options: [
      { key: 'A', text: '过滤 select、union 等关键字黑名单' },
      { key: 'B', text: '使用参数化查询 / 预编译语句，把 SQL 结构与数据分离' },
      { key: 'C', text: '隐藏数据库报错信息' },
      { key: 'D', text: '限制接口请求频率' },
    ],
  },
  {
    id: 'q2',
    title: '2. 防止存储型 XSS 的正确做法是？',
    options: [
      { key: 'A', text: '只在输入时删除 <script> 标签' },
      { key: 'B', text: '输出到 HTML 时按上下文做编码，并配合 CSP 纵深防御' },
      { key: 'C', text: '禁止用户提交任何 HTML' },
      { key: 'D', text: '把留言存进数据库就安全了' },
    ],
  },
  {
    id: 'q3',
    title: '3. 命令注入的修复思路是？',
    options: [
      { key: 'A', text: '过滤分号即可' },
      { key: 'B', text: '把用户输入里的反斜杠转义掉' },
      { key: 'C', text: '避免把输入拼进系统命令行，改用带参数列表的安全调用方式（如 execFile）并做白名单校验' },
      { key: 'D', text: '只在生产环境关闭该功能' },
    ],
  },
  {
    id: 'q4',
    title: '4. 文件上传功能的安全加固方案是？',
    options: [
      { key: 'A', text: '只检查 Content-Type' },
      { key: 'B', text: '在前端限制扩展名' },
      { key: 'C', text: '服务端白名单校验扩展名与内容、随机重命名、存储到不可执行目录' },
      { key: 'D', text: '限制文件大小' },
    ],
  },
  {
    id: 'q5',
    title: '5. 修复 IDOR 越权最关键的改动是？',
    options: [
      { key: 'A', text: '把订单号改成 UUID' },
      { key: 'B', text: '在前端隐藏别人的订单号' },
      { key: 'C', text: '服务端每次查询都校验资源归属当前登录用户' },
      { key: 'D', text: '加验证码' },
    ],
  },
];

interface FixDetail {
  question: string;
  yourAnswer: string;
  correct: boolean;
}

interface FixBody {
  ok?: boolean;
  score?: number;
  total?: number;
  details?: FixDetail[];
  message?: string;
}

export const FixArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const grade = async () => {
    const missing = FIX_QUESTIONS.filter((question) => !answers[question.id]);
    if (missing.length > 0) {
      toast.error('还有题目没有作答');
      return;
    }
    setPending(true);
    try {
      const res = await callArena('grade', answers);
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '提交失败'));
    } finally {
      setPending(false);
    }
  };

  const body =
    response && response.body && typeof response.body === 'object'
      ? (response.body as FixBody)
      : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-4">
        <h3 className="text-sm font-medium">白帽结业测试 · 5 道单选</h3>
        {FIX_QUESTIONS.map((question) => (
          <fieldset key={question.id} className="space-y-2">
            <legend className="text-sm font-medium">{question.title}</legend>
            <RadioGroup
              value={answers[question.id] ?? ''}
              onValueChange={(value) =>
                setAnswers((prev) => ({ ...prev, [question.id]: value }))
              }
            >
              {question.options.map((option) => (
                <div key={option.key} className="flex items-center gap-2">
                  <RadioGroupItem value={option.key} id={`${question.id}-${option.key}`} />
                  <Label htmlFor={`${question.id}-${option.key}`} className="cursor-pointer text-sm font-normal">
                    {option.key}. {option.text}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </fieldset>
        ))}
        <Button onClick={() => void grade()} disabled={pending} className="w-full">
          提交答卷
        </Button>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="提交答卷后，这里会显示每题判分。">
        {body?.details && (
          <div className="space-y-2">
            <div className="text-sm">
              得分：<span className="tnum font-bold text-warning">{body.score ?? 0}</span> / {body.total ?? 5}
            </div>
            {body.details.map((detail, index) => (
              <div
                key={detail.question}
                className={`flex items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                  detail.correct ? 'border-success/50 bg-success/10' : 'border-destructive/50 bg-destructive/10'
                }`}
              >
                {detail.correct ? (
                  <CheckCircle2 className="size-4 text-success" />
                ) : (
                  <XCircle className="size-4 text-destructive" />
                )}
                <span>第 {index + 1} 题</span>
                <span className="ml-auto font-mono text-xs">你的答案：{detail.yourAnswer || '-'}</span>
              </div>
            ))}
          </div>
        )}
      </ResponsePanel>
    </div>
  );
};
