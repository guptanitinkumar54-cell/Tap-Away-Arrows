import { ProgressData, SettingsData } from '../types/game';
import { getTodayDateKey } from './prng';

const PROGRESS_KEY = 'tap_away_arrows_progress_v1';
const SETTINGS_KEY = 'tap_away_arrows_settings_v1';

export function createDefaultProgress(): ProgressData {
  return {
    unlockedLevel: 1,
    highestLevelReached: 1,
    completedLevels: {},
    totalArrowsRemoved: 0,
    totalAttempts: 0,
    totalBlockedTaps: 0,
    totalHintsUsed: 0,
    totalErasersUsed: 0,
    totalLevelsCompleted: 0,
    perfectClears: 0,
    hintsAvailable: 2,
    erasersAvailable: 2,
    daily: {
      completedDates: [],
      claimedRewardDates: [],
      streak: 0,
      lastCompletedDate: null,
    },
    lastPlayedLevel: 1,
  };
}

export function createDefaultSettings(): SettingsData {
  return {
    soundEnabled: true,
    musicEnabled: false,
    vibrationEnabled: true,
    darkMode: false,
    gridDotsDefault: true,
    language: 'en',
  };
}

export function loadProgress(): ProgressData {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    const defaults = createDefaultProgress();
    return {
      ...defaults,
      ...parsed,
      completedLevels: parsed.completedLevels ?? {},
      daily: {
        ...defaults.daily,
        ...(parsed.daily ?? {}),
        completedDates: parsed.daily?.completedDates ?? [],
        claimedRewardDates: parsed.daily?.claimedRewardDates ?? [],
      },
    };
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: ProgressData): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Handle storage quota or disabled storage safely
  }
}

export function loadSettings(): SettingsData {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return createDefaultSettings();
    const parsed = JSON.parse(raw) as Partial<SettingsData>;
    return {
      ...createDefaultSettings(),
      ...parsed,
    };
  } catch {
    return createDefaultSettings();
  }
}

export function saveSettings(settings: SettingsData): void {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Handle storage quota or disabled storage safely
  }
}

export function clearAllProgress(): ProgressData {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
}

export function computeNextStreak(daily: ProgressData['daily'], dateKey: string = getTodayDateKey()): number {
  if (daily.lastCompletedDate === dateKey) return daily.streak;
  if (!daily.lastCompletedDate) return 1;
  const last = new Date(daily.lastCompletedDate + 'T00:00:00');
  const current = new Date(dateKey + 'T00:00:00');
  const diffDays = Math.round((current.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return daily.streak + 1;
  return 1;
}
