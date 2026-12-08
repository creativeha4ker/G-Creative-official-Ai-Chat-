import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#081120] transition-colors hover:bg-[#E5C158] whitespace-nowrap shrink-0 ${
          compact ? 'w-full' : ''
        }`}
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Install Offline App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-[#D4AF37]/60 hover:text-slate-900 dark:border-white/15 dark:text-slate-200 dark:hover:border-[#D4AF37]/60 dark:hover:text-white whitespace-nowrap shrink-0 ${
          compact ? 'w-full' : ''
        }`}
      >
        <Smartphone className="h-4 w-4 shrink-0 text-[#D4AF37]" />
        <span>{isIOS ? 'Install on iOS' : 'Install on Android'}</span>
      </button>

      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-white/10 dark:bg-[#0F1C33] dark:text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold">Install G-Creative Official AI</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Run offline as a standalone app on your device
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install guide"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {isIOS ? (
                <>
                  <p>1. Open this app in Safari on your iPhone or iPad.</p>
                  <p>2. Tap the Share button in the browser toolbar.</p>
                  <p>3. Tap Add to Home Screen to launch G-Creative Official AI offline.</p>
                </>
              ) : (
                <>
                  <p>1. Open this app in Chrome or Edge on your Android phone or desktop.</p>
                  <p>2. Tap the browser menu icon and choose Install App or Add to Home Screen.</p>
                  <p>3. Once installed and your GGUF model is saved in AI Models, conversations run 100% offline.</p>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#D4AF37] px-4 py-2.5 text-sm font-semibold text-[#081120] transition-colors hover:bg-[#E5C158]"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
