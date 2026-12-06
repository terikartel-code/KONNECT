import React, { useEffect } from 'react';

interface SplashScreenProps {
  onDone: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDone }) => {
  useEffect(() => {
    const timer = setTimeout(onDone, 950);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      onClick={onDone}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between py-12 px-6 watery-bg transition-opacity duration-300 cursor-pointer"
    >
      <div />
      <div className="flex flex-col items-center gap-4">
        <div className="w-24 h-24 rounded-full story-ring p-[3px] shadow-xl shadow-sky-900/20">
          <div className="w-full h-full rounded-full overflow-hidden bg-black flex items-center justify-center">
            <img
              src="/assets/aistudio/_____________________________TikTok_b1222756.jfif"
              alt="KONNECT emblem"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
        <div className="text-center">
          <h1 className="font-brand text-3xl font-extrabold text-zinc-950 dark:text-zinc-50">
            KONNECT
          </h1>
          <p className="text-xs text-slate-600 dark:text-sky-200/80 mt-1">
            Central High Campus Network
          </p>
        </div>
      </div>

      <div className="text-center">
        <p className="text-xs tracking-wide text-slate-600 dark:text-sky-200/70">
          Created by <span className="font-semibold text-zinc-800 dark:text-white">TERI</span>
        </p>
      </div>
    </div>
  );
};
