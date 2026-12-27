import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CalendarCheck,
  ChevronRight,
  Crosshair,
  Flame,
  GraduationCap,
  Map as MapIcon,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@client/src/components/ui/button';
import { Badge } from '@client/src/components/ui/badge';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import LevelCard from '@client/src/components/arena/LevelCard';
import { Term } from '@client/src/components/glossary/GlossaryDrawer';
import { useAuthState } from '@client/src/contexts/AuthContext';
import { GLOSSARY_TERMS } from '@shared/glossary';
import { useLevels, useUpdateMode } from '@client/src/hooks/useArena';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { cn } from '@client/src/lib/utils';
import {
  LEVEL_FILTERS,
  LEVEL_FILTER_LABELS,
  LEVEL_TIER_LABELS,
  LEVEL_TIER_TAGLINES,
  LEVEL_TIERS,
  type LevelFilter,
  type LevelListItem,
  type LevelTier,
} from '@shared/api.interface';

const TIER_INDEX: Record<LevelTier, string> = { novice: '01', advanced: '02', boss: '03' };

const matchesFilter = (level: LevelListItem, filter: LevelFilter): boolean => {
  const { progress } = level;
  if (filter === 'all') return true;
  if (filter === 'unsolved') return !progress.solved;
  if (filter === 'solved') return progress.solved;
  if (filter === 'wrong') return progress.wrongCount > 0;
  if (filter === 'mastered') return progress.mastered;
  return true;
};

const HomeSkeleton: React.FC = () => (
  <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6">
    <Skeleton className="h-44 w-full" />
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-32" />
        ))}
      </div>
      <div className="space-y-4">
        <Skeleton className="h-48" />
        <Skeleton className="h-36" />
      </div>
    </div>
  </div>
);

const HomePage: React.FC = () => {
  const { data, isLoading, isError, error, refetch } = useLevels();
  const { refresh } = useAuthState();
  const updateMode = useUpdateMode();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [filter, setFilter] = useState<LevelFilter>('all');

  const levels = data?.levels ?? [];
  const profile = data?.profile;
  const daily = data?.daily;

  const filteredLevels = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return levels.filter((level) => {
      if (!matchesFilter(level, filter)) return false;
      if (!kw) return true;
      return (
        level.title.toLowerCase().includes(kw) ||
        level.subtitle.toLowerCase().includes(kw) ||
        level.knowledgePoints.some((point) => point.toLowerCase().includes(kw)) ||
        String(level.order) === kw ||
        String(level.order).padStart(2, '0') === kw
      );
    });
  }, [levels, filter, keyword]);

  const tierStats = useMemo(() => {
    const stats: Record<LevelTier, { done: number; total: number }> = {
      novice: { done: 0, total: 0 },
      advanced: { done: 0, total: 0 },
      boss: { done: 0, total: 0 },
    };
    for (const level of levels) {
      stats[level.tier].total += 1;
      if (level.progress.solved) stats[level.tier].done += 1;
    }
    return stats;
  }, [levels]);

  const dailyLevel = useMemo(
    () => levels.find((level) => level.id === daily?.levelId) ?? null,
    [levels, daily],
  );

  const firstUnsolvedId = useMemo(() => {
    const next = levels.find((level) => !level.progress.solved);
    return next?.id ?? levels[levels.length - 1]?.id ?? 'novice-01-http';
  }, [levels]);

  if (isLoading) return <HomeSkeleton />;

  if (isError || !data || !profile) {
    return (
      <div className="mx-auto max-w-7xl px-4 md:px-6 py-16 text-center space-y-4">
        <AlertTriangle className="size-10 text-warning mx-auto" />
        <h1 className="font-display text-xl">靶道加载失败</h1>
        <p className="text-sm text-muted-foreground">{getApiErrorMessage(error, '请稍后重试')}</p>
        <Button onClick={() => void refetch()}>重新加载</Button>
      </div>
    );
  }

  const solvedCount = profile.solvedCount;
  const totalCount = profile.totalLevels;

  const handleBeginnerStart = () => {
    if (!profile.warmupDone) {
      navigate('/warmup');
      return;
    }
    navigate(`/level/${firstUnsolvedId}`);
  };

  const handleDirectMap = async () => {
    if (profile.beginnerMode) {
      try {
        await updateMode.mutateAsync(false);
        await refresh();
        toast.success('已切换到常规模式，直接看地图');
      } catch (err) {
        toast.error(getApiErrorMessage(err, '切换模式失败，已为你切到地图'));
      }
    }
    document.getElementById('map')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8">
      <section className="relative overflow-hidden rounded-lg border border-primary/40 bg-card p-5 md:p-6">
        <div className="absolute inset-0 arena-grid opacity-25 pointer-events-none" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center">
          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-primary">
              <Crosshair className="size-5" />
              <span className="text-sm font-medium">学习地图</span>
              <Badge
                variant="outline"
                className={cn(
                  'text-[10px]',
                  profile.beginnerMode
                    ? 'border-primary/60 text-primary'
                    : 'border-border text-muted-foreground',
                )}
              >
                {profile.beginnerMode ? '纯小白模式已开启' : '常规模式'}
              </Badge>
            </div>
            <h1 className="font-display text-2xl md:text-3xl leading-tight">
              完全不懂编程？跟着点鼠标也能闯关
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
              不用写代码、不用记命令。每一关都告诉你「这一关学什么、目标是什么」，再给一份一步一步的任务清单和可以点的积木。
              第一次来，先花 5 分钟走一遍零基础热身营（Windows 电脑上点鼠标就行）。
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button size="lg" onClick={handleBeginnerStart}>
                <GraduationCap className="size-4" />
                我是纯小白，从头开始
              </Button>
              <Button size="lg" variant="outline" onClick={() => void handleDirectMap()}>
                <MapIcon className="size-4" />
                我有一点点基础，直接看地图
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {profile.warmupDone
                ? `热身营已完成，点「我是纯小白，从头开始」会直接带你去下一关（第 ${levels.find((level) => level.id === firstUnsolvedId)?.order ?? 1} 关）。`
                : '热身营没完成也可以先看地图；不懂的词随时点右上角「人话翻译」。'}
            </p>
          </div>

          <div className="shrink-0 w-full lg:w-72 rounded-lg border border-border bg-background/80 p-4 space-y-2.5">
            <div className="flex items-center gap-2">
              <GraduationCap className="size-4 text-primary" />
              <span className="text-sm font-medium">零基础热身营</span>
              <Badge
                variant="outline"
                className={cn(
                  'ml-auto text-[10px]',
                  profile.warmupDone ? 'border-success text-success' : 'border-warning text-warning',
                )}
              >
                {profile.warmupDone ? '已完成' : '未完成'}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              5 分钟、8 个小步骤：Windows 文件路径与扩展名、打开 PowerShell 与常用命令、上网发生了什么、网址、请求和响应、网页源码、Cookie，全程点击式。
            </p>
            <Button asChild variant={profile.warmupDone ? 'outline' : 'default'} className="w-full">
              <Link to="/warmup">
                {profile.warmupDone ? '复习一遍热身营' : '去热身营（5 分钟）'}
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div id="map" className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start scroll-mt-20">
        <div className="space-y-6 min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl md:text-2xl">三条靶道，20 个关卡</h2>
              <p className="text-xs text-muted-foreground mt-1">
                按编号 01 → 20 依次推进；每关都有独立目标界面和专属 <span className="text-warning">flag</span>。已有{' '}
                <span className="tnum text-foreground font-bold">{solvedCount}</span>/{totalCount} 关通关。
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 text-warning" />
              术语不懂？点蓝色虚线词或右上角「人话翻译」
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
            <div className="relative flex-1">
              <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="搜索关卡标题、知识点或编号，例如：SQL、XSS、07"
                className="pl-9"
                aria-label="搜索关卡"
              />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="按状态筛选关卡">
              {LEVEL_FILTERS.map((item) => (
                <Button
                  key={item}
                  type="button"
                  size="sm"
                  variant={filter === item ? 'default' : 'outline'}
                  onClick={() => setFilter(item)}
                  aria-pressed={filter === item}
                >
                  {LEVEL_FILTER_LABELS[item]}
                </Button>
              ))}
            </div>
          </div>

          {filteredLevels.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-12 text-center space-y-3">
              <Target className="size-8 text-muted-foreground mx-auto" />
              <p className="text-sm text-muted-foreground">
                {keyword.trim()
                  ? `没有找到与「${keyword.trim()}」相关的关卡`
                  : '当前筛选条件下没有关卡'}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setKeyword('');
                  setFilter('all');
                }}
              >
                <RotateCcw className="size-3.5" />
                清空筛选
              </Button>
            </div>
          ) : (
            LEVEL_TIERS.map((tier) => {
              const tierLevels = filteredLevels.filter((level) => level.tier === tier);
              if (tierLevels.length === 0) return null;
              const stat = tierStats[tier];
              const percent = stat.total > 0 ? Math.round((stat.done / stat.total) * 100) : 0;
              return (
                <section key={tier} className="space-y-3" aria-label={LEVEL_TIER_LABELS[tier]}>
                  <div className="flex flex-wrap items-center gap-3 border-l-2 border-primary pl-3">
                    <span className="tnum text-xs font-bold text-primary">{TIER_INDEX[tier]}</span>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-display text-lg leading-tight">{LEVEL_TIER_LABELS[tier]}</h2>
                      <p className="text-xs text-muted-foreground">{LEVEL_TIER_TAGLINES[tier]}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="h-1.5 w-20 rounded-full bg-muted overflow-hidden" aria-hidden="true">
                        <div className="h-full bg-primary transition-all" style={{ width: `${percent}%` }} />
                      </div>
                      <span className="tnum text-xs text-muted-foreground">
                        {stat.done}/{stat.total}
                      </span>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {tierLevels.map((level) => (
                      <LevelCard key={level.id} level={level} />
                    ))}
                  </div>
                </section>
              );
            })
          )}

          <section className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Sparkles className="size-4 text-primary" />
              常见小白词汇，点一下就能看解释
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
              {GLOSSARY_TERMS.slice(0, 18).map((term) => (
                <Term key={term.id} id={term.id} className="text-xs" />
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">在任意页面点右上角「人话翻译」可以查看全部 {GLOSSARY_TERMS.length} 个术语。</p>
          </section>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20">
          <section className="rounded-lg border border-border bg-card p-4 space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-primary/20 text-primary font-display text-lg">
                {profile.nickname.slice(0, 1)}
              </span>
              <div className="min-w-0">
                <div className="font-medium truncate">{profile.nickname}</div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="text-warning">{profile.levelTitle}</span>
                  <span className="tnum">Lv.{profile.levelIndex}</span>
                </div>
              </div>
              <Link
                to="/profile"
                className="ml-auto text-muted-foreground hover:text-primary transition-colors"
                aria-label="查看个人主页"
              >
                <ChevronRight className="size-4" />
              </Link>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  总经验 <span className="tnum text-warning font-bold">{profile.xp} XP</span>
                </span>
                <span className="text-muted-foreground">
                  {profile.nextLevelTitle ? `距 ${profile.nextLevelTitle} 还差 ${(profile.nextLevelXp ?? 0) - profile.xp} XP` : '已达最高称号'}
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-muted overflow-hidden" aria-hidden="true">
                <div
                  className="h-full bg-warning transition-all"
                  style={{ width: `${profile.levelProgressPercent}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-md bg-muted py-2">
                <div className="tnum text-base font-bold">{profile.solvedCount}</div>
                <div className="text-[11px] text-muted-foreground">通关</div>
              </div>
              <div className="rounded-md bg-muted py-2">
                <div className="tnum text-base font-bold flex items-center justify-center gap-1">
                  <Flame className="size-3.5 text-primary" />
                  {profile.streakDays}
                </div>
                <div className="text-[11px] text-muted-foreground">连续天数</div>
              </div>
              <div className="rounded-md bg-muted py-2">
                <div className="tnum text-base font-bold">#{profile.rank ?? '-'}</div>
                <div className="text-[11px] text-muted-foreground">全站排名</div>
              </div>
            </div>
          </section>

          {daily && dailyLevel && (
            <section className="rounded-lg border border-primary/40 bg-card p-4 space-y-2.5">
              <div className="flex items-center gap-2">
                <CalendarCheck className="size-4 text-primary" />
                <h2 className="text-sm font-medium">每日挑战</h2>
                <span className="tnum ml-auto text-[11px] text-muted-foreground">{daily.date}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className={cn('target-ring !w-8 !h-8', dailyLevel.progress.solved && 'is-hit')} aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{dailyLevel.title}</div>
                  <div className="text-[11px] text-muted-foreground">
                    完成额外 +<span className="tnum">{daily.bonusXp}</span> XP
                  </div>
                </div>
                {daily.completed && (
                  <Badge variant="secondary" className="ml-auto text-[10px] shrink-0">
                    今日已完成
                  </Badge>
                )}
              </div>
              <Button asChild size="sm" className="w-full">
                <Link to={`/level/${daily.levelId}`}>
                  {daily.completed ? '再看一眼' : '去挑战今日关卡'}
                  <ChevronRight className="size-4" />
                </Link>
              </Button>
            </section>
          )}

          <Link
            to="/leaderboard"
            className="flex items-center gap-2 rounded-lg border border-border bg-card p-3 text-sm transition-colors hover:border-primary hover:bg-accent"
          >
            <Trophy className="size-4 text-warning" />
            <span>全站排行榜</span>
            <span className="ml-auto text-xs text-muted-foreground">和同学比一比</span>
            <ChevronRight className="size-4 text-muted-foreground" />
          </Link>
        </aside>
      </div>
    </div>
  );
};

export default HomePage;
