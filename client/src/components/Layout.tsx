import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarCheck,
  Flame,
  GraduationCap,
  LogIn,
  LogOut,
  Map as MapIcon,
  ShieldAlert,
  Target,
  Trophy,
  UserRound,
} from 'lucide-react';
import { Button } from '@client/src/components/ui/button';
import { Badge } from '@client/src/components/ui/badge';
import { cn } from '@client/src/lib/utils';
import { useAuthState } from '@client/src/contexts/AuthContext';
import { useGlossary } from '@client/src/components/glossary/GlossaryContext';

const NAV_ITEMS = [
  { to: '/', label: '学习地图', icon: MapIcon, end: true },
  { to: '/warmup', label: '热身营', icon: GraduationCap, end: false },
  { to: '/daily', label: '每日挑战', icon: CalendarCheck, end: false },
  { to: '/leaderboard', label: '排行榜', icon: Trophy, end: false },
  { to: '/profile', label: '个人主页', icon: UserRound, end: false },
];

const Layout: React.FC = () => {
  const { me, isGuest, logout } = useAuthState();
  const { open: openGlossary } = useGlossary();
  const navigate = useNavigate();
  const profile = me?.profile ?? null;

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 md:px-6">
          <div className="flex h-14 items-center gap-3 md:gap-6">
            <NavLink to="/" className="flex items-center gap-2 shrink-0" aria-label="小靶场 Pro Max 首页">
              <span className="target-ring is-hit !w-8 !h-8" aria-hidden="true" />
              <span className="font-display text-lg leading-none whitespace-nowrap">小靶场</span>
              <Badge
                variant="outline"
                className="border-warning/60 text-warning font-mono text-[10px] tracking-wider px-1.5 py-0"
              >
                PRO MAX
              </Badge>
            </NavLink>

            <nav className="hidden md:flex items-center gap-1" aria-label="主导航">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors',
                      isActive
                        ? 'bg-primary/15 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                    )
                  }
                >
                  <item.icon className="size-4" />
                  {item.label}
                </NavLink>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2 md:gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => openGlossary()}
                aria-label="打开人话翻译词典"
                className="gap-1.5 border-primary/50 text-primary hover:border-primary"
              >
                <BookOpen className="size-4" />
                <span className="hidden sm:inline">人话翻译</span>
              </Button>
              {profile ? (
                <>
                  <div className="hidden sm:flex items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5">
                    <span className="text-xs text-muted-foreground">{profile.levelTitle}</span>
                    <span className="tnum text-xs font-bold text-warning">{profile.xp} XP</span>
                    {profile.streakDays > 0 && (
                      <span className="flex items-center gap-0.5 text-xs text-primary">
                        <Flame className="size-3.5" />
                        <span className="tnum">{profile.streakDays}</span>
                      </span>
                    )}
                  </div>
                  <NavLink
                    to="/profile"
                    className="flex items-center gap-1.5 rounded-md px-2 py-1 hover:bg-accent transition-colors"
                    aria-label="进入个人主页"
                  >
                    <span className="flex size-7 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">
                      {profile.nickname.slice(0, 1)}
                    </span>
                    <span className="hidden lg:inline max-w-24 truncate text-sm">{profile.nickname}</span>
                  </NavLink>
                  {isGuest ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate('/login')}
                      aria-label="登录后可云端同步进度（可选）"
                      className="gap-1.5 border-primary/50 text-primary hover:border-primary"
                    >
                      <LogIn className="size-4" />
                      <span className="hidden md:inline">登录同步</span>
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="退出登录"
                      onClick={() => void handleLogout()}
                      className="size-8"
                    >
                      <LogOut className="size-4" />
                    </Button>
                  )}
                </>
              ) : null}
            </div>
          </div>

          <nav className="md:hidden flex items-center gap-1 overflow-x-auto pb-2" aria-label="移动端主导航">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs whitespace-nowrap transition-colors',
                    isActive
                      ? 'bg-primary/15 text-primary font-medium'
                      : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  )
                }
              >
                <item.icon className="size-3.5" />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-card/60">
        <div className="mx-auto max-w-7xl px-4 md:px-6 py-4 flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <ShieldAlert className="size-4 text-primary shrink-0 mt-0.5" />
            <span>
              本站为隔离靶场，所有漏洞环境均为应用内模拟，仅用于授权学习与练习，禁止用于任何未授权目标。
            </span>
          </div>
          <div className="sm:ml-auto flex items-center gap-1.5 shrink-0">
            <Target className="size-3.5" />
            <span>小靶场 Pro Max</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
