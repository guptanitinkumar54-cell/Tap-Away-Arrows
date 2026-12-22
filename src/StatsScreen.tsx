import { ChevronLeft } from 'lucide-react';
import { TOTAL_LEVELS } from '../game/generator';
import { Translations } from '../game/i18n';
import { formatTimeMMSS } from '../game/shapes';
import { ProgressData } from '../types/game';

interface StatsScreenProps {
  t: Translations;
  progress: ProgressData;
  onBack: () => void;
}

export function StatsScreen({ t, progress, onBack }: StatsScreenProps) {
  const accuracy =
    progress.totalAttempts > 0
      ? Math.round((progress.totalArrowsRemoved / progress.totalAttempts) * 100)
      : 100;

  const totalStars = Object.values(progress.completedLevels).reduce((sum, r) => sum + r.stars, 0);
  const times = Object.values(progress.completedLevels)
    .map((r) => r.bestTimeSec)
    .filter((v): v is number => typeof v === 'number' && v > 0);
  const fastestClear = times.length > 0 ? formatTimeMMSS(Math.min(...times)) : '—';

  const items = [
    { label: 'Levels Completed', value: `${progress.totalLevelsCompleted} / ${TOTAL_LEVELS}` },
    { label: 'Highest Level Reached', value: `${progress.highestLevelReached}` },
    { label: 'Total Stars Earned', value: `${totalStars}` },
    { label: 'Perfect 3-Heart Clears', value: `${progress.perfectClears}` },
    { label: 'Arrows Cleared', value: `${progress.totalArrowsRemoved}` },
    { label: 'Tap Accuracy', value: `${accuracy}%` },
    { label: 'Fastest Clear', value: fastestClear },
    { label: 'Daily Streak', value: `${progress.daily.streak} days` },
  ];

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
        <h1 className="text-lg font-extrabold text-[var(--navy-primary)]">{t.statistics}</h1>
        <div className="w-10" />
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-6">
        <div className="mx-auto max-w-md space-y-6">
          {/* Overall mastery bar */}
          <div className="rounded-3xl bg-[#078BEA] p-6 text-white shadow-lg shadow-[#078BEA]/25">
            <p className="text-xs font-semibold text-sky-100">Overall Campaign Progress</p>
            <p className="font-mono-num mt-1 text-4xl font-extrabold">
              {Math.round((progress.totalLevelsCompleted / TOTAL_LEVELS) * 100)}%
            </p>
            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{
                  width: `${Math.max(
                    progress.totalLevelsCompleted > 0 ? 2 : 0,
                    (progress.totalLevelsCompleted / TOTAL_LEVELS) * 100
                  )}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {items.map((item) => (
              <div
                key={item.label}
                className="glass-surface rounded-2xl p-4 shadow-sm"
              >
                <p className="font-mono-num text-2xl font-extrabold text-[var(--navy-primary)]">
                  {item.value}
                </p>
                <p className="mt-1 text-xs font-medium text-[var(--text-secondary)]">{item.label}</p>
              </div>
            ))}
          </div>

          <p className="pt-2 text-center text-xs font-medium text-[var(--text-secondary)]">
            {t.developerBy}
          </p>
        </div>
      </div>
    </div>
  );
}
