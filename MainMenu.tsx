import {
  BarChart3,
  CalendarDays,
  Grid2x2,
  Info,
  Play,
  RotateCw,
  Settings,
} from 'lucide-react';
import { Translations } from '../game/i18n';
import { TOTAL_LEVELS } from '../game/generator';
import { ProgressData } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  t: Translations;
  progress: ProgressData;
  todayCompleted: boolean;
  onPlay: () => void;
  onContinue: () => void;
  onOpenLevels: () => void;
  onOpenDaily: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
}

export function MainMenu({
  t,
  progress,
  todayCompleted,
  onPlay,
  onContinue,
  onOpenLevels,
  onOpenDaily,
  onOpenStats,
  onOpenSettings,
  onOpenAbout,
}: MainMenuProps) {
  const hasProgress = progress.unlockedLevel > 1 || progress.totalLevelsCompleted > 0;
  const continueLevel = Math.min(TOTAL_LEVELS, progress.unlockedLevel);

  return (
    <div className="bg-game-ambient relative flex min-h-full w-full flex-col items-center justify-between overflow-hidden px-5 py-6 sm:py-10">
      {/* Subtle geometric corner arrows motif */}
      <svg
        viewBox="0 0 180 180"
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 opacity-[0.07] dark:opacity-[0.09]"
        aria-hidden="true"
      >
        <path
          d="M20 40 H120 V110 M120 110 L102 92 M120 110 L138 92"
          stroke="currentColor"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        <path
          d="M150 155 H60 V90 M60 90 L42 108 M60 90 L78 108"
          stroke="#078BEA"
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>

      {/* Top quiet utility row */}
      <div className="relative z-10 flex w-full max-w-md items-center justify-between gap-2">
        <div className="font-mono-num text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
          {progress.totalLevelsCompleted} / {TOTAL_LEVELS} {t.levelSelection}
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton variant="pill" />
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--bg-elevated)] text-[#078BEA] shadow-game-btn transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#078BEA]"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Center logo + primary navigation */}
      <div className="relative z-10 my-6 flex w-full max-w-md flex-col items-center">
        {/* Crisp Brand Mark */}
        <div className="animate-float-slow mb-5 flex h-24 w-24 items-center justify-center rounded-[28px] bg-[#101F4D] shadow-xl shadow-[#101F4D]/20 dark:bg-[#17284E]">
          <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
            <path
              d="M12 42 V22 Q12 16 18 16 H48 M48 16 L38 7.5 M48 16 L38 24.5"
              stroke="#FFFFFF"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M24 48 H48 M48 48 L40 40.5 M48 48 L40 55.5"
              stroke="#32AEFF"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>
        </div>

        <h1
          className="text-center text-3xl font-extrabold tracking-tight text-[var(--navy-primary)] sm:text-4xl"
          style={{ textWrap: 'balance' }}
        >
          {t.appName}
        </h1>
        <p className="mt-1.5 text-center text-sm font-medium text-[var(--text-secondary)]">
          {t.tagline}
        </p>

        {/* Primary Play & Continue Buttons */}
        <div className="mt-9 flex w-full flex-col gap-3.5">
          {hasProgress ? (
            <>
              <button
                type="button"
                onClick={onContinue}
                className="group flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#078BEA] px-6 text-base font-bold text-white shadow-lg shadow-[#078BEA]/30 transition-all hover:bg-[#067AD0] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#078BEA] focus-visible:ring-offset-2"
              >
                <RotateCw className="h-5 w-5 transition-transform group-hover:rotate-45" />
                <span>
                  {t.continueGame} · {t.level} <span className="font-mono-num">{continueLevel}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={onPlay}
                className="glass-surface flex h-13 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-[var(--navy-primary)] shadow-game-btn transition-all hover:bg-white/95 active:scale-[0.98] dark:hover:bg-[#1A2B4D]"
              >
                <Play className="h-4 w-4 fill-current text-[#078BEA]" />
                <span>{t.play} {t.level} 1</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onPlay}
              className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-[#078BEA] to-[#2563EB] px-6 text-base font-bold text-white shadow-lg shadow-[#078BEA]/35 transition-all hover:brightness-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#078BEA] focus-visible:ring-offset-2"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>{t.play}</span>
            </button>
          )}
        </div>

        {/* Clean secondary menu grid */}
        <div className="mt-6 grid w-full grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenLevels}
            className="glass-surface flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-[var(--navy-primary)] shadow-game-btn transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <Grid2x2 className="h-5 w-5 text-[#078BEA]" />
            <span className="text-xs font-bold whitespace-nowrap">{t.levelSelection}</span>
          </button>

          <button
            type="button"
            onClick={onOpenDaily}
            className="glass-surface relative flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-[var(--navy-primary)] shadow-game-btn transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <CalendarDays className="h-5 w-5 text-[#7C3AED]" />
            <span className="text-xs font-bold whitespace-nowrap">
              {t.dailyChallenge}
              {todayCompleted ? ' ✓' : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenStats}
            className="glass-surface flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-[var(--navy-primary)] shadow-game-btn transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <BarChart3 className="h-5 w-5 text-[#0D9488]" />
            <span className="text-xs font-bold whitespace-nowrap">{t.statistics}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAbout}
            className="glass-surface flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-[var(--navy-primary)] shadow-game-btn transition-transform hover:-translate-y-0.5 active:scale-[0.98]"
          >
            <Info className="h-5 w-5 text-[#EA580C]" />
            <span className="text-xs font-bold whitespace-nowrap">{t.aboutDeveloper}</span>
          </button>
        </div>

        {/* Quiet progress bar */}
        <div className="mt-7 w-full">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--text-secondary)]">
            <span>{progress.highestLevelReached > 1 ? `Highest: ${t.level} ${progress.highestLevelReached}` : 'Start your first puzzle'}</span>
            <span className="font-mono-num">
              {Math.round((progress.totalLevelsCompleted / TOTAL_LEVELS) * 100)}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="h-full rounded-full bg-[#078BEA] transition-all duration-500"
              style={{ width: `${Math.max(progress.totalLevelsCompleted > 0 ? 2 : 0, (progress.totalLevelsCompleted / TOTAL_LEVELS) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer attribution */}
      <div className="relative z-10 text-center text-xs font-medium text-[var(--text-secondary)]">
        {t.developerBy}
      </div>
    </div>
  );
}
