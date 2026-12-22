import { useState } from 'react';
import {
  Globe,
  Info,
  Moon,
  Music,
  ShieldCheck,
  Smartphone,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, Translations } from '../game/i18n';
import { LanguageCode, SettingsData } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  t: Translations;
  settings: SettingsData;
  initialSection?: 'settings' | 'about' | 'privacy';
  onUpdate: (next: Partial<SettingsData>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function SettingsModal({
  t,
  settings,
  initialSection = 'settings',
  onUpdate,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [section, setSection] = useState<'settings' | 'about' | 'privacy'>(initialSection);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101F4D]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={section === 'about' ? t.aboutDeveloper : t.settings}
      onClick={onClose}
    >
      <div
        className="animate-pop-in w-full max-w-md rounded-3xl bg-[var(--bg-elevated)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-[var(--navy-primary)]">
            {section === 'about'
              ? t.aboutDeveloper
              : section === 'privacy'
                ? 'Privacy Policy'
                : t.settings}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition-colors hover:text-[var(--navy-primary)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {section === 'settings' && (
          <div className="space-y-2.5">
            <ToggleRow
              icon={<Volume2 className="h-5 w-5 text-[#078BEA]" />}
              label="Sound Effects"
              checked={settings.soundEnabled}
              onToggle={() => onUpdate({ soundEnabled: !settings.soundEnabled })}
            />
            <ToggleRow
              icon={<Music className="h-5 w-5 text-[#078BEA]" />}
              label="Ambient Music"
              checked={settings.musicEnabled}
              onToggle={() => onUpdate({ musicEnabled: !settings.musicEnabled })}
            />
            <ToggleRow
              icon={<Smartphone className="h-5 w-5 text-[#078BEA]" />}
              label="Vibration & Haptics"
              checked={settings.vibrationEnabled}
              onToggle={() => onUpdate({ vibrationEnabled: !settings.vibrationEnabled })}
            />
            <ToggleRow
              icon={<Moon className="h-5 w-5 text-[#078BEA]" />}
              label="Dark Mode"
              checked={settings.darkMode}
              onToggle={() => onUpdate({ darkMode: !settings.darkMode })}
            />

            {/* Language Selector */}
            <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)] px-4 py-3">
              <div className="flex items-center gap-3">
                <Globe className="h-5 w-5 text-[#078BEA]" />
                <span className="text-sm font-semibold text-[var(--navy-primary)]">Language</span>
              </div>
              <select
                value={settings.language}
                onChange={(e) => onUpdate({ language: e.target.value as LanguageCode })}
                className="rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--navy-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#078BEA]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 space-y-2">
              <PWAInstallButton variant="row" />
              <button
                type="button"
                onClick={() => setSection('privacy')}
                className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-subtle)] px-4 py-3 text-left text-sm font-semibold text-[var(--navy-primary)] transition-colors hover:opacity-90"
              >
                <span className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-[#078BEA]" />
                  Privacy Policy
                </span>
                <span className="text-xs text-[var(--text-secondary)]">Offline</span>
              </button>

              <button
                type="button"
                onClick={() => setSection('about')}
                className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-subtle)] px-4 py-3 text-left text-sm font-semibold text-[var(--navy-primary)] transition-colors hover:opacity-90"
              >
                <span className="flex items-center gap-3">
                  <Info className="h-5 w-5 text-[#078BEA]" />
                  {t.aboutDeveloper}
                </span>
                <span className="text-xs text-[var(--text-secondary)]">Credits</span>
              </button>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#FF263D]/25 px-4 py-3 text-sm font-bold text-[#FF263D] transition-colors hover:bg-[#FF263D]/8"
                >
                  <Trash2 className="h-4 w-4" />
                  Reset Progress
                </button>
              ) : (
                <div className="rounded-2xl bg-[#FF263D]/10 p-3.5 text-center">
                  <p className="mb-3 text-xs font-semibold text-[#FF263D]">
                    Reset all unlocked levels, stars, and statistics? This cannot be undone.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="flex-1 rounded-xl bg-[var(--bg-elevated)] py-2 text-xs font-bold text-[var(--navy-primary)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                        onClose();
                      }}
                      className="flex-1 rounded-xl bg-[#FF263D] py-2 text-xs font-bold text-white"
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'about' && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#101F4D] shadow-lg">
              <svg viewBox="0 0 64 64" className="h-10 w-10" aria-hidden="true">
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
            <div>
              <h3 className="text-lg font-extrabold text-[var(--navy-primary)]">{t.appName}</h3>
              <p className="text-sm font-medium text-[var(--text-secondary)]">{t.tagline}</p>
            </div>
            <div className="rounded-2xl bg-[var(--bg-subtle)] p-4">
              <p className="text-xs font-medium text-[var(--text-secondary)]">Developer</p>
              <p className="mt-1 text-base font-extrabold text-[var(--navy-primary)]">
                Nitin Gupta
              </p>
              <p className="mt-1 text-xs font-semibold text-[#078BEA]">{t.developerBy}</p>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Featuring 500 mathematically validated directional arrow puzzles designed for calm focus,
              spatial logic, and offline play.
            </p>
            <button
              type="button"
              onClick={() => setSection('settings')}
              className="w-full rounded-full bg-[#078BEA] py-3 text-sm font-bold text-white"
            >
              Back to {t.settings}
            </button>
          </div>
        )}

        {section === 'privacy' && (
          <div className="space-y-4">
            <div className="space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              <p>
                {t.appName} works fully offline with no mandatory login, account registration, or
                tracking analytics.
              </p>
              <p>
                All game progress—including unlocked levels, stars, hints, daily challenge streaks,
                and audio preferences—is stored locally on your device only.
              </p>
              <p>
                You can permanently clear all saved local data at any time using Reset Progress in
                Settings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSection('settings')}
              className="w-full rounded-full bg-[#078BEA] py-3 text-sm font-bold text-white"
            >
              Back to {t.settings}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

interface ToggleRowProps {
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleRow({ icon, label, checked, onToggle }: ToggleRowProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between rounded-2xl bg-[var(--bg-subtle)] px-4 py-3 transition-colors hover:opacity-95"
      role="switch"
      aria-checked={checked}
    >
      <span className="flex items-center gap-3 text-sm font-semibold text-[var(--navy-primary)]">
        {icon}
        {label}
      </span>
      <span
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
          checked ? 'bg-[#078BEA]' : 'bg-slate-300 dark:bg-slate-600'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}
