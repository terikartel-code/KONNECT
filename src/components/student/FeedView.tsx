import React, { useState } from 'react';
import { Megaphone, MessageSquareHeart, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { formatRelativeTime } from '../../utils/time';
import { Avatar } from '../common/Avatar';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { ConfessionsBoard } from './ConfessionsBoard';
import { PostCard } from './PostCard';

interface FeedViewProps {
  onOpenStory: (authorId: string) => void;
  onOpenCreateStory: () => void;
  onOpenProfile: (userId: string) => void;
  onSearchTag: (tag: string) => void;
  onOpenMarket: () => void;
  onOpenShop: () => void;
}

export const FeedView: React.FC<FeedViewProps> = ({
  onOpenStory,
  onOpenCreateStory,
  onOpenProfile,
  onSearchTag,
  onOpenMarket,
  onOpenShop,
}) => {
  const { state, currentUser, toggleFollow } = useHallPass();
  const [feedFilter, setFeedFilter] = useState<'all' | 'following' | 'confessions'>('all');

  if (!currentUser) return null;

  // Filter stories visible to currentUser (Everyone OR Close Friends)
  const visibleStories = state.stories.filter((s) => {
    const author = state.users.find((u) => u.id === s.authorId);
    if (!author || author.status !== 'active') return false;
    if (currentUser.permissions.blockedUserIds.includes(author.id)) return false;
    if (s.audience !== 'close_friends') return true;
    return (
      s.authorId === currentUser.id ||
      (s.visibleToIds || []).includes(currentUser.id) ||
      (author.closeFriends || []).includes(currentUser.id)
    );
  });

  // Group stories by author
  const storyAuthors = Array.from(new Set(visibleStories.map((s) => s.authorId)))
    .map((id) => state.users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u && u.status === 'active'));

  const pinnedAnnouncements = state.announcements.filter(
    (a) =>
      a.pinned &&
      (a.targetGrade === 'All Classes' ||
        a.targetGrade === 'All Grades' ||
        a.targetGrade === currentUser.grade)
  );

  const visiblePosts = state.posts.filter((p) => {
    const author = state.users.find((u) => u.id === p.authorId);
    if (!author || author.status !== 'active') return false;
    if (currentUser.permissions.blockedUserIds.includes(author.id)) return false;
    if (feedFilter === 'following') {
      return (
        p.authorId === currentUser.id ||
        currentUser.following.includes(p.authorId) ||
        p.isPinnedAnnouncement
      );
    }
    return true;
  });

  // Sort pinned announcements first, then newest
  const sortedPosts = [...visiblePosts].sort((a, b) => {
    if (a.isPinnedAnnouncement && !b.isPinnedAnnouncement) return -1;
    if (!a.isPinnedAnnouncement && b.isPinnedAnnouncement) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const suggestedAccounts = state.users
    .filter(
      (u) =>
        u.id !== currentUser.id &&
        u.role !== 'admin' &&
        u.status === 'active' &&
        !currentUser.following.includes(u.id)
    )
    .slice(0, 4);

  const approvedConfessionsCount = state.confessions.filter((c) => c.status === 'approved').length;

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 py-4 lg:py-6 px-3 sm:px-4">
      {/* Main Feed Column */}
      <div className="lg:col-span-8 space-y-5">
        {/* Stories Bar */}
        <section
          aria-label="Campus Stories"
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4"
        >
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar pb-1">
            {/* Your Story Creator */}
            <button
              type="button"
              onClick={onOpenCreateStory}
              className="flex flex-col items-center gap-1.5 shrink-0 w-16 cursor-pointer group"
            >
              <div className="relative">
                <Avatar user={currentUser} size="lg" />
                <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-rose-600 text-white border-2 border-white dark:border-zinc-900 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </div>
              <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate w-full text-center">
                Your Story
              </span>
            </button>

            {storyAuthors.map((author) => {
              const authorStories = visibleStories.filter((s) => s.authorId === author.id);
              const allSeen = authorStories.every((s) => s.viewedBy.includes(currentUser.id));
              const hasCloseFriendStory = authorStories.some((s) => s.audience === 'close_friends');
              return (
                <button
                  key={author.id}
                  type="button"
                  onClick={() => onOpenStory(author.id)}
                  className="flex flex-col items-center gap-1.5 shrink-0 w-16 cursor-pointer"
                >
                  <Avatar
                    user={author}
                    size="lg"
                    hasStory
                    storySeen={allSeen}
                    isCloseFriends={hasCloseFriendStory}
                  />
                  <span className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300 truncate w-full text-center">
                    {author.username}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pinned School Announcements Banner */}
        {pinnedAnnouncements.map((ann) => (
          <section
            key={ann.id}
            className="bg-zinc-900 dark:bg-zinc-900 text-white border border-zinc-800 rounded-2xl p-4 sm:p-5 flex items-start gap-3.5"
          >
            <div className="w-10 h-10 rounded-xl bg-rose-600/20 text-rose-400 flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-rose-300 font-medium">
                <span>Official School Announcement</span>
                <span aria-hidden="true">·</span>
                <span>{ann.targetGrade}</span>
                <span aria-hidden="true">·</span>
                <span>{formatRelativeTime(ann.createdAt)}</span>
              </div>
              <h2 className="font-display font-bold text-base mt-0.5">{ann.title}</h2>
              <p className="text-sm text-zinc-300 mt-1 leading-relaxed">{ann.body}</p>
            </div>
          </section>
        ))}

        {/* Feed Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setFeedFilter('all')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                feedFilter === 'all'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Campus Feed
            </button>
            <button
              type="button"
              onClick={() => setFeedFilter('following')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                feedFilter === 'following'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Following
            </button>
            <button
              type="button"
              onClick={() => setFeedFilter('confessions')}
              className={`px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                feedFilter === 'confessions'
                  ? 'bg-white dark:bg-zinc-800 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <MessageSquareHeart className="w-3.5 h-3.5" />
              <span>Confessions & Q&A</span>
            </button>
          </div>
          <span className="text-xs text-zinc-500 dark:text-zinc-400 font-mono-num">
            {feedFilter === 'confessions'
              ? `${approvedConfessionsCount} approved`
              : `${sortedPosts.length} posts`}
          </span>
        </div>

        {/* Feed Body */}
        {feedFilter === 'confessions' ? (
          <ConfessionsBoard />
        ) : sortedPosts.length === 0 ? (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
            <Sparkles className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
            <h3 className="font-display font-bold text-base">Nothing in your following feed yet</h3>
            <p className="text-sm text-zinc-500 mt-1">
              Follow classmates or switch back to Campus Feed to see what’s happening around school.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {sortedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                onOpenProfile={onOpenProfile}
                onSearchTag={onSearchTag}
              />
            ))}
          </div>
        )}
      </div>

      {/* Right Campus Rail (Desktop) */}
      <aside className="hidden lg:block lg:col-span-4 space-y-5">
        {/* Current Student Mini Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div
            onClick={() => onOpenProfile(currentUser.id)}
            className="flex items-center gap-3 min-w-0 cursor-pointer"
          >
            <Avatar user={currentUser} size="md" />
            <div className="min-w-0">
              <div className="font-semibold text-sm flex items-center gap-1 truncate">
                <span className="truncate">{currentUser.username}</span>
                {currentUser.isVerified && <VerifiedBadge size="xs" />}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {currentUser.fullName} · {currentUser.classYearLabel}
              </div>
            </div>
          </div>
        </div>

        {/* School Plug & Boosts Quick Jump */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onOpenMarket}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-rose-400 rounded-2xl p-3.5 text-left transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-rose-600 dark:text-rose-400 mb-1.5" />
            <div className="font-display font-bold text-xs">School Plug</div>
            <div className="text-[11px] text-zinc-500 font-mono-num">
              {state.marketListings.filter((m) => m.status === 'active').length} items
            </div>
          </button>
          <button
            type="button"
            onClick={onOpenShop}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-amber-400 rounded-2xl p-3.5 text-left transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-500 mb-1.5" />
            <div className="font-display font-bold text-xs">MoMo Shop</div>
            <div className="text-[11px] text-zinc-500">Blue Tick & Boosts</div>
          </button>
        </div>

        {/* Trending High School Topics */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
          <h3 className="font-display font-bold text-sm mb-3">Trending on Campus</h3>
          <div className="space-y-2.5">
            {state.settings.trendingHashtags.map((tag, idx) => {
              const count = state.posts.filter((p) =>
                p.hashtags.some((h) => h.toLowerCase() === tag.toLowerCase())
              ).length;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSearchTag(tag)}
                  className="w-full flex items-center justify-between text-left py-1 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {tag}
                    </div>
                    <div className="text-xs text-zinc-500 font-mono-num">
                      #{idx + 1} trending · {count} posts
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Suggested Classmates & Clubs */}
        {suggestedAccounts.length > 0 && (
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
            <h3 className="font-display font-bold text-sm mb-3">Classmates & Clubs</h3>
            <div className="space-y-3">
              {suggestedAccounts.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-2">
                  <div
                    onClick={() => onOpenProfile(u.id)}
                    className="flex items-center gap-2.5 min-w-0 cursor-pointer"
                  >
                    <Avatar user={u} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold flex items-center gap-1 truncate">
                        <span className="truncate">{u.username}</span>
                        {u.isVerified && <VerifiedBadge size="xs" />}
                      </div>
                      <div className="text-xs text-zinc-500 truncate">{u.classYearLabel}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFollow(u.id)}
                    className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 whitespace-nowrap cursor-pointer"
                  >
                    Follow
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
