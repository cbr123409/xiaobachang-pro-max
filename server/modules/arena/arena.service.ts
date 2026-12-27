import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { and, count, eq, gt, notLike, or, sql } from 'drizzle-orm';
import { arenaAttempt, arenaDaily, arenaFriend, arenaProgress, arenaState, arenaUser } from '@server/database/schema';
import {
  ACHIEVEMENT_DEFS,
  getLevelTitleInfo,
  type Achievement,
  type ArenaCallResponse,
  type CertificateResponse,
  type DailyInfo,
  type HintResponse,
  type LevelDetailResponse,
  type LevelListItem,
  type LevelProgress,
  type LevelsResponse,
  type LevelTier,
  type MeResponse,
  type MergeGuestResponse,
  type ProfileAckResponse,
  type SubmitFlagResponse,
  type UserProfileSummary,
  type WrongBookItem,
  type WrongBookResponse,
} from '@shared/api.interface';
import {
  ALL_LEVELS,
  TOTAL_LEVELS,
  getLevelById,
  getNextLevelId,
  getPrevLevelId,
  getTierLevelIds,
} from '@shared/levels';
import { ARENA_HANDLERS } from './engine';
import {
  DAILY_BONUS_XP,
  addDays,
  buildCertificateCode,
  generateFlag,
  getShanghaiDate,
  pickDailyLevelId,
  toIsoString,
  verifyFlag,
} from './flag.service';
import type { ArenaCallDto } from './arena.dto';
import { isGuestUserId, toGuestUserId } from './arena-identity';
import { decodeArenaInput } from './payload-codec';
import { readRecord } from './engine/state';

type ArenaUserRow = typeof arenaUser.$inferSelect;
type ArenaProgressRow = typeof arenaProgress.$inferSelect;

interface WrongStat {
  wrongCount: number;
  lastWrongAt: string;
}

const STATEFUL_LEVEL_IDS = new Set([
  'novice-05-ratelimit',
  'advanced-03-xss',
  'advanced-06-upload',
  'boss-04-coupon',
]);

function earliestDate(
  left: Date | null | undefined,
  right: Date | null | undefined,
): Date | null {
  const leftTime = left ? left.getTime() : null;
  const rightTime = right ? right.getTime() : null;
  if (leftTime === null && rightTime === null) return null;
  if (leftTime === null) return new Date(rightTime as number);
  if (rightTime === null) return new Date(leftTime);
  return new Date(Math.min(leftTime, rightTime));
}

@Injectable()
export class ArenaService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  async ensureUser(userId: string): Promise<ArenaUserRow> {
    const existing = await this.db
      .select()
      .from(arenaUser)
      .where(eq(arenaUser.userId, userId))
      .limit(1);
    if (existing.length > 0) return existing[0];

    const isGuest = isGuestUserId(userId);
    const suffixRaw = isGuest
      ? userId.replace('guest:', '').replace(/[^A-Za-z0-9]/g, '').slice(-4).toUpperCase()
      : userId.slice(-4).padStart(4, '0');
    const suffix = suffixRaw || '0000';
    await this.db
      .insert(arenaUser)
      .values({ userId, nickname: `${isGuest ? '游客' : '白帽'}${suffix}` })
      .onConflictDoNothing();

    const created = await this.db
      .select()
      .from(arenaUser)
      .where(eq(arenaUser.userId, userId))
      .limit(1);
    if (created.length === 0) throw new NotFoundException('用户档案创建失败');
    return created[0];
  }

  async getProgressRows(userId: string): Promise<ArenaProgressRow[]> {
    return this.db.select().from(arenaProgress).where(eq(arenaProgress.userId, userId));
  }

  async getWrongStats(userId: string): Promise<Map<string, WrongStat>> {
    const rows = await this.db
      .select({
        levelId: arenaAttempt.levelId,
        wrongCount: count(),
        lastWrongAt: sql<string | null>`max(${arenaAttempt.createdAt})`,
      })
      .from(arenaAttempt)
      .where(and(eq(arenaAttempt.userId, userId), eq(arenaAttempt.correct, false)))
      .groupBy(arenaAttempt.levelId);

    const map = new Map<string, WrongStat>();
    for (const row of rows) {
      map.set(row.levelId, {
        wrongCount: Number(row.wrongCount),
        lastWrongAt: toIsoString(row.lastWrongAt) ?? new Date().toISOString(),
      });
    }
    return map;
  }

  private async getRank(user: ArenaUserRow): Promise<number> {
    const rows = await this.db
      .select({ ahead: count() })
      .from(arenaUser)
      .where(
        and(
          notLike(arenaUser.userId, 'guest:%'),
          or(
            gt(arenaUser.xp, user.xp),
            and(eq(arenaUser.xp, user.xp), gt(arenaUser.solvedCount, user.solvedCount)),
          ),
        ),
      );
    return Number(rows[0]?.ahead ?? 0) + 1;
  }

  private toLevelProgress(
    levelId: string,
    row: ArenaProgressRow | undefined,
    wrong?: WrongStat,
  ): LevelProgress {
    if (!row) {
      return {
        levelId,
        solved: false,
        score: 0,
        hintsUsed: 0,
        attempts: 0,
        mastered: false,
        solvedAt: null,
        wrongCount: wrong?.wrongCount ?? 0,
      };
    }
    return {
      levelId,
      solved: row.solved,
      score: row.score,
      hintsUsed: row.hintsUsed,
      attempts: row.attempts,
      mastered: row.mastered,
      solvedAt: toIsoString(row.solvedAt),
      wrongCount: wrong?.wrongCount ?? 0,
    };
  }

  async buildProfile(
    user: ArenaUserRow,
    progressRows: ArenaProgressRow[],
  ): Promise<UserProfileSummary> {
    const solvedRows = progressRows.filter((item) => item.solved);
    const titleInfo = getLevelTitleInfo(user.xp);
    const isGuest = isGuestUserId(user.userId);
    const rank = isGuest ? null : await this.getRank(user);
    return {
      userId: user.userId,
      isGuest,
      nickname: user.nickname,
      xp: user.xp,
      solvedCount: solvedRows.length,
      totalLevels: TOTAL_LEVELS,
      masteredCount: progressRows.filter((item) => item.mastered).length,
      hintsUsed: user.hintsUsed,
      streakDays: user.streakDays,
      longestStreak: user.longestStreak,
      dailyCompletedCount: user.dailyCompletedCount,
      levelIndex: titleInfo.index,
      levelTitle: titleInfo.title,
      nextLevelTitle: titleInfo.nextTitle,
      nextLevelXp: titleInfo.nextMinXp,
      levelProgressPercent: titleInfo.progressPercent,
      rank,
      lastSolveDate: user.lastSolveDate ?? null,
      warmupDone: user.warmupDone,
      beginnerMode: user.beginnerMode,
    };
  }

  buildAchievements(
    user: ArenaUserRow,
    progressRows: ArenaProgressRow[],
    wrongStats: Map<string, WrongStat>,
  ): Achievement[] {
    const solvedIds = new Set(
      progressRows.filter((item) => item.solved).map((item) => item.levelId),
    );
    const noHintSolved = progressRows.filter(
      (item) => item.solved && item.hintsUsed === 0,
    ).length;
    const tierProgress = (tier: LevelTier): { done: number; total: number } => {
      const ids = getTierLevelIds(tier);
      return { done: ids.filter((id) => solvedIds.has(id)).length, total: ids.length };
    };
    const novice = tierProgress('novice');
    const advanced = tierProgress('advanced');
    const boss = tierProgress('boss');
    const wrongIds = Array.from(wrongStats.keys());
    const wrongCleared =
      wrongIds.length > 0 && wrongIds.every((id) => solvedIds.has(id));

    const states: Record<string, { unlocked: boolean; progressText: string | null }> = {
      first_blood: { unlocked: solvedIds.size >= 1, progressText: `${Math.min(solvedIds.size, 1)}/1` },
      novice_graduate: { unlocked: novice.done === novice.total, progressText: `${novice.done}/${novice.total}` },
      lab_regular: { unlocked: advanced.done === advanced.total, progressText: `${advanced.done}/${advanced.total}` },
      boss_slayer: { unlocked: boss.done === boss.total, progressText: `${boss.done}/${boss.total}` },
      no_hint_hero: { unlocked: noHintSolved >= 5, progressText: `${Math.min(noHintSolved, 5)}/5` },
      streak_3: { unlocked: user.longestStreak >= 3, progressText: `${Math.min(user.longestStreak, 3)}/3 天` },
      streak_7: { unlocked: user.longestStreak >= 7, progressText: `${Math.min(user.longestStreak, 7)}/7 天` },
      daily_5: { unlocked: user.dailyCompletedCount >= 5, progressText: `${Math.min(user.dailyCompletedCount, 5)}/5` },
      all_clear: { unlocked: solvedIds.size >= TOTAL_LEVELS, progressText: `${solvedIds.size}/${TOTAL_LEVELS}` },
      wrongbook_clear: {
        unlocked: wrongCleared,
        progressText:
          wrongIds.length === 0
            ? '暂无错题'
            : `${wrongIds.filter((id) => solvedIds.has(id)).length}/${wrongIds.length}`,
      },
    };

    return ACHIEVEMENT_DEFS.map((def) => ({
      ...def,
      unlocked: states[def.id]?.unlocked ?? false,
      unlockedAt: null,
      progressText: states[def.id]?.progressText ?? null,
    }));
  }

  private async buildDailyInfo(user: ArenaUserRow): Promise<DailyInfo> {
    const date = getShanghaiDate();
    const levelId = pickDailyLevelId(date);
    const rows = await this.db
      .select({ id: arenaDaily.id })
      .from(arenaDaily)
      .where(and(eq(arenaDaily.dailyDate, date), eq(arenaDaily.userId, user.userId)))
      .limit(1);
    return {
      date,
      levelId,
      completed: rows.length > 0,
      streak: user.streakDays,
      totalCompleted: user.dailyCompletedCount,
      bonusXp: DAILY_BONUS_XP,
    };
  }

  async getMe(userId: string): Promise<MeResponse> {
    const user = await this.ensureUser(userId);
    const progressRows = await this.getProgressRows(userId);
    const wrongStats = await this.getWrongStats(userId);
    const profile = await this.buildProfile(user, progressRows);
    const achievements = this.buildAchievements(user, progressRows, wrongStats);
    const daily = await this.buildDailyInfo(user);
    return { profile, achievements, daily };
  }

  async updateNickname(userId: string, nickname: string): Promise<{ profile: UserProfileSummary }> {
    const clean = nickname.trim();
    if (clean.length < 2 || clean.length > 16) {
      throw new BadRequestException('昵称长度需为 2-16 个字符');
    }
    const user = await this.ensureUser(userId);
    const updated = await this.db
      .update(arenaUser)
      .set({ nickname: clean, updatedAt: new Date(), updatedBy: userId })
      .where(eq(arenaUser.id, user.id))
      .returning();
    if (updated.length === 0) throw new NotFoundException('用户档案不存在');
    const progressRows = await this.getProgressRows(userId);
    const profile = await this.buildProfile(updated[0], progressRows);
    return { profile };
  }

  async completeWarmup(userId: string): Promise<ProfileAckResponse> {
    const user = await this.ensureUser(userId);
    const updated = await this.db
      .update(arenaUser)
      .set({ warmupDone: true, updatedAt: new Date(), updatedBy: userId })
      .where(eq(arenaUser.id, user.id))
      .returning();
    if (updated.length === 0) throw new NotFoundException('用户档案不存在');
    const progressRows = await this.getProgressRows(userId);
    const profile = await this.buildProfile(updated[0], progressRows);
    return { profile };
  }

  async updateMode(userId: string, beginnerMode: boolean): Promise<ProfileAckResponse> {
    const user = await this.ensureUser(userId);
    const updated = await this.db
      .update(arenaUser)
      .set({ beginnerMode, updatedAt: new Date(), updatedBy: userId })
      .where(eq(arenaUser.id, user.id))
      .returning();
    if (updated.length === 0) throw new NotFoundException('用户档案不存在');
    const progressRows = await this.getProgressRows(userId);
    const profile = await this.buildProfile(updated[0], progressRows);
    return { profile };
  }

  async getLevels(userId: string): Promise<LevelsResponse> {
    const user = await this.ensureUser(userId);
    const progressRows = await this.getProgressRows(userId);
    const wrongStats = await this.getWrongStats(userId);
    const progressMap = new Map<string, ArenaProgressRow>();
    for (const row of progressRows) progressMap.set(row.levelId, row);

    const levels: LevelListItem[] = ALL_LEVELS.map((level) => ({
      ...level,
      progress: this.toLevelProgress(level.id, progressMap.get(level.id), wrongStats.get(level.id)),
    }));
    const profile = await this.buildProfile(user, progressRows);
    const achievements = this.buildAchievements(user, progressRows, wrongStats);
    const daily = await this.buildDailyInfo(user);
    return { levels, profile, achievements, daily };
  }

  async getLevelDetail(userId: string, levelId: string): Promise<LevelDetailResponse> {
    const level = getLevelById(levelId);
    if (!level) throw new NotFoundException('关卡不存在');
    await this.ensureUser(userId);
    const rows = await this.db
      .select()
      .from(arenaProgress)
      .where(and(eq(arenaProgress.userId, userId), eq(arenaProgress.levelId, levelId)))
      .limit(1);
    const wrongRows = await this.db
      .select({ wrongCount: count() })
      .from(arenaAttempt)
      .where(
        and(
          eq(arenaAttempt.userId, userId),
          eq(arenaAttempt.levelId, levelId),
          eq(arenaAttempt.correct, false),
        ),
      );
    const wrongCount = Number(wrongRows[0]?.wrongCount ?? 0);
    return {
      level,
      progress: this.toLevelProgress(levelId, rows[0], {
        wrongCount,
        lastWrongAt: '',
      }),
      nextLevelId: getNextLevelId(levelId),
      prevLevelId: getPrevLevelId(levelId),
    };
  }

  private async loadEngineState(userId: string, levelId: string): Promise<Record<string, unknown>> {
    if (!STATEFUL_LEVEL_IDS.has(levelId)) return {};
    const rows = await this.db
      .select({ state: arenaState.state })
      .from(arenaState)
      .where(and(eq(arenaState.userId, userId), eq(arenaState.levelId, levelId)))
      .limit(1);
    return readRecord(rows[0]?.state);
  }

  private async saveEngineState(
    userId: string,
    levelId: string,
    state: Record<string, unknown>,
  ): Promise<void> {
    await this.db
      .insert(arenaState)
      .values({ userId, levelId, state })
      .onConflictDoUpdate({
        target: [arenaState.userId, arenaState.levelId],
        set: { state, updatedAt: new Date(), updatedBy: userId },
      });
  }

  async callArena(userId: string, levelId: string, dto: ArenaCallDto): Promise<ArenaCallResponse> {
    const level = getLevelById(levelId);
    if (!level) throw new NotFoundException('关卡不存在');
    const handler = ARENA_HANDLERS[levelId];
    if (!handler) throw new NotFoundException('关卡环境不存在');
    const flag = generateFlag(userId, levelId);
    const input = decodeArenaInput(dto.input);
    const state = await this.loadEngineState(userId, levelId);
    const before = JSON.stringify(state);
    const result = handler(dto.action || 'default', input, { userId, flag, state });
    if (JSON.stringify(state) !== before) {
      await this.saveEngineState(userId, levelId, state);
    }
    return {
      status: result.status,
      headers: result.headers ?? {},
      body: result.body,
      output: result.output,
      success: result.solved === true,
      flag: result.solved ? flag : undefined,
      message: result.message,
      meta: result.meta,
    };
  }

  async requestHint(userId: string, levelId: string): Promise<HintResponse> {
    const level = getLevelById(levelId);
    if (!level) throw new NotFoundException('关卡不存在');
    const user = await this.ensureUser(userId);
    const rows = await this.db
      .select()
      .from(arenaProgress)
      .where(and(eq(arenaProgress.userId, userId), eq(arenaProgress.levelId, levelId)))
      .limit(1);
    const current = rows[0];
    const hintsRevealed = current?.hintsUsed ?? 0;
    if (hintsRevealed >= level.hints.length) {
      throw new BadRequestException('本关提示已全部解锁');
    }
    const hint = level.hints[hintsRevealed];

    let updatedRow: ArenaProgressRow;
    if (current) {
      const updated = await this.db
        .update(arenaProgress)
        .set({ hintsUsed: hintsRevealed + 1, updatedAt: new Date(), updatedBy: userId })
        .where(eq(arenaProgress.id, current.id))
        .returning();
      updatedRow = updated[0];
    } else {
      const inserted = await this.db
        .insert(arenaProgress)
        .values({ userId, levelId, hintsUsed: 1 })
        .returning();
      updatedRow = inserted[0];
    }

    await this.db
      .update(arenaUser)
      .set({ hintsUsed: user.hintsUsed + 1, updatedAt: new Date(), updatedBy: userId })
      .where(eq(arenaUser.id, user.id));

    return {
      hint: hint.text,
      hintIndex: hintsRevealed,
      hintsRevealed: hintsRevealed + 1,
      penalty: hint.penalty,
      progress: this.toLevelProgress(levelId, updatedRow),
    };
  }

  async submitFlag(userId: string, levelId: string, flagInput: string): Promise<SubmitFlagResponse> {
    const level = getLevelById(levelId);
    if (!level) throw new NotFoundException('关卡不存在');
    const user = await this.ensureUser(userId);
    const submitted = flagInput.trim().slice(0, 256);
    const correct = verifyFlag(userId, levelId, submitted);
    const now = new Date();
    const today = getShanghaiDate(now);
    const yesterday = addDays(today, -1);
    const dailyLevelId = pickDailyLevelId(today);

    await this.db.insert(arenaAttempt).values({ userId, levelId, submitted, correct });

    const existingRows = await this.db
      .select()
      .from(arenaProgress)
      .where(and(eq(arenaProgress.userId, userId), eq(arenaProgress.levelId, levelId)))
      .limit(1);
    const existing = existingRows[0];

    if (!correct) {
      let progressRow: ArenaProgressRow;
      if (existing) {
        const updated = await this.db
          .update(arenaProgress)
          .set({ attempts: existing.attempts + 1, updatedAt: now, updatedBy: userId })
          .where(eq(arenaProgress.id, existing.id))
          .returning();
        progressRow = updated[0];
      } else {
        const inserted = await this.db
          .insert(arenaProgress)
          .values({ userId, levelId, attempts: 1 })
          .returning();
        progressRow = inserted[0];
      }
      const progressRows = await this.getProgressRows(userId);
      const wrongStats = await this.getWrongStats(userId);
      const profile = await this.buildProfile(user, progressRows);
      const achievements = this.buildAchievements(user, progressRows, wrongStats);
      return {
        correct: false,
        firstSolve: false,
        scoreAwarded: 0,
        totalXp: user.xp,
        message: 'flag 不正确，再检查一下你的利用链和响应细节。',
        level,
        progress: this.toLevelProgress(levelId, progressRow, wrongStats.get(levelId)),
        profile,
        achievements,
        newlyUnlocked: [],
        dailyCompleted: false,
        levelUpTitle: null,
      };
    }

    if (existing?.solved) {
      const progressRows = await this.getProgressRows(userId);
      const wrongStats = await this.getWrongStats(userId);
      const profile = await this.buildProfile(user, progressRows);
      const achievements = this.buildAchievements(user, progressRows, wrongStats);
      return {
        correct: true,
        firstSolve: false,
        scoreAwarded: 0,
        totalXp: user.xp,
        message: '这关你已经通关过了，可以去挑战下一关，或者标记「已掌握」。',
        level,
        progress: this.toLevelProgress(levelId, existing, wrongStats.get(levelId)),
        profile,
        achievements,
        newlyUnlocked: [],
        dailyCompleted: false,
        levelUpTitle: null,
      };
    }

    const beforeProgressRows = await this.getProgressRows(userId);
    const beforeWrongStats = await this.getWrongStats(userId);
    const beforeAchievements = this.buildAchievements(user, beforeProgressRows, beforeWrongStats);
    const beforeTitle = getLevelTitleInfo(user.xp).title;

    const hintsUsed = existing?.hintsUsed ?? 0;
    const penalty = level.hints.slice(0, hintsUsed).reduce((sum, item) => sum + item.penalty, 0);
    const levelScore = Math.max(Math.round(level.xp * 0.3), level.xp - penalty);

    let streakDays = user.streakDays;
    if (user.lastSolveDate === today) {
      streakDays = user.streakDays;
    } else if (user.lastSolveDate === yesterday) {
      streakDays = user.streakDays + 1;
    } else {
      streakDays = 1;
    }
    const longestStreak = Math.max(user.longestStreak, streakDays);

    const outcome = await this.db.transaction(async (tx) => {
      let dailyCompleted = false;
      if (levelId === dailyLevelId) {
        const inserted = await tx
          .insert(arenaDaily)
          .values({ dailyDate: today, userId, levelId, bonusXp: DAILY_BONUS_XP })
          .onConflictDoNothing()
          .returning({ id: arenaDaily.id });
        dailyCompleted = inserted.length > 0;
      }
      const bonusXp = dailyCompleted ? DAILY_BONUS_XP : 0;
      const newXp = user.xp + levelScore + bonusXp;

      const updatedUsers = await tx
        .update(arenaUser)
        .set({
          xp: newXp,
          solvedCount: user.solvedCount + 1,
          streakDays,
          longestStreak,
          lastSolveDate: today,
          dailyCompletedCount: user.dailyCompletedCount + (dailyCompleted ? 1 : 0),
          updatedAt: now,
          updatedBy: userId,
        })
        .where(eq(arenaUser.id, user.id))
        .returning();

      let progressRow: ArenaProgressRow;
      if (existing) {
        const updated = await tx
          .update(arenaProgress)
          .set({
            solved: true,
            score: levelScore,
            attempts: existing.attempts + 1,
            solvedAt: now,
            updatedAt: now,
            updatedBy: userId,
          })
          .where(eq(arenaProgress.id, existing.id))
          .returning();
        progressRow = updated[0];
      } else {
        const inserted = await tx
          .insert(arenaProgress)
          .values({ userId, levelId, solved: true, score: levelScore, attempts: 1, solvedAt: now })
          .returning();
        progressRow = inserted[0];
      }
      return { updatedUser: updatedUsers[0], progressRow, dailyCompleted, bonusXp };
    });

    const progressRows = await this.getProgressRows(userId);
    const wrongStats = await this.getWrongStats(userId);
    const profile = await this.buildProfile(outcome.updatedUser, progressRows);
    const achievements = this.buildAchievements(outcome.updatedUser, progressRows, wrongStats);
    const newlyUnlocked = achievements.filter((item) => {
      const before = beforeAchievements.find((old) => old.id === item.id);
      return item.unlocked && !before?.unlocked;
    });
    const afterTitle = getLevelTitleInfo(outcome.updatedUser.xp).title;
    const levelUpTitle = afterTitle !== beforeTitle ? afterTitle : null;

    return {
      correct: true,
      firstSolve: true,
      scoreAwarded: levelScore + outcome.bonusXp,
      totalXp: outcome.updatedUser.xp,
      message: outcome.dailyCompleted
        ? `通关成功！+${levelScore} XP，每日挑战额外 +${outcome.bonusXp} XP`
        : `通关成功！+${levelScore} XP`,
      level,
      progress: this.toLevelProgress(levelId, outcome.progressRow, wrongStats.get(levelId)),
      profile,
      achievements,
      newlyUnlocked,
      dailyCompleted: outcome.dailyCompleted,
      levelUpTitle,
    };
  }

  async setMastered(userId: string, levelId: string, mastered: boolean): Promise<{ progress: LevelProgress }> {
    const level = getLevelById(levelId);
    if (!level) throw new NotFoundException('关卡不存在');
    await this.ensureUser(userId);
    const rows = await this.db
      .select()
      .from(arenaProgress)
      .where(and(eq(arenaProgress.userId, userId), eq(arenaProgress.levelId, levelId)))
      .limit(1);

    let row: ArenaProgressRow;
    if (rows[0]) {
      const updated = await this.db
        .update(arenaProgress)
        .set({ mastered, updatedAt: new Date(), updatedBy: userId })
        .where(eq(arenaProgress.id, rows[0].id))
        .returning();
      row = updated[0];
    } else {
      const inserted = await this.db
        .insert(arenaProgress)
        .values({ userId, levelId, mastered })
        .returning();
      row = inserted[0];
    }
    const wrongStats = await this.getWrongStats(userId);
    return { progress: this.toLevelProgress(levelId, row, wrongStats.get(levelId)) };
  }

  async getWrongBook(userId: string): Promise<WrongBookResponse> {
    const wrongStats = await this.getWrongStats(userId);
    const progressRows = await this.getProgressRows(userId);
    const solvedSet = new Set(
      progressRows.filter((item) => item.solved).map((item) => item.levelId),
    );
    const items: WrongBookItem[] = [];
    for (const [levelId, stat] of wrongStats) {
      const level = getLevelById(levelId);
      if (!level) continue;
      items.push({
        level,
        wrongCount: stat.wrongCount,
        lastWrongAt: stat.lastWrongAt,
        solved: solvedSet.has(levelId),
      });
    }
    items.sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt));
    return { items };
  }

  async getCertificate(userId: string): Promise<CertificateResponse> {
    const user = await this.ensureUser(userId);
    const progressRows = await this.getProgressRows(userId);
    const solvedRows = progressRows.filter((item) => item.solved);
    const eligible = solvedRows.length >= TOTAL_LEVELS;
    const latestSolvedAt = solvedRows.reduce((max, item) => {
      const time = item.solvedAt ? item.solvedAt.getTime() : 0;
      return Math.max(max, time);
    }, 0);
    const averageScore =
      solvedRows.length > 0
        ? Math.round(solvedRows.reduce((sum, item) => sum + item.score, 0) / solvedRows.length)
        : 0;
    return {
      eligible,
      nickname: user.nickname,
      solvedCount: solvedRows.length,
      totalLevels: TOTAL_LEVELS,
      xp: user.xp,
      issuedAt: eligible && latestSolvedAt > 0 ? new Date(latestSolvedAt).toISOString() : null,
      code: eligible ? buildCertificateCode(userId) : null,
      averageScore,
    };
  }

  async mergeGuestProgress(
    targetUserId: string,
    rawGuestId: string,
  ): Promise<MergeGuestResponse> {
    if (isGuestUserId(targetUserId)) {
      throw new BadRequestException('请先登录后再合并游客进度');
    }
    const guestId = toGuestUserId(rawGuestId);
    if (!guestId) throw new BadRequestException('游客标识无效');
    const target = await this.ensureUser(targetUserId);
    const guestRows = await this.db
      .select()
      .from(arenaUser)
      .where(eq(arenaUser.userId, guestId))
      .limit(1);
    if (guestRows.length === 0) {
      const progressRows = await this.getProgressRows(targetUserId);
      const profile = await this.buildProfile(target, progressRows);
      return { merged: false, mergedLevels: 0, profile };
    }
    const guest = guestRows[0];
    const now = new Date();

    const mergedLevels = await this.db.transaction(async (tx) => {
      const guestProgressRows = await tx
        .select()
        .from(arenaProgress)
        .where(eq(arenaProgress.userId, guestId));
      const targetProgressRows = await tx
        .select()
        .from(arenaProgress)
        .where(eq(arenaProgress.userId, targetUserId));
      const targetMap = new Map<string, ArenaProgressRow>();
      for (const row of targetProgressRows) targetMap.set(row.levelId, row);

      let transferredLevels = 0;
      let transferredScore = 0;

      for (const guestRow of guestProgressRows) {
        const targetRow = targetMap.get(guestRow.levelId);
        const targetSolved = targetRow?.solved ?? false;
        const levelSolved = targetSolved || guestRow.solved;
        if (guestRow.solved && !targetSolved) {
          transferredLevels += 1;
          transferredScore += guestRow.score;
        }
        const score = Math.max(targetRow?.score ?? 0, guestRow.score);
        const hintsUsed = targetSolved ? (targetRow?.hintsUsed ?? 0) : guestRow.hintsUsed;
        const attempts = (targetRow?.attempts ?? 0) + guestRow.attempts;
        const mastered = (targetRow?.mastered ?? false) || guestRow.mastered;
        const solvedAt = levelSolved ? earliestDate(targetRow?.solvedAt, guestRow.solvedAt) : null;

        if (targetRow) {
          await tx
            .update(arenaProgress)
            .set({
              solved: levelSolved,
              score,
              hintsUsed,
              attempts,
              mastered,
              solvedAt,
              updatedAt: now,
              updatedBy: targetUserId,
            })
            .where(eq(arenaProgress.id, targetRow.id));
        } else {
          await tx.insert(arenaProgress).values({
            userId: targetUserId,
            levelId: guestRow.levelId,
            solved: levelSolved,
            score,
            hintsUsed,
            attempts,
            mastered,
            solvedAt,
          });
        }
      }

      const guestDailyRows = await tx
        .select()
        .from(arenaDaily)
        .where(eq(arenaDaily.userId, guestId));
      let insertedDailyCount = 0;
      let transferredBonus = 0;
      for (const dailyRow of guestDailyRows) {
        const inserted = await tx
          .insert(arenaDaily)
          .values({
            dailyDate: dailyRow.dailyDate,
            userId: targetUserId,
            levelId: dailyRow.levelId,
            bonusXp: dailyRow.bonusXp,
          })
          .onConflictDoNothing()
          .returning({ id: arenaDaily.id });
        if (inserted.length > 0) {
          insertedDailyCount += 1;
          transferredBonus += dailyRow.bonusXp;
        }
      }

      await tx
        .update(arenaAttempt)
        .set({ userId: targetUserId })
        .where(eq(arenaAttempt.userId, guestId));

      const guestFriends = await tx
        .select()
        .from(arenaFriend)
        .where(eq(arenaFriend.userId, guestId));
      for (const friendRow of guestFriends) {
        if (friendRow.friendId === targetUserId) continue;
        await tx
          .insert(arenaFriend)
          .values({ userId: targetUserId, friendId: friendRow.friendId })
          .onConflictDoNothing();
      }
      await tx.delete(arenaFriend).where(eq(arenaFriend.friendId, guestId));
      await tx.delete(arenaFriend).where(eq(arenaFriend.userId, guestId));
      await tx.delete(arenaState).where(eq(arenaState.userId, guestId));
      await tx.delete(arenaDaily).where(eq(arenaDaily.userId, guestId));
      await tx.delete(arenaProgress).where(eq(arenaProgress.userId, guestId));
      await tx.delete(arenaUser).where(eq(arenaUser.userId, guestId));

      const mergedProgress = await tx
        .select({ solved: arenaProgress.solved })
        .from(arenaProgress)
        .where(eq(arenaProgress.userId, targetUserId));
      const solvedCount = mergedProgress.filter((item) => item.solved).length;

      let streakDays = target.streakDays;
      let lastSolveDate = target.lastSolveDate;
      if (
        guest.lastSolveDate &&
        (!target.lastSolveDate || guest.lastSolveDate > target.lastSolveDate)
      ) {
        streakDays = guest.streakDays;
        lastSolveDate = guest.lastSolveDate;
      }

      await tx
        .update(arenaUser)
        .set({
          xp: target.xp + transferredScore + transferredBonus,
          solvedCount,
          hintsUsed: target.hintsUsed + guest.hintsUsed,
          streakDays,
          longestStreak: Math.max(target.longestStreak, guest.longestStreak),
          lastSolveDate,
          dailyCompletedCount: target.dailyCompletedCount + insertedDailyCount,
          warmupDone: target.warmupDone || guest.warmupDone,
          updatedAt: now,
          updatedBy: targetUserId,
        })
        .where(eq(arenaUser.id, target.id));

      return transferredLevels;
    });

    const refreshed = await this.ensureUser(targetUserId);
    const progressRows = await this.getProgressRows(targetUserId);
    const profile = await this.buildProfile(refreshed, progressRows);
    return { merged: true, mergedLevels, profile };
  }

  async getDaily(userId: string): Promise<DailyInfo> {
    const user = await this.ensureUser(userId);
    return this.buildDailyInfo(user);
  }
}
