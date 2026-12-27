import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Flame,
  RotateCcw,
  Sparkles,
  Star,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { Term } from '@client/src/components/glossary/GlossaryDrawer';
import { useDaily, useLevels } from '@client/src/hooks/useArena';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { cn } from '@client/src/lib/utils';
import {
  ARENA_KIND_LABELS,
  LEVEL_TIER_LABELS,
  type LevelListItem,
} from '@shared/api.interface';

const DailyStat: React.FC<{
  icon: LucideIcon;
  label: string;
  value: string;
  suffix?: string;
  valueClassName?: string;
  mono?: boolean;
}> = ({ icon: Icon, label, value, suffix, valueClassName, mono = true }) => (
  <div className="rounded-lg border border-border bg-card p-4">
    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </div>
    <div className="mt-2 flex items-baseline gap-1">
      <span className={cn('text-2xl font-bold', mono && 'tnum', valueClassName)}>{value}</span>
      {suffix && <span className="text-xs text-muted-foreground">{suffix}</span>}
    </div>
  </div>
);

const DailySkeleton: React.FC = () => (
  <div
    className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6"
    aria-hidden="true"
  >
    <div className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-5 w-28" />
      <Skeleton className="h-4 w-80" />
    </div>
    <div className="space-y-4 md:space-y-6">
      <div className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-6 w-24" />
        </div>
        <div className="flex items-start gap-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-4 w-72" />
            <Skeleton className="h-4 w-48" />
          </div>
        </div>
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-10 w-44" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_: unknown, index: number) => (
          <Skeleton key={index} className="h-24" />
        ))}
      </div>
      <Skeleton className="h-40" />
    </div>
  </div>
);

const DailyPage: React.FC = () => {
  const dailyQuery = useDaily();
  const levelsQuery = useLevels();

  const daily = dailyQuery.data;
  const levels: LevelListItem[] = levelsQuery.data?.levels ?? [];
  const level: LevelListItem | undefined = daily
    ? levels.find((item: LevelListItem) => item.id === daily.levelId)
    : undefined;

  const isLoading: boolean = dailyQuery.isLoading || levelsQuery.isLoading;
  const isError: boolean = dailyQuery.isError || levelsQuery.isError;

  const refetchAll = (): void => {
    void dailyQuery.refetch();
    void levelsQuery.refetch();
  };

  if (isLoading) return <DailySkeleton />;

  if (isError || !daily || !level) {
    return (
      <div className="mx-auto max-w-7xl px-4 md:px-6 py-16 text-center space-y-4">
        <AlertTriangle className="size-10 text-warning mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl">今日挑战暂时没加载出来</h1>
        <p className="text-sm text-muted-foreground">
          {isError
            ? getApiErrorMessage(
                dailyQuery.error ?? levelsQuery.error,
                '可能是网络打了个盹，点下面的按钮再试一次。',
              )
            : '今天的题目还在路上，点下面的按钮再试一次。'}
        </p>
        <Button onClick={refetchAll}>
          <RotateCcw className="size-4" aria-hidden="true" />
          重新加载
        </Button>
      </div>
    );
  }

  const completed: boolean = daily.completed;
  const orderText: string = String(level.order).padStart(2, '0');

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6 md:space-y-8">
      <header>
        <div className="flex items-center gap-2 text-primary">
          <CalendarCheck className="size-5" aria-hidden="true" />
          <span className="text-sm font-medium">每日挑战</span>
        </div>
        <h1 className="font-display text-2xl md:text-3xl mt-1">今日一题</h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="tnum font-bold text-foreground">{daily.date}</span>
          <span>
            每天 0 点（北京时间）刷新一题，完成后额外 +
            <span className="tnum font-bold text-warning">{daily.bonusXp}</span> XP，还能累计连续学习天数。
          </span>
        </div>
      </header>

      <div className="space-y-4 md:space-y-6">
        <section
          aria-label="今日关卡"
          className={cn(
            'rounded-lg border bg-card p-4 md:p-5 space-y-4 transition-colors',
            completed ? 'border-success/50' : 'border-border',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Target className="size-4 text-primary" aria-hidden="true" />
              <h2 className="font-display text-lg">今日关卡</h2>
              <span className="tnum text-[11px] text-muted-foreground">NO.{orderText}</span>
            </div>
            {completed ? (
              <Badge
                variant="outline"
                className="border-success/50 bg-success/15 text-success"
              >
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                今日已完成
              </Badge>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                还没完成
              </Badge>
            )}
          </div>

          <div className="flex items-start gap-3">
            <span
              className={cn(
                'target-ring',
                level.progress.solved && 'is-hit',
                completed && 'bullseye-hit',
              )}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl leading-snug">
                <span className="tnum mr-1.5 text-primary">{orderText}</span>
                {level.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">{level.subtitle}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <Badge
                  variant="outline"
                  className="px-1.5 py-0 text-[10px] text-muted-foreground"
                >
                  {ARENA_KIND_LABELS[level.kind]}
                </Badge>
                <span className="text-[11px] text-muted-foreground">
                  {LEVEL_TIER_LABELS[level.tier]}
                </span>
                {level.knowledgePoints.map((point: string) => (
                  <span
                    key={point}
                    className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground"
                  >
                    #{point}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            <span
              className="flex items-center gap-0.5"
              aria-label={`难度 ${level.difficulty} / 5`}
            >
              {Array.from({ length: 5 }).map((_: unknown, index: number) => (
                <Star
                  key={index}
                  className={cn(
                    'size-3.5',
                    index < level.difficulty ? 'fill-primary text-primary' : 'text-border',
                  )}
                  aria-hidden="true"
                />
              ))}
            </span>
            <span>
              首通奖励 <span className="tnum font-bold text-warning">+{level.xp}</span> XP
            </span>
            <span>
              今日额外加成 <span className="tnum font-bold text-warning">+{daily.bonusXp}</span> XP
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link to={`/level/${daily.levelId}`}>
                {completed ? '再看一眼' : '去挑战今日关卡'}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
            {completed && (
              <span className="text-xs text-success">
                今天这道已经拿下，明天 0 点会换一道新题。
              </span>
            )}
          </div>
        </section>

        <section aria-label="每日挑战统计" className="grid gap-3 sm:grid-cols-3">
          <DailyStat
            icon={CheckCircle2}
            label="今日是否完成"
            value={completed ? '已完成' : '未完成'}
            mono={false}
            valueClassName={cn('text-xl', completed ? 'text-success' : 'text-warning')}
          />
          <DailyStat icon={Flame} label="连续学习" value={String(daily.streak)} suffix="天" />
          <DailyStat
            icon={Trophy}
            label="累计完成"
            value={String(daily.totalCompleted)}
            suffix="次"
          />
        </section>

        <section
          aria-label="每日挑战怎么玩"
          className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-warning" aria-hidden="true" />
            <h2 className="font-display text-lg">每日挑战怎么玩</h2>
          </div>
          <ol className="space-y-2 text-sm text-muted-foreground">
            <li className="flex gap-2">
              <span className="tnum shrink-0 font-bold text-primary">1.</span>
              <span>每天 0 点（北京时间）自动换一道新题，今天没做，明天就换成别的关卡了。</span>
            </li>
            <li className="flex gap-2">
              <span className="tnum shrink-0 font-bold text-primary">2.</span>
              <span>
                找到这一关的通关密码（也就是 <Term id="flag" />），提交正确就算完成。
              </span>
            </li>
            <li className="flex gap-2">
              <span className="tnum shrink-0 font-bold text-primary">3.</span>
              <span>
                完成除了关卡本身的 XP，还能额外拿到{' '}
                <span className="tnum font-bold text-warning">+{daily.bonusXp}</span> XP，并计入连续学习天数。
              </span>
            </li>
          </ol>
        </section>
      </div>
    </div>
  );
};

export default DailyPage;
