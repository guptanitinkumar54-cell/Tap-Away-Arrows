import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'pill' | 'row';
}

export function PWAInstallButton({ variant = 'pill' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Automatically hide once running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // Ignore clipboard errors in restricted contexts
      }
      document.body.removeChild(input);
    }
  };

  return (
    <>
      {variant === 'pill' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex h-11 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#078BEA] to-[#2563EB] px-4 text-xs font-extrabold text-white shadow-md shadow-[#078BEA]/30 transition-all hover:brightness-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#078BEA]"
        >
          <Download className="h-4 w-4" />
          <span>Install App</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center justify-between rounded-2xl bg-[#078BEA]/10 px-4 py-3 text-left text-sm font-bold text-[#078BEA] transition-colors hover:bg-[#078BEA]/15 dark:bg-[#29A5FF]/15 dark:text-[#38BDF8]"
        >
          <span className="flex items-center gap-3">
            <Download className="h-5 w-5" />
            Install App on Phone
          </span>
          <span className="text-xs font-semibold opacity-80">Free · Offline</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#101F4D]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Install Tap Away Arrows"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="animate-pop-in w-full max-w-sm rounded-3xl bg-[var(--bg-elevated)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#078BEA]/12 text-[#078BEA]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-extrabold text-[var(--navy-primary)]">
                  Install App
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isInIframe && (
              <div className="mb-3 flex items-start gap-2.5 rounded-2xl bg-amber-500/12 p-3 text-xs font-semibold text-amber-800 dark:text-amber-200">
                <ExternalLink className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Preview window ke andar browser direct Install allow nahi karta. Neeche se link copy karo ya <strong>Publish</strong> karke phone ke Chrome/Safari mein kholo!
                </span>
              </div>
            )}

            {isIOS ? (
              <div className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--navy-primary)]">
                  iPhone / iPad par install karein:
                </p>
                <div className="flex items-start gap-3 rounded-2xl bg-[var(--bg-subtle)] p-3">
                  <Share className="mt-0.5 h-4 w-4 shrink-0 text-[#078BEA]" />
                  <span>
                    1. Safari mein neeche <strong>Share</strong> button tap karo.
                  </span>
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-[var(--bg-subtle)] p-3">
                  <Download className="mt-0.5 h-4 w-4 shrink-0 text-[#078BEA]" />
                  <span>
                    2. Neeche scroll karke <strong>Add to Home Screen</strong> select karo.
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--navy-primary)]">
                  Android phone ya PC par install karein:
                </p>
                <div className="flex items-start gap-3 rounded-2xl bg-[var(--bg-subtle)] p-3">
                  <MoreVertical className="mt-0.5 h-4 w-4 shrink-0 text-[#078BEA]" />
                  <span>
                    1. Live link Chrome mein khol kar upar <strong>Menu (⋮)</strong> tap karo.
                  </span>
                </div>
                <div className="flex items-start gap-3 rounded-2xl bg-[var(--bg-subtle)] p-3">
                  <Download className="mt-0.5 h-4 w-4 shrink-0 text-[#078BEA]" />
                  <span>
                    2. <strong>Install app</strong> ya <strong>Add to Home screen</strong> choose karo.
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--bg-subtle)] py-2.5 text-xs font-bold text-[var(--navy-primary)] transition-colors hover:opacity-90"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-600">Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#078BEA]" />
                  <span>Copy App Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-2.5 w-full rounded-full bg-[#078BEA] py-3 text-sm font-bold text-white transition-all hover:bg-[#067AD0] active:scale-[0.98]"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </>
  );
}
