import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Clock,
  Eraser,
  Hash,
  Heart,
  Lightbulb,
  Navigation2,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { soundEngine } from '../game/audio';
import { buildOccupancyGrid, checkArrowExit } from '../game/collision';
import { cloneLevelArrows } from '../game/generator';
import { Translations } from '../game/i18n';
import { formatTimeMMSS } from '../game/shapes';
import { ArrowPath, GridPoint, LevelDefinition, ProgressData } from '../types/game';
import { PuzzleCanvas } from './PuzzleCanvas';

interface GameplayScreenProps {
  t: Translations;
  level: LevelDefinition;
  progress: ProgressData;
  darkMode: boolean;
  initialGridDots: boolean;
  isPaused: boolean;
  onArrowRemovedStat: () => void;
  onBlockedTapStat: () => void;
  onUseHint: () => boolean;
  onUseEraser: () => boolean;
  onLevelComplete: (heartsLeft: number, elapsedSec: number) => void;
  onToggleGridDots: (visible: boolean) => void;
  onBack: () => void;
  onOpenSettings: () => void;
}

const MAX_HEARTS = 3;

function getTimeLimitForLevel(arrowCount: number, width: number, height: number): number {
  // Generous fair countdown scaling smoothly from Beginner to Master puzzles
  return Math.max(60, Math.round(arrowCount * 8 + (width + height) * 2.5));
}

export function GameplayScreen({
  t,
  level,
  progress,
  darkMode,
  initialGridDots,
  isPaused,
  onArrowRemovedStat,
  onBlockedTapStat,
  onUseHint,
  onUseEraser,
  onLevelComplete,
  onToggleGridDots,
  onBack,
  onOpenSettings,
}: GameplayScreenProps) {
  const timeLimitSec = useMemo(
    () => getTimeLimitForLevel(level.arrows.length, level.width, level.height),
    [level.arrows.length, level.width, level.height]
  );

  const [arrows, setArrows] = useState<ArrowPath[]>(() => cloneLevelArrows(level));
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [showGridDots, setShowGridDots] = useState(initialGridDots);
  const [hintArrowId, setHintArrowId] = useState<number | null>(null);
  const [eraserMode, setEraserMode] = useState(false);
  const [levelFailed, setLevelFailed] = useState(false);
  const [failReason, setFailReason] = useState<'hearts' | 'time'>('hearts');
  const [timeLeftSec, setTimeLeftSec] = useState(timeLimitSec);
  const [extraTimeAdded, setExtraTimeAdded] = useState(0);
  const [toast, setToast] = useState<{ id: number; text: string; tone: 'blue' | 'purple' | 'amber' } | null>(null);

  const timeLeftRef = useRef(timeLeftSec);
  timeLeftRef.current = timeLeftSec;
  const elapsedRef = useRef(0);
  elapsedRef.current = Math.max(1, timeLimitSec + extraTimeAdded - timeLeftSec);

  const arrowsRef = useRef(arrows);
  arrowsRef.current = arrows;
  const heartsRef = useRef(hearts);
  heartsRef.current = hearts;
  const milestonesHitRef = useRef<Set<number>>(new Set());
  const levelCompletedRef = useRef(false);
  const toastCounterRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'blue' | 'purple' | 'amber' = 'blue') => {
    const id = ++toastCounterRef.current;
    setToast({ id, text, tone });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 1500);
  }, []);

  // Reset state cleanly whenever the level changes
  useEffect(() => {
    const cloned = cloneLevelArrows(level);
    setArrows(cloned);
    arrowsRef.current = cloned;
    setHearts(MAX_HEARTS);
    heartsRef.current = MAX_HEARTS;
    setHintArrowId(null);
    setEraserMode(false);
    setLevelFailed(false);
    setFailReason('hearts');
    setTimeLeftSec(timeLimitSec);
    timeLeftRef.current = timeLimitSec;
    setExtraTimeAdded(0);
    setToast(null);
    milestonesHitRef.current = new Set();
    levelCompletedRef.current = false;
  }, [level.seed, level.levelNumber, level.isDaily, timeLimitSec]);

  // Live countdown timer (pauses cleanly on settings modal, failure, or completion)
  useEffect(() => {
    if (isPaused || levelFailed || levelCompletedRef.current) return;
    const timer = window.setInterval(() => {
      if (levelCompletedRef.current) return;
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          timeLeftRef.current = 0;
          window.clearInterval(timer);
          soundEngine.playLevelFail();
          setFailReason('time');
          setLevelFailed(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, levelFailed, level.seed]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const totalArrows = level.arrows.length;
  const remainingCount = useMemo(
    () => arrows.filter((a) => !a.removed).length,
    [arrows]
  );

  const handleRestart = () => {
    soundEngine.playButtonTap();
    const cloned = cloneLevelArrows(level);
    setArrows(cloned);
    arrowsRef.current = cloned;
    setHearts(MAX_HEARTS);
    heartsRef.current = MAX_HEARTS;
    setHintArrowId(null);
    setEraserMode(false);
    setLevelFailed(false);
    setFailReason('hearts');
    setTimeLeftSec(timeLimitSec);
    timeLeftRef.current = timeLimitSec;
    setExtraTimeAdded(0);
    milestonesHitRef.current = new Set();
    levelCompletedRef.current = false;
  };

  const handleContinueAfterFail = () => {
    soundEngine.playHint();
    if (failReason === 'time') {
      setTimeLeftSec(30);
      timeLeftRef.current = 30;
      setExtraTimeAdded((prev) => prev + 30);
    } else {
      setHearts(1);
      heartsRef.current = 1;
    }
    setLevelFailed(false);
  };

  const handleArrowTap = useCallback(
    (
      tappedArrow: ArrowPath
    ): { outcome: 'removed' | 'blocked' | 'erased'; collisionPoint?: GridPoint | null } | null => {
      if (levelFailed || levelCompletedRef.current) return null;
      soundEngine.unlock();

      const currentArrows = arrowsRef.current;
      const target = currentArrows.find((a) => a.id === tappedArrow.id);
      if (!target || target.removed) return null;

      // Safe Eraser clear mode: removes ANY tapped arrow without heart loss!
      if (eraserMode) {
        if (!onUseEraser()) {
          setEraserMode(false);
          showToast(t.noErasersLeft, 'amber');
          return null;
        }
        soundEngine.playEraser();
        setEraserMode(false);
        if (hintArrowId === target.id) {
          setHintArrowId(null);
        }

        const nextArrows = currentArrows.map((a) =>
          a.id === target.id ? { ...a, removed: true } : a
        );
        arrowsRef.current = nextArrows;
        setArrows(nextArrows);
        onArrowRemovedStat();
        checkMilestones(nextArrows);
        return { outcome: 'erased' };
      }

      // Real collision detection check against active arrows
      const occupancy = buildOccupancyGrid(currentArrows, level.width, level.height);
      const check = checkArrowExit(target, level.width, level.height, occupancy);

      if (check.canExit) {
        soundEngine.playArrowRemove();
        if (hintArrowId === target.id) {
          setHintArrowId(null);
        }
        const nextArrows = currentArrows.map((a) =>
          a.id === target.id ? { ...a, removed: true } : a
        );
        arrowsRef.current = nextArrows;
        setArrows(nextArrows);
        onArrowRemovedStat();
        checkMilestones(nextArrows);
        return { outcome: 'removed' };
      }

      // Blocked arrow!
      soundEngine.playBlocked();
      soundEngine.playLifeLost();
      onBlockedTapStat();
      const nextHearts = Math.max(0, heartsRef.current - 1);
      heartsRef.current = nextHearts;
      setHearts(nextHearts);

      if (nextHearts === 0) {
        window.setTimeout(() => {
          soundEngine.playLevelFail();
          setFailReason('hearts');
          setLevelFailed(true);
        }, 430);
      }

      return { outcome: 'blocked', collisionPoint: check.collisionPoint };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [level, eraserMode, hintArrowId, levelFailed, onUseEraser, onArrowRemovedStat, onBlockedTapStat, showToast, t]
  );

  const checkMilestones = useCallback(
    (nextArrows: ArrowPath[]) => {
      const rem = nextArrows.filter((a) => !a.removed).length;
      const done = totalArrows - rem;
      const pct = totalArrows > 0 ? Math.floor((done / totalArrows) * 100) : 100;

      if (rem === 0 && !levelCompletedRef.current) {
        levelCompletedRef.current = true;
        showToast(t.wellDone, 'blue');
        window.setTimeout(() => {
          soundEngine.playLevelComplete();
          onLevelComplete(heartsRef.current, elapsedRef.current);
        }, 620);
        return;
      }

      for (const mark of [75, 50, 25]) {
        if (pct >= mark && !milestonesHitRef.current.has(mark)) {
          milestonesHitRef.current.add(mark);
          soundEngine.playMilestone();
          showToast(t.completedPct(mark), 'blue');
          break;
        }
      }
    },
    [totalArrows, showToast, t, onLevelComplete]
  );

  const handleHintClick = () => {
    soundEngine.unlock();
    if (levelFailed || levelCompletedRef.current) return;

    // If a hint arrow is already highlighted, gently remind the player without charging again.
    if (hintArrowId !== null && arrowsRef.current.some((a) => a.id === hintArrowId && !a.removed)) {
      soundEngine.playHint();
      showToast(t.tryRemovingHint, 'blue');
      return;
    }

    const current = arrowsRef.current;
    const occupancy = buildOccupancyGrid(current, level.width, level.height);
    const removable = current.find(
      (a) => !a.removed && checkArrowExit(a, level.width, level.height, occupancy).canExit
    );

    if (!removable) return;

    if (!onUseHint()) {
      soundEngine.playBlocked();
      showToast(t.noHintsLeft, 'amber');
      return;
    }

    soundEngine.playHint();
    setEraserMode(false);
    setHintArrowId(removable.id);
    showToast(t.tryRemovingHint, 'blue');
  };

  const handleEraserClick = () => {
    soundEngine.unlock();
    if (levelFailed || levelCompletedRef.current) return;
    if (eraserMode) {
      soundEngine.playButtonTap();
      setEraserMode(false);
      return;
    }
    if (progress.erasersAvailable <= 0) {
      soundEngine.playBlocked();
      showToast(t.noErasersLeft, 'amber');
      return;
    }
    soundEngine.playButtonTap();
    setEraserMode(true);
    showToast(t.eraserActive, 'purple');
  };

  const handleGridToggle = () => {
    soundEngine.playButtonTap();
    const next = !showGridDots;
    setShowGridDots(next);
    onToggleGridDots(next);
  };

  const difficultyTint: Record<string, string> = {
    Beginner: 'text-emerald-700 bg-emerald-100/85 dark:text-emerald-300 dark:bg-emerald-950/60',
    Easy: 'text-sky-700 bg-sky-100/85 dark:text-sky-300 dark:bg-sky-950/60',
    Normal: 'text-blue-700 bg-blue-100/85 dark:text-blue-300 dark:bg-blue-950/60',
    Advanced: 'text-indigo-700 bg-indigo-100/85 dark:text-indigo-300 dark:bg-indigo-950/60',
    Hard: 'text-amber-700 bg-amber-100/85 dark:text-amber-300 dark:bg-amber-950/60',
    Expert: 'text-rose-700 bg-rose-100/85 dark:text-rose-300 dark:bg-rose-950/60',
    Master: 'text-purple-700 bg-purple-100/85 dark:text-purple-300 dark:bg-purple-950/60',
  };

  return (
    <div className="bg-game-ambient relative flex h-full w-full flex-col justify-between overflow-hidden">
      {/* TOP BAR (matches screenshots: Back chevron / Level title / Settings gear) */}
      <div className="shrink-0 px-4 pt-3 pb-1 sm:px-6 sm:pt-5">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to menu"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#078BEA] transition-colors hover:bg-[var(--action-blue-soft)] active:scale-95"
          >
            <ChevronLeft className="h-7 w-7 stroke-[2.4]" />
          </button>

          <div className="flex flex-col items-center leading-tight">
            <h1 className="text-lg font-extrabold tracking-tight text-[var(--navy-primary)] sm:text-xl">
              {level.isDaily ? t.dailyChallenge : `${t.level} ${level.levelNumber}`}
            </h1>
            <span className="text-[11px] font-bold tracking-wide text-[#078BEA]">
              {level.shapeName}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleRestart}
              aria-label="Restart level"
              className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[#078BEA] active:scale-95"
            >
              <RotateCcw className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.settings}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#078BEA] transition-colors hover:bg-[var(--action-blue-soft)] active:scale-95"
            >
              <Settings className="h-6 w-6 stroke-[2]" />
            </button>
          </div>
        </div>

        {/* INFO ROW: Remaining arrows · Live Timer · 3 Red Hearts · Difficulty */}
        <div className="mx-auto mt-2.5 flex max-w-2xl items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <div
              className="glass-surface flex min-w-[58px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 shadow-sm"
              aria-label={`${remainingCount} arrows remaining`}
            >
              <Navigation2 className="h-3.5 w-3.5 rotate-45 fill-[#078BEA] text-[#078BEA]" />
              <span className="font-mono-num text-xs font-bold text-[var(--navy-primary)] sm:text-sm">
                {remainingCount}
              </span>
            </div>

            <div
              className={`flex items-center gap-1 rounded-xl px-2.5 py-1.5 shadow-sm transition-colors ${
                timeLeftSec <= 10
                  ? 'animate-pulse bg-[#FF263D] text-white'
                  : timeLeftSec <= 30
                    ? 'bg-amber-400/90 text-amber-950'
                    : 'glass-surface text-[var(--navy-primary)]'
              }`}
              aria-label={`Time remaining ${formatTimeMMSS(timeLeftSec)}`}
            >
              <Clock
                className={`h-3.5 w-3.5 ${
                  timeLeftSec <= 10
                    ? 'text-white'
                    : timeLeftSec <= 30
                      ? 'text-amber-950'
                      : 'text-[#078BEA]'
                }`}
              />
              <span className="font-mono-num text-xs font-extrabold sm:text-sm">
                {formatTimeMMSS(timeLeftSec)}
              </span>
            </div>
          </div>

          <div className="glass-surface flex items-center gap-1 rounded-full px-2.5 py-1 shadow-sm" aria-label={`${hearts} of ${MAX_HEARTS} hearts remaining`}>
            {[1, 2, 3].map((idx) => {
              const alive = idx <= hearts;
              return (
                <Heart
                  key={idx}
                  className={`h-5 w-5 transition-all duration-300 sm:h-6 sm:w-6 ${
                    alive
                      ? 'scale-100 fill-[#FF263D] text-[#FF263D]'
                      : 'scale-85 fill-slate-200 text-slate-200 dark:fill-slate-700 dark:text-slate-700'
                  }`}
                />
              );
            })}
          </div>

          <div
            className={`min-w-[68px] rounded-xl px-2.5 py-1.5 text-center text-[11px] font-extrabold shadow-sm sm:text-xs ${
              difficultyTint[level.difficulty] ?? 'glass-surface text-[var(--text-secondary)]'
            }`}
          >
            {t.difficulty[level.difficulty]}
          </div>
        </div>

        {/* Sleek countdown progress bar */}
        <div className="mx-auto mt-2 h-1.5 max-w-2xl overflow-hidden rounded-full bg-white/55 px-0 dark:bg-slate-800/70">
          <div
            className={`h-full rounded-full transition-all duration-1000 ease-linear ${
              timeLeftSec <= 10
                ? 'bg-[#FF263D]'
                : timeLeftSec <= 30
                  ? 'bg-amber-500'
                  : 'bg-[#078BEA]'
            }`}
            style={{
              width: `${Math.max(0, Math.min(100, (timeLeftSec / Math.max(1, timeLimitSec + extraTimeAdded)) * 100))}%`,
            }}
          />
        </div>
      </div>

      {/* Floating milestone / hint toast */}
      {toast && (
        <div
          key={toast.id}
          className={`animate-toast pointer-events-none absolute top-[118px] left-1/2 z-30 rounded-full px-4 py-1.5 text-xs font-extrabold whitespace-nowrap shadow-md ${
            toast.tone === 'purple'
              ? 'bg-[#7C3AED] text-white'
              : toast.tone === 'amber'
                ? 'bg-amber-500 text-white'
                : 'bg-[#EAF5FF] text-[#078BEA] dark:bg-[#102A49] dark:text-[#3EB0FF]'
          }`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      )}

      {/* MAIN INTERACTIVE PUZZLE BOARD */}
      <main className="relative flex min-h-0 flex-1 items-center justify-center px-3 py-3 sm:px-6 sm:py-4">
        <div className="board-card mx-auto flex h-full w-full max-w-3xl items-center justify-center overflow-hidden rounded-[28px] p-1 sm:p-2">
          <PuzzleCanvas
            level={level}
            arrows={arrows}
            showGridDots={showGridDots}
            darkMode={darkMode}
            hintArrowId={hintArrowId}
            eraserMode={eraserMode}
            disabled={levelFailed || levelCompletedRef.current}
            onArrowTap={handleArrowTap}
          />
        </div>
      </main>

      {/* BOTTOM CONTROLS (Circular Hint with badge · Circular Eraser utility · Circular Grid toggle) */}
      <footer className="shrink-0 px-6 pt-2 pb-6 sm:pb-8">
        <div className="mx-auto flex max-w-sm items-center justify-center gap-7">
          {/* Hint button */}
          <div className="relative">
            {hintArrowId !== null && (
              <span className="animate-pulse-ring pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#078BEA]" />
            )}
            <button
              type="button"
              onClick={handleHintClick}
              aria-label={`Use hint (${progress.hintsAvailable} remaining)`}
              className={`relative flex h-16 w-16 items-center justify-center rounded-full bg-[var(--bg-elevated)] shadow-game-btn transition-all hover:scale-105 active:scale-95 ${
                hintArrowId !== null ? 'ring-2 ring-[#078BEA]' : ''
              }`}
            >
              <Lightbulb className="h-7 w-7 fill-amber-300/70 text-[#078BEA] stroke-[2.2]" />
            </button>
            <span className="font-mono-num pointer-events-none absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#078BEA] px-1.5 text-xs font-extrabold text-white shadow">
              {progress.hintsAvailable}
            </span>
          </div>

          {/* Eraser / safe-clear button (matches purple utility button in gameplay video) */}
          <div className="relative">
            <button
              type="button"
              onClick={handleEraserClick}
              aria-label={`Safe clear arrow (${progress.erasersAvailable} remaining)`}
              className={`relative flex h-16 w-16 items-center justify-center rounded-full bg-[var(--bg-elevated)] shadow-game-btn transition-all hover:scale-105 active:scale-95 ${
                eraserMode ? 'ring-2 ring-[#7C3AED] bg-purple-50 dark:bg-purple-950/50' : ''
              }`}
            >
              <Eraser className={`h-7 w-7 stroke-[2.2] ${eraserMode ? 'text-[#7C3AED]' : 'text-[#7C3AED]'}`} />
            </button>
            <span className="font-mono-num pointer-events-none absolute -top-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-[#7C3AED] px-1.5 text-xs font-extrabold text-white shadow">
              {progress.erasersAvailable}
            </span>
          </div>

          {/* Grid visibility toggle button */}
          <button
            type="button"
            onClick={handleGridToggle}
            aria-label={showGridDots ? 'Hide grid dots' : 'Show grid dots'}
            aria-pressed={showGridDots}
            className={`flex h-16 w-16 items-center justify-center rounded-full shadow-game-btn transition-all hover:scale-105 active:scale-95 ${
              showGridDots
                ? 'bg-[#EAF5FF] text-[#078BEA] ring-2 ring-[#078BEA]/35 dark:bg-[#102A49] dark:text-[#3EB0FF]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
            }`}
          >
            <Hash className="h-7 w-7 stroke-[2.3]" />
          </button>
        </div>
      </footer>

      {/* Level Failed Dialog */}
      {levelFailed && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101F4D]/45 p-5 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={t.levelFailed}
        >
          <div className="animate-pop-in w-full max-w-xs rounded-3xl bg-[var(--bg-elevated)] p-6 text-center shadow-2xl">
            <div className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl ${failReason === 'time' ? 'bg-amber-500/15' : 'bg-[#FF263D]/12'}`}>
              {failReason === 'time' ? (
                <Clock className="h-7 w-7 text-amber-500" />
              ) : (
                <Heart className="h-7 w-7 text-[#FF263D]" />
              )}
            </div>
            <h2 className="text-2xl font-extrabold text-[var(--navy-primary)]">
              {failReason === 'time' ? "Time's Up!" : t.levelFailed}
            </h2>
            <p className="mt-1.5 text-sm font-medium text-[var(--text-secondary)]">
              {failReason === 'time' ? (
                <>
                  Time ran out with <span className="font-mono-num font-bold">{remainingCount}</span> arrows left.
                </>
              ) : (
                <>
                  You ran out of hearts with <span className="font-mono-num font-bold">{remainingCount}</span> arrows left.
                </>
              )}
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleRestart}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#078BEA] text-sm font-bold text-white shadow-lg shadow-[#078BEA]/25 active:scale-[0.98]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>{t.retry}</span>
              </button>

              <button
                type="button"
                onClick={handleContinueAfterFail}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#EAF5FF] text-sm font-bold text-[#078BEA] active:scale-[0.98] dark:bg-[#102A49] dark:text-[#3EB0FF]"
              >
                {failReason === 'time' ? (
                  <>
                    <Clock className="h-4 w-4 text-[#078BEA]" />
                    <span>Continue (+30s)</span>
                  </>
                ) : (
                  <>
                    <Heart className="h-4 w-4 fill-[#FF263D] text-[#FF263D]" />
                    <span>Continue (+1 Heart)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onBack}
                className="h-11 w-full rounded-full text-sm font-bold text-[var(--text-secondary)] hover:text-[var(--navy-primary)]"
              >
                {t.mainMenu}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
