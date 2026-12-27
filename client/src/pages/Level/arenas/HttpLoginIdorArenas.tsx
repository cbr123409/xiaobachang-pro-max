import React, { useState } from 'react';
import { Minus, Plus, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { ResponsePanel } from '@client/src/components/arena/ResponsePanel';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import type { ArenaCallResponse } from '@shared/api.interface';
import type { ArenaProps } from './types';
import { PayloadBlocks, type PayloadBlock } from './PayloadBlocks';

const HTTP_PATH_BLOCKS: PayloadBlock[] = [
  { label: '/', value: '/', hint: '首页，先看看站点长什么样' },
  {
    label: '/robots.txt',
    value: '/robots.txt',
    hint: '爬虫协议文件：写着网站不想被搜索引擎看到的路径',
  },
  { label: '/static/app.js', value: '/static/app.js', hint: '网站的前端脚本，可能藏着线索' },
  { label: '/about', value: '/about', hint: '普通介绍页' },
  { label: '/favicon.ico', value: '/favicon.ico', hint: '网站小图标' },
];

export const HttpConsoleArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [path, setPath] = useState('/');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const send = async () => {
    setPending(true);
    try {
      const res = await callArena('request', { method: 'GET', path });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '请求发送失败'));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">请求构造器</h3>
        <div className="flex gap-2">
          <span className="flex h-9 items-center rounded-md border border-border bg-muted px-2.5 font-mono text-xs text-primary">
            GET
          </span>
          <Input
            value={path}
            onChange={(event) => setPath(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void send();
            }}
            placeholder="不用打字，点下面积木就行"
            className="font-mono"
            aria-label="请求路径"
          />
          <Button onClick={() => void send()} disabled={pending}>
            <Send className="size-4" />
            发送
          </Button>
        </div>
        <PayloadBlocks blocks={HTTP_PATH_BLOCKS} onPick={setPath} />
        <p className="text-xs text-muted-foreground">
          先直接点发送也能看响应，不用改任何东西。目标主机：
          <span className="font-mono">target.local</span> · 也可以点上面的积木换个路径。
        </p>
      </section>

      <ResponsePanel response={response} loading={pending} />
    </div>
  );
};

const LOGIN_USERNAME_BLOCKS: PayloadBlock[] = [
  { label: 'admin', value: 'admin', hint: '管理员最常用的名字' },
  { label: 'guest', value: 'guest', hint: '访客常用名' },
];

const LOGIN_PASSWORD_BLOCKS: PayloadBlock[] = [
  { label: 'admin123', value: 'admin123', hint: '管理员名字后面加 123' },
  { label: '123456', value: '123456', hint: '最常用的一串数字' },
  { label: 'admin888', value: 'admin888', hint: '管理员名字加吉利数字 888' },
  { label: 'password', value: 'password', hint: '直接把 password 当密码' },
];

const RATELIMIT_PASSWORD_BLOCKS: PayloadBlock[] = [
  { label: 'qwerty', value: 'qwerty', hint: '键盘第一排字母' },
  { label: 'spring2024', value: 'spring2024', hint: '季节加年份' },
];

const RATELIMIT_XFF_BLOCKS: PayloadBlock[] = [
  { label: '1.1.1.1', value: '1.1.1.1', hint: '换个门牌号，限速器就以为来了新客人' },
  { label: '2.2.2.2', value: '2.2.2.2', hint: '换个门牌号，限速器就以为来了新客人' },
  { label: '3.3.3.3', value: '3.3.3.3', hint: '换个门牌号，限速器就以为来了新客人' },
  { label: '8.8.8.8', value: '8.8.8.8', hint: '换个门牌号，限速器就以为来了新客人' },
];

export const LoginArena: React.FC<ArenaProps> = ({ level, callArena }) => {
  const isRateLimit = level.id === 'novice-05-ratelimit';
  const [username, setUsername] = useState(isRateLimit ? 'admin' : '');
  const [password, setPassword] = useState('');
  const [xff, setXff] = useState('');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);
  const passwordBlocks: PayloadBlock[] = isRateLimit
    ? [...LOGIN_PASSWORD_BLOCKS, ...RATELIMIT_PASSWORD_BLOCKS]
    : LOGIN_PASSWORD_BLOCKS;

  const submit = async () => {
    setPending(true);
    try {
      const input = isRateLimit ? { username, password, xff } : { username, password };
      const res = await callArena('login', input);
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '登录请求失败'));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">后台登录</h3>
        <div className="space-y-2">
          <Label htmlFor="arena-username">用户名</Label>
          <Input
            id="arena-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="请输入用户名，或点下面积木"
            autoComplete="off"
          />
          <PayloadBlocks title="常用用户名" blocks={LOGIN_USERNAME_BLOCKS} onPick={setUsername} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-password">密码</Label>
          <Input
            id="arena-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void submit();
            }}
            placeholder="请输入密码，或点下面积木"
            autoComplete="off"
          />
          <PayloadBlocks title="常用密码" blocks={passwordBlocks} onPick={setPassword} />
        </div>

        {isRateLimit && (
          <div className="space-y-2">
            <Label htmlFor="arena-xff">X-Forwarded-For（请求头，可选）</Label>
            <Input
              id="arena-xff"
              value={xff}
              onChange={(event) => setXff(event.target.value)}
              placeholder="留空则使用默认来源 IP"
              className="font-mono"
            />
            <PayloadBlocks title="换个来源 IP" blocks={RATELIMIT_XFF_BLOCKS} onPick={setXff} />
          </div>
        )}

        <Button onClick={() => void submit()} disabled={pending} className="w-full">
          {pending ? '正在登录…' : '登录'}
        </Button>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="提交登录后，这里会显示服务端的响应。" />
    </div>
  );
};

const IDOR_ORDER_BLOCKS: PayloadBlock[] = [
  { label: '1001', value: '1001', hint: '你自己的订单' },
  { label: '1002', value: '1002', hint: '试试下一个编号' },
  { label: '1003', value: '1003', hint: '再往后一个，看看是不是别人的' },
];

interface OrderBody {
  orderId?: number;
  owner?: string;
  item?: string;
  amount?: number;
  status?: string;
  note?: string;
  message?: string;
}

export const IdorArena: React.FC<ArenaProps> = ({ callArena }) => {
  const [orderId, setOrderId] = useState('1001');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const query = async (id: string) => {
    setPending(true);
    try {
      const res = await callArena('getOrder', { orderId: id });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '订单查询失败'));
    } finally {
      setPending(false);
    }
  };

  const step = (delta: number) => {
    const current = Number.parseInt(orderId, 10);
    const base = Number.isNaN(current) ? 1001 : current;
    const next = Math.min(9999, Math.max(1000, base + delta));
    const nextId = String(next);
    setOrderId(nextId);
    void query(nextId);
  };

  const orderBody =
    response && response.body && typeof response.body === 'object'
      ? (response.body as OrderBody)
      : null;
  const hasOrder = Boolean(orderBody?.orderId);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 className="text-sm font-medium">星尘商城 · 订单查询</h3>
        <div className="rounded-md border border-border bg-muted/50 p-3 text-sm">
          <div className="text-xs text-muted-foreground mb-1">我的订单</div>
          <div className="flex items-center justify-between gap-2">
            <span>
              #1001 · 机械键盘 · ¥299
            </span>
            <Button size="sm" variant="outline" onClick={() => { setOrderId('1001'); void query('1001'); }}>
              查看
            </Button>
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="arena-order-id">查询订单号</Label>
          <div className="flex gap-2">
            <Input
              id="arena-order-id"
              value={orderId}
              onChange={(event) => setOrderId(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') void query(orderId);
              }}
              className="font-mono"
            />
            <Button
              variant="outline"
              size="icon"
              aria-label="订单号减 1"
              onClick={() => step(-1)}
              disabled={pending}
            >
              <Minus className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="订单号加 1"
              onClick={() => step(1)}
              disabled={pending}
            >
              <Plus className="size-4" />
            </Button>
            <Button onClick={() => void query(orderId)} disabled={pending}>
              查询订单
            </Button>
          </div>
          <PayloadBlocks
            title="点个编号试试"
            blocks={IDOR_ORDER_BLOCKS}
            onPick={(value) => {
              setOrderId(value);
              void query(value);
            }}
          />
        </div>
        <p className="text-xs text-muted-foreground">接口：GET /api/order/&#123;orderId&#125;</p>
      </section>

      <ResponsePanel response={response} loading={pending} emptyHint="查询订单后，这里会显示订单详情。">
        {hasOrder && orderBody && (
          <div className="rounded-md border border-border p-3 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">订单号</span>
              <span className="tnum">#{orderBody.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">下单人</span>
              <span>{orderBody.owner}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">商品</span>
              <span>{orderBody.item}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">金额</span>
              <span className="tnum">¥{orderBody.amount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">状态</span>
              <span>{orderBody.status}</span>
            </div>
            <div className="rounded bg-muted px-2 py-1.5 text-xs break-all">
              <span className="text-muted-foreground">备注：</span>
              {orderBody.note}
            </div>
          </div>
        )}
      </ResponsePanel>
    </div>
  );
};

interface ProductRow {
  id: number;
  name: string;
  price: number;
}

const SQL_LOGIN_USERNAME_BLOCKS: PayloadBlock[] = [
  { label: 'admin', value: 'admin', hint: '已知的管理员用户名' },
  { label: "'", value: "'", hint: '一个单引号，提前结束用户名那一段' },
  {
    label: '-- ',
    value: '-- ',
    hint: '两条短横线加一个空格，把后面密码检查变成「备注」不再生效',
  },
  { label: "' OR '1'='1", value: "' OR '1'='1", hint: '另一种让条件永远成立的说法' },
];

const SQL_LOGIN_PASSWORD_BLOCKS: PayloadBlock[] = [
  { label: '123', value: '123', hint: '随便填的密码' },
];

const SQL_UNION_ID_BLOCKS: PayloadBlock[] = [
  { label: '-1', value: '-1', hint: '让前面查不到商品' },
  { label: 'UNION', value: 'UNION', hint: '把两条查询的结果拼在一起' },
  { label: 'SELECT', value: 'SELECT', hint: '开始写第二条查询' },
  { label: '1,flag,1', value: '1,flag,1', hint: '三列，第二列放 flag' },
  { label: 'FROM', value: 'FROM', hint: '指定要从哪张表拿数据' },
  { label: 'secrets', value: 'secrets', hint: '存着 flag 的抽屉名' },
];

export const SqlArena: React.FC<ArenaProps> = ({ level, callArena }) => {
  const isUnion = level.id === 'advanced-02-sqli-union';
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [productId, setProductId] = useState('1');
  const [response, setResponse] = useState<ArenaCallResponse | null>(null);
  const [pending, setPending] = useState(false);

  const send = async () => {
    setPending(true);
    try {
      const res = isUnion
        ? await callArena('search', { id: productId })
        : await callArena('login', { username, password });
      setResponse(res);
    } catch (error) {
      toast.error(getApiErrorMessage(error, '查询失败'));
    } finally {
      setPending(false);
    }
  };

  const appendToUsername = (value: string) => {
    setUsername((prev) => `${prev}${value}`);
  };

  const appendToProductId = (value: string) => {
    setProductId((prev) => (prev.trim().length === 0 ? value : `${prev} ${value}`));
  };

  const executedSql =
    response?.meta && typeof response.meta.sql === 'string' ? response.meta.sql : null;
  const rows =
    isUnion && response?.body && typeof response.body === 'object' && 'rows' in response.body
      ? ((response.body as { rows?: ProductRow[] }).rows ?? [])
      : [];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card p-4 space-y-3">
          {isUnion ? (
            <>
              <h3 className="text-sm font-medium">商品编号查询</h3>
              <div className="space-y-2">
                <Label htmlFor="arena-product-id">商品 id</Label>
                <div className="flex gap-2">
                  <Input
                    id="arena-product-id"
                    value={productId}
                    onChange={(event) => setProductId(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') void send();
                    }}
                    className="font-mono"
                  />
                  <Button onClick={() => void send()} disabled={pending}>
                    查询
                  </Button>
                  <Button variant="outline" onClick={() => setProductId('')}>
                    清空
                  </Button>
                </div>
                <PayloadBlocks
                  title="点一下积木，接在输入后面"
                  blocks={SQL_UNION_ID_BLOCKS}
                  onPick={appendToProductId}
                />
                <div className="rounded-md bg-muted px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground break-all">
                  SELECT id, name, price FROM products WHERE id = {productId}
                </div>
              </div>
              <div className="rounded-md bg-muted p-3 text-xs space-y-1 font-mono">
                <div className="text-muted-foreground">已知表结构</div>
                <div>products(id, name, price) — 3 列</div>
                <div>secrets(id, flag, note) — 同库</div>
              </div>
            </>
          ) : (
            <>
              <h3 className="text-sm font-medium">员工登录入口</h3>
              <div className="space-y-2">
                <Label htmlFor="arena-sql-username">用户名</Label>
                <Input
                  id="arena-sql-username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="off"
                />
                <PayloadBlocks
                  title="点一下，把积木拼在用户名后面"
                  blocks={SQL_LOGIN_USERNAME_BLOCKS}
                  onPick={appendToUsername}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setUsername("admin' -- ")}
                  >
                    {"一键拼好 admin' -- "}
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setUsername('')}>
                    清空用户名
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="arena-sql-password">密码</Label>
                <Input
                  id="arena-sql-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void send();
                  }}
                  autoComplete="off"
                />
                <PayloadBlocks
                  title="密码随便填一个就行"
                  blocks={SQL_LOGIN_PASSWORD_BLOCKS}
                  onPick={setPassword}
                />
              </div>
              <Button onClick={() => void send()} disabled={pending} className="w-full">
                登录
              </Button>
              <div className="rounded-md bg-muted p-3 text-xs space-y-1 font-mono">
                <div className="text-muted-foreground">已知表结构</div>
                <div>users(id, username, password, role)</div>
                <div>管理员用户名：admin</div>
              </div>
            </>
          )}
        </section>

        <ResponsePanel response={response} loading={pending} emptyHint="发送请求后，这里会显示响应。">
          {isUnion && rows.length > 0 && (
            <div className="rounded-md border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted text-xs text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 text-left">id</th>
                    <th className="px-3 py-2 text-left">name</th>
                    <th className="px-3 py-2 text-left">price</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr key={index} className="border-t border-border">
                      <td className="px-3 py-2 tnum">{row.id}</td>
                      <td className="px-3 py-2 break-all font-mono text-xs">{row.name}</td>
                      <td className="px-3 py-2 tnum">{row.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ResponsePanel>
      </div>

      {executedSql && (
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="text-xs text-muted-foreground mb-1">服务端实际执行的 SQL</div>
          <pre className="font-mono text-xs whitespace-pre-wrap break-words text-warning">
            {executedSql}
          </pre>
        </div>
      )}
    </div>
  );
};
