import React from 'react';
import { Download, Sparkles, X } from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { CURRENT_APP_VERSION } from '../../version';

interface UpdateNoticeModalProps {
  onClose: () => void;
}

export const UpdateNoticeModal: React.FC<UpdateNoticeModalProps> = ({ onClose }) => {
  const { state } = useHallPass();
  const { latestAppVersion, apkDownloadUrl, updateNotes } = state.settings;
  const safeHref =
    apkDownloadUrl && /^https?:\/\//i.test(apkDownloadUrl.trim())
      ? apkDownloadUrl.trim()
      : '';

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-base">Update Available</h2>
              <p className="text-xs text-zinc-500 font-mono-num">
                Installed v{CURRENT_APP_VERSION} → New v{latestAppVersion}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Close update notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
          {updateNotes || 'A newer version of KONNECT is ready with fresh campus features and fixes.'}
        </div>

        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download KONNECT v{latestAppVersion} APK</span>
          </a>
        ) : (
          <p className="text-xs text-zinc-500 text-center">
            Ask TERI Admin for the latest APK link or check the pinned School Announcement.
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
        >
          Maybe Later
        </button>
      </div>
    </div>
  );
};
