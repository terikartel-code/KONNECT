import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BellOff,
  Check,
  CheckCheck,
  CornerUpLeft,
  Eye,
  Flag,
  Flame,
  Globe,
  Image as ImageIcon,
  Info,
  Mic,
  Music,
  Palette,
  Pause,
  Phone,
  PhoneCall,
  PhoneMissed,
  Pin,
  Play,
  Plus,
  Search,
  Send,
  ShieldBan,
  Square,
  Star,
  Timer,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { CampusNote, ChatThemeId, DirectMessage } from '../../types/hallpass';
import { compressImageFileToDataUrl } from '../../utils/mediaStorage';
import { formatRelativeTime } from '../../utils/time';
import { Avatar } from '../common/Avatar';
import { MediaRenderer } from '../common/MediaRenderer';
import { VerifiedBadge } from '../common/VerifiedBadge';

interface MessagesViewProps {
  onOpenProfile: (userId: string) => void;
}

const MSG_REACTIONS = ['❤️', '😂', '🔥', '👍'];

const CHAT_THEMES: Record<
  ChatThemeId,
  {
    label: string;
    swatch: string;
    feedBg: string;
    myBubble: string;
  }
> = {
  default: {
    label: 'Classic Rose',
    swatch: 'bg-rose-600',
    feedBg: 'bg-zinc-50/60 dark:bg-zinc-950/60',
    myBubble: 'bg-rose-600 text-white',
  },
  ocean: {
    label: 'Ocean Wave',
    swatch: 'bg-sky-600',
    feedBg:
      'bg-gradient-to-b from-sky-50/90 to-cyan-50/70 dark:from-sky-950/45 dark:to-cyan-950/35',
    myBubble: 'bg-gradient-to-br from-sky-600 to-cyan-600 text-white',
  },
  midnight: {
    label: 'Midnight Indigo',
    swatch: 'bg-indigo-600',
    feedBg:
      'bg-gradient-to-b from-indigo-50/85 to-slate-100/80 dark:from-indigo-950/55 dark:to-slate-950/75',
    myBubble: 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white',
  },
  sunset: {
    label: 'Golden Sunset',
    swatch: 'bg-amber-500',
    feedBg:
      'bg-gradient-to-b from-amber-50/85 to-orange-50/70 dark:from-amber-950/40 dark:to-rose-950/30',
    myBubble: 'bg-gradient-to-br from-amber-500 to-rose-600 text-white',
  },
  rose: {
    label: 'Berry Crush',
    swatch: 'bg-fuchsia-600',
    feedBg:
      'bg-gradient-to-b from-fuchsia-50/80 to-rose-50/70 dark:from-fuchsia-950/40 dark:to-rose-950/35',
    myBubble: 'bg-gradient-to-br from-fuchsia-600 to-rose-600 text-white',
  },
};

export const MessagesView: React.FC<MessagesViewProps> = ({ onOpenProfile }) => {
  const {
    state,
    currentUser,
    upsertNote,
    deleteNote,
    sendMessage,
    markMessageViewedOnce,
    setChatTheme,
    deleteMessage,
    startOrGetChat,
    reactToMessage,
    markChatRead,
    toggleChatPin,
    toggleChatMute,
    setChatDisappearingMode,
    clearChatHistory,
    toggleBlockUser,
    startCall,
    submitReport,
    showToast,
  } = useHallPass();

  const [leftTab, setLeftTab] = useState<'chats' | 'calls'>('chats');
  const [threadSearch, setThreadSearch] = useState('');
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [replyTarget, setReplyTarget] = useState<DirectMessage | null>(null);
  const [newChatModal, setNewChatModal] = useState(false);
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>([]);
  const [groupName, setGroupName] = useState('');
  const [typingPeer, setTypingPeer] = useState(false);

  // Notes (#2)
  const [noteComposerOpen, setNoteComposerOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteMood, setNoteMood] = useState('');
  const [noteAudience, setNoteAudience] = useState<'everyone' | 'close_friends'>('everyone');
  const [activePeerNote, setActivePeerNote] = useState<CampusNote | null>(null);
  const [noteReplyText, setNoteReplyText] = useState('');

  // DM Glow-Up (#5): View-Once photos + Swipe-to-Reply
  const [viewOnceArmed, setViewOnceArmed] = useState(false);
  const [viewingOncePhoto, setViewingOncePhoto] = useState<{
    url: string;
    senderName: string;
  } | null>(null);
  const [swipeState, setSwipeState] = useState<{ msgId: string; offsetX: number } | null>(null);
  const swipeStartRef = useRef<{ msgId: string; x: number; y: number } | null>(null);

  // Voice Note recording & playback
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const attachInputRef = useRef<HTMLInputElement | null>(null);

  const myChats = state.chats
    .filter((c) => {
      if (!currentUser || !c.participantIds.includes(currentUser.id)) return false;
      if (!threadSearch.trim()) return true;
      const q = threadSearch.toLowerCase();
      if (c.groupName?.toLowerCase().includes(q)) return true;
      const peerMatch = c.participantIds.some((pid) => {
        const u = state.users.find((x) => x.id === pid);
        return (
          u &&
          u.id !== currentUser.id &&
          (u.fullName.toLowerCase().includes(q) || u.username.toLowerCase().includes(q))
        );
      });
      return peerMatch || c.messages.some((m) => m.text.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      const aPinned = currentUser && (a.pinnedBy || []).includes(currentUser.id) ? 1 : 0;
      const bPinned = currentUser && (b.pinnedBy || []).includes(currentUser.id) ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  useEffect(() => {
    if (!selectedChatId && myChats.length > 0 && window.innerWidth >= 768) {
      setSelectedChatId(myChats[0].id);
    }
  }, [myChats.length]);

  const activeChat = myChats.find((c) => c.id === selectedChatId) || null;

  useEffect(() => {
    if (activeChat && currentUser && activeChat.unreadBy.includes(currentUser.id)) {
      markChatRead(activeChat.id);
    }
    setReplyTarget(null);
    setInfoDrawerOpen(false);
  }, [activeChat?.id]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      audioElRef.current?.pause();
    };
  }, []);

  if (!currentUser) return null;

  const getChatDisplay = (chat: (typeof myChats)[0]) => {
    if (chat.isGroup) {
      return {
        title: chat.groupName || 'Campus Group',
        subtitle: chat.groupSubtitle || `${chat.participantIds.length} members`,
        peerUser: undefined,
        peerIds: chat.participantIds.filter((id) => id !== currentUser.id),
      };
    }
    const peerId = chat.participantIds.find((id) => id !== currentUser.id) || currentUser.id;
    const peer = state.users.find((u) => u.id === peerId);
    const peerOnline = peer?.isOnline && peer?.permissions.showOnlineStatus;
    return {
      title: peer?.fullName || 'Student',
      subtitle: peer ? `@${peer.username} · ${peerOnline ? 'Active now' : 'Offline'}` : '',
      peerUser: peer,
      peerIds: [peerId],
    };
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChat || !text.trim()) return;
    sendMessage(activeChat.id, text, {
      replyToMessageId: replyTarget?.id,
    });
    setText('');
    setReplyTarget(null);
    setTypingPeer(true);
    setTimeout(() => setTypingPeer(false), 1200);
  };

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChat) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 720, 0.72);
      sendMessage(activeChat.id, '', {
        attachmentUrl: compressed,
        viewOnce: viewOnceArmed,
        replyToMessageId: replyTarget?.id,
      });
      setReplyTarget(null);
      showToast(viewOnceArmed ? 'View-once photo sent' : 'Photo sent');
      setViewOnceArmed(false);
    } catch {
      // Ignore malformed image
    } finally {
      e.target.value = '';
    }
  };

  const startVoiceRecording = async () => {
    if (!activeChat) return;
    if (!state.settings.allowVoiceNotes) {
      showToast('Voice notes are currently disabled by Administration.');
      return;
    }

    setRecordSeconds(0);
    setIsRecording(true);
    recordTimerRef.current = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);

    try {
      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        recordedChunksRef.current = [];
        recorder.ondataavailable = (evt) => {
          if (evt.data.size > 0) recordedChunksRef.current.push(evt.data);
        };
        recorder.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.onloadend = () => {
            const url = typeof reader.result === 'string' ? reader.result : undefined;
            sendMessage(activeChat.id, '', {
              voiceNote: {
                durationSec: Math.max(1, recordSeconds),
                audioUrl: url,
                waveform: [5, 11, 8, 14, 10, 15, 7, 12, 9, 13, 6, 10],
              },
            });
          };
          reader.readAsDataURL(blob);
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      }
    } catch {
      // Fallback recording timer only (graceful when browser has no mic hardware)
    }
  };

  const stopAndSendVoice = (cancel = false) => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const duration = Math.max(1, recordSeconds);
    setIsRecording(false);

    if (cancel) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      }
      mediaRecorderRef.current = null;
      return;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
      return;
    }

    // Fallback simulated voice note if MediaRecorder was unavailable
    if (activeChat) {
      sendMessage(activeChat.id, '', {
        voiceNote: {
          durationSec: duration,
          waveform: [4, 9, 14, 11, 7, 15, 12, 8, 13, 6, 10, 5],
        },
      });
      showToast('Voice note sent');
    }
  };

  const togglePlayVoiceNote = (msg: DirectMessage) => {
    if (playingVoiceId === msg.id) {
      audioElRef.current?.pause();
      setPlayingVoiceId(null);
      return;
    }
    if (msg.voiceNote?.audioUrl) {
      const audio = new Audio(msg.voiceNote.audioUrl);
      audioElRef.current = audio;
      audio.onended = () => setPlayingVoiceId(null);
      void audio.play();
      setPlayingVoiceId(msg.id);
    } else {
      // Play gentle synthesized tone preview and auto-stop after duration
      setPlayingVoiceId(msg.id);
      const ms = Math.min(4000, (msg.voiceNote?.durationSec || 3) * 500);
      setTimeout(() => {
        setPlayingVoiceId((curr) => (curr === msg.id ? null : curr));
      }, ms);
    }
  };

  const handleCreateChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedParticipants.length === 0) return;
    if (selectedParticipants.length > 1 && !state.settings.allowGroupDMs) {
      showToast('Group DMs are currently paused by Campus Administration.');
      return;
    }
    const chatId = startOrGetChat(
      selectedParticipants,
      selectedParticipants.length > 1 ? groupName : undefined
    );
    if (chatId) {
      setSelectedChatId(chatId);
      setLeftTab('chats');
    }
    setNewChatModal(false);
    setSelectedParticipants([]);
    setGroupName('');
  };

  const classmates = state.users.filter(
    (u) =>
      u.id !== currentUser.id &&
      u.role !== 'admin' &&
      u.status === 'active' &&
      !currentUser.permissions.blockedUserIds.includes(u.id)
  );

  const myCalls = state.calls
    .filter((c) => c.callerId === currentUser.id || c.calleeIds.includes(currentUser.id))
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  // Active Notes (< 24h & visible to currentUser)
  const nowMs = Date.now();
  const visibleNotes = state.notes.filter((n) => {
    if (new Date(n.expiresAt).getTime() <= nowMs) return false;
    const author = state.users.find((u) => u.id === n.authorId);
    if (!author || author.status !== 'active') return false;
    if (currentUser.permissions.blockedUserIds.includes(author.id)) return false;
    if (n.audience !== 'close_friends') return true;
    return (
      n.authorId === currentUser.id ||
      (n.visibleToIds || []).includes(currentUser.id) ||
      (author.closeFriends || []).includes(currentUser.id)
    );
  });
  const myNote = visibleNotes.find((n) => n.authorId === currentUser.id) || null;
  const peerNotes = visibleNotes.filter((n) => n.authorId !== currentUser.id);

  const openNoteComposer = () => {
    setNoteText(myNote?.text || '');
    setNoteMood(myNote?.songOrMood || '');
    setNoteAudience(myNote?.audience || 'everyone');
    setNoteComposerOpen(true);
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    upsertNote(noteText, noteMood, noteAudience);
    setNoteComposerOpen(false);
  };

  const handleSendNoteReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeerNote || !noteReplyText.trim()) return;
    const chatId = startOrGetChat([activePeerNote.authorId]);
    if (chatId) {
      sendMessage(chatId, `Note reply ("${activePeerNote.text}"): ${noteReplyText.trim()}`);
      setSelectedChatId(chatId);
      setLeftTab('chats');
    }
    setActivePeerNote(null);
    setNoteReplyText('');
  };

  const activeTheme = CHAT_THEMES[activeChat?.theme || 'default'] || CHAT_THEMES.default;

  return (
    <div className="max-w-6xl mx-auto py-3 lg:py-6 px-3 sm:px-4">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[80vh] min-h-[540px]">
        {/* Left Thread & Calls Rail */}
        <div
          className={`md:col-span-5 lg:col-span-4 border-r border-zinc-200 dark:border-zinc-800 flex flex-col ${
            activeChat && leftTab === 'chats' ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => setLeftTab('chats')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    leftTab === 'chats'
                      ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                      : 'text-zinc-500'
                  }`}
                >
                  Chats
                </button>
                <button
                  type="button"
                  onClick={() => setLeftTab('calls')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    leftTab === 'calls'
                      ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                      : 'text-zinc-500'
                  }`}
                >
                  Calls ({myCalls.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setNewChatModal(true)}
                className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 flex items-center justify-center cursor-pointer"
                title="New personal message or group chat"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {leftTab === 'chats' && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={threadSearch}
                  onChange={(e) => setThreadSearch(e.target.value)}
                  placeholder="Search DMs & groups..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-xs focus:outline-none"
                />
              </div>
            )}
          </div>

          {leftTab === 'chats' ? (
            <>
              {/* Instagram-style Campus Notes Row */}
              <div className="px-3 pt-4 pb-2.5 border-b border-zinc-200 dark:border-zinc-800 flex items-end gap-3 overflow-x-auto no-scrollbar shrink-0">
                <button
                  type="button"
                  onClick={openNoteComposer}
                  className="flex flex-col items-center gap-1 shrink-0 w-16 pt-4 relative cursor-pointer group"
                >
                  <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 max-w-[74px] px-2 py-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px] leading-tight text-zinc-700 dark:text-zinc-200 truncate shadow-xs z-10">
                    {myNote ? myNote.text : 'Note...'}
                  </div>
                  <div className="relative">
                    <Avatar
                      user={currentUser}
                      size="md"
                      hasStory={Boolean(myNote)}
                      isCloseFriends={myNote?.audience === 'close_friends'}
                    />
                    {!myNote && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-sky-600 text-white border border-white dark:border-zinc-900 flex items-center justify-center">
                        <Plus className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-medium text-zinc-500 truncate w-full text-center">
                    Your Note
                  </span>
                </button>

                {peerNotes.map((note) => {
                  const author = state.users.find((u) => u.id === note.authorId);
                  if (!author) return null;
                  return (
                    <button
                      key={note.id}
                      type="button"
                      onClick={() => {
                        setActivePeerNote(note);
                        setNoteReplyText('');
                      }}
                      className="flex flex-col items-center gap-1 shrink-0 w-16 pt-4 relative cursor-pointer"
                    >
                      <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 max-w-[76px] px-2 py-0.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-[10px] leading-tight text-zinc-800 dark:text-zinc-100 truncate shadow-xs z-10">
                        {note.text}
                      </div>
                      <Avatar
                        user={author}
                        size="md"
                        hasStory={note.audience === 'close_friends'}
                        isCloseFriends={note.audience === 'close_friends'}
                      />
                      <span className="text-[10px] font-medium text-zinc-700 dark:text-zinc-300 truncate w-full text-center">
                        {author.username}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
              {myChats.map((chat) => {
                const meta = getChatDisplay(chat);
                const lastMsg = chat.messages[chat.messages.length - 1];
                const isUnread = chat.unreadBy.includes(currentUser.id);
                const isSelected = activeChat?.id === chat.id;
                const isPinned = (chat.pinnedBy || []).includes(currentUser.id);
                const isMuted = (chat.mutedBy || []).includes(currentUser.id);

                const previewSnippet = lastMsg
                  ? lastMsg.voiceNote
                    ? `Voice note (${lastMsg.voiceNote.durationSec}s)`
                    : lastMsg.callEvent
                      ? `${lastMsg.callEvent.callType === 'video' ? 'Video' : 'Audio'} call`
                      : lastMsg.attachmentUrl
                        ? 'Sent a photo'
                        : lastMsg.text || 'Shared a post'
                  : meta.subtitle;

                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => setSelectedChatId(chat.id)}
                    className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-zinc-100 dark:bg-zinc-800/80'
                        : 'hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                    }`}
                  >
                    {chat.isGroup ? (
                      <div className="w-11 h-11 rounded-full bg-gradient-to-br from-rose-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                    ) : (
                      <Avatar
                        user={meta.peerUser}
                        size="md"
                        showOnlineDot={Boolean(meta.peerUser?.permissions.showOnlineStatus)}
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm flex items-center gap-1 truncate">
                          <span className="truncate">{meta.title}</span>
                          {meta.peerUser?.isVerified && <VerifiedBadge size="xs" />}
                          {isPinned && <Pin className="w-3 h-3 text-rose-500 shrink-0" />}
                          {isMuted && <BellOff className="w-3 h-3 text-zinc-400 shrink-0" />}
                        </span>
                        {lastMsg && (
                          <span className="text-[11px] text-zinc-400 shrink-0">
                            {formatRelativeTime(lastMsg.createdAt)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p
                          className={`text-xs truncate ${
                            isUnread
                              ? 'font-semibold text-zinc-950 dark:text-zinc-50'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {previewSnippet}
                        </p>
                        {isUnread && (
                          <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
              </div>
            </>
          ) : (
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {myCalls.length === 0 ? (
                <div className="py-10 text-center text-xs text-zinc-500">
                  No recent campus calls yet.
                </div>
              ) : (
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {myCalls.map((call) => {
                    const isOutgoing = call.callerId === currentUser.id;
                    const peerId = isOutgoing ? call.calleeIds[0] : call.callerId;
                    const peer = state.users.find((u) => u.id === peerId);
                    return (
                      <div
                        key={call.id}
                        className="py-3 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar user={peer} size="sm" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold truncate">
                              {peer?.fullName || 'Group Call'}
                            </div>
                            <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                              {call.status === 'missed' || call.status === 'declined' ? (
                                <PhoneMissed className="w-3 h-3 text-rose-500" />
                              ) : (
                                <PhoneCall className="w-3 h-3 text-emerald-500" />
                              )}
                              <span className="capitalize">
                                {isOutgoing ? 'Outgoing' : 'Incoming'} {call.callType}
                              </span>
                              {call.durationSec > 0 && (
                                <span className="font-mono-num">
                                  · {formatDuration(call.durationSec)}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              startCall(
                                isOutgoing ? call.calleeIds : [call.callerId],
                                'audio',
                                call.chatId
                              )
                            }
                            className="w-8 h-8 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                            title="Audio Call Back"
                          >
                            <Phone className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              startCall(
                                isOutgoing ? call.calleeIds : [call.callerId],
                                'video',
                                call.chatId
                              )
                            }
                            className="w-8 h-8 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                            title="Video Call Back"
                          >
                            <Video className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Chat Window */}
        <div
          className={`md:col-span-7 lg:col-span-8 flex flex-col relative ${
            activeChat && leftTab === 'chats' ? 'flex' : 'hidden md:flex'
          }`}
        >
          {activeChat ? (
            <>
              {(() => {
                const meta = getChatDisplay(activeChat);
                const disappearingOn = activeChat.disappearingMode === '24h';
                return (
                  <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedChatId(null)}
                        className="md:hidden w-9 h-9 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                        aria-label="Back to chats"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      {activeChat.isGroup ? (
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
                          <Users className="w-4 h-4" />
                        </div>
                      ) : (
                        <Avatar
                          user={meta.peerUser}
                          size="sm"
                          showOnlineDot={Boolean(meta.peerUser?.permissions.showOnlineStatus)}
                          onClick={() => meta.peerUser && onOpenProfile(meta.peerUser.id)}
                        />
                      )}
                      <div className="min-w-0">
                        <div className="font-semibold text-sm flex items-center gap-1.5 truncate">
                          <span className="truncate">{meta.title}</span>
                          {meta.peerUser?.isVerified && <VerifiedBadge size="xs" />}
                          {disappearingOn && (
                            <span
                              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
                              title="24-hour disappearing messages active"
                            >
                              <Timer className="w-3 h-3" />
                              24h
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-zinc-500 truncate">{meta.subtitle}</div>
                      </div>
                    </div>

                    {/* Call & Chat Privacy Controls */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startCall(meta.peerIds, 'audio', activeChat.id)}
                        className="w-9 h-9 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer"
                        title="Start Audio Call"
                        aria-label="Start Audio Call"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => startCall(meta.peerIds, 'video', activeChat.id)}
                        className="w-9 h-9 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer"
                        title="Start Video Call"
                        aria-label="Start Video Call"
                      >
                        <Video className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInfoDrawerOpen((v) => !v)}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer ${
                          infoDrawerOpen
                            ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                            : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                        }`}
                        title="Conversation Info & Privacy"
                        aria-label="Conversation Info"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Conversation Settings / Privacy & Theme Drawer */}
              {infoDrawerOpen && (
                <div className="px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleChatPin(activeChat.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" />
                        <span>
                          {(activeChat.pinnedBy || []).includes(currentUser.id) ? 'Unpin' : 'Pin Chat'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleChatMute(activeChat.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <BellOff className="w-3.5 h-3.5" />
                        <span>
                          {(activeChat.mutedBy || []).includes(currentUser.id) ? 'Unmute' : 'Mute'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setChatDisappearingMode(
                            activeChat.id,
                            activeChat.disappearingMode === '24h' ? 'off' : '24h'
                          )
                        }
                        className={`px-2.5 py-1.5 rounded-lg border font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                          activeChat.disappearingMode === '24h'
                            ? 'border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/40'
                            : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900'
                        }`}
                      >
                        <Timer className="w-3.5 h-3.5" />
                        <span>
                          Disappearing: {activeChat.disappearingMode === '24h' ? '24h On' : 'Off'}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => clearChatHistory(activeChat.id)}
                        className="px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear</span>
                      </button>
                      {!activeChat.isGroup && (
                        <button
                          type="button"
                          onClick={() => {
                            const peerId = activeChat.participantIds.find(
                              (id) => id !== currentUser.id
                            );
                            if (peerId) toggleBlockUser(peerId);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldBan className="w-3.5 h-3.5" />
                          <span>Block</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Chat Theme Picker (#5) */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                    <span className="inline-flex items-center gap-1 font-semibold text-zinc-500">
                      <Palette className="w-3.5 h-3.5" />
                      <span>Theme:</span>
                    </span>
                    {(Object.keys(CHAT_THEMES) as ChatThemeId[]).map((tid) => {
                      const t = CHAT_THEMES[tid];
                      const selected = (activeChat.theme || 'default') === tid;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => setChatTheme(activeChat.id, tid)}
                          className={`px-2.5 py-1 rounded-lg border inline-flex items-center gap-1.5 font-medium cursor-pointer ${
                            selected
                              ? 'border-zinc-900 dark:border-zinc-100 bg-white dark:bg-zinc-900 shadow-xs'
                              : 'border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/70 opacity-80 hover:opacity-100'
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${t.swatch}`} />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Messages Feed */}
              <div className={`flex-1 overflow-y-auto p-4 space-y-3 ${activeTheme.feedBg}`}>
                {activeChat.messages.map((msg) => {
                  const isMe = msg.senderId === currentUser.id;
                  const sender = state.users.find((u) => u.id === msg.senderId);
                  const sharedPost = msg.sharedPostId
                    ? state.posts.find((p) => p.id === msg.sharedPostId)
                    : undefined;
                  const sharedPostAuthor = sharedPost
                    ? state.users.find((u) => u.id === sharedPost.authorId)
                    : undefined;
                  const quotedMsg = msg.replyToMessageId
                    ? activeChat.messages.find((m) => m.id === msg.replyToMessageId)
                    : undefined;
                  const isSeenByPeer =
                    isMe &&
                    (msg.readBy || []).some((id) => id !== currentUser.id);

                  // Special Call Event Bubble
                  if (msg.callEvent) {
                    return (
                      <div key={msg.id} className="flex justify-center my-2">
                        <div className="px-3.5 py-1.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs text-zinc-600 dark:text-zinc-300 inline-flex items-center gap-2">
                          {msg.callEvent.callType === 'video' ? (
                            <Video className="w-3.5 h-3.5 text-rose-500" />
                          ) : (
                            <Phone className="w-3.5 h-3.5 text-emerald-500" />
                          )}
                          <span className="capitalize">
                            {msg.callEvent.status === 'completed'
                              ? `${msg.callEvent.callType} call · ${formatDuration(
                                  msg.callEvent.durationSec
                                )}`
                              : `${msg.callEvent.status} ${msg.callEvent.callType} call`}
                          </span>
                          <span className="text-zinc-400">·</span>
                          <span className="text-zinc-400">
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      onPointerDown={(e) => {
                        swipeStartRef.current = { msgId: msg.id, x: e.clientX, y: e.clientY };
                      }}
                      onPointerMove={(e) => {
                        if (!swipeStartRef.current || swipeStartRef.current.msgId !== msg.id) return;
                        const dx = e.clientX - swipeStartRef.current.x;
                        const dy = Math.abs(e.clientY - swipeStartRef.current.y);
                        if (dy > 28) return;
                        if (Math.abs(dx) > 8) {
                          const clamped = isMe
                            ? Math.max(-56, Math.min(0, dx))
                            : Math.min(56, Math.max(0, dx));
                          setSwipeState({ msgId: msg.id, offsetX: clamped });
                        }
                      }}
                      onPointerUp={() => {
                        if (swipeState?.msgId === msg.id && Math.abs(swipeState.offsetX) >= 34) {
                          setReplyTarget(msg);
                        }
                        swipeStartRef.current = null;
                        setSwipeState(null);
                      }}
                      onPointerCancel={() => {
                        swipeStartRef.current = null;
                        setSwipeState(null);
                      }}
                      style={{
                        transform:
                          swipeState?.msgId === msg.id
                            ? `translateX(${swipeState.offsetX}px)`
                            : undefined,
                      }}
                      className={`flex flex-col touch-pan-y select-none sm:select-text transition-transform duration-150 ${
                        isMe ? 'items-end' : 'items-start'
                      }`}
                    >
                      {!isMe && activeChat.isGroup && sender && (
                        <span className="text-[11px] text-zinc-500 mb-0.5 ml-1">
                          @{sender.username}
                        </span>
                      )}

                      <div className="group relative max-w-[84%] sm:max-w-[70%]">
                        {msg.storyReplyRef && (
                          <div className="text-[11px] text-zinc-500 mb-1 px-2 border-l-2 border-rose-400">
                            Replied to story: {msg.storyReplyRef.previewText}
                          </div>
                        )}

                        {quotedMsg && (
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-1 px-2.5 py-1 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/80 border-l-2 border-rose-500 truncate max-w-[240px]">
                            Replying to: {quotedMsg.text || (quotedMsg.viewOnce ? 'View-once photo' : 'Media attachment')}
                          </div>
                        )}

                        {/* Photo Attachment (Normal vs View-Once) */}
                        {msg.attachmentUrl && (
                          msg.viewOnce ? (
                            (() => {
                              const openedByMe = (msg.viewedOnceBy || []).includes(currentUser.id);
                              const openedByPeer = (msg.viewedOnceBy || []).some(
                                (id) => id !== currentUser.id
                              );
                              if (isMe) {
                                return (
                                  <div className="mb-1.5 px-3.5 py-2.5 rounded-2xl border border-amber-400/50 bg-amber-50/90 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 text-xs font-semibold inline-flex items-center gap-2">
                                    <Flame className="w-4 h-4 text-amber-500" />
                                    <span>
                                      {openedByPeer
                                        ? 'View-once photo · Opened'
                                        : 'View-once photo sent'}
                                    </span>
                                  </div>
                                );
                              }
                              if (openedByMe) {
                                return (
                                  <div className="mb-1.5 px-3.5 py-2.5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-500 text-xs font-medium inline-flex items-center gap-2">
                                    <Eye className="w-4 h-4" />
                                    <span>Photo opened</span>
                                  </div>
                                );
                              }
                              return (
                                <button
                                  type="button"
                                  onClick={() => {
                                    markMessageViewedOnce(activeChat.id, msg.id);
                                    setViewingOncePhoto({
                                      url: msg.attachmentUrl!,
                                      senderName: sender?.fullName || sender?.username || 'Classmate',
                                    });
                                  }}
                                  className="mb-1.5 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 to-rose-600 text-white text-xs font-bold inline-flex items-center gap-2 shadow-sm hover:opacity-95 cursor-pointer"
                                >
                                  <Flame className="w-4 h-4" />
                                  <span>Tap to view photo once</span>
                                </button>
                              );
                            })()
                          ) : (
                            <div className="mb-1.5 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 max-w-[240px]">
                              <img
                                src={msg.attachmentUrl}
                                alt="Shared chat attachment"
                                referrerPolicy="no-referrer"
                                className="w-full max-h-64 object-cover"
                              />
                            </div>
                          )
                        )}

                        {/* Shared Post Preview */}
                        {sharedPost && (
                          <div className="mb-1.5 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm max-w-[240px]">
                            <div className="px-3 py-2 flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800">
                              <Avatar user={sharedPostAuthor} size="xs" />
                              <span className="text-xs font-semibold truncate">
                                @{sharedPostAuthor?.username}
                              </span>
                            </div>
                            <div className="aspect-square">
                              <MediaRenderer media={sharedPost.media[0]} />
                            </div>
                            <div className="p-2.5 text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2">
                              {sharedPost.caption}
                            </div>
                          </div>
                        )}

                        {/* Voice Note Bubble */}
                        {msg.voiceNote && (
                          <div
                            className={`px-3 py-2.5 rounded-2xl flex items-center gap-3 min-w-[210px] ${
                              isMe
                                ? `${activeTheme.myBubble} rounded-br-md`
                                : 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-bl-md'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => togglePlayVoiceNote(msg)}
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                                isMe
                                  ? 'bg-white/20 hover:bg-white/30 text-white'
                                  : 'bg-rose-600 text-white'
                              }`}
                              aria-label="Play voice note"
                            >
                              {playingVoiceId === msg.id ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5 ml-0.5" />
                              )}
                            </button>
                            <div className="flex items-center gap-1 flex-1 h-5">
                              {msg.voiceNote.waveform.map((bar, idx) => (
                                <span
                                  key={idx}
                                  style={{ height: `${Math.min(18, Math.max(4, bar))}px` }}
                                  className={`w-1 rounded-full ${
                                    playingVoiceId === msg.id
                                      ? isMe
                                        ? 'bg-white animate-pulse'
                                        : 'bg-rose-500 animate-pulse'
                                      : isMe
                                        ? 'bg-white/60'
                                        : 'bg-zinc-400 dark:bg-zinc-500'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-[11px] font-mono-num shrink-0">
                              0:{String(msg.voiceNote.durationSec).padStart(2, '0')}
                            </span>
                          </div>
                        )}

                        {msg.text && (
                          <div
                            className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
                              isMe
                                ? `${activeTheme.myBubble} rounded-br-md`
                                : 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-700 rounded-bl-md'
                            }`}
                          >
                            {msg.text}
                          </div>
                        )}

                        {msg.reactions.length > 0 && (
                          <div className="flex items-center gap-1 mt-1 px-1.5 py-0.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-xs w-fit shadow-sm">
                            {msg.reactions.map((r, i) => (
                              <span key={i}>{r.emoji}</span>
                            ))}
                          </div>
                        )}

                        {/* Hover Actions */}
                        <div
                          className={`hidden group-hover:flex items-center gap-1 mt-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-full px-2 py-0.5 shadow-sm ${
                            isMe ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {MSG_REACTIONS.map((emoji) => (
                            <button
                              key={emoji}
                              type="button"
                              onClick={() => reactToMessage(activeChat.id, msg.id, emoji)}
                              className="text-xs hover:scale-125 transition-transform cursor-pointer"
                            >
                              {emoji}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setReplyTarget(msg)}
                            className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                            title="Reply"
                          >
                            <CornerUpLeft className="w-3 h-3" />
                          </button>
                          {isMe ? (
                            <button
                              type="button"
                              onClick={() => deleteMessage(activeChat.id, msg.id)}
                              className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                              title="Unsend"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                submitReport({
                                  targetType: 'dm',
                                  targetId: msg.id,
                                  targetAuthorId: msg.senderId,
                                  parentChatId: activeChat.id,
                                  reason: 'Reported direct message',
                                  contentSnapshot: msg.text || 'Voice / Photo message',
                                })
                              }
                              className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                              title="Report DM"
                            >
                              <Flag className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-[10px] text-zinc-400 mt-0.5 px-1">
                        <span>{formatRelativeTime(msg.createdAt)}</span>
                        {isMe &&
                          (isSeenByPeer ? (
                            <span title="Seen">
                              <CheckCheck className="w-3 h-3 text-sky-500" />
                            </span>
                          ) : (
                            <span title="Delivered">
                              <Check className="w-3 h-3" />
                            </span>
                          ))}
                      </div>
                    </div>
                  );
                })}

                {typingPeer && (
                  <div className="text-xs text-zinc-500 italic px-2">Typing...</div>
                )}
              </div>

              {/* Reply Preview Bar */}
              {replyTarget && (
                <div className="px-4 py-2 bg-zinc-100 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
                  <div className="truncate text-zinc-600 dark:text-zinc-300">
                    Replying to: <span className="font-semibold">{replyTarget.text || 'Media'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Message Input & Voice / Attachment Controls */}
              {isRecording ? (
                <div className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3 bg-rose-50 dark:bg-rose-950/30">
                  <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400 text-sm font-semibold">
                    <Mic className="w-4 h-4 animate-pulse" />
                    <span className="font-mono-num">
                      Recording voice note · 0:{String(recordSeconds).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stopAndSendVoice(true)}
                      className="px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-white/60 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => stopAndSendVoice(false)}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-white" />
                      <span>Send</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleSend}
                  className="p-3 border-t border-zinc-200 dark:border-zinc-800 flex items-center gap-1.5 sm:gap-2 bg-white dark:bg-zinc-900"
                >
                  <button
                    type="button"
                    onClick={() => attachInputRef.current?.click()}
                    className="w-10 h-10 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0 cursor-pointer"
                    title={viewOnceArmed ? 'Send View-Once Photo' : 'Send photo'}
                    aria-label="Send photo"
                  >
                    <ImageIcon className={`w-5 h-5 ${viewOnceArmed ? 'text-amber-500' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !viewOnceArmed;
                      setViewOnceArmed(next);
                      showToast(
                        next
                          ? 'View-Once armed: next photo disappears after 1 view'
                          : 'View-Once photo mode off'
                      );
                    }}
                    className={`h-8 px-2 rounded-full text-[11px] font-bold font-mono-num border shrink-0 cursor-pointer transition-colors ${
                      viewOnceArmed
                        ? 'bg-amber-500 text-white border-transparent'
                        : 'border-zinc-200 dark:border-zinc-700 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                    }`}
                    title="Toggle View-Once for next photo"
                    aria-label="Toggle View-Once photo"
                  >
                    1x
                  </button>
                  <input
                    ref={attachInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleAttachmentUpload(e)}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    className="w-10 h-10 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0 cursor-pointer"
                    title="Record voice note"
                    aria-label="Record voice note"
                  >
                    <Mic className="w-5 h-5" />
                  </button>

                  <input
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={
                      viewOnceArmed ? 'Tap photo icon to send 1x photo...' : 'Message... (swipe msg to reply)'
                    }
                    className="flex-1 h-11 px-4 rounded-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/35"
                  />
                  <button
                    type="submit"
                    className="w-11 h-11 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shrink-0 cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <Users className="w-10 h-10 text-zinc-400 mb-3" />
              <h3 className="font-display font-bold text-lg">Personal Messaging & Calls</h3>
              <p className="text-sm text-zinc-500 max-w-xs mt-1">
                Send voice notes, photos, disappearing messages, or start an audio/video call with classmates.
              </p>
              <button
                type="button"
                onClick={() => setNewChatModal(true)}
                className="mt-4 px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
              >
                New Message
              </button>
            </div>
          )}
        </div>
      </div>

      {/* New Chat / Group Modal */}
      {newChatModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateChat}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">New Conversation</h3>
              <button
                type="button"
                onClick={() => setNewChatModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedParticipants.length > 1 && (
              <div>
                <label className="block text-xs font-semibold text-zinc-500 mb-1">
                  Group Chat Name
                </label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Calculus Study Squad"
                  className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                />
              </div>
            )}

            <div className="max-h-60 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
              {classmates.map((u) => {
                const picked = selectedParticipants.includes(u.id);
                return (
                  <label
                    key={u.id}
                    className="flex items-center justify-between py-2.5 px-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-lg cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar user={u} size="sm" showOnlineDot />
                      <div>
                        <div className="text-sm font-semibold">{u.fullName}</div>
                        <div className="text-xs text-zinc-500">
                          @{u.username} · {u.classYearLabel}
                        </div>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={picked}
                      onChange={() =>
                        setSelectedParticipants((prev) =>
                          picked ? prev.filter((id) => id !== u.id) : [...prev, u.id]
                        )
                      }
                      className="w-4 h-4 accent-rose-600"
                    />
                  </label>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={selectedParticipants.length === 0}
              className="w-full h-11 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 disabled:opacity-45 cursor-pointer"
            >
              {selectedParticipants.length > 1 ? 'Create Group Chat' : 'Start Chat'}
            </button>
          </form>
        </div>
      )}

      {/* Your Note Composer Modal (#2) */}
      {noteComposerOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveNote}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Share a Campus Note</h3>
              <button
                type="button"
                onClick={() => setNoteComposerOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 pt-1">
              <div className="px-3.5 py-2 rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs font-medium text-center max-w-[240px]">
                {noteText || 'Drop a 24h status thought...'}
              </div>
              <Avatar
                user={currentUser}
                size="lg"
                hasStory
                isCloseFriends={noteAudience === 'close_friends'}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-zinc-500">Your Note</label>
                <span className="text-[11px] font-mono-num text-zinc-400">
                  {noteText.length}/60
                </span>
              </div>
              <input
                type="text"
                required
                maxLength={60}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Studying in the library..."
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">
                Song or Mood Tag (optional)
              </label>
              <div className="relative">
                <Music className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={50}
                  value={noteMood}
                  onChange={(e) => setNoteMood(e.target.value)}
                  placeholder="Lo-fi Beats · Finals Prep"
                  className="w-full h-10 pl-8 pr-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNoteAudience('everyone')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  noteAudience === 'everyone'
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 border-transparent'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Everyone</span>
              </button>
              <button
                type="button"
                onClick={() => setNoteAudience('close_friends')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  noteAudience === 'close_friends'
                    ? 'bg-emerald-600 text-white border-transparent'
                    : 'border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-current" />
                <span>Close Friends</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              {myNote ? (
                <button
                  type="button"
                  onClick={() => {
                    deleteNote();
                    setNoteComposerOpen(false);
                  }}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  Clear Note
                </button>
              ) : (
                <span />
              )}
              <button
                type="submit"
                disabled={!noteText.trim()}
                className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
              >
                Share for 24h
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Classmate Note Reply Modal (#2) */}
      {activePeerNote && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          {(() => {
            const author = state.users.find((u) => u.id === activePeerNote.authorId);
            return (
              <form
                onSubmit={handleSendNoteReply}
                className="w-full max-w-sm rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-2xl space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      user={author}
                      size="sm"
                      hasStory={activePeerNote.audience === 'close_friends'}
                      isCloseFriends={activePeerNote.audience === 'close_friends'}
                    />
                    <div>
                      <div className="text-sm font-semibold">@{author?.username}</div>
                      <div className="text-[11px] text-zinc-500">
                        {formatRelativeTime(activePeerNote.createdAt)}
                        {activePeerNote.audience === 'close_friends' ? ' · Close Friends' : ''}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePeerNote(null)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-800 space-y-1.5">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    "{activePeerNote.text}"
                  </p>
                  {activePeerNote.songOrMood && (
                    <div className="text-xs text-sky-700 dark:text-sky-300 inline-flex items-center gap-1">
                      <Music className="w-3 h-3" />
                      <span>{activePeerNote.songOrMood}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={noteReplyText}
                    onChange={(e) => setNoteReplyText(e.target.value)}
                    placeholder={`Reply to @${author?.username}...`}
                    className="flex-1 h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/35"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Send
                  </button>
                </div>
              </form>
            );
          })()}
        </div>
      )}

      {/* Fullscreen View-Once Photo Viewer (#5) */}
      {viewingOncePhoto && (
        <div className="fixed inset-0 z-[70] bg-black/95 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-md flex items-center justify-between text-white mb-3">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>View-Once Photo from {viewingOncePhoto.senderName}</span>
            </div>
            <button
              type="button"
              onClick={() => setViewingOncePhoto(null)}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              aria-label="Close view-once photo"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <img
            src={viewingOncePhoto.url}
            alt="View once"
            className="max-h-[75vh] max-w-full rounded-2xl object-contain border border-white/15 shadow-2xl"
          />
          <p className="text-xs text-zinc-400 mt-3">
            This photo disappears permanently after closing.
          </p>
        </div>
      )}
    </div>
  );
};
