import React, { useRef, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pin,
  Send,
  X,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { Post } from '../../types/hallpass';
import { formatRelativeTime } from '../../utils/time';
import { Avatar } from '../common/Avatar';
import { MediaRenderer } from '../common/MediaRenderer';
import { VerifiedBadge } from '../common/VerifiedBadge';

interface PostCardProps {
  post: Post;
  onOpenProfile: (userId: string) => void;
  onSearchTag: (tag: string) => void;
}

const REPORT_REASONS = [
  'Spam or misleading campus info',
  'Harassment or disrespectful behavior',
  'Posted without permission',
  'Off-topic or inappropriate content',
];

export const PostCard: React.FC<PostCardProps> = ({
  post,
  onOpenProfile,
  onSearchTag,
}) => {
  const {
    state,
    currentUser,
    toggleLikePost,
    addComment,
    toggleBookmarkPost,
    sendMessage,
    startOrGetChat,
    submitReport,
    showToast,
  } = useHallPass();

  const author = state.users.find((u) => u.id === post.authorId);
  const [slideIdx, setSlideIdx] = useState(0);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportTargetComment, setReportTargetComment] = useState<{
    id: string;
    authorId: string;
    text: string;
  } | null>(null);
  const lastTapRef = useRef<number>(0);

  if (!author || !currentUser) return null;

  const isLiked = post.likes.includes(currentUser.id);
  const isSaved = currentUser.savedPostIds.includes(post.id);
  const totalSlides = post.media.length;
  const activeMedia = post.media[slideIdx] || post.media[0];
  const authorHasStory = state.stories.some((s) => s.authorId === author.id);
  const authorStorySeen = state.stories
    .filter((s) => s.authorId === author.id)
    .every((s) => s.viewedBy.includes(currentUser.id));

  const handleMediaTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      toggleLikePost(post.id, true);
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 820);
    }
    lastTapRef.current = now;
  };

  const handleCommentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText('');
  };

  const handleShareToUser = (targetUserId: string) => {
    const chatId = startOrGetChat([targetUserId]);
    sendMessage(chatId, `Check out @${author.username}'s post`, post.id);
    setShareOpen(false);
    showToast('Shared to Direct Messages');
  };

  const handleShareToChat = (chatId: string) => {
    sendMessage(chatId, `Shared a post from @${author.username}`, post.id);
    setShareOpen(false);
    showToast('Shared to chat');
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (reportTargetComment) {
      submitReport({
        targetType: 'comment',
        targetId: reportTargetComment.id,
        targetAuthorId: reportTargetComment.authorId,
        parentPostId: post.id,
        reason: reportReason,
        contentSnapshot: reportTargetComment.text,
      });
    } else {
      submitReport({
        targetType: 'post',
        targetId: post.id,
        targetAuthorId: post.authorId,
        reason: reportReason,
        contentSnapshot: post.caption,
      });
    }
    setReportOpen(false);
    setReportTargetComment(null);
  };

  const renderCaption = (text: string) => {
    const tokens = text.split(/(\s+)/);
    return tokens.map((token, idx) => {
      if (token.startsWith('#') && token.length > 1) {
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSearchTag(token)}
            className="text-rose-600 dark:text-rose-400 hover:underline font-medium cursor-pointer"
          >
            {token}
          </button>
        );
      }
      if (token.startsWith('@') && token.length > 1) {
        const cleanHandle = token.slice(1).replace(/[.,!?]/g, '');
        const mentionedUser = state.users.find(
          (u) => u.username.toLowerCase() === cleanHandle.toLowerCase()
        );
        if (mentionedUser) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onOpenProfile(mentionedUser.id)}
              className="text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer"
            >
              {token}
            </button>
          );
        }
      }
      return <React.Fragment key={idx}>{token}</React.Fragment>;
    });
  };

  const taggedUsers = post.taggedUserIds
    .map((id) => state.users.find((u) => u.id === id))
    .filter(Boolean);

  return (
    <article className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
      {/* Pinned indicator */}
      {post.isPinnedAnnouncement && (
        <div className="px-4 py-2 bg-rose-50/70 dark:bg-rose-950/30 border-b border-zinc-200 dark:border-zinc-800 flex items-center gap-2 text-xs font-medium text-rose-700 dark:text-rose-300">
          <Pin className="w-3.5 h-3.5 shrink-0" />
          <span>Pinned School Announcement</span>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar
            user={author}
            size="sm"
            hasStory={authorHasStory}
            storySeen={authorStorySeen}
            onClick={() => onOpenProfile(author.id)}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => onOpenProfile(author.id)}
                className="font-semibold text-sm text-zinc-950 dark:text-zinc-50 hover:underline truncate cursor-pointer"
              >
                {author.username}
              </button>
              {author.isVerified && <VerifiedBadge size="xs" />}
              <span className="text-xs text-zinc-400" aria-hidden="true">
                ·
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                {author.classYearLabel}
              </span>
              {author.clubTags[0] && (
                <>
                  <span className="text-xs text-zinc-400 hidden sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:inline truncate">
                    {author.clubTags[0]}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              {post.location && (
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{post.location}</span>
                </span>
              )}
              {post.location && <span aria-hidden="true">·</span>}
              <span>{formatRelativeTime(post.createdAt)}</span>
            </div>
          </div>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            aria-label="Post options"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-11 z-20 w-44 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-lg py-1 text-sm">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenProfile(author.id);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                View profile
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  toggleBookmarkPost(post.id);
                }}
                className="w-full text-left px-3.5 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                {isSaved ? 'Remove bookmark' : 'Save post'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setReportTargetComment(null);
                  setReportOpen(true);
                }}
                className="w-full text-left px-3.5 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Report post</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Media Viewport with Double-Tap & Carousel */}
      <div
        onClick={handleMediaTap}
        className="relative w-full aspect-[4/3] sm:aspect-square bg-zinc-100 dark:bg-zinc-950 overflow-hidden cursor-pointer select-none"
      >
        <MediaRenderer media={activeMedia} />

        {/* Heart Burst Overlay */}
        {showHeartBurst && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
            <Heart className="w-24 h-24 text-white fill-rose-500 drop-shadow-xl animate-heart-burst" />
          </div>
        )}

        {/* Carousel Controls */}
        {totalSlides > 1 && (
          <>
            {slideIdx > 0 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdx((i) => Math.max(0, i - 1));
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
                aria-label="Previous slide"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {slideIdx < totalSlides - 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSlideIdx((i) => Math.min(totalSlides - 1, i + 1));
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white flex items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
                aria-label="Next slide"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-sm">
              {post.media.map((m, idx) => (
                <span
                  key={m.id}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    idx === slideIdx ? 'bg-white' : 'bg-white/45'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Action Bar */}
      <div className="px-4 pt-2.5 pb-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toggleLikePost(post.id)}
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-transform active:scale-90 cursor-pointer"
              aria-label={isLiked ? 'Unlike post' : 'Like post'}
            >
              <Heart
                className={`w-6 h-6 transition-colors ${
                  isLiked
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-zinc-800 dark:text-zinc-200'
                }`}
              />
            </button>
            <button
              type="button"
              onClick={() => setCommentsOpen((v) => !v)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-transform active:scale-90 cursor-pointer"
              aria-label="Toggle comments"
            >
              <MessageCircle className="w-6 h-6 text-zinc-800 dark:text-zinc-200" />
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-transform active:scale-90 cursor-pointer"
              aria-label="Share post to Direct Messages"
            >
              <Send className="w-5 h-5 text-zinc-800 dark:text-zinc-200" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => toggleBookmarkPost(post.id)}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-transform active:scale-90 cursor-pointer"
            aria-label={isSaved ? 'Remove saved post' : 'Save post'}
          >
            <Bookmark
              className={`w-6 h-6 ${
                isSaved
                  ? 'fill-zinc-900 dark:fill-zinc-100 text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-800 dark:text-zinc-200'
              }`}
            />
          </button>
        </div>

        {/* Likes Count */}
        <div className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 font-mono-num">
          {post.likes.length} {post.likes.length === 1 ? 'like' : 'likes'}
        </div>

        {/* Caption */}
        <div className="mt-1.5 text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
          <button
            type="button"
            onClick={() => onOpenProfile(author.id)}
            className="font-semibold text-zinc-950 dark:text-zinc-50 mr-1.5 hover:underline cursor-pointer"
          >
            {author.username}
          </button>
          {renderCaption(post.caption)}
        </div>

        {/* Tagged Classmates */}
        {taggedUsers.length > 0 && (
          <div className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Tagged:{' '}
            {taggedUsers.map((tu, i) => (
              <React.Fragment key={tu!.id}>
                <button
                  type="button"
                  onClick={() => onOpenProfile(tu!.id)}
                  className="hover:underline font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  @{tu!.username}
                </button>
                {i < taggedUsers.length - 1 && ', '}
              </React.Fragment>
            ))}
          </div>
        )}

        {/* Comments Preview / Drawer */}
        {post.comments.length > 0 && !commentsOpen && (
          <button
            type="button"
            onClick={() => setCommentsOpen(true)}
            className="mt-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            View all {post.comments.length} {post.comments.length === 1 ? 'comment' : 'comments'}
          </button>
        )}

        {commentsOpen && (
          <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
            {post.comments.length === 0 ? (
              <p className="text-xs text-zinc-500">No comments yet. Start the conversation.</p>
            ) : (
              post.comments.map((c) => {
                const cUser = state.users.find((u) => u.id === c.userId);
                if (!cUser) return null;
                return (
                  <div key={c.id} className="flex items-start justify-between gap-2 text-sm group">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onOpenProfile(cUser.id)}
                        className="font-semibold text-zinc-950 dark:text-zinc-50 mr-1.5 hover:underline cursor-pointer"
                      >
                        {cUser.username}
                      </button>
                      {cUser.isVerified && (
                        <span className="inline-block align-middle mr-1">
                          <VerifiedBadge size="xs" />
                        </span>
                      )}
                      <span className="text-zinc-700 dark:text-zinc-300">{c.text}</span>
                      <span className="ml-2 text-xs text-zinc-400">
                        {formatRelativeTime(c.createdAt)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReportTargetComment({
                          id: c.id,
                          authorId: c.userId,
                          text: c.text,
                        });
                        setReportOpen(true);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-xs text-zinc-400 hover:text-rose-500 px-1.5 py-0.5 cursor-pointer"
                      title="Report comment"
                    >
                      Report
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Quick Comment Input */}
        <form
          onSubmit={handleCommentSubmit}
          className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Add a comment..."
            className="flex-1 bg-transparent text-sm placeholder:text-zinc-400 focus:outline-none py-1"
          />
          {commentText.trim() && (
            <button
              type="submit"
              className="text-sm font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 px-2 py-1 cursor-pointer"
            >
              Post
            </button>
          )}
        </form>
      </div>

      {/* Share to DM Modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Share to Direct Messages</h3>
              <button
                type="button"
                onClick={() => setShareOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
              {state.chats
                .filter((c) => c.isGroup && c.participantIds.includes(currentUser.id))
                .map((chat) => (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => handleShareToChat(chat.id)}
                    className="w-full flex items-center justify-between py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 px-2 rounded-lg text-left cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-semibold">{chat.groupName}</div>
                      <div className="text-xs text-zinc-500">Group Chat</div>
                    </div>
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      Send
                    </span>
                  </button>
                ))}
              {state.users
                .filter((u) => u.id !== currentUser.id && u.role !== 'admin' && u.status === 'active')
                .map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleShareToUser(u.id)}
                    className="w-full flex items-center justify-between py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 px-2 rounded-lg text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar user={u} size="xs" />
                      <div>
                        <div className="text-sm font-semibold flex items-center gap-1">
                          <span>{u.username}</span>
                          {u.isVerified && <VerifiedBadge size="xs" />}
                        </div>
                        <div className="text-xs text-zinc-500">{u.fullName}</div>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                      Send
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReport}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">
                Report {reportTargetComment ? 'Comment' : 'Post'}
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3">
              Reports go directly to TERI Administration for review.
            </p>
            <div className="mt-3 space-y-2">
              {REPORT_REASONS.map((r) => (
                <label
                  key={r}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 text-sm"
                >
                  <input
                    type="radio"
                    name="reportReason"
                    checked={reportReason === r}
                    onChange={() => setReportReason(r)}
                    className="accent-rose-600"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </article>
  );
};
