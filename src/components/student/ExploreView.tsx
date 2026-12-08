import React, { useEffect, useState } from 'react';
import { Compass, Heart, MessageCircle, Search, ShoppingBag, TrendingUp, X } from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { ExploreCategory, Post } from '../../types/hallpass';
import { Avatar } from '../common/Avatar';
import { MediaRenderer } from '../common/MediaRenderer';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { CampusMarketplace } from './CampusMarketplace';
import { PostCard } from './PostCard';

interface ExploreViewProps {
  initialQuery?: string;
  initialMode?: 'posts' | 'market';
  onModeChange?: (mode: 'posts' | 'market') => void;
  onOpenProfile: (userId: string) => void;
  onMessageSeller: (sellerId: string) => void;
  onOpenBoostShop: (listingId: string) => void;
}

const CATEGORIES: ExploreCategory[] = ['All', 'Sports', 'Clubs', 'Memes', 'Events'];

export const ExploreView: React.FC<ExploreViewProps> = ({
  initialQuery = '',
  initialMode = 'posts',
  onModeChange,
  onOpenProfile,
  onMessageSeller,
  onOpenBoostShop,
}) => {
  const { state } = useHallPass();
  const [mode, setMode] = useState<'posts' | 'market'>(initialMode);
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<ExploreCategory>('All');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setMode('posts');
    }
  }, [initialQuery]);

  const switchMode = (next: 'posts' | 'market') => {
    setMode(next);
    onModeChange?.(next);
  };

  const q = query.trim().toLowerCase();

  const matchingUsers = q
    ? state.users.filter(
        (u) =>
          u.role !== 'admin' &&
          u.status === 'active' &&
          (u.username.toLowerCase().includes(q) ||
            u.fullName.toLowerCase().includes(q) ||
            u.clubTags.some((c) => c.toLowerCase().includes(q)))
      )
    : [];

  const filteredPosts = state.posts.filter((p) => {
    const author = state.users.find((u) => u.id === p.authorId);
    if (!author || author.status !== 'active') return false;
    if (category !== 'All' && p.category !== category) return false;
    if (!q) return true;
    return (
      p.caption.toLowerCase().includes(q) ||
      p.hashtags.some((h) => h.toLowerCase().includes(q)) ||
      (p.location || '').toLowerCase().includes(q) ||
      author.username.toLowerCase().includes(q)
    );
  });

  const liveSelectedPost = selectedPost
    ? state.posts.find((p) => p.id === selectedPost.id) || null
    : null;

  return (
    <div className="max-w-5xl mx-auto py-4 lg:py-6 px-3 sm:px-4 space-y-5">
      {/* Mode Switcher: Posts & Clubs | School Plug */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => switchMode('posts')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'posts'
                ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Posts & Clubs</span>
          </button>
          <button
            type="button"
            onClick={() => switchMode('market')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              mode === 'market'
                ? 'bg-white dark:bg-zinc-800 text-rose-600 dark:text-rose-400 shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>School Plug</span>
          </button>
        </div>
        <span className="text-xs text-zinc-500 font-mono-num">
          {mode === 'market'
            ? `${state.marketListings.filter((m) => m.status === 'active').length} active listings`
            : `${filteredPosts.length} campus posts`}
        </span>
      </div>

      {mode === 'market' ? (
        <CampusMarketplace
          onOpenProfile={onOpenProfile}
          onMessageSeller={onMessageSeller}
          onOpenBoostShop={onOpenBoostShop}
        />
      ) : (
        <>
          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search students, clubs, locations, or #hashtags..."
              className="w-full h-12 pl-11 pr-10 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/35"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4 text-zinc-500" />
              </button>
            )}
          </div>

          {/* Trending High School Topics */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2.5">
              <TrendingUp className="w-3.5 h-3.5 text-rose-500" />
              <span>Trending Campus Topics</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {state.settings.trendingHashtags.map((tag) => {
                const active = q === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setQuery(active ? '' : tag)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-rose-600 text-white border-transparent'
                        : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 hover:border-rose-400'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

      {/* Matching People & Clubs */}
      {matchingUsers.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
          <h3 className="font-display font-bold text-sm mb-3">Students & Clubs</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {matchingUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onOpenProfile(u.id)}
                className="flex items-center gap-3 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 text-left cursor-pointer"
              >
                <Avatar user={u} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold flex items-center gap-1 truncate">
                    <span className="truncate">{u.username}</span>
                    {u.isVerified && <VerifiedBadge size="xs" />}
                  </div>
                  <div className="text-xs text-zinc-500 truncate">
                    {u.fullName} · {u.classYearLabel}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center justify-between gap-4 overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-white dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <span className="text-xs text-zinc-500 font-mono-num whitespace-nowrap">
          {filteredPosts.length} results
        </span>
      </div>

      {/* Explore Grid */}
      {filteredPosts.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-12 text-center">
          <p className="font-display font-bold text-base">No matching campus posts</p>
          <p className="text-sm text-zinc-500 mt-1">
            Try clearing your search or switching Explore categories.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
          {filteredPosts.map((post) => (
            <button
              key={post.id}
              type="button"
              onClick={() => setSelectedPost(post)}
              className="group relative aspect-square rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 cursor-pointer text-left"
            >
              <MediaRenderer media={post.media[0]} />
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-5 text-white font-semibold text-sm font-mono-num">
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="w-4 h-4 fill-white" />
                  {post.likes.length}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 fill-white" />
                  {post.comments.length}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Post Detail Modal */}
      {liveSelectedPost && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg my-auto">
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              className="mb-2 ml-auto w-9 h-9 rounded-full bg-zinc-900 text-white flex items-center justify-center hover:bg-zinc-800 cursor-pointer"
              aria-label="Close post detail"
            >
              <X className="w-5 h-5" />
            </button>
            <PostCard
              post={liveSelectedPost}
              onOpenProfile={(uid) => {
                setSelectedPost(null);
                onOpenProfile(uid);
              }}
              onSearchTag={(tag) => {
                setSelectedPost(null);
                setQuery(tag);
              }}
            />
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
