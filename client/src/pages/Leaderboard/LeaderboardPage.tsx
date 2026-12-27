import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Medal,
  RotateCcw,
  Search,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@client/src/components/ui/badge';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import { Skeleton } from '@client/src/components/ui/skeleton';
import {
  useAddFriend,
  useFriends,
  useLeaderboard,
  useLevels,
  useRemoveFriend,
  useSearchUsers,
} from '@client/src/hooks/useArena';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { useAuthState } from '@client/src/contexts/AuthContext';
import { cn } from '@client/src/lib/utils';
import type { FriendItem, LeaderboardEntry } from '@shared/api.interface';

type Scope = 'global' | 'friends';

const RANK_COLUMNS: React.FC = () => (
  <div
    className="hidden items-center gap-3 px-4 text-[11px] text-muted-foreground md:flex"
    aria-hidden="true"
  >
    <span className="w-10 shrink-0 text-center">名次</span>
    <span className="min-w-0 flex-1">玩家</span>
    <span className="w-24 shrink-0 text-right">称号</span>
    <span className="w-24 shrink-0 text-right">XP</span>
    <span className="w-16 shrink-0 text-right">通关</span>
    <span className="w-20 shrink-0 text-right">连续</span>
  </div>
);

const getRankBadgeClass = (rank: number): string =>
  rank === 1
    ? 'border-warning/50 bg-warning/15 text-warning'
    : 'border-primary/40 bg-primary/10 text-primary';

const LeaderboardRow: React.FC<{ entry: LeaderboardEntry; totalLevels: number }> = ({
  entry,
  totalLevels,
}) => {
  const initial: string = entry.nickname.slice(0, 1) || '?';
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent md:px-4 md:py-3',
        entry.isMe && 'border-primary bg-primary/5 hover:bg-primary/10',
      )}
    >
      <div
        className="flex w-8 shrink-0 items-center justify-center md:w-10"
        aria-label={`第 ${entry.rank} 名`}
      >
        {entry.rank <= 3 ? (
          <span
            className={cn(
              'flex size-8 items-center justify-center rounded-full border',
              getRankBadgeClass(entry.rank),
            )}
          >
            <Medal className="size-4" aria-hidden="true" />
            <span className="sr-only">{entry.rank}</span>
          </span>
        ) : (
          <span className="tnum text-sm text-muted-foreground">{entry.rank}</span>
        )}
      </div>

      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-sm text-primary"
        aria-hidden="true"
      >
        {initial}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <Link
            to={`/profile/${entry.userId}`}
            className="truncate text-sm font-medium transition-colors hover:text-primary"
            aria-label={`查看 ${entry.nickname} 的个人主页`}
          >
            {entry.nickname}
          </Link>
          {entry.isMe && (
            <Badge className="px-1.5 py-0 text-[10px]">我</Badge>
          )}
          {entry.isFriend && !entry.isMe && (
            <Badge
              variant="outline"
              className="px-1.5 py-0 text-[10px] text-muted-foreground"
            >
              好友
            </Badge>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground md:hidden">
          <span className="text-warning">{entry.levelTitle}</span>
          <span>
            通关 <span className="tnum">{entry.solvedCount}</span>/
            <span className="tnum">{totalLevels}</span>
          </span>
          <span>
            连续 <span className="tnum">{entry.streakDays}</span> 天
          </span>
        </div>
      </div>

      <div className="hidden w-24 shrink-0 text-right text-xs text-warning md:block">
        {entry.levelTitle}
      </div>
      <div className="w-20 shrink-0 text-right md:w-24">
        <span className="tnum text-sm font-bold text-warning">{entry.xp}</span>
        <span className="ml-0.5 text-[11px] text-muted-foreground">XP</span>
      </div>
      <div className="hidden w-16 shrink-0 text-right text-xs text-muted-foreground sm:block">
        <span className="tnum text-foreground">{entry.solvedCount}</span>/
        <span className="tnum">{totalLevels}</span>
      </div>
      <div className="hidden w-20 shrink-0 text-right text-xs text-muted-foreground lg:block">
        连续 <span className="tnum text-foreground">{entry.streakDays}</span> 天
      </div>
    </div>
  );
};

const LeaderboardSkeleton: React.FC = () => (
  <div className="space-y-2" aria-hidden="true">
    {Array.from({ length: 8 }).map((_: unknown, index: number) => (
      <div
        key={index}
        className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 md:px-4 md:py-3"
      >
        <Skeleton className="h-6 w-8 shrink-0" />
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-48" />
        </div>
        <Skeleton className="h-4 w-16 shrink-0" />
      </div>
    ))}
  </div>
);

const FriendListSkeleton: React.FC = () => (
  <div className="space-y-2" aria-hidden="true">
    {Array.from({ length: 3 }).map((_: unknown, index: number) => (
      <div
        key={index}
        className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
      >
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-40" />
        </div>
        <Skeleton className="h-8 w-16 shrink-0" />
      </div>
    ))}
  </div>
);

const SearchResultSkeleton: React.FC = () => (
  <div className="space-y-2" aria-hidden="true">
    {Array.from({ length: 2 }).map((_: unknown, index: number) => (
      <div
        key={index}
        className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
      >
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-40" />
        </div>
        <Skeleton className="h-8 w-20 shrink-0" />
      </div>
    ))}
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

const SearchResultRow: React.FC<{
  user: FriendItem;
  totalLevels: number;
  busy: boolean;
  onAdd: (user: FriendItem) => void;
}> = ({ user, totalLevels, busy, onAdd }) => {
  const initial: string = user.nickname.slice(0, 1) || '?';
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-sm text-primary"
        aria-hidden="true"
      >
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{user.nickname}</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className="text-warning">{user.levelTitle}</span>
          <span>
            <span className="tnum font-bold text-warning">{user.xp}</span> XP
          </span>
          <span>
            通关 <span className="tnum">{user.solvedCount}</span>/
            <span className="tnum">{totalLevels}</span>
          </span>
        </div>
      </div>
      {user.isMe ? (
        <Button variant="outline" size="sm" disabled className="shrink-0">
          这是你自己
        </Button>
      ) : user.isFriend ? (
        <Button variant="outline" size="sm" disabled className="shrink-0">
          <UserCheck className="size-3.5" aria-hidden="true" />
          已是好友
        </Button>
      ) : (
        <Button
          size="sm"
          className="shrink-0"
          disabled={busy}
          onClick={() => onAdd(user)}
          aria-label={`把 ${user.nickname} 加为好友`}
        >
          <UserPlus className="size-3.5" aria-hidden="true" />
          {busy ? '添加中…' : '加为好友'}
        </Button>
      )}
    </div>
  );
};

const FriendRow: React.FC<{
  friend: FriendItem;
  totalLevels: number;
  removing: boolean;
  onRemove: (friend: FriendItem) => void;
}> = ({ friend, totalLevels, removing, onRemove }) => {
  const initial: string = friend.nickname.slice(0, 1) || '?';
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent">
      <span
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/20 font-display text-sm text-primary"
        aria-hidden="true"
      >
        {initial}
      </span>
      <div className="min-w-0 flex-1">
        <Link
          to={`/profile/${friend.userId}`}
          className="block truncate text-sm font-medium transition-colors hover:text-primary"
          aria-label={`查看 ${friend.nickname} 的个人主页`}
        >
          {friend.nickname}
        </Link>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
          <span className="text-warning">{friend.levelTitle}</span>
          <span>
            <span className="tnum font-bold text-warning">{friend.xp}</span> XP
          </span>
          <span>
            通关 <span className="tnum">{friend.solvedCount}</span>/
            <span className="tnum">{totalLevels}</span>
          </span>
        </div>
      </div>
      <Button
        variant="outline"
        size="sm"
        className="shrink-0"
        disabled={removing}
        onClick={() => onRemove(friend)}
        aria-label={`移除好友 ${friend.nickname}`}
      >
        <UserMinus className="size-3.5" aria-hidden="true" />
        {removing ? '移除中…' : '移除'}
      </Button>
    </div>
  );
};

const LeaderboardPage: React.FC = () => {
  const { isGuest } = useAuthState();
  const [scope, setScope] = useState<Scope>('global');
  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');

  const leaderboardQuery = useLeaderboard(scope);
  const levelsQuery = useLevels();
  const friendsQuery = useFriends();
  const searchQuery = useSearchUsers(keyword);
  const addFriend = useAddFriend();
  const removeFriend = useRemoveFriend();

  const totalLevels: number = levelsQuery.data?.profile.totalLevels ?? 20;

  const friends = useMemo<FriendItem[]>(() => {
    const list: FriendItem[] = friendsQuery.data?.friends ?? [];
    return [...list].sort((a: FriendItem, b: FriendItem) => b.xp - a.xp);
  }, [friendsQuery.data]);

  const entries: LeaderboardEntry[] = leaderboardQuery.data?.entries ?? [];
  const myRank: LeaderboardEntry | null = leaderboardQuery.data?.myRank ?? null;
  const showMyRankBar: boolean =
    myRank !== null && !entries.some((entry: LeaderboardEntry) => entry.isMe);

  const searchUsers: FriendItem[] = searchQuery.data?.users ?? [];
  const totalUsers: number = leaderboardQuery.data?.totalUsers ?? 0;

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setKeyword(keywordInput.trim());
  };

  const handleAddFriend = (user: FriendItem): void => {
    addFriend.mutate(user.userId, {
      onSuccess: () => toast.success(`已把 ${user.nickname} 加为好友`),
      onError: (error: unknown) =>
        toast.error(getApiErrorMessage(error, '添加好友失败，请稍后重试')),
    });
  };

  const handleRemoveFriend = (friend: FriendItem): void => {
    removeFriend.mutate(friend.userId, {
      onSuccess: () => toast.success(`已把 ${friend.nickname} 移出好友`),
      onError: (error: unknown) =>
        toast.error(getApiErrorMessage(error, '移除好友失败，请稍后重试')),
    });
  };

  const isAdding = (userId: string): boolean =>
    addFriend.isPending && addFriend.variables === userId;
  const isRemoving = (userId: string): boolean =>
    removeFriend.isPending && removeFriend.variables === userId;

  return (
    <div className="mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6 md:space-y-8">
      <header>
        <div className="flex items-center gap-2 text-primary">
          <Trophy className="size-5" aria-hidden="true" />
          <span className="text-sm font-medium">排行榜</span>
        </div>
        <h1 className="font-display text-2xl md:text-3xl mt-1">全站排行榜</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          按总 XP 和通关数排名；和同学互相加好友，就能在好友榜里比一比。
        </p>
        {isGuest && (
          <p className="mt-1.5 text-xs text-muted-foreground">
            当前是游客身份：你的成绩已保存在本机浏览器，登录后才会进入云端排行榜并跨设备同步。
          </p>
        )}
      </header>

      <section aria-label="榜单" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="切换榜单范围">
          <Button
            type="button"
            size="sm"
            variant={scope === 'global' ? 'default' : 'outline'}
            aria-pressed={scope === 'global'}
            onClick={() => setScope('global')}
          >
            <Trophy className="size-3.5" aria-hidden="true" />
            全站榜
          </Button>
          <Button
            type="button"
            size="sm"
            variant={scope === 'friends' ? 'default' : 'outline'}
            aria-pressed={scope === 'friends'}
            onClick={() => setScope('friends')}
          >
            <Users className="size-3.5" aria-hidden="true" />
            好友榜
          </Button>
          <span className="ml-auto text-[11px] text-muted-foreground">
            {scope === 'global'
              ? '全站所有练习者一起排'
              : '只显示你加过的好友'}
          </span>
        </div>

        <div key={scope} className="rise space-y-2">
          {leaderboardQuery.isLoading ? (
            <LeaderboardSkeleton />
          ) : leaderboardQuery.isError ? (
            <div className="rounded-lg border border-dashed border-border p-10 text-center space-y-3">
              <AlertTriangle className="size-8 text-warning mx-auto" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                {getApiErrorMessage(leaderboardQuery.error, '榜单暂时加载不出来，请稍后再试')}
              </p>
              <Button variant="outline" size="sm" onClick={() => void leaderboardQuery.refetch()}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                重新加载
              </Button>
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-10 text-center space-y-3">
              <Users className="size-8 text-muted-foreground mx-auto" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                {scope === 'friends'
                  ? '好友榜还是空的：你还没有加过好友，所以这里暂时没人上榜。往下找到「加同学为好友」，搜昵称就能添加。'
                  : '榜单上还没有人，通关第一关就能成为这里的第一个名字。'}
              </p>
              {scope === 'friends' && (
                <Button variant="outline" size="sm" onClick={() => setScope('global')}>
                  <Trophy className="size-3.5" aria-hidden="true" />
                  先看看全站榜
                </Button>
              )}
            </div>
          ) : (
            <>
              {showMyRankBar && myRank && (
                <div className="space-y-1.5">
                  <div className="text-[11px] text-muted-foreground">我的排名</div>
                  <LeaderboardRow entry={myRank} totalLevels={totalLevels} />
                </div>
              )}
              <div className="space-y-2">
                <RANK_COLUMNS />
                {entries.map((entry: LeaderboardEntry) => (
                  <LeaderboardRow key={entry.userId} entry={entry} totalLevels={totalLevels} />
                ))}
              </div>
              {scope === 'global' && totalUsers > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  全站共 <span className="tnum">{totalUsers}</span> 位练习者
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <section
        aria-label="好友管理"
        className="rounded-lg border border-border bg-card p-4 md:p-5 space-y-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" aria-hidden="true" />
            <h2 className="font-display text-lg">加同学为好友</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            好友是单向关注：你加了对方，对方就会出现在你的好友榜里；对方不会自动加你，也不会收到提醒。搜索同学的昵称或用户 ID 就能添加。
          </p>
        </div>

        <form className="flex flex-col gap-2 sm:flex-row" onSubmit={handleSearchSubmit}>
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="friend-search"
              value={keywordInput}
              onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                setKeywordInput(event.target.value)
              }
              placeholder="输入同学昵称或用户 ID"
              className="pl-9"
              aria-label="搜索同学昵称或用户 ID"
            />
          </div>
          <Button type="submit" variant="secondary" className="shrink-0">
            <Search className="size-3.5" aria-hidden="true" />
            搜索
          </Button>
        </form>

        {keyword.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">
              搜索「<span className="text-foreground">{keyword}</span>」的结果
            </div>
            {searchQuery.isLoading ? (
              <SearchResultSkeleton />
            ) : searchQuery.isError ? (
              <InlineError
                message={getApiErrorMessage(searchQuery.error, '搜索失败了，请稍后再试')}
                onRetry={() => void searchQuery.refetch()}
              />
            ) : searchUsers.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
                没有找到匹配的同学，换个昵称或直接填对方的用户 ID 试试。
              </p>
            ) : (
              <div className="space-y-2">
                {searchUsers.map((user: FriendItem) => (
                  <SearchResultRow
                    key={user.userId}
                    user={user}
                    totalLevels={totalLevels}
                    busy={isAdding(user.userId)}
                    onAdd={handleAddFriend}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        <div className="border-t border-border pt-4 space-y-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium">我的好友</h3>
            {friendsQuery.data && (
              <span className="tnum text-[11px] text-muted-foreground">{friends.length} 位</span>
            )}
          </div>
          {friendsQuery.isLoading ? (
            <FriendListSkeleton />
          ) : friendsQuery.isError ? (
            <InlineError
              message={getApiErrorMessage(friendsQuery.error, '好友列表暂时打不开，请稍后再试')}
              onRetry={() => void friendsQuery.refetch()}
            />
          ) : friends.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              还没有好友，搜索同学昵称或用户 ID 添加吧
            </p>
          ) : (
            <div className="space-y-2">
              {friends.map((friend: FriendItem) => (
                <FriendRow
                  key={friend.userId}
                  friend={friend}
                  totalLevels={totalLevels}
                  removing={isRemoving(friend.userId)}
                  onRemove={handleRemoveFriend}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default LeaderboardPage;
