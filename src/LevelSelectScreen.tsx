import { useMemo, useState } from 'react';
import { ChevronLeft, Lock, Star } from 'lucide-react';
import { TOTAL_LEVELS, getDifficultyForLevel } from '../game/generator';
import { Translations } from '../game/i18n';
import { DifficultyTier, ProgressData } from '../types/game';

interface LevelSelectScreenProps {
  t: Translations;
  progress: ProgressData;
  onSelectLevel: (levelNumber: number) => void;
  onBack: () => void;
}

const TIER_RANGES: { tier: DifficultyTier | 'All'; label: string; min: number; max: number }[] = [
  { tier: 'All', label: 'All (500)', min: 1, max: 500 },
  { tier: 'Beginner', label: '1–25', min: 1, max: 25 },
  { tier: 'Easy', label: '26–75', min: 26, max: 75 },
  { tier: 'Normal', label: '76–150', min: 76, max: 150 },
  { tier: 'Advanced', label: '151–250', min: 151, max: 250 },
  { tier: 'Hard', label: '251–350', min: 251, max: 350 },
  { tier: 'Expert', label: '351–450', min: 351, max: 450 },
  { tier: 'Master', label: '451–500', min: 451, max: 500 },
];

export function LevelSelectScreen({
  t,
  progress,
  onSelectLevel,
  onBack,
}: LevelSelectScreenProps) {
  const [activeRange, setActiveRange] = useState(TIER_RANGES[0]);

  const levels = useMemo(() => {
    const arr: number[] = [];
    for (let i = activeRange.min; i <= activeRange.max; i++) {
      arr.push(i);
    }
    return arr;
  }, [activeRange]);

  const totalStars = useMemo(
    () => Object.values(progress.completedLevels).reduce((sum, rec) => sum + rec.stars, 0),
    [progress.completedLevels]
  );

  return (
    <div className="bg-game-ambient flex h-full w-full flex-col">
      {/* Header */}
      <header className="glass-surface flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)]/70 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-full text-[#078BEA] transition-colors hover:bg-[var(--action-blue-soft)]"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>

        <div className="text-center">
          <h1 className="text-lg font-extrabold text-[var(--navy-primary)]">{t.levelSelection}</h1>
          <p className="font-mono-num text-xs font-medium text-[var(--text-secondary)]">
            {progress.totalLevelsCompleted}/{TOTAL_LEVELS} · {totalStars} ★
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectLevel(Math.min(TOTAL_LEVELS, progress.unlockedLevel))}
          className="rounded-full bg-[var(--action-blue-soft)] px-3 py-1.5 text-xs font-bold text-[#078BEA] whitespace-nowrap transition-transform active:scale-95"
        >
          #{Math.min(TOTAL_LEVELS, progress.unlockedLevel)}
        </button>
      </header>

      {/* Difficulty filter bar */}
      <div className="shrink-0 overflow-x-auto border-b border-[var(--border-subtle)] px-4 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center gap-1.5">
          {TIER_RANGES.map((range) => {
            const active = activeRange.tier === range.tier;
            return (
              <button
                key={range.tier}
                type="button"
                onClick={() => setActiveRange(range)}
                className={`whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  active
                    ? 'bg-[#078BEA] text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--navy-primary)]'
                }`}
              >
                {range.tier === 'All' ? range.label : `${t.difficulty[range.tier]} ${range.label}`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Level Grid */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="mx-auto grid max-w-3xl grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8">
          {levels.map((num) => {
            const isUnlocked = num <= progress.unlockedLevel;
            const completion = progress.completedLevels[num];
            const isCurrent = num === progress.unlockedLevel && !completion;
            const tier = getDifficultyForLevel(num);

            return (
              <button
                key={num}
                type="button"
                disabled={!isUnlocked}
                onClick={() => onSelectLevel(num)}
                aria-label={`${t.level} ${num} (${tier})${completion ? `, completed with ${completion.stars} stars` : isUnlocked ? ', unlocked' : ', locked'}`}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl p-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#078BEA] ${
                  completion
                    ? 'bg-[#078BEA] text-white shadow-md shadow-[#078BEA]/20 hover:bg-[#067AD0] active:scale-95'
                    : isCurrent
                      ? 'bg-[var(--action-blue-soft)] text-[#078BEA] ring-2 ring-[#078BEA] hover:scale-[1.03] active:scale-95'
                      : isUnlocked
                        ? 'bg-[var(--bg-elevated)] text-[var(--navy-primary)] shadow-game-btn hover:scale-[1.03] active:scale-95'
                        : 'cursor-not-allowed bg-[var(--bg-subtle)] text-[var(--text-secondary)]/55'
                }`}
              >
                {isUnlocked ? (
                  <>
                    <span className="font-mono-num text-base font-bold">{num}</span>
                    {completion ? (
                      <div className="mt-0.5 flex items-center gap-0.5" aria-hidden="true">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-2.5 w-2.5 ${
                              s <= completion.stars
                                ? 'fill-amber-300 text-amber-300'
                                : 'fill-white/25 text-white/25'
                            }`}
                          />
                        ))}
                      </div>
                    ) : (
                      <span className="mt-0.5 text-[10px] font-semibold opacity-70">
                        {isCurrent ? 'Next' : tier.slice(0, 4)}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <Lock className="mb-0.5 h-3.5 w-3.5 opacity-60" />
                    <span className="font-mono-num text-xs font-semibold opacity-70">{num}</span>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
