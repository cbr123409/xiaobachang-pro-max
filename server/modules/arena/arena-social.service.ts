import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { and, count, desc, eq, gt, ilike, inArray, notLike, or } from 'drizzle-orm';
import { arenaFriend, arenaUser } from '@server/database/schema';
import {
  getLevelTitleInfo,
  type FriendItem,
  type FriendsResponse,
  type LeaderboardEntry,
  type LeaderboardResponse,
  type PublicProfileResponse,
  type RecentSolve,
  type UserSearchResponse,
} from '@shared/api.interface';
import { getLevelById } from '@shared/levels';
import { toIsoString } from './flag.service';
import { ArenaService } from './arena.service';
import { isGuestUserId } from './arena-identity';
import { decodeArenaText } from './payload-codec';

type ArenaUserRow = typeof arenaUser.$inferSelect;

@Injectable()
export class ArenaSocialService {
  constructor(
    @Inject(PG_DATABASE) private readonly db: PostgresJsDatabase,
    private readonly arenaService: ArenaService,
  ) {}

  private toFriendItem(user: ArenaUserRow, myId: string, isFriend: boolean): FriendItem {
    return {
      userId: user.userId,
      nickname: user.nickname,
      xp: user.xp,
      solvedCount: user.solvedCount,
      streakDays: user.streakDays,
      levelTitle: getLevelTitleInfo(user.xp).title,
      isMe: user.userId === myId,
      isFriend,
    };
  }

  private toLeaderboardEntry(
    user: ArenaUserRow,
    rank: number,
    myId: string,
    friendSet: Set<string>,
  ): LeaderboardEntry {
    return {
      rank,
      userId: user.userId,
      nickname: user.nickname,
      xp: user.xp,
      solvedCount: user.solvedCount,
      streakDays: user.streakDays,
      levelTitle: getLevelTitleInfo(user.xp).title,
      isMe: user.userId === myId,
      isFriend: friendSet.has(user.userId),
    };
  }

  private async getFriendIds(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ friendId: arenaFriend.friendId })
      .from(arenaFriend)
      .where(eq(arenaFriend.userId, userId));
    return rows.map((row) => row.friendId);
  }

  async getLeaderboard(userId: string, scopeRaw: string | undefined): Promise<LeaderboardResponse> {
    const me = await this.arenaService.ensureUser(userId);
    const scope: 'global' | 'friends' = scopeRaw === 'friends' ? 'friends' : 'global';
    const viewerIsGuest = isGuestUserId(userId);
    const friendIds = await this.getFriendIds(userId);
    const friendSet = new Set(friendIds);

    let users: ArenaUserRow[];
    let totalUsers: number;

    if (scope === 'friends') {
      const ids = [userId, ...friendIds];
      users = await this.db
        .select()
        .from(arenaUser)
        .where(and(inArray(arenaUser.userId, ids), notLike(arenaUser.userId, 'guest:%')))
        .orderBy(desc(arenaUser.xp), desc(arenaUser.solvedCount))
        .limit(100);
      totalUsers = users.length;
    } else {
      users = await this.db
        .select()
        .from(arenaUser)
        .where(notLike(arenaUser.userId, 'guest:%'))
        .orderBy(desc(arenaUser.xp), desc(arenaUser.solvedCount))
        .limit(100);
      const countRows = await this.db
        .select({ total: count() })
        .from(arenaUser)
        .where(notLike(arenaUser.userId, 'guest:%'));
      totalUsers = Number(countRows[0]?.total ?? 0);
    }

    const entries = users.map((user, index) =>
      this.toLeaderboardEntry(user, index + 1, userId, friendSet),
    );
    let myRank = entries.find((entry) => entry.isMe) ?? null;
    if (!myRank && !viewerIsGuest) {
      const rank = await this.computeRank(me);
      myRank = this.toLeaderboardEntry(me, rank, userId, friendSet);
    }
    return { scope, entries, myRank, totalUsers };
  }

  private async computeRank(me: ArenaUserRow): Promise<number> {
    const rows = await this.db
      .select({ ahead: count() })
      .from(arenaUser)
      .where(
        and(
          notLike(arenaUser.userId, 'guest:%'),
          or(
            gt(arenaUser.xp, me.xp),
            and(eq(arenaUser.xp, me.xp), gt(arenaUser.solvedCount, me.solvedCount)),
          ),
        ),
      );
    return Number(rows[0]?.ahead ?? 0) + 1;
  }

  async getFriends(userId: string): Promise<FriendsResponse> {
    const me = await this.arenaService.ensureUser(userId);
    const friendIds = await this.getFriendIds(userId);
    const users =
      friendIds.length > 0
        ? await this.db
            .select()
            .from(arenaUser)
            .where(inArray(arenaUser.userId, friendIds))
            .orderBy(desc(arenaUser.xp), desc(arenaUser.solvedCount))
        : [];
    return {
      friends: users.map((user) => this.toFriendItem(user, userId, true)),
      myStats: this.toFriendItem(me, userId, false),
    };
  }

  async addFriend(userId: string, friendId: string): Promise<FriendsResponse> {
    const targetId = friendId.trim();
    if (!targetId || targetId === userId) {
      throw new BadRequestException('不能添加自己为好友');
    }
    await this.arenaService.ensureUser(userId);
    const target = await this.db
      .select()
      .from(arenaUser)
      .where(eq(arenaUser.userId, targetId))
      .limit(1);
    if (target.length === 0) throw new NotFoundException('用户不存在');
    await this.db
      .insert(arenaFriend)
      .values({ userId, friendId: targetId })
      .onConflictDoNothing();
    return this.getFriends(userId);
  }

  async removeFriend(userId: string, friendId: string): Promise<FriendsResponse> {
    await this.db
      .delete(arenaFriend)
      .where(and(eq(arenaFriend.userId, userId), eq(arenaFriend.friendId, friendId)));
    return this.getFriends(userId);
  }

  async searchUsers(userId: string, query: string | undefined): Promise<UserSearchResponse> {
    const keyword = decodeArenaText(query ?? '').trim();
    if (!keyword) return { users: [] };
    await this.arenaService.ensureUser(userId);
    const friendSet = new Set(await this.getFriendIds(userId));
    const safeKeyword = keyword.replace(/[%_]/g, '');
    const pattern = `%${safeKeyword}%`;
    const users = await this.db
      .select()
      .from(arenaUser)
      .where(
        and(
          notLike(arenaUser.userId, 'guest:%'),
          or(ilike(arenaUser.nickname, pattern), eq(arenaUser.userId, keyword)),
        ),
      )
      .orderBy(desc(arenaUser.xp))
      .limit(10);
    return {
      users: users.map((user) => this.toFriendItem(user, userId, friendSet.has(user.userId))),
    };
  }

  async getPublicProfile(viewerId: string, targetId: string): Promise<PublicProfileResponse> {
    await this.arenaService.ensureUser(viewerId);
    const targetRows = await this.db
      .select()
      .from(arenaUser)
      .where(eq(arenaUser.userId, targetId))
      .limit(1);
    if (targetRows.length === 0) throw new NotFoundException('用户不存在');
    const target = targetRows[0];

    const progressRows = await this.arenaService.getProgressRows(targetId);
    const wrongStats = await this.arenaService.getWrongStats(targetId);
    const profile = await this.arenaService.buildProfile(target, progressRows);
    const achievements = this.arenaService.buildAchievements(target, progressRows, wrongStats);

    const solvedRows = progressRows
      .filter((item) => item.solved)
      .sort((a, b) => (b.solvedAt?.getTime() ?? 0) - (a.solvedAt?.getTime() ?? 0))
      .slice(0, 10);
    const recentSolves: RecentSolve[] = [];
    for (const row of solvedRows) {
      const level = getLevelById(row.levelId);
      if (!level) continue;
      recentSolves.push({
        levelId: row.levelId,
        levelTitle: level.title,
        tier: level.tier,
        score: row.score,
        solvedAt: toIsoString(row.solvedAt) ?? '',
      });
    }

    const friendRows = await this.db
      .select({ id: arenaFriend.id })
      .from(arenaFriend)
      .where(and(eq(arenaFriend.userId, viewerId), eq(arenaFriend.friendId, targetId)))
      .limit(1);

    return {
      profile,
      achievements,
      recentSolves,
      isMe: viewerId === targetId,
      isFriend: friendRows.length > 0,
    };
  }
}
