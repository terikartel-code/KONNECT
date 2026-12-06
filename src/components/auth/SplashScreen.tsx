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
        <div className="w-20 h-20 rounded-3xl story-ring p-[3px] shadow-lg shadow-sky-500/20">
          <div className="w-full h-full rounded-[21px] bg-white/95 dark:bg-slate-950/95 flex items-center justify-center">
            <svg
              viewBox="0 0 36 36"
              className="w-10 h-10 text-sky-600 dark:text-sky-400"
              fill="none"
            >
              <rect
                x="4"
                y="6"
                width="28"
                height="24"
                rx="6"
                stroke="currentColor"
                strokeWidth="2.5"
              />
              <path
                d="M12.5 12V24M23.5 12L15 18L23.5 24"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
        <div className="text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-zinc-950 dark:text-zinc-50">
            Konnect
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
