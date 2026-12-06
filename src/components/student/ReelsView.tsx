import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Music2,
  Pause,
  Play,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { formatRelativeTime } from '../../utils/time';
import { Avatar } from '../common/Avatar';
import { MediaRenderer } from '../common/MediaRenderer';
import { VerifiedBadge } from '../common/VerifiedBadge';

interface ReelsViewProps {
  onOpenProfile: (userId: string) => void;
}

export const ReelsView: React.FC<ReelsViewProps> = ({ onOpenProfile }) => {
  const {
    state,
    currentUser,
    toggleLikeReel,
    addReelComment,
    toggleFollow,
    showToast,
  } = useHallPass();

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');

  if (!currentUser) return null;

  const activeReels = state.reels.filter((r) => {
    const u = state.users.find((user) => user.id === r.authorId);
    return u && u.status === 'active';
  });

  const reel = activeReels[activeIndex] || activeReels[0];
  const author = reel ? state.users.find((u) => u.id === reel.authorId) : undefined;

  if (!reel || !author) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center">
        <p className="font-display font-bold text-lg">No campus reels yet</p>
        <p className="text-sm text-zinc-500 mt-1">
          Create a Reel from the sidebar or bottom bar to share talent shows or game highlights.
        </p>
      </div>
    );
  }

  const isLiked = reel.likes.includes(currentUser.id);
  const isFollowing = currentUser.following.includes(author.id);

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addReelComment(reel.id, commentText);
    setCommentText('');
  };

  return (
    <div className="max-w-4xl mx-auto py-3 lg:py-6 px-3 sm:px-4 flex flex-col items-center justify-center">
      <div className="flex items-center gap-4 w-full justify-center">
        {/* Vertical Reel Player Card */}
        <div className="relative w-full max-w-[390px] h-[76vh] min-h-[520px] max-h-[760px] rounded-3xl overflow-hidden bg-zinc-950 border border-zinc-200 dark:border-zinc-800 shadow-xl flex flex-col justify-between">
          {/* Media Backdrop */}
          <div
            onClick={() => setIsPlaying((p) => !p)}
            className="absolute inset-0 cursor-pointer"
          >
            <MediaRenderer media={reel.media} isReelAnimated={isPlaying} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/40" />
          </div>

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between p-4 text-white">
            <span className="font-display font-bold text-base">Campus Reels</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center hover:bg-black/65 cursor-pointer"
                aria-label={isPlaying ? 'Pause reel' : 'Play reel'}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className="w-9 h-9 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center hover:bg-black/65 cursor-pointer"
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Bottom Content + Right Action Stack */}
          <div className="relative z-10 p-4 flex items-end justify-between gap-3 text-white">
            <div className="min-w-0 flex-1 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <Avatar
                  user={author}
                  size="sm"
                  onClick={() => onOpenProfile(author.id)}
                />
                <button
                  type="button"
                  onClick={() => onOpenProfile(author.id)}
                  className="font-semibold text-sm flex items-center gap-1 hover:underline truncate cursor-pointer"
                >
                  <span className="truncate">{author.username}</span>
                  {author.isVerified && <VerifiedBadge size="xs" />}
                </button>
                {author.id !== currentUser.id && (
                  <button
                    type="button"
                    onClick={() => toggleFollow(author.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      isFollowing
                        ? 'border-white/40 text-white/90'
                        : 'border-white bg-white/15 hover:bg-white/25'
                    }`}
                  >
                    {isFollowing ? 'Following' : 'Follow'}
                  </button>
                )}
              </div>

              <p className="text-sm leading-snug text-white/95 line-clamp-3">{reel.caption}</p>

              <div className="flex items-center gap-2 text-xs text-white/80">
                <Music2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{reel.audioTrack}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num shrink-0">{reel.views} views</span>
              </div>
            </div>

            {/* Right Action Stack */}
            <div className="flex flex-col items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => toggleLikeReel(reel.id)}
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center hover:bg-black/65">
                  <Heart
                    className={`w-6 h-6 ${
                      isLiked ? 'fill-rose-500 text-rose-500' : 'text-white'
                    }`}
                  />
                </div>
                <span className="text-xs font-semibold font-mono-num">{reel.likes.length}</span>
              </button>

              <button
                type="button"
                onClick={() => setCommentsOpen(true)}
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center hover:bg-black/65">
                  <MessageCircle className="w-6 h-6 text-white" />
                </div>
                <span className="text-xs font-semibold font-mono-num">{reel.comments.length}</span>
              </button>

              <button
                type="button"
                onClick={() => showToast('Reel link copied to share!')}
                className="flex flex-col items-center gap-1 cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm flex items-center justify-center hover:bg-black/65">
                  <Send className="w-5 h-5 text-white" />
                </div>
                <span className="text-xs font-medium">Share</span>
              </button>
            </div>
          </div>

          {/* Mobile Up/Down Quick Switchers */}
          <div className="sm:hidden absolute right-3 top-1/2 -translate-y-1/2 z-10 flex flex-col gap-2">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center disabled:opacity-30"
              aria-label="Previous reel"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={activeIndex === activeReels.length - 1}
              onClick={() => setActiveIndex((i) => Math.min(activeReels.length - 1, i + 1))}
              className="w-8 h-8 rounded-full bg-black/45 text-white flex items-center justify-center disabled:opacity-30"
              aria-label="Next reel"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Desktop Up/Down Navigation Rail */}
        <div className="hidden sm:flex flex-col items-center gap-2">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            className="w-11 h-11 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-35 cursor-pointer"
            aria-label="Previous reel"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <span className="text-xs font-mono-num text-zinc-500">
            {activeIndex + 1}/{activeReels.length}
          </span>
          <button
            type="button"
            disabled={activeIndex === activeReels.length - 1}
            onClick={() => setActiveIndex((i) => Math.min(activeReels.length - 1, i + 1))}
            className="w-11 h-11 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-35 cursor-pointer"
            aria-label="Next reel"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Reel Comments Drawer Modal */}
      {commentsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">
                Comments ({reel.comments.length})
              </h3>
              <button
                type="button"
                onClick={() => setCommentsOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="my-4 max-h-64 overflow-y-auto space-y-3">
              {reel.comments.length === 0 ? (
                <p className="text-sm text-zinc-500 text-center py-6">
                  Be the first to comment on this reel!
                </p>
              ) : (
                reel.comments.map((c) => {
                  const u = state.users.find((x) => x.id === c.userId);
                  if (!u) return null;
                  return (
                    <div key={c.id} className="flex items-start gap-2.5">
                      <Avatar user={u} size="xs" />
                      <div className="text-sm">
                        <span className="font-semibold mr-1.5">{u.username}</span>
                        <span>{c.text}</span>
                        <div className="text-xs text-zinc-400 mt-0.5">
                          {formatRelativeTime(c.createdAt)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none"
              />
              <button
                type="submit"
                className="px-4 h-10 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
              >
                Post
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
