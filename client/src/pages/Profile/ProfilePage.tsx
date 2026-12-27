import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { toast } from 'sonner';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  GraduationCap,
  History,
  Medal,
  Pencil,
  RotateCcw,
  Sparkles,
  Target,
  UserMinus,
  UserPlus,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import AchievementBadge from '@client/src/components/arena/AchievementBadge';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Label } from '@client/src/components/ui/label';
import { Progress } from '@client/src/components/ui/progress';
import { Skeleton } from '@client/src/components/ui/skeleton';
import { Switch } from '@client/src/components/ui/switch';
import { useAuthState } from '@client/src/contexts/AuthContext';
import {
  useAddFriend,
  useCertificate,
  usePublicProfile,
  useRemoveFriend,
  useUpdateMode,
  useUpdateNickname,
  useWrongBook,
} from '@client/src/hooks/useArena';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { cn } from '@client/src/lib/utils';
import {
  LEVEL_TIER_LABELS,
  type Achievement,
  type CertificateResponse,
  type PublicProfileResponse,
  type RecentSolve,
  type UserProfileSummary,
  type WrongBookItem,
} from '@shared/api.interface';

const formatDay = (value: string | null): string =>
  value ? dayjs(value).format('YYYY-MM-DD') : '—';

const StatTile: React.FC<{ label: string; value: string; icon: LucideIcon }> = ({
  label,
  value,
  icon: Icon,
}) => (
  <div className="rounded-md bg-muted px-3 py-2">
    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </div>
    <div className="tnum mt-1 text-lg font-bold">{value}</div>
  </div>
);

const CertField: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono = false,
}) => (
  <div className="rounded-md bg-muted px-2.5 py-2 min-w-0">
    <dt className="text-[11px] text-muted-foreground">{label}</dt>
    <dd
      className={cn(
        'mt-0.5 truncate text-foreground',
        mono ? 'tnum font-mono font-bold' : 'font-medium',
      )}
    >
      {value}
    </dd>
  </div>
);

const InlineError: React.FC<{ message: string; onRetry: () => void }> = ({
  message,
  onRetry,
}) => (
  <div className="rounded-lg border border-dashed border-border p-4 text-center space-y-2">
    <p className="text-sm text-muted-foreground">{message}</p>
    <Button variant="outline" size="sm" onClick={onRetry}>
      <RotateCcw className="size-3.5" aria-hidden="true" />
      重新加载
    </Button>
  </div>
);

const ProfileSkeleton: React.FC = () => (
  <div
    className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6 md:space-y-8"
    aria-hidden="true"
  >
    <div className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-8 w-56" />
    </div>
    <div className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-4">
      <div className="flex items-start gap-4">
        <Skeleton className="size-16 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-8 w-24 shrink-0" />
      </div>
      <div className="space-y-1.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-2 w-full" />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: 4 }).map((_: unknown, index: number) => (
          <Skeleton key={index} className="h-16" />
        ))}
      </div>
    </div>
    <div className="space-y-3">
      <Skeleton className="h-6 w-32" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_: unknown, index: number) => (
          <Skeleton key={index} className="h-16" />
        ))}
      </div>
    </div>
  </div>
);

const ProfilePage: React.FC = () => {
  const params = useParams<{ userId: string }>();
  const { me, refresh } = useAuthState();
  const targetId: string | undefined = params.userId ?? me?.profile.userId;

  const profileQuery = usePublicProfile(targetId);
  const wrongBookQuery = useWrongBook();
  const certificateQuery = useCertificate();
  const updateNickname = useUpdateNickname();
  const updateMode = useUpdateMode();
  const addFriend = useAddFriend();
  const removeFriend = useRemoveFriend();

  const [editing, setEditing] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState('');
  const [nicknameError, setNicknameError] = useState('');

  const data: PublicProfileResponse | undefined = profileQuery.data;
  const wrongBookItems: WrongBookItem[] = wrongBookQuery.data?.items ?? [];

  if (!me || profileQuery.isLoading) return <ProfileSkeleton />;

  if (profileQuery.isError || !data || !data.profile) {
    return (
      <div className="mx-auto max-w-7xl px-4 md:px-6 py-16 text-center space-y-4">
        <AlertTriangle className="size-10 text-warning mx-auto" aria-hidden="true" />
        <h1 className="font-display text-xl">这份档案暂时打不开</h1>
        <p className="text-sm text-muted-foreground">
          {getApiErrorMessage(
            profileQuery.error,
            '可能是链接里的用户 ID 不对，或者这位同学还没开始闯关。',
          )}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button variant="outline" onClick={() => void profileQuery.refetch()}>
            <RotateCcw className="size-4" aria-hidden="true" />
            重新加载
          </Button>
          <Button asChild>
            <Link to="/">
              <Target className="size-4" aria-hidden="true" />
              返回学习地图
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const profile: UserProfileSummary = data.profile;
  const isMe: boolean = data.isMe;
  const initial: string = profile.nickname.slice(0, 1) || '?';
  const solvedPercent: number =
    profile.totalLevels > 0
      ? Math.round((profile.solvedCount / profile.totalLevels) * 100)
      : 0;
  const unlockedCount: number = data.achievements.filter(
    (achievement: Achievement) => achievement.unlocked,
  ).length;

  const certificate: CertificateResponse | undefined = certificateQuery.data;
  const certTotal: number = certificate?.totalLevels ?? profile.totalLevels;
  const certSolved: number = certificate?.solvedCount ?? profile.solvedCount;
  const certPercent: number =
    certTotal > 0 ? Math.round((certSolved / certTotal) * 100) : 0;
  const certRemaining: number = Math.max(certTotal - certSolved, 0);

  const startEditNickname = (): void => {
    setNicknameDraft(profile.nickname);
    setNicknameError('');
    setEditing(true);
  };

  const cancelEditNickname = (): void => {
    setEditing(false);
    setNicknameError('');
  };

  const handleSaveNickname = async (): Promise<void> => {
    const trimmed: string = nicknameDraft.trim();
    if (trimmed.length < 2 || trimmed.length > 16) {
      setNicknameError('昵称需要 2-16 个字，再改改看～');
      return;
    }
    setNicknameError('');
    try {
      await updateNickname.mutateAsync(trimmed);
      await refresh();
      toast.success('昵称已更新');
      setEditing(false);
    } catch (error: unknown) {
      const message: string = getApiErrorMessage(error, '昵称保存失败，请稍后重试');
      setNicknameError(message);
      toast.error(message);
    }
  };

  const handleToggleMode = async (checked: boolean): Promise<void> => {
    try {
      await updateMode.mutateAsync(checked);
      await refresh();
      toast.success(checked ? '已切换为纯小白模式' : '已切换为常规模式');
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, '切换学习模式失败，请稍后重试'));
    }
  };

  const handleAddFriend = (): void => {
    addFriend.mutate(profile.userId, {
      onSuccess: () => toast.success(`已把 ${profile.nickname} 加为好友`),
      onError: (error: unknown) =>
        toast.error(getApiErrorMessage(error, '添加好友失败，请稍后重试')),
    });
  };

  const handleRemoveFriend = (): void => {
    removeFriend.mutate(profile.userId, {
      onSuccess: () => toast.success(`已把 ${profile.nickname} 移出好友`),
      onError: (error: unknown) =>
        toast.error(getApiErrorMessage(error, '移除好友失败，请稍后重试')),
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6 md:space-y-8">
      <header>
        <div className="flex items-center gap-2 text-primary">
          <UserRound className="size-5" aria-hidden="true" />
          <span className="text-sm font-medium">个人主页</span>
        </div>
        <h1 className="font-display text-2xl md:text-3xl mt-1">
          {isMe ? '我的靶场档案' : `${profile.nickname} 的靶场档案`}
        </h1>
      </header>

      <section
        aria-label="个人信息"
        className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start gap-4">
          <span
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-2xl text-primary"
            aria-hidden="true"
          >
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-display text-xl">{profile.nickname}</h2>
              {isMe && <Badge className="px-1.5 py-0 text-[10px]">我</Badge>}
              {!isMe && data.isFriend && (
                <Badge
                  variant="outline"
                  className="border-primary/50 px-1.5 py-0 text-[10px] text-primary"
                >
                  好友
                </Badge>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="text-warning">
                {profile.levelTitle} <span className="tnum">Lv.{profile.levelIndex}</span>
              </span>
              <span className="text-muted-foreground">
                总经验 <span className="tnum font-bold text-warning">{profile.xp} XP</span>
              </span>
              <span className="text-muted-foreground">
                全站排名{' '}
                <span className="tnum text-foreground">
                  {profile.rank !== null && profile.rank !== undefined
                    ? `#${profile.rank}`
                    : '暂无'}
                </span>
              </span>
            </div>
          </div>

          {isMe ? (
            <Button
              variant="outline"
              size="sm"
              onClick={startEditNickname}
              aria-label="编辑昵称"
              className="shrink-0"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              编辑昵称
            </Button>
          ) : data.isFriend ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRemoveFriend}
              disabled={removeFriend.isPending}
              aria-label={`把 ${profile.nickname} 移出好友`}
              className="shrink-0"
            >
              <UserMinus className="size-3.5" aria-hidden="true" />
              {removeFriend.isPending ? '处理中…' : '已是好友（可移除）'}
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleAddFriend}
              disabled={addFriend.isPending}
              aria-label={`把 ${profile.nickname} 加为好友`}
              className="shrink-0"
            >
              <UserPlus className="size-3.5" aria-hidden="true" />
              {addFriend.isPending ? '添加中…' : '加为好友'}
            </Button>
          )}
        </div>

        {isMe && editing && (
          <div className="rise rounded-lg border border-primary/40 bg-primary/5 p-3 space-y-2">
            <Label htmlFor="profile-nickname" className="text-xs text-muted-foreground">
              新昵称（2-16 个字）
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="profile-nickname"
                value={nicknameDraft}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                  setNicknameDraft(event.target.value)
                }
                placeholder="输入 2-16 个字的昵称"
                aria-label="新昵称"
                aria-invalid={nicknameError ? true : undefined}
              />
              <div className="flex shrink-0 gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleSaveNickname()}
                  disabled={updateNickname.isPending}
                >
                  <Check className="size-3.5" aria-hidden="true" />
                  {updateNickname.isPending ? '保存中…' : '保存'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={cancelEditNickname}
                  disabled={updateNickname.isPending}
                >
                  <X className="size-3.5" aria-hidden="true" />
                  取消
                </Button>
              </div>
            </div>
            {nicknameError && (
              <p className="text-xs text-destructive" role="alert">
                {nicknameError}
              </p>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">通关进度</span>
            <span className="text-muted-foreground">
              <span className="tnum font-bold text-foreground">{profile.solvedCount}</span>/
              {profile.totalLevels} ·{' '}
              <span className="tnum font-bold text-primary">{solvedPercent}%</span>
            </span>
          </div>
          <Progress
            value={solvedPercent}
            className="mt-1.5 h-2"
            aria-label={`通关进度 ${solvedPercent}%`}
          />
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <StatTile label="通关数" value={String(profile.solvedCount)} icon={Target} />
          <StatTile label="已掌握" value={String(profile.masteredCount)} icon={Sparkles} />
          <StatTile label="连续天数" value={String(profile.streakDays)} icon={Flame} />
          <StatTile label="最长连续" value={String(profile.longestStreak)} icon={Medal} />
        </div>
      </section>

      <div className={cn('grid gap-4 md:gap-6', isMe && 'lg:grid-cols-3 lg:items-start')}>
        <div className={cn('space-y-4 md:space-y-6 min-w-0', isMe && 'lg:col-span-2')}>
          <section
            aria-label="成就墙"
            className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <Award className="size-4 text-warning" aria-hidden="true" />
              <h2 className="font-display text-lg">成就墙</h2>
              {data.achievements.length > 0 && (
                <span className="tnum ml-auto text-[11px] text-muted-foreground">
                  {unlockedCount}/{data.achievements.length} 已解锁
                </span>
              )}
            </div>
            {data.achievements.length === 0 ? (
              <p className="text-sm text-muted-foreground">成就还在准备中，先挑一关开始吧。</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {data.achievements.map((achievement: Achievement) => (
                  <AchievementBadge key={achievement.id} achievement={achievement} />
                ))}
              </div>
            )}
          </section>

          <section
            aria-label="最近解题记录"
            className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3"
          >
            <div className="flex items-center gap-2">
              <History className="size-4 text-primary" aria-hidden="true" />
              <h2 className="font-display text-lg">最近解题记录</h2>
            </div>
            {data.recentSolves.length === 0 ? (
              <div className="rounded-lg border border-dashed border-border p-8 text-center space-y-3">
                <Target className="size-8 text-muted-foreground mx-auto" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">还没有通关记录，去挑一关开始吧</p>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/">去学习地图</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {data.recentSolves.map((solve: RecentSolve) => (
                  <Link
                    key={`${solve.levelId}-${solve.solvedAt}`}
                    to={`/level/${solve.levelId}`}
                    className="flex items-center gap-3 rounded-md border border-border p-3 transition-colors hover:bg-accent"
                    aria-label={`再看一遍关卡 ${solve.levelTitle}`}
                  >
                    <CheckCircle2
                      className="size-4 shrink-0 text-success"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{solve.levelTitle}</div>
                      <div className="mt-0.5 text-[11px] text-muted-foreground">
                        {LEVEL_TIER_LABELS[solve.tier]}
                      </div>
                    </div>
                    <span className="tnum shrink-0 text-sm font-bold text-warning">
                      +{solve.score}
                    </span>
                    <span className="tnum hidden shrink-0 text-[11px] text-muted-foreground sm:block">
                      {formatDay(solve.solvedAt)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {isMe && (
          <aside className="space-y-4 md:space-y-6 min-w-0">
            <section
              aria-label="学习模式"
              className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <GraduationCap className="size-4 text-primary" aria-hidden="true" />
                <h2 className="font-display text-lg">学习模式</h2>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium">
                    {profile.beginnerMode ? '纯小白模式' : '常规模式'}
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    纯小白模式会把每个关卡都拆成一步一步的引导
                  </p>
                </div>
                <Switch
                  checked={profile.beginnerMode}
                  onCheckedChange={(checked: boolean) => void handleToggleMode(checked)}
                  disabled={updateMode.isPending}
                  aria-label="切换纯小白模式"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3 text-xs">
                <span className="text-muted-foreground">热身营：</span>
                <Link
                  to="/warmup"
                  className="inline-flex items-center gap-1 text-primary transition-colors hover:underline"
                >
                  {profile.warmupDone ? '已完成热身营' : '还没完成，去热身营'}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>
            </section>

            <section
              aria-label="错题本"
              className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="size-4 text-warning" aria-hidden="true" />
                <h2 className="font-display text-lg">错题本</h2>
                {wrongBookQuery.data && (
                  <span className="tnum ml-auto text-[11px] text-muted-foreground">
                    {wrongBookItems.length} 道
                  </span>
                )}
              </div>
              {wrongBookQuery.isLoading ? (
                <div className="space-y-2" aria-hidden="true">
                  {Array.from({ length: 3 }).map((_: unknown, index: number) => (
                    <Skeleton key={index} className="h-20" />
                  ))}
                </div>
              ) : wrongBookQuery.isError ? (
                <InlineError
                  message={getApiErrorMessage(wrongBookQuery.error, '错题本暂时打不开，请稍后再试')}
                  onRetry={() => void wrongBookQuery.refetch()}
                />
              ) : wrongBookItems.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center space-y-3">
                  <p className="text-sm text-muted-foreground">
                    太棒了，错题本还是空的——去地图挑一关练练手吧
                  </p>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/">去学习地图</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {wrongBookItems.map((item: WrongBookItem) => (
                    <Link
                      key={item.level.id}
                      to={`/level/${item.level.id}`}
                      className="block rounded-md border border-border p-3 transition-colors hover:bg-accent"
                      aria-label={`再做一遍错题 ${item.level.title}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{item.level.title}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                            <span>
                              错 <span className="tnum font-bold text-warning">×{item.wrongCount}</span> 次
                            </span>
                            <span>
                              最近 <span className="tnum">{formatDay(item.lastWrongAt)}</span>
                            </span>
                          </div>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            'shrink-0 px-1.5 py-0 text-[10px]',
                            item.solved
                              ? 'border-success/50 text-success'
                              : 'border-warning/50 text-warning',
                          )}
                        >
                          {item.solved ? '已攻克' : '待攻克'}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section
              aria-label="结业证书"
              className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-3"
            >
              <div className="flex items-center gap-2">
                <GraduationCap className="size-4 text-warning" aria-hidden="true" />
                <h2 className="font-display text-lg">结业证书</h2>
              </div>
              {certificateQuery.isLoading ? (
                <Skeleton className="h-44" />
              ) : certificateQuery.isError ? (
                <InlineError
                  message={getApiErrorMessage(
                    certificateQuery.error,
                    '证书信息暂时打不开，请稍后再试',
                  )}
                  onRetry={() => void certificateQuery.refetch()}
                />
              ) : certificate && certificate.eligible ? (
                <div className="rounded-lg border border-primary bg-card p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <span className="target-ring is-hit" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-display text-base leading-snug">
                        小靶场 Pro Max 结业证书
                      </div>
                      <div className="text-[11px] text-muted-foreground">全站通关认证</div>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-2 text-xs">
                    <CertField label="持有人" value={certificate.nickname} />
                    <CertField
                      label="通关数"
                      value={`${certificate.solvedCount}/${certificate.totalLevels}`}
                      mono
                    />
                    <CertField
                      label="平均分"
                      value={String(certificate.averageScore)}
                      mono
                    />
                    <CertField label="总经验" value={`${certificate.xp} XP`} mono />
                    <CertField label="证书编号" value={certificate.code ?? '—'} mono />
                    <CertField label="签发时间" value={formatDay(certificate.issuedAt)} mono />
                  </dl>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">通关进度</span>
                      <span className="tnum font-bold text-foreground">
                        {certSolved}/{certTotal}
                      </span>
                    </div>
                    <Progress
                      value={certPercent}
                      aria-label={`证书进度 ${certPercent}%`}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    通关全部 <span className="tnum">{certTotal}</span> 关就能领取结业证书，还剩{' '}
                    <span className="tnum font-bold text-warning">{certRemaining}</span> 关。
                  </p>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/">
                      去学习地图接着闯
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              )}
            </section>
          </aside>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
