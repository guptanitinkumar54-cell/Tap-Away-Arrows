export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface GridPoint {
  x: number;
  y: number;
}

export interface ArrowPath {
  id: number;
  /** Ordered integer grid points from tail (index 0) to arrowhead tip (last index). */
  points: GridPoint[];
  /** Outward exit direction of the arrowhead. */
  direction: Direction;
  /** Whether the arrow has been permanently removed from the active board. */
  removed?: boolean;
}

export type DifficultyTier =
  | 'Beginner'
  | 'Easy'
  | 'Normal'
  | 'Advanced'
  | 'Hard'
  | 'Expert'
  | 'Master';

export type BoardShape =
  | 'rect'
  | 'rounded'
  | 'diamond'
  | 'heart'
  | 'pine'
  | 'leaf'
  | 'pyramid'
  | 'trophy'
  | 'hexagon'
  | 'octagon'
  | 'triangle'
  | 'path'
  | 'roadside'
  | 'infinity'
  | 'cross'
  | 'ring'
  | 'star';

export interface LevelDefinition {
  levelNumber: number;
  isDaily?: boolean;
  dailyDateKey?: string;
  title: string;
  difficulty: DifficultyTier;
  width: number;
  height: number;
  shape: BoardShape;
  shapeName: string;
  seed: number;
  /** Valid mask cells encoded as "x,y" strings or boolean lookup helper built at runtime. */
  mask: GridPoint[];
  arrows: ArrowPath[];
  /** Verified removal order proving mathematical solvability. */
  solutionOrder: number[];
}

export interface CollisionCheckResult {
  canExit: boolean;
  blockerArrowId: number | null;
  collisionPoint: GridPoint | null;
  exitRay: GridPoint[];
}

export type GameScreen =
  | 'SPLASH'
  | 'MENU'
  | 'GAMEPLAY'
  | 'LEVEL_COMPLETE'
  | 'LEVEL_SELECT'
  | 'DAILY'
  | 'STATS';

export type LanguageCode = 'en' | 'hi' | 'es' | 'fr' | 'ar';

export interface LevelCompletionRecord {
  stars: number; // 1–3 based on hearts left
  completedAt: number;
  bestRemainingHearts: number;
  bestTimeSec?: number;
}

export interface DailyProgress {
  completedDates: string[];
  claimedRewardDates: string[];
  streak: number;
  lastCompletedDate: string | null;
}

export interface ProgressData {
  unlockedLevel: number;
  highestLevelReached: number;
  completedLevels: Record<number, LevelCompletionRecord>;
  totalArrowsRemoved: number;
  totalAttempts: number;
  totalBlockedTaps: number;
  totalHintsUsed: number;
  totalErasersUsed: number;
  totalLevelsCompleted: number;
  perfectClears: number;
  hintsAvailable: number;
  erasersAvailable: number;
  daily: DailyProgress;
  lastPlayedLevel: number;
}

export interface SettingsData {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  darkMode: boolean;
  gridDotsDefault: boolean;
  language: LanguageCode;
}
