/* 小靶场 Pro Max 前后端共享类型 */

/* ===== 关卡分区与类型 ===== */

export const LEVEL_TIERS = ['novice', 'advanced', 'boss'] as const;
export type LevelTier = (typeof LEVEL_TIERS)[number];

export const LEVEL_TIER_LABELS: Record<LevelTier, string> = {
  novice: '新手村',
  advanced: '进阶实验室',
  boss: 'Boss 挑战',
};

export const LEVEL_TIER_TAGLINES: Record<LevelTier, string> = {
  novice: '零基础起步 · 学会看懂请求与响应',
  advanced: '逐个击破最常见的 Web 漏洞',
  boss: '综合场景 · 组合利用与修复加固',
};

export const ARENA_KINDS = [
  'http',
  'login',
  'idor',
  'sql',
  'xss',
  'csrf',
  'ssrf',
  'upload',
  'traversal',
  'command',
  'jwt',
  'session',
  'logic',
  'headers',
  'fix',
] as const;
export type ArenaKind = (typeof ARENA_KINDS)[number];

export const ARENA_KIND_LABELS: Record<ArenaKind, string> = {
  http: 'HTTP 报文',
  login: '登录认证',
  idor: '越权访问',
  sql: 'SQL 注入',
  xss: 'XSS 跨站脚本',
  csrf: 'CSRF 跨站请求',
  ssrf: 'SSRF 服务端请求',
  upload: '文件上传',
  traversal: '路径穿越',
  command: '命令注入',
  jwt: 'JWT 令牌',
  session: '会话安全',
  logic: '业务逻辑',
  headers: '响应头加固',
  fix: '修复加固',
};

export const LEVEL_FILTERS = ['all', 'unsolved', 'solved', 'wrong', 'mastered'] as const;
export type LevelFilter = (typeof LEVEL_FILTERS)[number];

export const LEVEL_FILTER_LABELS: Record<LevelFilter, string> = {
  all: '全部',
  unsolved: '未通关',
  solved: '已通关',
  wrong: '错题本',
  mastered: '已掌握',
};

/* ===== 关卡元数据（前后端共享，不含 flag 规则） ===== */

export interface LevelHint {
  text: string;
  penalty: number;
}

export interface LevelWalkthrough {
  principle: string;
  requestExample: string;
  responseExample: string;
  whyItWorked: string;
  fix: string;
  fixCode: string;
  recap: string[];
}

export interface LevelStep {
  title: string;
  detail: string;
}

export interface LevelBeginnerGuide {
  analogy: string;
  learnGoals: string[];
  steps: LevelStep[];
  terms: string[];
  gentleError: string;
  /** Windows 零基础小贴士：本关对应的 Windows 10/11 实际操作或安全提醒 */
  windowsTip: string;
}

/** 关卡的《网安一本通》配套阅读章节 */
export interface LevelBookRef {
  chapter: string;
  chapterTitle: string;
  sections: string;
}

export interface LevelMeta {
  id: string;
  order: number;
  tier: LevelTier;
  kind: ArenaKind;
  title: string;
  subtitle: string;
  story: string;
  objective: string;
  knowledgePoints: string[];
  difficulty: number;
  xp: number;
  hints: LevelHint[];
  walkthrough: LevelWalkthrough;
  arenaTitle: string;
  arenaIntro: string;
  beginner: LevelBeginnerGuide;
  /** 对应《网安一本通》的章节，方便边看边练 */
  bookRef: LevelBookRef;
}

export type LevelCore = Omit<LevelMeta, 'beginner' | 'bookRef'>;

/* ===== 等级称号 ===== */

export interface LevelTitleRule {
  minXp: number;
  title: string;
}

export const LEVEL_TITLES: LevelTitleRule[] = [
  { minXp: 0, title: '键盘萌新' },
  { minXp: 150, title: '见习白帽' },
  { minXp: 450, title: '漏洞猎手' },
  { minXp: 900, title: '渗透先锋' },
  { minXp: 1600, title: '安全专家' },
  { minXp: 2600, title: '白帽宗师' },
];

export interface LevelTitleInfo {
  index: number;
  title: string;
  currentMinXp: number;
  nextTitle: string | null;
  nextMinXp: number | null;
  progressPercent: number;
}

export function getLevelTitleInfo(xp: number): LevelTitleInfo {
  let index = 0;
  for (let i = 0; i < LEVEL_TITLES.length; i += 1) {
    if (xp >= LEVEL_TITLES[i].minXp) index = i;
  }
  const current = LEVEL_TITLES[index];
  const next = LEVEL_TITLES[index + 1] ?? null;
  const span = next ? next.minXp - current.minXp : 1;
  const progressPercent = next
    ? Math.min(100, Math.round(((xp - current.minXp) / span) * 100))
    : 100;
  return {
    index: index + 1,
    title: current.title,
    currentMinXp: current.minXp,
    nextTitle: next ? next.title : null,
    nextMinXp: next ? next.minXp : null,
    progressPercent,
  };
}

/* ===== 成就 ===== */

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface Achievement extends AchievementDef {
  unlocked: boolean;
  unlockedAt: string | null;
  progressText: string | null;
}

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  { id: 'first_blood', name: '第一滴血', description: '通关任意 1 个关卡', icon: 'target' },
  { id: 'novice_graduate', name: '新手村毕业', description: '通关新手村全部 6 关', icon: 'flag' },
  { id: 'lab_regular', name: '实验室常客', description: '通关进阶实验室全部 8 关', icon: 'flask' },
  { id: 'boss_slayer', name: 'Boss 终结者', description: '通关 Boss 挑战全部 6 关', icon: 'crown' },
  { id: 'no_hint_hero', name: '裸考英雄', description: '至少 5 个关卡零提示通关', icon: 'zap' },
  { id: 'streak_3', name: '三日之约', description: '连续学习 3 天', icon: 'flame' },
  { id: 'streak_7', name: '七日不间断', description: '连续学习 7 天', icon: 'flame' },
  { id: 'daily_5', name: '每日打卡人', description: '完成 5 次每日挑战', icon: 'calendar' },
  { id: 'all_clear', name: '全通大师', description: '通关全部 20 个关卡', icon: 'trophy' },
  { id: 'wrongbook_clear', name: '错题克星', description: '把错题本里的关卡全部攻克', icon: 'shield' },
];

/* ===== 用户与进度 ===== */

/** 未登录游客的浏览器标识请求头，后端据此建立游客档案（guest:<id>） */
export const ARENA_GUEST_HEADER = 'X-Arena-Guest-Id';

/** 模拟输入/搜索词的传输编码前缀：前端把可能被网关 WAF 误拦的文本做 base64 编码后发送，后端在交给关卡处理器前解码 */
export const ARENA_INPUT_ENCODED_PREFIX = 'b64:';

export interface UserProfileSummary {
  userId: string;
  isGuest: boolean;
  nickname: string;
  xp: number;
  solvedCount: number;
  totalLevels: number;
  masteredCount: number;
  hintsUsed: number;
  streakDays: number;
  longestStreak: number;
  dailyCompletedCount: number;
  levelIndex: number;
  levelTitle: string;
  nextLevelTitle: string | null;
  nextLevelXp: number | null;
  levelProgressPercent: number;
  rank: number | null;
  lastSolveDate: string | null;
  warmupDone: boolean;
  beginnerMode: boolean;
}

export interface LevelProgress {
  levelId: string;
  solved: boolean;
  score: number;
  hintsUsed: number;
  attempts: number;
  mastered: boolean;
  solvedAt: string | null;
  wrongCount: number;
}

export interface LevelListItem extends LevelMeta {
  progress: LevelProgress;
}

export interface DailyInfo {
  date: string;
  levelId: string;
  completed: boolean;
  streak: number;
  totalCompleted: number;
  bonusXp: number;
}

export interface MeResponse {
  profile: UserProfileSummary;
  achievements: Achievement[];
  daily: DailyInfo;
}

export interface LevelsResponse {
  levels: LevelListItem[];
  profile: UserProfileSummary;
  achievements: Achievement[];
  daily: DailyInfo;
}

export interface LevelDetailResponse {
  level: LevelMeta;
  progress: LevelProgress;
  nextLevelId: string | null;
  prevLevelId: string | null;
}

/* ===== 关卡模拟环境调用 ===== */

export interface ArenaCallRequest {
  action: string;
  input: Record<string, string | number | boolean | null | undefined>;
}

export interface ArenaCallResponse {
  status: number;
  headers: Record<string, string>;
  body?: unknown;
  output?: string[];
  success: boolean;
  flag?: string;
  message?: string;
  meta?: Record<string, unknown>;
}

export interface HintResponse {
  hint: string;
  hintIndex: number;
  hintsRevealed: number;
  penalty: number;
  progress: LevelProgress;
}

export interface SubmitFlagRequest {
  flag: string;
}

export interface SubmitFlagResponse {
  correct: boolean;
  firstSolve: boolean;
  scoreAwarded: number;
  totalXp: number;
  message: string;
  level: LevelMeta;
  progress: LevelProgress;
  profile: UserProfileSummary;
  achievements: Achievement[];
  newlyUnlocked: AchievementDef[];
  dailyCompleted: boolean;
  levelUpTitle: string | null;
}

export interface MasterLevelRequest {
  mastered: boolean;
}

export interface UpdateModeRequest {
  beginnerMode: boolean;
}

export interface ProfileAckResponse {
  profile: UserProfileSummary;
}

/* ===== 排行榜与好友 ===== */

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  nickname: string;
  xp: number;
  solvedCount: number;
  streakDays: number;
  levelTitle: string;
  isMe: boolean;
  isFriend: boolean;
}

export interface LeaderboardResponse {
  scope: 'global' | 'friends';
  entries: LeaderboardEntry[];
  myRank: LeaderboardEntry | null;
  totalUsers: number;
}

export interface FriendItem {
  userId: string;
  nickname: string;
  xp: number;
  solvedCount: number;
  streakDays: number;
  levelTitle: string;
  isMe: boolean;
  isFriend: boolean;
}

export interface FriendsResponse {
  friends: FriendItem[];
  myStats: FriendItem;
}

export interface UserSearchResponse {
  users: FriendItem[];
}

/* ===== 错题本 / 最近解题 / 个人主页 / 证书 ===== */

export interface WrongBookItem {
  level: LevelMeta;
  wrongCount: number;
  lastWrongAt: string;
  solved: boolean;
}

export interface WrongBookResponse {
  items: WrongBookItem[];
}

export interface RecentSolve {
  levelId: string;
  levelTitle: string;
  tier: LevelTier;
  score: number;
  solvedAt: string;
}

export interface PublicProfileResponse {
  profile: UserProfileSummary;
  achievements: Achievement[];
  recentSolves: RecentSolve[];
  isMe: boolean;
  isFriend: boolean;
}

export interface MergeGuestResponse {
  merged: boolean;
  mergedLevels: number;
  profile: UserProfileSummary;
}

export interface CertificateResponse {
  eligible: boolean;
  nickname: string;
  solvedCount: number;
  totalLevels: number;
  xp: number;
  issuedAt: string | null;
  code: string | null;
  averageScore: number;
}
