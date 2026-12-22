import { CalendarDays, CheckCircle2, ChevronLeft, Flame, Lightbulb, Play } from 'lucide-react';
import { getDailyChallengeLevel } from '../game/generator';
import { Translations } from '../game/i18n';
import { getTodayDateKey } from '../game/prng';
import { ProgressData } from '../types/game';
import { PuzzlePreview } from './PuzzlePreview';

interface DailyChallengeScreenProps {
  t: Translations;
  progress: ProgressData;
  onPlayDaily: (dateKey: string) => void;
  onClaimReward: (dateKey: string) => void;
  onBack: () => void;
}

export function DailyChallengeScreen({
  t,
  progress,
  onPlayDaily,
  onClaimReward,
  onBack,
}: DailyChallengeScreenProps) {
  const todayKey = getTodayDateKey();
  const dailyLevel = getDailyChallengeLevel(todayKey);
  const completed = progress.daily.completedDates.includes(todayKey);
  const claimed = progress.daily.claimedRewardDates.includes(todayKey);

  const formattedDate = new Date(todayKey + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="bg-game-ambient flex h-full w-full flex-col">
      <header className="glass-surface flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)]/70 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#078BEA] hover:bg-[var(--action-blue-soft)]"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        <h1 className="text-lg font-extrabold text-[var(--navy-primary)]">{t.dailyChallenge}</h1>
        <div className="w-10" />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-5 py-6">
        <div className="w-full max-w-sm text-center">
          <div className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            <CalendarDays className="h-4 w-4 text-[#078BEA]" />
            <span>{formattedDate}</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[#078BEA]">{dailyLevel.shapeName}</span>
          </div>

          <div className="mx-auto my-5 aspect-square w-64 rounded-3xl bg-white p-5 shadow-game-btn">
            <PuzzlePreview level={dailyLevel} />
          </div>

          <div className="mb-6 flex items-center justify-center gap-6 text-sm">
            <div>
              <p className="font-mono-num text-xl font-extrabold text-[var(--navy-primary)]">
                {dailyLevel.arrows.length}
              </p>
              <p className="text-xs font-medium text-[var(--text-secondary)]">Arrows</p>
            </div>
            <div className="h-8 w-px bg-[var(--border-subtle)]" />
            <div>
              <p className="flex items-center justify-center gap-1 font-mono-num text-xl font-extrabold text-[var(--navy-primary)]">
                <Flame className="h-4 w-4 text-amber-500" />
                {progress.daily.streak}
              </p>
              <p className="text-xs font-medium text-[var(--text-secondary)]">Day Streak</p>
            </div>
            <div className="h-8 w-px bg-[var(--border-subtle)]" />
            <div>
              <p className="font-mono-num text-xl font-extrabold text-[var(--navy-primary)]">
                {progress.daily.completedDates.length}
              </p>
              <p className="text-xs font-medium text-[var(--text-secondary)]">Cleared</p>
            </div>
          </div>

          {completed ? (
            <div className="space-y-3">
              <div className="flex items-center justify-center gap-2 rounded-2xl bg-[var(--action-blue-soft)] px-4 py-3 text-sm font-bold text-[#078BEA]">
                <CheckCircle2 className="h-5 w-5" />
                <span>Today&apos;s Challenge Completed</span>
              </div>

              {!claimed ? (
                <button
                  type="button"
                  onClick={() => onClaimReward(todayKey)}
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#078BEA] text-sm font-bold text-white shadow-lg shadow-[#078BEA]/25 active:scale-[0.98]"
                >
                  <Lightbulb className="h-4 w-4" />
                  <span>Claim +2 Bonus Hints</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onPlayDaily(todayKey)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-subtle)] text-sm font-bold text-[var(--navy-primary)]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Replay Today&apos;s Puzzle</span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onPlayDaily(todayKey)}
              className="flex h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#078BEA] text-base font-bold text-white shadow-lg shadow-[#078BEA]/30 transition-all hover:bg-[#067AD0] active:scale-[0.98]"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Play Today&apos;s Puzzle</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
