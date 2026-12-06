import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Flag, Send, Star, X } from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { formatRelativeTime } from '../../utils/time';
import { Avatar } from '../common/Avatar';
import { MediaRenderer } from '../common/MediaRenderer';
import { VerifiedBadge } from '../common/VerifiedBadge';

interface StoryViewerProps {
  initialAuthorId: string;
  onClose: () => void;
  onOpenProfile: (userId: string) => void;
}

const QUICK_EMOJIS = ['🔥', '❤️', '😂', '👏', '🎉'];

export const StoryViewer: React.FC<StoryViewerProps> = ({
  initialAuthorId,
  onClose,
  onOpenProfile,
}) => {
  const {
    state,
    currentUser,
    markStoryViewed,
    voteStoryPoll,
    reactToStory,
    replyToStory,
    submitReport,
  } = useHallPass();

  const visibleStories = state.stories.filter((s) => {
    if (!currentUser) return false;
    if (s.audience !== 'close_friends') return true;
    const stAuthor = state.users.find((u) => u.id === s.authorId);
    return (
      s.authorId === currentUser.id ||
      (s.visibleToIds || []).includes(currentUser.id) ||
      Boolean(stAuthor?.closeFriends?.includes(currentUser.id))
    );
  });

  const orderedStories = [...visibleStories].sort((a, b) => {
    if (a.authorId === initialAuthorId && b.authorId !== initialAuthorId) return -1;
    if (a.authorId !== initialAuthorId && b.authorId === initialAuthorId) return 1;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });

  const [index, setIndex] = useState(0);
  const [replyText, setReplyText] = useState('');
  const [paused, setPaused] = useState(false);

  const activeStory = orderedStories[index];
  const author = activeStory
    ? state.users.find((u) => u.id === activeStory.authorId)
    : undefined;

  useEffect(() => {
    if (activeStory) {
      markStoryViewed(activeStory.id);
    }
  }, [activeStory?.id]);

  useEffect(() => {
    if (!activeStory || paused) return;
    const timer = setTimeout(() => {
      if (index < orderedStories.length - 1) {
        setIndex((i) => i + 1);
      } else {
        onClose();
      }
    }, 6500);
    return () => clearTimeout(timer);
  }, [index, activeStory?.id, paused, orderedStories.length]);

  if (!activeStory || !author || !currentUser) return null;

  const totalVotes = activeStory.poll
    ? activeStory.poll.options.reduce((sum, opt) => sum + opt.votes.length, 0)
    : 0;

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    replyToStory(activeStory.id, replyText);
    setReplyText('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/95 flex items-center justify-center p-0 sm:p-4">
      <div className="relative w-full h-full sm:h-[88vh] sm:max-w-[420px] sm:rounded-3xl overflow-hidden bg-zinc-900 border border-zinc-800 shadow-2xl flex flex-col">
        {/* Progress Bars */}
        <div className="absolute top-0 inset-x-0 z-30 p-3 bg-gradient-to-b from-black/75 via-black/35 to-transparent">
          <div className="flex items-center gap-1.5 mb-3">
            {orderedStories.map((s, i) => (
              <div
                key={s.id}
                className="flex-1 h-1 rounded-full bg-white/30 overflow-hidden"
              >
                <div
                  className={`h-full bg-white transition-all duration-300 ${
                    i < index ? 'w-full' : i === index ? 'w-full opacity-95' : 'w-0'
                  }`}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2 text-white">
            <div
              onClick={() => {
                onClose();
                onOpenProfile(author.id);
              }}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer"
            >
              <Avatar user={author} size="sm" />
              <div className="min-w-0">
                <div className="text-sm font-semibold flex items-center gap-1 truncate">
                  <span className="truncate">{author.username}</span>
                  {author.isVerified && <VerifiedBadge size="xs" />}
                </div>
                <div className="text-xs text-white/70 flex items-center gap-1.5">
                  <span>
                    {formatRelativeTime(activeStory.createdAt)} · {author.classYearLabel}
                  </span>
                  {activeStory.audience === 'close_friends' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600/90 text-white text-[10px] font-bold">
                      <Star className="w-2.5 h-2.5 fill-white" />
                      <span>Close Friends</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  submitReport({
                    targetType: 'story',
                    targetId: activeStory.id,
                    targetAuthorId: activeStory.authorId,
                    reason: 'Reported story content',
                    contentSnapshot:
                      activeStory.textOverlay || activeStory.sticker || 'Campus Story',
                  })
                }
                className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                title="Report story"
              >
                <Flag className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
                aria-label="Close story viewer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Media + Tap Navigation */}
        <div
          onMouseDown={() => setPaused(true)}
          onMouseUp={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          onTouchEnd={() => setPaused(false)}
          className="relative flex-1 bg-zinc-950 overflow-hidden"
        >
          <MediaRenderer media={activeStory.media} />

          {/* Left/Right Tap Zones */}
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="absolute inset-y-16 left-0 w-1/3 z-10 cursor-pointer focus:outline-none"
            aria-label="Previous story"
          />
          <button
            type="button"
            onClick={() => {
              if (index < orderedStories.length - 1) setIndex((i) => i + 1);
              else onClose();
            }}
            className="absolute inset-y-16 right-0 w-1/3 z-10 cursor-pointer focus:outline-none"
            aria-label="Next story"
          />

          {/* Desktop Chevron Controls */}
          {index > 0 && (
            <button
              type="button"
              onClick={() => setIndex((i) => i - 1)}
              className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 text-white items-center justify-center hover:bg-black/75 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {index < orderedStories.length - 1 && (
            <button
              type="button"
              onClick={() => setIndex((i) => i + 1)}
              className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/50 text-white items-center justify-center hover:bg-black/75 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          {/* Sticker & Text Overlay */}
          <div className="absolute inset-x-4 bottom-24 z-20 flex flex-col items-center gap-3 pointer-events-none">
            {activeStory.sticker && (
              <div className="px-4 py-1.5 rounded-xl bg-white text-zinc-950 font-display font-extrabold text-sm shadow-lg -rotate-2">
                {activeStory.sticker}
              </div>
            )}

            {activeStory.textOverlay && (
              <div className="px-4 py-2 rounded-2xl bg-black/65 backdrop-blur-md text-white text-sm font-medium text-center max-w-xs">
                {activeStory.textOverlay}
              </div>
            )}

            {/* Interactive Poll */}
            {activeStory.poll && (
              <div className="w-full max-w-xs bg-white/95 dark:bg-zinc-900/95 text-zinc-950 dark:text-zinc-50 rounded-2xl p-3.5 shadow-xl pointer-events-auto">
                <div className="text-xs font-bold text-center mb-2.5">
                  {activeStory.poll.question}
                </div>
                <div className="space-y-2">
                  {activeStory.poll.options.map((opt) => {
                    const voted = opt.votes.includes(currentUser.id);
                    const pct =
                      totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => voteStoryPoll(activeStory.id, opt.id)}
                        className={`relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                          voted
                            ? 'border-rose-500 text-rose-700 dark:text-rose-300'
                            : 'border-zinc-200 dark:border-zinc-700'
                        }`}
                      >
                        <div
                          className="absolute inset-y-0 left-0 bg-rose-500/15 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                        <div className="relative z-10 flex items-center justify-between">
                          <span>{opt.label}</span>
                          {totalVotes > 0 && <span className="font-mono-num">{pct}%</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Reactions & Reply Bar */}
        <div className="p-3 bg-zinc-950 border-t border-zinc-800 space-y-2.5">
          <div className="flex items-center justify-center gap-3">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => reactToStory(activeStory.id, emoji)}
                className="w-9 h-9 rounded-full bg-zinc-900 hover:bg-zinc-800 flex items-center justify-center text-lg transition-transform active:scale-125 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>

          {state.settings.allowStoryReplies ? (
            <form onSubmit={handleReplySubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${author.username}...`}
                className="flex-1 h-10 px-4 rounded-full bg-zinc-900 border border-zinc-700 text-white text-sm placeholder:text-zinc-400 focus:outline-none focus:border-rose-500"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                aria-label="Send story reply"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="text-center text-xs text-zinc-400 py-1">
              Story replies are disabled by school administration.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
