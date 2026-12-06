import React, { useEffect, useState } from 'react';
import { User } from '../../types/hallpass';

interface AvatarProps {
  user?: Pick<User, 'fullName' | 'username' | 'avatarUrl' | 'avatarColor' | 'isOnline'>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  hasStory?: boolean;
  storySeen?: boolean;
  isCloseFriends?: boolean;
  showOnlineDot?: boolean;
  onClick?: () => void;
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-20 h-20 md:w-24 md:h-24 text-2xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  user,
  size = 'md',
  hasStory = false,
  storySeen = false,
  isCloseFriends = false,
  showOnlineDot = false,
  onClick,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [user?.avatarUrl]);

  const initials = (user?.fullName || user?.username || 'KN')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  const innerContent = (
    <div
      className={`relative rounded-full overflow-hidden flex items-center justify-center font-display font-bold text-white bg-gradient-to-br ${
        user?.avatarColor || 'from-rose-500 to-amber-500'
      } ${SIZE_CLASSES[size]} ${hasStory ? 'ring-2 ring-white dark:ring-zinc-950' : ''}`}
    >
      {user?.avatarUrl && !imgError ? (
        <img
          src={user.avatarUrl}
          alt={user.fullName}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );

  const ringClass = storySeen
    ? 'bg-zinc-300 dark:bg-zinc-700'
    : isCloseFriends
      ? 'close-friends-ring'
      : 'story-ring';

  const wrapped = hasStory ? (
    <div className={`rounded-full p-[2.5px] shrink-0 ${ringClass}`}>
      {innerContent}
    </div>
  ) : (
    <div className="shrink-0">{innerContent}</div>
  );

  return (
    <div
      onClick={onClick}
      className={`relative inline-flex shrink-0 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {wrapped}
      {showOnlineDot && user?.isOnline && (
        <span
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-950"
          title="Online now"
        />
      )}
    </div>
  );
};
