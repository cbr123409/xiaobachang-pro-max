import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Flag,
  Lightbulb,
  ListChecks,
  Monitor,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Badge } from '@client/src/components/ui/badge';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { Markdown } from '@client/src/components/ui/markdown';
import AchievementBadge from '@client/src/components/arena/AchievementBadge';
import { Term } from '@client/src/components/glossary/GlossaryDrawer';
import { useAuthState } from '@client/src/contexts/AuthContext';
import { callArena as callArenaApi } from '@client/src/api/arena';
import { useLevelDetail, useRequestHint, useSetMastered, useSubmitFlag } from '@client/src/hooks/useArena';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { cn } from '@client/src/lib/utils';
import { getArenaComponent } from './arenas';
import type { CallArenaFn } from './arenas/types';
import {
  ARENA_KIND_LABELS,
  LEVEL_TIER_LABELS,
  type Achievement,
  type AchievementDef,
  type SubmitFlagResponse,
} from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

const InfoBlock: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="rounded-md border border-border bg-background p-3 space-y-1.5">
    <h3 className="text-xs font-medium text-primary">{title}</h3>
    <div className="text-sm leading-relaxed text-foreground">{children}</div>
  </div>
);

const LevelPage: React.FC = () => {
  const { levelId } = useParams<{ levelId: string }>();
  const detail = useLevelDetail(levelId);
  const queryClient = useQueryClient();
  const { refresh } = useAuthState();
  const hintMutation = useRequestHint(levelId ?? '');
  const submitMutation = useSubmitFlag(levelId ?? '');
  const masterMutation = useSetMastered(levelId ?? '');

  const [checkedSteps, setCheckedSteps] = useState<boolean[]>([]);
  const [flagInput, setFlagInput] = useState('');
  const [submitResult, setSubmitResult] = useState<SubmitFlagResponse | null>(null);
  const [flagError, setFlagError] = useState<string | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);
  const [justSolved, setJustSolved] = useState(false);

  useEffect(() => {
    setCheckedSteps([]);
    setFlagInput('');
    setSubmitResult(null);
    setFlagError(null);
    setHintError(null);
    setJustSolved(false);
  }, [levelId]);

  const level = detail.data?.level;
  const progress = detail.data?.progress;

  useEffect(() => {
    if (!level || !progress) return;
    setCheckedSteps((prev) => {
      if (prev.length === level.beginner.steps.length) return prev;
      return new Array(level.beginner.steps.length).fill(false);
    });
  }, [level, progress]);

  const callArena = useCallback<CallArenaFn>(
    async (action, input) => {
      if (!levelId) throw new Error('缺少关卡 ID');
      const res = await callArenaApi(levelId, { action, input });
      if (res.success) {
        setCheckedSteps((prev) => prev.map(() => true));
        void queryClient.invalidateQueries({ queryKey: ['arena', 'level', levelId] });
      }
      return res;
    },
    [levelId, queryClient],
  );

  const steps = level?.beginner.steps ?? [];
  const currentStepIndex = useMemo(() => {
    if (steps.length === 0) return -1;
    if (checkedSteps.length !== steps.length) return 0;
    return checkedSteps.findIndex((checked) => !checked);
  }, [steps.length, checkedSteps]);

  if (detail.isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-5">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (detail.isError || !level || !progress) {
    const detailStatus: number | undefined = (
      detail.error as { response?: { status?: number } } | null
    )?.response?.status;
    const isNotFound: boolean = detailStatus === 404;
    return (
      <div className="mx-auto max-w-7xl px-4 md:px-6 py-16 text-center space-y-4">
        <AlertTriangle className="size-10 text-warning mx-auto" />
        <h1 className="font-display text-xl">
          {isNotFound ? '没有找到这一关' : '这一关暂时没加载出来'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {getApiErrorMessage(
            detail.error,
            isNotFound ? '关卡可能已经搬家了，回地图看看其他关卡吧。' : '网络不太稳定，点重新加载再试一次。',
          )}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {!isNotFound && (
            <Button onClick={() => void detail.refetch()}>
              <RotateCcw className="size-4" />
              重新加载
            </Button>
          )}
          <Button asChild variant={isNotFound ? 'default' : 'outline'}>
            <Link to="/">
              <ArrowLeft className="size-4" />
              返回学习地图
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const guide = level.beginner;
  const ArenaComponent = getArenaComponent(level.kind);
  const solved = progress.solved || Boolean(submitResult?.correct);
  const hintsUsed = progress.hintsUsed;
  const revealedHints = level.hints.slice(0, hintsUsed);
  const nextHint = level.hints[hintsUsed];
  const remainingPenalty = level.hints.slice(hintsUsed).reduce((sum, hint) => sum + hint.penalty, 0);

  const toggleStep = (index: number) => {
    setCheckedSteps((prev) => {
      const base = prev.length === steps.length ? [...prev] : new Array(steps.length).fill(false);
      base[index] = !base[index];
      return base;
    });
  };

  const handleHint = async () => {
    setHintError(null);
    try {
      const res = await hintMutation.mutateAsync();
      toast.success(`已拆出提示 ${res.hintIndex + 1}（本关少 ${res.penalty} 分）`);
    } catch (error) {
      setHintError(getApiErrorMessage(error, '提示解锁失败，请稍后再试'));
    }
  };

  const handleSubmit = async () => {
    const value = flagInput.trim();
    if (!value) {
      setFlagError('先把 flag 粘进来（flag{...} 一整串，不用自己写）。');
      return;
    }
    setFlagError(null);
    try {
      const res = await submitMutation.mutateAsync(value);
      setSubmitResult(res);
      if (res.correct) {
        setJustSolved(res.firstSolve);
        toast.success(res.firstSolve ? `命中靶心！+${res.scoreAwarded} XP` : '这关你已经通关过了');
        await refresh();
        void queryClient.invalidateQueries({ queryKey: ['arena'] });
      } else {
        setFlagError(res.message);
      }
    } catch (error) {
      setFlagError(getApiErrorMessage(error, '提交失败，请稍后再试'));
    }
  };

  const handleMaster = async () => {
    try {
      const res = await masterMutation.mutateAsync(!progress.mastered);
      toast.success(res.progress.mastered ? '已标记为「已掌握」' : '已取消「已掌握」标记');
      void queryClient.invalidateQueries({ queryKey: ['arena'] });
    } catch (error) {
      toast.error(getApiErrorMessage(error, '操作失败，请稍后再试'));
    }
  };

  const mapUnlocked = (def: AchievementDef): Achievement => ({
    ...def,
    unlocked: true,
    unlockedAt: null,
    progressText: null,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            <ArrowLeft className="size-4" />
            返回学习地图
          </Link>
        </Button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>{LEVEL_TIER_LABELS[level.tier]}</span>
          <span>·</span>
          <span className="tnum">建议第 {level.order} 关</span>
          <span>·</span>
          <span className="tnum">难度 {level.difficulty}/5</span>
        </div>
      </div>

      <section className="rounded-lg border border-border bg-card p-4 md:p-5">
        <div className="flex flex-wrap items-start gap-3">
          <span
            className={cn(
              'target-ring',
              solved ? 'is-hit bullseye-hit' : progress.wrongCount > 0 ? 'is-wrong' : '',
            )}
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="text-[10px]">
                {ARENA_KIND_LABELS[level.kind]}
              </Badge>
              <span className="tnum text-xs font-bold text-warning">首通 {level.xp} XP</span>
              {solved && (
                <Badge variant="outline" className="border-success/60 text-success text-[10px]">
                  已通关 <span className="tnum">+{progress.score}</span>
                </Badge>
              )}
              {progress.mastered && (
                <Badge variant="outline" className="border-warning/60 text-warning text-[10px]">
                  已掌握
                </Badge>
              )}
              {!solved && progress.wrongCount > 0 && (
                <Badge variant="outline" className="border-warning/60 text-warning text-[10px]">
                  错题 <span className="tnum">×{progress.wrongCount}</span>
                </Badge>
              )}
              {hintsUsed > 0 && (
                <Badge variant="outline" className="text-[10px] text-muted-foreground">
                  已拆提示 <span className="tnum">{hintsUsed}</span>/3
                </Badge>
              )}
            </div>
            <h1 className="font-display text-2xl md:text-3xl mt-1">{level.title}</h1>
            <p className="text-sm text-muted-foreground mt-0.5">{level.subtitle}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void handleMaster()}
            disabled={masterMutation.isPending}
            aria-pressed={progress.mastered}
          >
            {progress.mastered ? '已掌握 ✓' : '标记为已掌握'}
          </Button>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <Target className="size-4 text-primary" />
            这一关能学到什么
          </h2>
          <ul className="space-y-1.5 text-sm">
            {guide.learnGoals.map((goal) => (
              <li key={goal} className="flex gap-2">
                <CheckCircle2 className="size-4 text-primary shrink-0 mt-0.5" />
                <span className="leading-relaxed">{goal}</span>
              </li>
            ))}
          </ul>
          <div className="rounded-md border border-primary/30 bg-primary/10 p-3 text-sm leading-relaxed">
            <div className="flex items-center gap-1.5 text-primary text-xs font-medium mb-1">
              <Lightbulb className="size-3.5" />
              打个比方
            </div>
            {guide.analogy}
          </div>
          <div className="rounded-md border border-border bg-background p-3 text-sm leading-relaxed">
            <div className="flex items-center gap-1.5 text-primary text-xs font-medium mb-1">
              <BookOpen className="size-3.5" />
              配套阅读 ·《网安一本通》
            </div>
            <p className="text-xs text-muted-foreground">
              {level.bookRef.chapter} · {level.bookRef.chapterTitle}
            </p>
            <p className="mt-1 text-xs text-foreground">对应小节：{level.bookRef.sections}</p>
            <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
              打开桌面的《网安一本通.html》，在左侧目录点对应章节，或用 Ctrl+F 搜索小节名，就能边看边练。
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <Flag className="size-4 text-warning" />
            剧情与目标
          </h2>
          <p className="text-sm leading-relaxed">{level.story}</p>
          <div className="rounded-md bg-muted p-3 text-sm leading-relaxed">
            <span className="block text-xs text-muted-foreground mb-1">你的目标</span>
            {level.objective}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">本关关键词（点一下看大白话解释）：</span>
            {guide.terms.map((termId) => (
              <Term key={termId} id={termId} className="text-xs" />
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)] lg:items-start">
        <section className="order-2 lg:order-1 min-w-0">
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <header className="border-b border-border px-4 py-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg flex items-center gap-2">
                  <Monitor className="size-4 text-primary" />
                  {level.arenaTitle}
                </h2>
                <p className="text-xs text-muted-foreground mt-1">{level.arenaIntro}</p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <UniversalLink to="#flag-submit">
                  <Flag className="size-3.5" />
                  拿到 flag 了？去提交
                </UniversalLink>
              </Button>
            </header>
            <div className="p-4">
              <ArenaComponent level={level} callArena={callArena} />
            </div>
          </div>
        </section>

        <aside className="order-1 lg:order-2 space-y-4 lg:sticky lg:top-20">
          <section className="rounded-lg border border-border bg-card p-4 space-y-2.5">
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <ListChecks className="size-4 text-primary" />
              跟着做：分步任务清单
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              不用猜下一步做什么，按顺序来就好。做完一步就点一下打个勾，界面也会自动帮你勾上。
            </p>
            <ol className="space-y-2">
              {steps.map((stepItem, index) => {
                const done = checkedSteps[index] ?? false;
                const isCurrent = currentStepIndex === index;
                return (
                  <li key={index}>
                    <button
                      type="button"
                      onClick={() => toggleStep(index)}
                      aria-pressed={done}
                      className={cn(
                        'w-full text-left rounded-md border p-3 transition-colors flex gap-2.5',
                        done
                          ? 'border-success/50 bg-success/10'
                          : isCurrent
                            ? 'border-primary bg-primary/10'
                            : 'border-border bg-background hover:border-primary/60 hover:bg-accent',
                      )}
                    >
                      <span className="shrink-0 mt-0.5" aria-hidden="true">
                        {done ? (
                          <CheckCircle2 className="size-4 text-success" />
                        ) : (
                          <span
                            className={cn(
                              'flex size-4 items-center justify-center rounded-full border text-[10px] font-bold',
                              isCurrent ? 'border-primary text-primary' : 'border-border text-muted-foreground',
                            )}
                          >
                            {index + 1}
                          </span>
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">
                          Step {index + 1} · {stepItem.title}
                        </span>
                        <span className="block text-xs text-muted-foreground mt-0.5 leading-relaxed">
                          {stepItem.detail}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="rounded-md border border-border bg-background p-3 text-xs leading-relaxed">
              <div className="flex items-center gap-1.5 text-primary font-medium mb-1">
                <Monitor className="size-3.5" />
                Windows 小贴士
              </div>
              <p className="text-muted-foreground">{guide.windowsTip}</p>
            </div>
            {currentStepIndex !== -1 ? (
              <div className="rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">
                当前建议：先做 Step {currentStepIndex + 1} —— {steps[currentStepIndex]?.title}
              </div>
            ) : (
              <div className="rounded-md border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                步骤都做完了！如果已经拿到 flag，就在下面提交。
              </div>
            )}
          </section>

          <section id="flag-submit" className="rounded-lg border border-warning/50 bg-card p-4 space-y-2.5 scroll-mt-24">
            <h2 className="flex items-center gap-2 text-sm font-medium">
              <Flag className="size-4 text-warning" />
              提交本关 flag
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              flag 长这样：<code className="font-mono text-warning">flag&#123;一串字母数字&#125;</code>。
              从右边响应里整串复制过来粘贴就行，不用自己写。
            </p>
            <div className="flex gap-2">
              <Input
                value={flagInput}
                onChange={(event) => {
                  setFlagInput(event.target.value);
                  setFlagError(null);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void handleSubmit();
                }}
                placeholder="粘贴：flag{...}"
                className="font-mono text-xs"
                aria-label="flag 输入框"
              />
              <Button onClick={() => void handleSubmit()} disabled={submitMutation.isPending}>
                {submitMutation.isPending ? '提交中…' : '提交 flag'}
              </Button>
            </div>

            {flagError && (
              <div className="rounded-md border border-warning/50 bg-warning/10 p-3 text-xs leading-relaxed">
                <div className="flex items-start gap-1.5">
                  <CircleAlert className="size-4 text-warning shrink-0 mt-0.5" />
                  <div>
                    <div className="font-medium text-warning">别急，再试一次</div>
                    <p className="text-muted-foreground mt-1">{guide.gentleError}</p>
                    <p className="text-muted-foreground mt-1">服务器说：{flagError}</p>
                  </div>
                </div>
              </div>
            )}

            {submitResult?.correct && (
              <div className="flag-pop rounded-md border border-success/50 bg-success/10 p-3 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className={cn('target-ring is-hit !w-10 !h-10', justSolved && 'bullseye-hit')}
                    aria-hidden="true"
                  />
                  <div>
                    <div className="font-display text-base text-success">
                      {submitResult.firstSolve ? '命中靶心，通关成功！' : '这关你之前已经通关过啦'}
                    </div>
                    <div className="text-xs text-muted-foreground">{submitResult.message}</div>
                  </div>
                </div>
                {submitResult.firstSolve && (
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="border-warning text-warning">
                      +{submitResult.scoreAwarded} XP
                    </Badge>
                    <Badge variant="outline">总分 {submitResult.totalXp} XP</Badge>
                    {submitResult.dailyCompleted && (
                      <Badge variant="outline" className="border-primary text-primary">
                        每日挑战完成
                      </Badge>
                    )}
                    {submitResult.levelUpTitle && (
                      <Badge variant="outline" className="border-warning text-warning">
                        称号升级：{submitResult.levelUpTitle}
                      </Badge>
                    )}
                  </div>
                )}
                {submitResult.firstSolve && submitResult.newlyUnlocked.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-warning">
                      <Sparkles className="size-3.5" />
                      解锁新成就！
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {submitResult.newlyUnlocked.map((item) => (
                        <AchievementBadge key={item.id} achievement={mapUnlocked(item)} compact />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </aside>
      </div>

      <section className="rounded-lg border border-border bg-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="flex items-center gap-2 text-sm font-medium">
            <Lightbulb className="size-4 text-warning" />
            卡住了？不会就点提示
          </h2>
          <span className="text-xs text-muted-foreground">
            {solved
              ? '已通关，再拆提示不会影响你的得分。'
              : `每拆一步会扣一点本关得分（共 ${level.hints.length} 级，还剩 ${remainingPenalty} 分可扣）。`}
          </span>
          <div className="ml-auto">
            {nextHint ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => void handleHint()}
                disabled={hintMutation.isPending}
              >
                {hintMutation.isPending
                  ? '正在拆…'
                  : hintsUsed === 0
                    ? '不会？点我拆第一步'
                    : '还是不懂？再拆一步'}
              </Button>
            ) : (
              <Badge variant="outline" className="text-[11px]">
                提示已全部拆完
              </Badge>
            )}
          </div>
        </div>
        {revealedHints.length === 0 && (
          <p className="text-xs text-muted-foreground leading-relaxed">
            先自己照着上面的任务清单试试看；真的卡住了再点右上角按钮，它会一步一步把做法拆给你看。
          </p>
        )}
        <ol className="space-y-2">
          {revealedHints.map((hint, index) => (
            <li
              key={index}
              className="rise rounded-md border border-warning/40 bg-warning/10 p-3 text-sm leading-relaxed"
            >
              <span className="text-xs text-warning">提示 {index + 1}（本关 -{hint.penalty} 分）</span>
              <p className="mt-1">{hint.text}</p>
            </li>
          ))}
        </ol>
        {hintError && <p className="text-xs text-destructive">{hintError}</p>}
      </section>

      {solved && (
        <section className="rise rounded-lg border border-success/40 bg-card p-4 md:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Trophy className="size-5 text-warning" />
            <h2 className="font-display text-xl">通关讲解 · 把原理彻底讲明白</h2>
            {progress.score > 0 && (
              <Badge variant="outline" className="ml-auto border-warning text-warning">
                本关得分 <span className="tnum">{progress.score}</span> / {level.xp}
              </Badge>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-4">
              <InfoBlock title="原理讲解">
                <Markdown className="text-sm leading-relaxed [&_p]:my-1.5 [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_pre]:bg-background [&_pre]:p-3 [&_pre]:rounded-md [&_pre]:overflow-x-auto [&_pre_code]:bg-transparent [&_pre_code]:p-0">
                  {level.walkthrough.principle}
                </Markdown>
              </InfoBlock>
              <InfoBlock title="为什么成功">{level.walkthrough.whyItWorked}</InfoBlock>
              <InfoBlock title="如何修复（正确做法）">
                <p>{level.walkthrough.fix}</p>
                <pre className="mt-2 rounded-md bg-background border border-border p-3 font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto">
                  {level.walkthrough.fixCode}
                </pre>
              </InfoBlock>
            </div>
            <div className="space-y-4">
              <InfoBlock title="关键请求示例">
                <pre className="rounded-md bg-background border border-border p-3 font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto">
                  {level.walkthrough.requestExample}
                </pre>
              </InfoBlock>
              <InfoBlock title="关键响应示例">
                <pre className="rounded-md bg-background border border-border p-3 font-mono text-xs whitespace-pre-wrap break-words overflow-x-auto">
                  {level.walkthrough.responseExample}
                </pre>
              </InfoBlock>
              <InfoBlock title="知识点回顾">
                <ul className="space-y-1.5">
                  {level.walkthrough.recap.map((item) => (
                    <li key={item} className="flex gap-2 text-sm">
                      <CheckCircle2 className="size-4 text-success shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </InfoBlock>
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {detail.data?.prevLevelId ? (
          <Button variant="outline" asChild>
            <Link to={`/level/${detail.data.prevLevelId}`}>
              <ArrowLeft className="size-4" />
              上一关
            </Link>
          </Button>
        ) : (
          <span />
        )}
        {detail.data?.nextLevelId ? (
          <Button asChild>
            <Link to={`/level/${detail.data.nextLevelId}`}>
              下一关
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        ) : (
          <Button variant="outline" asChild>
            <Link to="/profile">
              <Trophy className="size-4" />
              全部关卡完成，去看结业证书
            </Link>
          </Button>
        )}
      </div>
    </div>
  );
};

export default LevelPage;
