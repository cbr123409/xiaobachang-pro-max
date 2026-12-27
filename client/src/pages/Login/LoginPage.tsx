import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Crosshair, Flag, LogOut, ShieldAlert, Swords, Trophy } from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Badge } from '@client/src/components/ui/badge';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { useAuthState } from '@client/src/contexts/AuthContext';

const FEATURES = [
  { icon: Crosshair, title: '20 个可交互关卡', desc: '三条靶道从零基础到 Boss 挑战，每关都有真实可操作的目标界面。' },
  { icon: Flag, title: '服务端生成 Flag（通关小旗子）', desc: '每关 flag 由服务端按你的档案生成并校验，改参数、看响应、自己拿到答案。' },
  { icon: Trophy, title: '游客也能全通，登录只用于云同步', desc: '进度自动保存在当前浏览器；登录后可跨设备同步、上云端排行榜并领取结业证书。' },
];

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { status, me, isGuest, login, logout } = useAuthState();

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-md space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    );
  }

  const profile = me?.profile;
  const loggedIn = Boolean(profile && !isGuest);

  return (
    <div className="min-h-screen bg-background text-foreground relative overflow-hidden">
      <div className="absolute inset-0 arena-grid opacity-40 pointer-events-none" aria-hidden="true" />
      <div className="relative mx-auto max-w-5xl px-4 md:px-6 py-12 md:py-20">
        <div className="flex items-center gap-3">
          <span className="target-ring is-hit !w-12 !h-12" aria-hidden="true" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-3xl md:text-4xl leading-none">小靶场</h1>
              <Badge variant="outline" className="border-warning/60 text-warning font-mono text-xs tracking-wider">
                PRO MAX
              </Badge>
            </div>
            <p className="text-muted-foreground mt-1.5 text-sm md:text-base">
              联网闯关式 Web 安全练习平台 · 从零基础到初级白帽
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <div className="space-y-4">
            <p className="text-lg leading-relaxed">
              把安全知识变成手感：<span className="text-primary font-medium">发一个请求、改一个参数、看一次响应</span>，
              亲手把 flag（通关小旗子）打出来。二十关覆盖信息泄露、弱口令、SQL 注入、XSS、CSRF、SSRF、文件上传、路径穿越、命令注入、JWT、业务逻辑与修复加固——这些都是网站上常见的安全漏洞，每一关都会用大白话从头讲。
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              用 Windows 10/11 电脑的浏览器就能玩，不用安装任何软件，也不用先懂编程，更不用先注册账号。
            </p>
            <div className="space-y-3">
              {FEATURES.map((item) => (
                <div key={item.title} className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
                  <item.icon className="size-5 text-primary shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium text-sm">{item.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Swords className="size-5 text-primary" />
              <h2 className="font-display text-xl">{loggedIn ? '已登录云端账号' : '登录同步（可选）'}</h2>
            </div>
            {loggedIn && profile ? (
              <>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  当前已登录为 <span className="text-foreground font-medium">{profile.nickname}</span>
                  ，通关进度、XP、成就已保存在云端，换设备登录同一账号就能接着打。
                </p>
                <Button size="lg" className="w-full" onClick={() => navigate('/')}>
                  返回小靶场继续打靶
                </Button>
                <Button variant="outline" size="lg" className="w-full" onClick={() => void logout()}>
                  <LogOut className="size-4" />
                  退出登录，回到游客模式
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  不用登录也能直接打靶：游客身份可以完整打完热身营和全部 20 关，提示、flag 校验、XP、成就和进度会自动保存在当前浏览器里，刷新或重开浏览器都不会丢。
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  登录是可选项：登录后会把当前游客进度合并进账号，用于跨设备云端同步、进入云端排行榜和领取结业证书。
                </p>
                <Button size="lg" className="w-full" onClick={() => navigate('/')}>
                  <Crosshair className="size-4" />
                  直接以游客身份进入小靶场
                </Button>
                <Button variant="outline" size="lg" className="w-full" onClick={login}>
                  使用妙搭账号登录（可选）
                </Button>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  如果当前网络打不开飞书/豆包的登录页，直接返回小靶场继续用游客身份打靶就行，所有关卡都能正常完成。
                </p>
              </>
            )}
            <div className="flex items-start gap-2 rounded-md bg-muted p-3 text-xs text-muted-foreground leading-relaxed">
              <ShieldAlert className="size-4 text-primary shrink-0 mt-0.5" />
              <span>
                本站为隔离靶场，所有漏洞环境均为应用内模拟，不会执行真实 Windows 命令、读取本机文件或访问外网目标。仅限授权学习与练习，禁止用于任何未授权目标。
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
