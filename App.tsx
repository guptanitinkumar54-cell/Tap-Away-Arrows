import { useCallback, useEffect, useMemo, useState } from 'react';
import { DailyChallengeScreen } from './components/DailyChallengeScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { LevelCompletedScreen } from './components/LevelCompletedScreen';
import { LevelSelectScreen } from './components/LevelSelectScreen';
import { MainMenu } from './components/MainMenu';
import { SettingsModal } from './components/SettingsModal';
import { SplashScreen } from './components/SplashScreen';
import { StatsScreen } from './components/StatsScreen';
import { soundEngine } from './game/audio';
import { getDailyChallengeLevel, getLevel, TOTAL_LEVELS } from './game/generator';
import { getTranslations } from './game/i18n';
import { getTodayDateKey } from './game/prng';
import { useOnlineStatus } from './hooks/usePWAInstall';
import {
  clearAllProgress,
  computeNextStreak,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
} from './game/storage';
import { GameScreen, LevelDefinition, ProgressData, SettingsData } from './types/game';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('SPLASH');
  const [progress, setProgress] = useState<ProgressData>(() => loadProgress());
  const [settings, setSettings] = useState<SettingsData>(() => loadSettings());
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(() => getLevel(1));
  const [lastStarsEarned, setLastStarsEarned] = useState(3);
  const [lastTimeSec, setLastTimeSec] = useState(0);
  const [lastIsNewBestTime, setLastIsNewBestTime] = useState(false);
  const [lastRewardMessage, setLastRewardMessage] = useState<string | null>(null);
  const [settingsModal, setSettingsModal] = useState<'closed' | 'settings' | 'about' | 'privacy'>('closed');

  const t = useMemo(() => getTranslations(settings.language), [settings.language]);
  const isOnline = useOnlineStatus();

  // Sync dark mode class with documentElement for Tailwind v4 @custom-variant dark
  useEffect(() => {
    const root = document.documentElement;
    if (settings.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
  }, [settings.darkMode, settings.language]);

  // Sync audio & haptics engine with settings
  useEffect(() => {
    soundEngine.configure({
      soundEnabled: settings.soundEnabled,
      musicEnabled: settings.musicEnabled,
      vibrationEnabled: settings.vibrationEnabled,
    });
  }, [settings.soundEnabled, settings.musicEnabled, settings.vibrationEnabled]);

  const updateProgress = useCallback((updater: (prev: ProgressData) => ProgressData) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveProgress(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<SettingsData>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const startLevel = useCallback(
    (levelNumber: number) => {
      soundEngine.unlock();
      soundEngine.playMenuTransition();
      const safeNum = Math.max(1, Math.min(TOTAL_LEVELS, levelNumber));
      const lvl = getLevel(safeNum);
      setActiveLevel(lvl);
      setScreen('GAMEPLAY');
      updateProgress((prev) => ({
        ...prev,
        lastPlayedLevel: safeNum,
      }));
    },
    [updateProgress]
  );

  const startDailyChallenge = useCallback((dateKey: string) => {
    soundEngine.unlock();
    soundEngine.playMenuTransition();
    const lvl = getDailyChallengeLevel(dateKey);
    setActiveLevel(lvl);
    setScreen('GAMEPLAY');
  }, []);

  const handleArrowRemovedStat = useCallback(() => {
    updateProgress((prev) => ({
      ...prev,
      totalArrowsRemoved: prev.totalArrowsRemoved + 1,
      totalAttempts: prev.totalAttempts + 1,
    }));
  }, [updateProgress]);

  const handleBlockedTapStat = useCallback(() => {
    updateProgress((prev) => ({
      ...prev,
      totalBlockedTaps: prev.totalBlockedTaps + 1,
      totalAttempts: prev.totalAttempts + 1,
    }));
  }, [updateProgress]);

  const handleUseHint = useCallback((): boolean => {
    let allowed = false;
    setProgress((prev) => {
      if (prev.hintsAvailable <= 0) return prev;
      allowed = true;
      const next = {
        ...prev,
        hintsAvailable: prev.hintsAvailable - 1,
        totalHintsUsed: prev.totalHintsUsed + 1,
      };
      saveProgress(next);
      return next;
    });
    return allowed;
  }, []);

  const handleUseEraser = useCallback((): boolean => {
    let allowed = false;
    setProgress((prev) => {
      if (prev.erasersAvailable <= 0) return prev;
      allowed = true;
      const next = {
        ...prev,
        erasersAvailable: prev.erasersAvailable - 1,
        totalErasersUsed: prev.totalErasersUsed + 1,
      };
      saveProgress(next);
      return next;
    });
    return allowed;
  }, []);

  const handleLevelComplete = useCallback(
    (heartsLeft: number, elapsedSec: number) => {
      const stars = Math.max(1, Math.min(3, heartsLeft));
      setLastStarsEarned(stars);
      setLastTimeSec(elapsedSec);
      setLastIsNewBestTime(false);

      if (activeLevel.isDaily && activeLevel.dailyDateKey) {
        const dk = activeLevel.dailyDateKey;
        let bonusMsg: string | null = null;
        updateProgress((prev) => {
          const alreadyDone = prev.daily.completedDates.includes(dk);
          const nextCompletedDates = alreadyDone
            ? prev.daily.completedDates
            : [...prev.daily.completedDates, dk];
          const nextStreak = computeNextStreak(prev.daily, dk);
          if (!alreadyDone) {
            bonusMsg = '+2 Bonus Hints & +1 Clear Charge!';
          }
          return {
            ...prev,
            hintsAvailable: alreadyDone ? prev.hintsAvailable : prev.hintsAvailable + 2,
            erasersAvailable: alreadyDone ? prev.erasersAvailable : prev.erasersAvailable + 1,
            perfectClears: heartsLeft === 3 && !alreadyDone ? prev.perfectClears + 1 : prev.perfectClears,
            daily: {
              ...prev.daily,
              completedDates: nextCompletedDates,
              claimedRewardDates: alreadyDone
                ? prev.daily.claimedRewardDates
                : [...prev.daily.claimedRewardDates, dk],
              streak: nextStreak,
              lastCompletedDate: dk,
            },
          };
        });
        setLastRewardMessage(bonusMsg);
      } else {
        const num = activeLevel.levelNumber;
        let bonusMsg: string | null = null;
        const prevBest = progress.completedLevels[num]?.bestTimeSec;
        if (elapsedSec > 0 && (prevBest === undefined || elapsedSec < prevBest)) {
          setLastIsNewBestTime(true);
        }
        updateProgress((prev) => {
          const existing = prev.completedLevels[num];
          const isFirstTime = !existing;
          const nextUnlocked = Math.min(TOTAL_LEVELS, Math.max(prev.unlockedLevel, num + 1));
          const grantHint = isFirstTime && (num % 3 === 0 || heartsLeft === 3);
          const grantEraser = isFirstTime && num % 5 === 0;
          if (grantHint && grantEraser) {
            bonusMsg = 'Reward: +1 Hint & +1 Clear Charge';
          } else if (grantHint) {
            bonusMsg = 'Reward: +1 Bonus Hint';
          } else if (grantEraser) {
            bonusMsg = 'Reward: +1 Clear Charge';
          }

          const bestTimeSec =
            elapsedSec > 0
              ? existing?.bestTimeSec !== undefined
                ? Math.min(existing.bestTimeSec, elapsedSec)
                : elapsedSec
              : existing?.bestTimeSec;

          return {
            ...prev,
            unlockedLevel: nextUnlocked,
            highestLevelReached: Math.max(prev.highestLevelReached, nextUnlocked),
            totalLevelsCompleted: isFirstTime ? prev.totalLevelsCompleted + 1 : prev.totalLevelsCompleted,
            perfectClears: isFirstTime && heartsLeft === 3 ? prev.perfectClears + 1 : prev.perfectClears,
            hintsAvailable: grantHint ? prev.hintsAvailable + 1 : prev.hintsAvailable,
            erasersAvailable: grantEraser ? prev.erasersAvailable + 1 : prev.erasersAvailable,
            completedLevels: {
              ...prev.completedLevels,
              [num]: {
                stars: Math.max(existing?.stars ?? 0, stars),
                bestRemainingHearts: Math.max(existing?.bestRemainingHearts ?? 0, heartsLeft),
                completedAt: existing?.completedAt ?? Date.now(),
                bestTimeSec,
              },
            },
          };
        });
        setLastRewardMessage(bonusMsg);
      }

      setScreen('LEVEL_COMPLETE');
    },
    [activeLevel, progress.completedLevels, updateProgress]
  );

  const handleClaimDailyReward = useCallback(
    (dateKey: string) => {
      soundEngine.playHint();
      updateProgress((prev) => {
        if (prev.daily.claimedRewardDates.includes(dateKey)) return prev;
        return {
          ...prev,
          hintsAvailable: prev.hintsAvailable + 2,
          daily: {
            ...prev.daily,
            claimedRewardDates: [...prev.daily.claimedRewardDates, dateKey],
          },
        };
      });
    },
    [updateProgress]
  );

  const handleResetProgress = useCallback(() => {
    const fresh = clearAllProgress();
    setProgress(fresh);
    setActiveLevel(getLevel(1));
  }, []);

  const todayKey = getTodayDateKey();
  const todayCompleted = progress.daily.completedDates.includes(todayKey);

  return (
    <div className="h-dvh w-full overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {screen === 'SPLASH' && (
        <SplashScreen t={t} onComplete={() => setScreen('MENU')} />
      )}

      {screen === 'MENU' && (
        <MainMenu
          t={t}
          progress={progress}
          todayCompleted={todayCompleted}
          onPlay={() => startLevel(1)}
          onContinue={() => startLevel(Math.min(TOTAL_LEVELS, progress.unlockedLevel))}
          onOpenLevels={() => {
            soundEngine.playButtonTap();
            setScreen('LEVEL_SELECT');
          }}
          onOpenDaily={() => {
            soundEngine.playButtonTap();
            setScreen('DAILY');
          }}
          onOpenStats={() => {
            soundEngine.playButtonTap();
            setScreen('STATS');
          }}
          onOpenSettings={() => {
            soundEngine.playButtonTap();
            setSettingsModal('settings');
          }}
          onOpenAbout={() => {
            soundEngine.playButtonTap();
            setSettingsModal('about');
          }}
        />
      )}

      {screen === 'GAMEPLAY' && (
        <GameplayScreen
          t={t}
          level={activeLevel}
          progress={progress}
          darkMode={settings.darkMode}
          initialGridDots={settings.gridDotsDefault}
          isPaused={settingsModal !== 'closed'}
          onArrowRemovedStat={handleArrowRemovedStat}
          onBlockedTapStat={handleBlockedTapStat}
          onUseHint={handleUseHint}
          onUseEraser={handleUseEraser}
          onLevelComplete={handleLevelComplete}
          onToggleGridDots={(visible) => updateSettings({ gridDotsDefault: visible })}
          onBack={() => {
            soundEngine.playButtonTap();
            setScreen(activeLevel.isDaily ? 'DAILY' : 'MENU');
          }}
          onOpenSettings={() => {
            soundEngine.playButtonTap();
            setSettingsModal('settings');
          }}
        />
      )}

      {screen === 'LEVEL_COMPLETE' && (
        <LevelCompletedScreen
          t={t}
          level={activeLevel}
          starsEarned={lastStarsEarned}
          timeSec={lastTimeSec}
          isNewBestTime={lastIsNewBestTime}
          rewardMessage={lastRewardMessage}
          onNextGame={() => {
            if (activeLevel.isDaily) {
              startLevel(Math.min(TOTAL_LEVELS, progress.unlockedLevel));
            } else if (activeLevel.levelNumber < TOTAL_LEVELS) {
              startLevel(activeLevel.levelNumber + 1);
            } else {
              startLevel(1);
            }
          }}
          onMainMenu={() => {
            soundEngine.playButtonTap();
            setScreen('MENU');
          }}
        />
      )}

      {screen === 'LEVEL_SELECT' && (
        <LevelSelectScreen
          t={t}
          progress={progress}
          onSelectLevel={startLevel}
          onBack={() => {
            soundEngine.playButtonTap();
            setScreen('MENU');
          }}
        />
      )}

      {screen === 'DAILY' && (
        <DailyChallengeScreen
          t={t}
          progress={progress}
          onPlayDaily={startDailyChallenge}
          onClaimReward={handleClaimDailyReward}
          onBack={() => {
            soundEngine.playButtonTap();
            setScreen('MENU');
          }}
        />
      )}

      {screen === 'STATS' && (
        <StatsScreen
          t={t}
          progress={progress}
          onBack={() => {
            soundEngine.playButtonTap();
            setScreen('MENU');
          }}
        />
      )}

      {settingsModal !== 'closed' && (
        <SettingsModal
          t={t}
          settings={settings}
          initialSection={settingsModal}
          onUpdate={updateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => {
            soundEngine.playButtonTap();
            setSettingsModal('closed');
          }}
        />
      )}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-white shadow-lg">
          <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
          Offline Mode
        </div>
      )}
    </div>
  );
}
