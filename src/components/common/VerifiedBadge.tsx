import React from 'react';

interface VerifiedBadgeProps {
  size?: 'xs' | 'sm' | 'md';
  title?: string;
}

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  size = 'sm',
  title = 'Verified on Konnect',
}) => {
  const dim = size === 'xs' ? 'w-3.5 h-3.5' : size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 ${dim}`}
      title={title}
      aria-label={title}
    >
      <svg viewBox="0 0 24 24" className="w-full h-full" fill="none">
        <path
          d="M12 2L14.6 4.1L17.9 3.6L19.1 6.7L22 8.4L21.3 11.7L22.9 14.7L20.4 17L20.3 20.3L17 20.7L14.7 23.1L11.7 21.8L8.4 22.9L6.5 20.2L3.2 19.6L3.4 16.3L1.1 13.8L2.8 10.9L2.2 7.6L5.2 6.2L6.6 3.1L9.9 3.8L12 2Z"
          fill="#0095F6"
        />
        <path
          d="M8.8 12.4L10.9 14.5L15.4 9.8"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
};
