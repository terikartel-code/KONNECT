import React, { useState } from 'react';
import { Check, Search, Star, X } from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { Avatar } from './Avatar';
import { VerifiedBadge } from './VerifiedBadge';

interface CloseFriendsModalProps {
  onClose: () => void;
}

export const CloseFriendsModal: React.FC<CloseFriendsModalProps> = ({ onClose }) => {
  const { state, currentUser, toggleCloseFriend } = useHallPass();
  const [search, setSearch] = useState('');

  if (!currentUser) return null;

  const closeFriendIds = currentUser.closeFriends || [];
  const candidates = state.users
    .filter(
      (u) =>
        u.id !== currentUser.id &&
        u.role !== 'admin' &&
        u.status === 'active' &&
        !currentUser.permissions.blockedUserIds.includes(u.id)
    )
    .filter((u) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.classYearLabel.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      const aIn = closeFriendIds.includes(a.id) ? 1 : 0;
      const bIn = closeFriendIds.includes(b.id) ? 1 : 0;
      return bIn - aIn;
    });

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full close-friends-ring flex items-center justify-center text-white">
              <Star className="w-4 h-4 fill-white" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base leading-tight">Close Friends</h3>
              <p className="text-xs text-zinc-500">
                {closeFriendIds.length} selected · Sees your green-ring stories & notes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Close Close Friends modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search classmates..."
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
          {candidates.length === 0 ? (
            <p className="py-8 text-center text-sm text-zinc-500">No classmates found.</p>
          ) : (
            candidates.map((u) => {
              const isAdded = closeFriendIds.includes(u.id);
              return (
                <div
                  key={u.id}
                  className="py-2.5 px-1 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar user={u} size="sm" isCloseFriends={isAdded} hasStory={isAdded} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold flex items-center gap-1 truncate">
                        <span className="truncate">{u.fullName}</span>
                        {u.isVerified && <VerifiedBadge size="xs" />}
                      </div>
                      <div className="text-xs text-zinc-500 truncate">
                        @{u.username} · {u.classYearLabel}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCloseFriend(u.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer ${
                      isAdded
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                  >
                    {isAdded && <Check className="w-3.5 h-3.5" />}
                    <span>{isAdded ? 'Added' : 'Add'}</span>
                  </button>
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-semibold cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};
