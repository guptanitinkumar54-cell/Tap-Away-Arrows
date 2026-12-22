import { useEffect, useState } from 'react';
import { Translations } from '../game/i18n';

interface SplashScreenProps {
  t: Translations;
  onComplete: () => void;
}

export function SplashScreen({ t, onComplete }: SplashScreenProps) {
  const [progress, setProgress] = useState(8);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const duration = 1550;
    let rafId = 0;
    let doneTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round(8 + (elapsed / duration) * 92));
      setProgress(pct);
      if (elapsed < duration) {
        rafId = requestAnimationFrame(tick);
      } else {
        setLeaving(true);
        doneTimer = window.setTimeout(onComplete, 300);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-12 text-white transition-opacity duration-300 ${
        leaving ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        background: 'linear-gradient(155deg, #078BEA 0%, #0E4DA4 48%, #101F4D 100%)',
      }}
    >
      <div className="h-6" />

      <div className="flex flex-col items-center text-center">
        {/* Rotating directional arrows emblem */}
        <div className="relative mb-8 flex h-36 w-36 items-center justify-center">
          <div className="animate-spin-slow absolute inset-0 rounded-full border-2 border-dashed border-white/25" />
          <svg
            viewBox="0 0 120 120"
            className="animate-spin-slow h-32 w-32 drop-shadow-xl"
            style={{ animationDuration: '12s' }}
          >
            {/* Top arrow */}
            <path
              d="M36 26 H76 M76 26 L66 17 M76 26 L66 35"
              stroke="#FFFFFF"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Right arrow */}
            <path
              d="M94 38 V78 M94 78 L85 68 M94 78 L103 68"
              stroke="#7CD0FF"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Bottom arrow */}
            <path
              d="M84 94 H44 M44 94 L54 85 M44 94 L54 103"
              stroke="#FFFFFF"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            {/* Left arrow */}
            <path
              d="M26 82 V42 M26 42 L17 52 M26 42 L35 52"
              stroke="#7CD0FF"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </svg>

          {/* Center geometric tile */}
          <div className="absolute flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-xl">
            <svg viewBox="0 0 36 36" className="h-9 w-9">
              <path
                d="M7 24 V13 Q7 9 11 9 H27 M27 9 L20 3.5 M27 9 L20 14.5"
                stroke="#101F4D"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <path
                d="M15 28 H26 M26 28 L21.5 23.5 M26 28 L21.5 32.5"
                stroke="#078BEA"
                strokeWidth="3.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </div>
        </div>

        <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
          {t.appName}
        </h1>
        <p className="mt-2 text-base font-medium tracking-wide text-sky-100/90 sm:text-lg">
          {t.tagline}
        </p>

        {/* Smooth loading bar */}
        <div className="mt-10 w-56 overflow-hidden rounded-full bg-white/20 p-0.5 backdrop-blur-sm">
          <div
            className="h-2 rounded-full bg-white transition-all duration-100 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <p className="text-xs font-medium tracking-wider text-sky-100/80">
        {t.developerBy}
      </p>
    </div>
  );
}
