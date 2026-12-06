import React, { useState } from 'react';
import {
  Clock,
  Flag,
  Heart,
  HelpCircle,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { formatRelativeTime } from '../../utils/time';

const TOPICS = ['Campus Life', 'Academics', 'Sports & Spirit', 'Advice / Q&A', 'Senior Vibes'];

export const ConfessionsBoard: React.FC = () => {
  const {
    state,
    currentUser,
    submitConfession,
    toggleLikeConfession,
    replyConfession,
    submitReport,
  } = useHallPass();

  const [kindFilter, setKindFilter] = useState<'all' | 'confession' | 'qa'>('all');
  const [composeOpen, setComposeOpen] = useState(false);
  const [kind, setKind] = useState<'confession' | 'qa'>('confession');
  const [topic, setTopic] = useState('Campus Life');
  const [alias, setAlias] = useState('Anonymous Wildcat');
  const [text, setText] = useState('');
  const [openRepliesId, setOpenRepliesId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  if (!currentUser) return null;

  const visibleConfessions = state.confessions
    .filter((c) => c.status === 'approved' || c.authorId === currentUser.id)
    .filter((c) => kindFilter === 'all' || c.kind === kindFilter)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 3) return;
    submitConfession({ kind, topic, text, alias });
    setText('');
    setComposeOpen(false);
  };

  const handleReply = (e: React.FormEvent, confessionId: string) => {
    e.preventDefault();
    const draft = replyDrafts[confessionId] || '';
    if (!draft.trim()) return;
    replyConfession(confessionId, draft);
    setReplyDrafts((prev) => ({ ...prev, [confessionId]: '' }));
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400">
            <ShieldCheck className="w-4 h-4" />
            <span>Admin-Moderated Anonymous Wall</span>
          </div>
          <h2 className="font-display font-bold text-lg mt-0.5">
            Campus Confessions & Q&A
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Share anonymous shoutouts, honest thoughts, or campus questions. Every post is reviewed by TERI Admin before going live.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setComposeOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Post Anonymously</span>
        </button>
      </div>

      {/* Filter Pills */}
      <div className="flex items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All Wall Posts' },
            { id: 'confession', label: 'Confessions' },
            { id: 'qa', label: 'Campus Q&A' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setKindFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              kindFilter === tab.id
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Confessions List */}
      {visibleConfessions.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center">
          <Sparkles className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <h3 className="font-display font-bold text-base">No anonymous posts yet</h3>
          <p className="text-xs text-zinc-500 mt-1">
            Be the first to drop an encouraging confession or campus question!
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleConfessions.map((c) => {
            const isLiked = c.likes.includes(currentUser.id);
            const isExpanded = openRepliesId === c.id;
            const isApproved = c.status === 'approved';
            return (
              <article
                key={c.id}
                className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold inline-flex items-center gap-1 ${
                        c.kind === 'qa'
                          ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                          : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {c.kind === 'qa' ? (
                        <>
                          <HelpCircle className="w-3 h-3" />
                          <span>Q&A</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3" />
                          <span>Confession</span>
                        </>
                      )}
                    </span>
                    <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                      {c.alias}
                    </span>
                    <span className="text-zinc-400">·</span>
                    <span className="text-zinc-500">{c.topic}</span>
                    <span className="text-zinc-400">·</span>
                    <span className="text-zinc-400">{formatRelativeTime(c.createdAt)}</span>
                  </div>

                  {!isApproved && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 ${
                        c.status === 'pending'
                          ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      <span>
                        {c.status === 'pending' ? 'Awaiting Admin Approval' : 'Not Approved'}
                      </span>
                    </span>
                  )}
                </div>

                <p className="text-sm sm:text-[15px] text-zinc-900 dark:text-zinc-100 leading-relaxed">
                  {c.text}
                </p>

                {c.moderatorNote && (
                  <div className="text-xs px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-zinc-500">
                    Mod note: {c.moderatorNote}
                  </div>
                )}

                {isApproved && (
                  <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => toggleLikeConfession(c.id)}
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                          isLiked
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500' : ''}`} />
                        <span className="font-mono-num">{c.likes.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setOpenRepliesId(isExpanded ? null : c.id)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span className="font-mono-num">
                          {c.replies.length} {c.replies.length === 1 ? 'reply' : 'replies'}
                        </span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        submitReport({
                          targetType: 'confession',
                          targetId: c.id,
                          targetAuthorId: c.authorId,
                          reason: 'Reported anonymous wall submission',
                          contentSnapshot: c.text.slice(0, 200),
                        })
                      }
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 cursor-pointer"
                      title="Report submission"
                      aria-label="Report submission"
                    >
                      <Flag className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {isApproved && isExpanded && (
                  <div className="pt-2 space-y-2.5 border-t border-zinc-100 dark:border-zinc-800">
                    {c.replies.length > 0 && (
                      <div className="space-y-2 pl-3 border-l-2 border-zinc-200 dark:border-zinc-800">
                        {c.replies.map((r) => (
                          <div key={r.id} className="text-xs space-y-0.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                                {r.alias}
                              </span>
                              {r.isAdminReply && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 text-[10px] font-bold">
                                  Mod
                                </span>
                              )}
                              <span className="text-zinc-400">
                                · {formatRelativeTime(r.createdAt)}
                              </span>
                            </div>
                            <p className="text-zinc-600 dark:text-zinc-300">{r.text}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={(e) => handleReply(e, c.id)} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={replyDrafts[c.id] || ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        placeholder="Reply anonymously..."
                        maxLength={260}
                        className="flex-1 h-9 px-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/35"
                      />
                      <button
                        type="submit"
                        className="w-9 h-9 rounded-xl bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                        aria-label="Send anonymous reply"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Compose Confession / Q&A Modal */}
      {composeOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Post to Campus Wall</h3>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
              <button
                type="button"
                onClick={() => setKind('confession')}
                className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  kind === 'confession'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                Confession
              </button>
              <button
                type="button"
                onClick={() => setKind('qa')}
                className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  kind === 'qa'
                    ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-500'
                }`}
              >
                Campus Q&A
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                >
                  {TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Display Alias
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="Anonymous Wildcat"
                  className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-zinc-500">Your Message</label>
                <span className="text-[11px] font-mono-num text-zinc-400">
                  {text.length}/400
                </span>
              </div>
              <textarea
                rows={4}
                required
                maxLength={400}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={
                  kind === 'qa'
                    ? 'Ask classmates for study tips, club advice, or campus info...'
                    : 'Share something wholesome, funny, or real with campus...'
                }
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-rose-500/40"
              />
            </div>

            <div className="rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200/70 dark:border-sky-900 px-3 py-2 text-[11px] text-sky-800 dark:text-sky-200">
              Your identity stays hidden on the wall, and TERI Admin reviews submissions before publishing to keep campus safe.
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={text.trim().length < 3}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
              >
                Submit for Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
