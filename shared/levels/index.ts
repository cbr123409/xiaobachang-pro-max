import type { LevelBeginnerGuide, LevelBookRef, LevelCore, LevelMeta, LevelTier } from '../api.interface';
import { LEVEL_TIERS } from '../api.interface';
import { LEVEL_BEGINNER_GUIDES } from './beginner-guides';
import { FALLBACK_WINDOWS_TIP, LEVEL_WINDOWS_TIPS } from './windows-tips';
import { FALLBACK_BOOK_REF, LEVEL_BOOK_REFS } from './book-refs';
import { noviceLevels } from './novice';
import { advancedLevels } from './advanced';
import { bossLevels } from './boss';

const FALLBACK_GUIDE: LevelBeginnerGuide = {
  analogy: '把这一关当成一次实验：先照着步骤操作，再回头看解析。',
  learnGoals: ['跟着步骤完成一次操作'],
  steps: [{ title: '按提示操作并提交 flag', detail: '不用写代码，照着界面上的积木和按钮来。' }],
  terms: ['flag'],
  gentleError: '别着急，回到目标界面看看提示，再试一次。',
  windowsTip: FALLBACK_WINDOWS_TIP,
};

const RAW_LEVELS: LevelCore[] = [...noviceLevels, ...advancedLevels, ...bossLevels].sort(
  (a, b) => a.order - b.order,
);

export const ALL_LEVELS: LevelMeta[] = RAW_LEVELS.map((level) => ({
  ...level,
  beginner: {
    ...(LEVEL_BEGINNER_GUIDES[level.id] ?? FALLBACK_GUIDE),
    windowsTip: LEVEL_WINDOWS_TIPS[level.id] ?? FALLBACK_WINDOWS_TIP,
  },
  bookRef: (LEVEL_BOOK_REFS[level.id] ?? FALLBACK_BOOK_REF) as LevelBookRef,
}));

export const TOTAL_LEVELS: number = ALL_LEVELS.length;

export const TOTAL_XP: number = ALL_LEVELS.reduce((sum, level) => sum + level.xp, 0);

export function getLevelById(id: string): LevelMeta | undefined {
  return ALL_LEVELS.find((level) => level.id === id);
}

export function getLevelsByTier(tier: LevelTier): LevelMeta[] {
  return ALL_LEVELS.filter((level) => level.tier === tier);
}

export function getTierLevelIds(tier: LevelTier): string[] {
  return getLevelsByTier(tier).map((level) => level.id);
}

export function getNextLevelId(levelId: string): string | null {
  const current = getLevelById(levelId);
  if (!current) return null;
  const next = ALL_LEVELS.find((level) => level.order === current.order + 1);
  return next ? next.id : null;
}

export function getPrevLevelId(levelId: string): string | null {
  const current = getLevelById(levelId);
  if (!current) return null;
  const prev = ALL_LEVELS.find((level) => level.order === current.order - 1);
  return prev ? prev.id : null;
}

export function getFirstUncompletedLevelId(solvedIds: string[]): string {
  const solved = new Set(solvedIds);
  const first = ALL_LEVELS.find((level) => !solved.has(level.id));
  return first ? first.id : ALL_LEVELS[0].id;
}

export { LEVEL_TIERS };
