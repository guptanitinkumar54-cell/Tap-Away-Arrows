import { useEffect, useRef } from 'react';
import { Clock, Star } from 'lucide-react';
import { TOTAL_LEVELS } from '../game/generator';
import { Translations } from '../game/i18n';
import { formatTimeMMSS } from '../game/shapes';
import { LevelDefinition } from '../types/game';
import { PuzzlePreview } from './PuzzlePreview';

interface LevelCompletedScreenProps {
  t: Translations;
  level: LevelDefinition;
  starsEarned: number;
  timeSec: number;
  isNewBestTime: boolean;
  rewardMessage: string | null;
  onNextGame: () => void;
  onMainMenu: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  angle: number;
  spin: number;
}

const CONFETTI_COLORS = [
  '#FFD93D',
  '#FF6B9D',
  '#6BCB77',
  '#FFFFFF',
  '#B892FF',
  '#4DF0FF',
  '#FF9F45',
];

export function LevelCompletedScreen({
  t,
  level,
  starsEarned,
  timeSec,
  isNewBestTime,
  rewardMessage,
  onNextGame,
  onMainMenu,
}: LevelCompletedScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = 90;
    const pieces: ConfettiPiece[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight - window.innerHeight * 0.4,
      vx: (Math.random() - 0.5) * 2.1,
      vy: 1.6 + Math.random() * 2.6,
      w: 7 + (idx % 5) * 1.5,
      h: 11 + (idx % 4) * 2,
      color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
      angle: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.14,
    }));

    let rafId = 0;
    const animate = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (const p of pieces) {
        p.x += p.vx + Math.sin(p.angle) * 0.5;
        p.y += p.vy;
        p.angle += p.spin;
        if (p.y > window.innerHeight + 24) {
          p.y = -20;
          p.x = Math.random() * window.innerWidth;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const hasNextLevel = !level.isDaily && level.levelNumber < TOTAL_LEVELS;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-between overflow-hidden px-6 py-10 text-white"
      style={{
        background: 'radial-gradient(circle at 50% 44%, #3BB2FF 0%, #078BEA 52%, #006FD1 100%)',
      }}
    >
      {/* Rotating radial celebration rays */}
      <div
        className="radial-celebration-rays animate-rays-rotate pointer-events-none absolute -inset-[50%] opacity-80"
        aria-hidden="true"
      />

      {/* Confetti overlay canvas */}
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <p className="text-3xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm sm:text-4xl">
          {t.trainYourBrain}
        </p>
        <p className="mt-2 text-2xl font-extrabold tracking-tight text-white/95 drop-shadow-sm sm:text-3xl">
          {t.levelCompleted}
        </p>
        <p className="mt-1 text-sm font-bold text-sky-100">
          {level.isDaily ? t.dailyChallenge : `${t.level} ${level.levelNumber}`} · {level.shapeName}
        </p>

        {/* Stars + completion time */}
        <div className="mt-2.5 flex items-center gap-3">
          <div className="flex items-center gap-1" aria-label={`${starsEarned} of 3 stars`}>
            {[1, 2, 3].map((s) => (
              <Star
                key={s}
                className={`h-5 w-5 drop-shadow ${
                  s <= starsEarned
                    ? 'fill-amber-300 text-amber-300'
                    : 'fill-white/25 text-white/40'
                }`}
              />
            ))}
          </div>
          <div className="flex items-center gap-1 rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold text-white backdrop-blur-sm">
            <Clock className="h-3.5 w-3.5" />
            <span className="font-mono-num">{formatTimeMMSS(timeSec)}</span>
            {isNewBestTime && <span className="ml-1 text-amber-200">Best!</span>}
          </div>
        </div>
      </div>

      {/* White rounded puzzle preview card */}
      <div className="animate-pop-in relative z-10 flex aspect-square w-64 items-center justify-center rounded-[30px] bg-white p-5 shadow-2xl shadow-[#004A94]/35 sm:w-72 sm:p-6">
        <PuzzlePreview level={level} />
      </div>

      {/* Buttons */}
      <div className="relative z-10 flex w-full max-w-xs flex-col items-center gap-3.5">
        {rewardMessage && (
          <p className="rounded-full bg-white/20 px-4 py-1 text-xs font-bold text-white backdrop-blur-sm">
            {rewardMessage}
          </p>
        )}

        <button
          type="button"
          onClick={onNextGame}
          className="flex h-14 w-full flex-col items-center justify-center rounded-full bg-white px-6 text-[#078BEA] shadow-xl shadow-[#004A94]/25 transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <span className="text-base font-extrabold leading-tight">
            {level.isDaily ? t.play : hasNextLevel ? t.nextGame : t.newGame}
          </span>
          {!level.isDaily && hasNextLevel && (
            <span className="font-mono-num text-[11px] font-semibold text-[#50596F]">
              {t.level} {level.levelNumber + 1}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onMainMenu}
          className="px-6 py-2 text-base font-bold text-white/95 transition-opacity hover:opacity-80"
        >
          {t.mainMenu}
        </button>
      </div>
    </div>
  );
}
