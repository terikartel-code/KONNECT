import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  Flame,
  Music,
  Sparkles,
  Trophy,
  Utensils,
} from 'lucide-react';
import { MediaAsset, MediaFilter } from '../../types/hallpass';

export const FILTER_CSS: Record<MediaFilter, string> = {
  normal: '',
  warm: 'sepia-[0.22] saturate-[1.2] contrast-[1.03]',
  cool: 'hue-rotate-[12deg] saturate-[1.08] brightness-[1.03]',
  bw: 'grayscale contrast-[1.15]',
  vintage: 'sepia-[0.42] contrast-[0.95] brightness-[1.04]',
  vivid: 'saturate-[1.45] contrast-[1.08]',
};

const POSTER_PALETTES: Record<
  NonNullable<MediaAsset['posterTheme']>,
  { bg: string; accent: string; Icon: React.FC<{ className?: string }> }
> = {
  spirit_week: {
    bg: 'from-rose-600 via-orange-500 to-amber-400',
    accent: 'text-amber-100',
    Icon: Flame,
  },
  taco_tuesday: {
    bg: 'from-amber-500 via-orange-600 to-red-600',
    accent: 'text-amber-100',
    Icon: Utensils,
  },
  prom_2026: {
    bg: 'from-slate-900 via-indigo-950 to-rose-900',
    accent: 'text-amber-200',
    Icon: Sparkles,
  },
  ap_bio: {
    bg: 'from-emerald-700 via-teal-700 to-cyan-800',
    accent: 'text-emerald-100',
    Icon: BookOpen,
  },
  track_meet: {
    bg: 'from-sky-600 via-blue-700 to-indigo-900',
    accent: 'text-sky-100',
    Icon: Trophy,
  },
  senior_sunrise: {
    bg: 'from-orange-500 via-rose-500 to-purple-700',
    accent: 'text-orange-100',
    Icon: Calendar,
  },
  talent_show: {
    bg: 'from-fuchsia-700 via-purple-800 to-slate-900',
    accent: 'text-fuchsia-200',
    Icon: Music,
  },
  library_finals: {
    bg: 'from-zinc-800 via-stone-800 to-amber-900',
    accent: 'text-amber-200',
    Icon: BookOpen,
  },
  pep_band: {
    bg: 'from-red-700 via-rose-700 to-amber-600',
    accent: 'text-amber-100',
    Icon: Award,
  },
  meme_monday: {
    bg: 'from-zinc-900 via-slate-800 to-zinc-950',
    accent: 'text-rose-300',
    Icon: Flame,
  },
};

interface MediaRendererProps {
  media: MediaAsset;
  className?: string;
  isReelAnimated?: boolean;
}

export const MediaRenderer: React.FC<MediaRendererProps> = ({
  media,
  className = '',
  isReelAnimated = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!media) {
    return null;
  }

  const filterCls = FILTER_CSS[media.filter || 'normal'] || '';

  if (media.type === 'image' && media.url && !imgFailed) {
    return (
      <img
        src={media.url}
        alt={media.posterTitle || 'KONNECT campus moment'}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover select-none ${filterCls} ${
          isReelAnimated ? 'animate-reel-motion' : ''
        } ${className}`}
      />
    );
  }

  const themeKey = media.posterTheme || 'spirit_week';
  const palette = POSTER_PALETTES[themeKey] || POSTER_PALETTES.spirit_week;
  const ThemeIcon = palette.Icon;

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br ${palette.bg} flex flex-col justify-between p-6 md:p-8 text-white overflow-hidden select-none ${filterCls} ${className}`}
    >
      {/* Subtle geometric pattern */}
      <svg
        className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
        viewBox="0 0 400 400"
        fill="none"
      >
        <circle cx="340" cy="60" r="110" stroke="white" strokeWidth="1.5" />
        <circle cx="340" cy="60" r="70" stroke="white" strokeWidth="1" strokeDasharray="4 6" />
        <circle cx="50" cy="340" r="130" stroke="white" strokeWidth="1.5" />
      </svg>

      <div className="relative z-10 flex items-center justify-between">
        <span className={`text-xs font-semibold tracking-wider uppercase ${palette.accent}`}>
          {media.posterBadge || 'Central High · KONNECT'}
        </span>
        <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-sm flex items-center justify-center">
          <ThemeIcon className="w-5 h-5 text-white" />
        </div>
      </div>

      <div className="relative z-10 my-auto py-4">
        <h3 className="font-display text-2xl md:text-3xl font-extrabold leading-tight tracking-tight text-balance">
          {media.posterTitle || 'Campus Highlight'}
        </h3>
        {media.posterSubtitle && (
          <p className="mt-2.5 text-sm md:text-base text-white/85 leading-relaxed max-w-md">
            {media.posterSubtitle}
          </p>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between text-xs text-white/75 border-t border-white/15 pt-3">
        <span>Central High Wildcats</span>
        <span className="font-mono-num">2026</span>
      </div>
    </div>
  );
};
