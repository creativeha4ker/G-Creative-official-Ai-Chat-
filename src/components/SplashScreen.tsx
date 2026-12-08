import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 1500);
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#081120] px-6 text-center text-white"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col items-center"
      >
        <div className="relative mb-7 h-28 w-28 overflow-hidden rounded-3xl border border-[#D4AF37]/40 bg-[#0F1C33] shadow-2xl shadow-black/60">
          {!imgError ? (
            <img
              src="/src/assets/images/g_creative_emblem_1796715030412.jpg"
              alt="G-Creative Official AI Emblem"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center font-display text-4xl font-bold text-[#D4AF37]">
              G
            </div>
          )}
        </div>

        <h1 className="font-display text-2xl font-bold tracking-wider text-white sm:text-3xl">
          G-CREATIVE OFFICIAL AI
        </h1>
        <p className="mt-2.5 text-sm font-medium text-[#D4AF37] sm:text-base">
          Your Intelligence. Your Creativity. Your AI.
        </p>

        <div className="mt-8 flex flex-col items-center gap-3">
          <div className="h-1 w-44 overflow-hidden rounded-full bg-white/10">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '0%' }}
              transition={{ duration: 1.25, ease: [0.16, 1, 0.3, 1] }}
              className="h-full w-full rounded-full bg-[#D4AF37]"
            />
          </div>
          <span className="text-xs text-slate-400">Initializing local offline workspace</span>
        </div>
      </motion.div>

      <button
        type="button"
        onClick={onComplete}
        className="mt-10 min-h-[44px] px-5 py-2 text-xs font-medium text-slate-400 transition-colors hover:text-[#D4AF37] focus-visible:outline-2 focus-visible:outline-[#D4AF37]"
      >
        Skip Intro
      </button>
    </motion.div>
  );
};
