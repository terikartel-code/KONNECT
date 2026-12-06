import React, { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_USER_PERMISSIONS, INITIAL_HALLPASS_STATE } from '../data/seedData';
import {
  AccountStatus,
  CallRecord,
  ExploreCategory,
  GradeLevel,
  HallPassState,
  MediaAsset,
  PlatformSettings,
  ReportTargetType,
  Story,
  User,
  UserPermissions,
  VoiceNoteData,
} from '../types/hallpass';
import { clearMediaVault, saveMediaToVault } from '../utils/mediaStorage';

const STORAGE_KEY = 'hallpass_v1_state';

function gradeToClassYear(grade: GradeLevel): string {
  switch (grade) {
    case 'Senior':
      return "Class of '26";
    case 'Junior':
      return "Class of '27";
    case 'Sophomore':
      return "Class of '28";
    case 'Freshman':
      return "Class of '29";
    case 'Official Club':
      return 'Official Club';
    default:
      return 'Administration';
  }
}

export interface SignupPayload {
  fullName: string;
  username: string;
  email: string;
  studentId: string;
  grade: GradeLevel;
  password: string;
  bio: string;
  avatarUrl?: string;
  avatarColor: string;
}

export interface ActiveCallSession {
  id: string;
  chatId?: string;
  peerUserIds: string[];
  callType: 'audio' | 'video';
  direction: 'outgoing' | 'incoming';
  status: 'ringing' | 'connected';
  startedAt: string;
  connectedAt?: string;
}

export interface SendMessageOptions {
  sharedPostId?: string;
  attachmentUrl?: string;
  voiceNote?: VoiceNoteData;
  replyToMessageId?: string;
}

interface HallPassContextValue {
  state: HallPassState;
  currentUser: User | null;
  toastMessage: string | null;
  activeCall: ActiveCallSession | null;
  showToast: (msg: string) => void;
  toggleTheme: () => void;
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  signup: (payload: SignupPayload) => { ok: boolean; error?: string };
  logout: () => void;
  setAdminStudentPreview: (enabled: boolean) => void;
  // Student actions
  toggleLikePost: (postId: string, forceLike?: boolean) => void;
  addComment: (postId: string, text: string) => void;
  toggleBookmarkPost: (postId: string) => void;
  createPost: (input: {
    media: MediaAsset[];
    caption: string;
    location?: string;
    category: Exclude<ExploreCategory, 'All'>;
    taggedUserIds?: string[];
  }) => void;
  createStory: (input: {
    media: MediaAsset;
    textOverlay?: string;
    sticker?: Story['sticker'];
    pollQuestion?: string;
    pollOptionA?: string;
    pollOptionB?: string;
  }) => void;
  markStoryViewed: (storyId: string) => void;
  voteStoryPoll: (storyId: string, optionId: string) => void;
  reactToStory: (storyId: string, emoji: string) => void;
  replyToStory: (storyId: string, text: string) => void;
  createReel: (input: {
    media: MediaAsset;
    caption: string;
    audioTrack: string;
    category: Exclude<ExploreCategory, 'All'>;
  }) => void;
  toggleLikeReel: (reelId: string) => void;
  addReelComment: (reelId: string, text: string) => void;
  sendMessage: (chatId: string, text: string, opts?: SendMessageOptions | string) => void;
  deleteMessage: (chatId: string, messageId: string) => void;
  startOrGetChat: (participantIds: string[], groupName?: string) => string;
  reactToMessage: (chatId: string, messageId: string, emoji: string) => void;
  markChatRead: (chatId: string) => void;
  toggleChatPin: (chatId: string) => void;
  toggleChatMute: (chatId: string) => void;
  setChatDisappearingMode: (chatId: string, mode: 'off' | '24h') => void;
  clearChatHistory: (chatId: string) => void;
  toggleFollow: (targetUserId: string) => void;
  updateProfile: (
    updates: Partial<Pick<User, 'fullName' | 'bio' | 'grade' | 'clubTags' | 'avatarUrl' | 'avatarColor'>>
  ) => void;
  updateUserPermissions: (updates: Partial<UserPermissions>) => void;
  toggleBlockUser: (targetUserId: string) => void;
  markNotificationsRead: () => void;
  submitReport: (input: {
    targetType: ReportTargetType;
    targetId: string;
    targetAuthorId: string;
    parentPostId?: string;
    parentChatId?: string;
    reason: string;
    contentSnapshot: string;
  }) => void;
  // Calls
  startCall: (peerUserIds: string[], callType: 'audio' | 'video', chatId?: string) => void;
  simulateIncomingCall: (callerId: string, callType: 'audio' | 'video', chatId?: string) => void;
  acceptCall: () => void;
  endCall: (reason?: 'completed' | 'missed' | 'declined') => void;
  // Admin actions
  adminToggleVerify: (userId: string) => void;
  adminSetFlair: (userId: string, flairBadge: string) => void;
  adminUpdateUserStatus: (userId: string, status: AccountStatus, suspendedUntil?: string) => void;
  adminUpdateUserPermissions: (
    userId: string,
    updates: Partial<Pick<UserPermissions, 'canPost' | 'canDM' | 'canCall'>>
  ) => void;
  adminResetPassword: (userId: string, newPassword: string) => void;
  adminEditUser: (
    userId: string,
    updates: Partial<
      Pick<User, 'fullName' | 'username' | 'grade' | 'bio' | 'clubTags' | 'avatarUrl' | 'avatarColor'>
    >
  ) => void;
  adminDeleteUser: (userId: string) => void;
  adminDeletePost: (postId: string) => void;
  adminDeleteComment: (postId: string, commentId: string) => void;
  adminDeleteStory: (storyId: string) => void;
  adminDeleteReel: (reelId: string) => void;
  adminResolveReport: (
    reportId: string,
    action: 'delete_content' | 'dismiss' | 'warn_user' | 'ban_user',
    note?: string
  ) => void;
  adminPublishBroadcast: (
    title: string,
    body: string,
    targetGrade: 'All Grades' | 'Freshman' | 'Sophomore' | 'Junior' | 'Senior',
    pinToFeed: boolean
  ) => void;
  adminDeleteAnnouncement: (announcementId: string) => void;
  adminUpdateSettings: (updates: Partial<PlatformSettings>) => void;
  compactMediaStorage: () => Promise<void>;
  resetDemoData: () => void;
}

const HallPassContext = createContext<HallPassContextValue | null>(null);

function loadInitialState(): HallPassState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_HALLPASS_STATE;
    const parsed = JSON.parse(raw) as Partial<HallPassState>;
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.posts)) {
      return INITIAL_HALLPASS_STATE;
    }
    const nowMs = Date.now();
    return {
      ...INITIAL_HALLPASS_STATE,
      ...parsed,
      settings: {
        ...INITIAL_HALLPASS_STATE.settings,
        ...(parsed.settings || {}),
      },
      calls: Array.isArray(parsed.calls) ? parsed.calls : INITIAL_HALLPASS_STATE.calls,
      users: parsed.users.map((u) => ({
        ...u,
        permissions: {
          ...DEFAULT_USER_PERMISSIONS,
          ...(u.permissions || {}),
        },
      })),
      chats: (parsed.chats || INITIAL_HALLPASS_STATE.chats).map((c) => ({
        ...c,
        disappearingMode: c.disappearingMode || 'off',
        pinnedBy: c.pinnedBy || [],
        mutedBy: c.mutedBy || [],
        messages: c.messages.filter(
          (m) => !m.expiresAt || new Date(m.expiresAt).getTime() > nowMs
        ),
      })),
    };
  } catch {
    return INITIAL_HALLPASS_STATE;
  }
}

export const HallPassProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<HallPassState>(loadInitialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const currentUser =
    state.currentUserId ? state.users.find((u) => u.id === state.currentUserId) ?? null : null;

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const login = (identifier: string, password: string): { ok: boolean; error?: string } => {
    const normalized = identifier.trim().toLowerCase().replace(/^@/, '');
    const user = state.users.find(
      (u) =>
        u.username.toLowerCase() === normalized ||
        u.email.toLowerCase() === normalized ||
        u.studentId.toLowerCase() === normalized ||
        (u.id === 'u_admin' &&
          (normalized === 'admin@konnect.edu' || normalized === 'admin@hallpass.edu'))
    );
    const passwordMatches =
      user &&
      (user.password === password ||
        (user.id === 'u_admin' && (password === 'konnect2026' || password === 'hallpass2026')));
    if (!user || !passwordMatches) {
      return { ok: false, error: 'Incorrect username, email, or password.' };
    }
    if (user.status === 'banned') {
      return {
        ok: false,
        error: 'This account has been banned by campus administration.',
      };
    }
    if (user.status === 'suspended') {
      return {
        ok: false,
        error: `Account suspended${user.suspendedUntil ? ` until ${user.suspendedUntil}` : ''}. Contact TERI Administration.`,
      };
    }
    setState((prev) => ({
      ...prev,
      currentUserId: user.id,
      adminStudentPreview: false,
      users: prev.users.map((u) => (u.id === user.id ? { ...u, isOnline: true } : u)),
    }));
    return { ok: true };
  };

  const signup = (payload: SignupPayload): { ok: boolean; error?: string } => {
    if (!state.settings.signupsOpen) {
      return {
        ok: false,
        error: 'New student signups are currently paused by campus administration.',
      };
    }
    const cleanUsername = payload.username.trim().toLowerCase().replace(/^@/, '');
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!cleanUsername || !payload.fullName.trim() || !cleanEmail || !payload.password) {
      return { ok: false, error: 'Please complete all required fields.' };
    }
    if (state.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      return { ok: false, error: 'That @username is already taken.' };
    }
    if (state.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newId = `u_${Date.now()}`;
    if (payload.avatarUrl?.startsWith('data:')) {
      void saveMediaToVault(`avatar_${newId}`, 'image', payload.avatarUrl);
    }
    const newUser: User = {
      id: newId,
      fullName: payload.fullName.trim(),
      username: cleanUsername,
      email: cleanEmail,
      studentId: payload.studentId.trim() || `CHS-${Math.floor(1000 + Math.random() * 8999)}`,
      password: payload.password,
      role: 'student',
      grade: payload.grade,
      classYearLabel: gradeToClassYear(payload.grade),
      clubTags: [],
      isVerified: false,
      status: 'active',
      warningCount: 0,
      bio: payload.bio.trim() || `${payload.grade} at Central High`,
      avatarUrl: payload.avatarUrl,
      avatarColor: payload.avatarColor,
      isOnline: true,
      followers: ['u_central'],
      following: ['u_central', 'u_council'],
      savedPostIds: [],
      highlights: [],
      permissions: { ...DEFAULT_USER_PERMISSIONS },
      joinedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      users: [
        ...prev.users.map((u) =>
          u.id === 'u_central' || u.id === 'u_council'
            ? { ...u, followers: [...u.followers, newId] }
            : u
        ),
        newUser,
      ],
      currentUserId: newId,
      adminStudentPreview: false,
      notifications: [
        {
          id: `n_${Date.now()}`,
          recipientId: newId,
          actorId: 'u_admin',
          type: 'broadcast',
          title: 'Welcome to Konnect',
          body: 'Your student profile is live! Manage your privacy, calls, and storage anytime in Settings.',
          isReadBy: [],
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Welcome to Konnect, ${newUser.fullName}!`);
    return { ok: true };
  };

  const logout = () => {
    setActiveCall(null);
    setState((prev) => ({
      ...prev,
      currentUserId: null,
      adminStudentPreview: false,
    }));
  };

  const setAdminStudentPreview = (enabled: boolean) => {
    setState((prev) => ({ ...prev, adminStudentPreview: enabled }));
  };

  const toggleLikePost = (postId: string, forceLike = false) => {
    if (!currentUser) return;
    setState((prev) => {
      const targetPost = prev.posts.find((p) => p.id === postId);
      if (!targetPost) return prev;
      const alreadyLiked = targetPost.likes.includes(currentUser.id);
      if (forceLike && alreadyLiked) return prev;
      const nextLikes = alreadyLiked
        ? targetPost.likes.filter((id) => id !== currentUser.id)
        : [...targetPost.likes, currentUser.id];
      const shouldNotify = !alreadyLiked && targetPost.authorId !== currentUser.id;
      return {
        ...prev,
        posts: prev.posts.map((p) => (p.id === postId ? { ...p, likes: nextLikes } : p)),
        notifications: shouldNotify
          ? [
              {
                id: `n_${Date.now()}`,
                recipientId: targetPost.authorId,
                actorId: currentUser.id,
                type: 'like',
                title: 'Post Liked',
                body: `@${currentUser.username} liked your post.`,
                postId,
                isReadBy: [],
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
  };

  const addComment = (postId: string, text: string) => {
    if (!currentUser || !text.trim()) return;
    if (!currentUser.permissions.canPost) {
      showToast('Commenting is restricted for your account by Administration.');
      return;
    }
    const clean = text.trim();
    setState((prev) => {
      const post = prev.posts.find((p) => p.id === postId);
      if (!post) return prev;
      const newComment = {
        id: `c_${Date.now()}`,
        userId: currentUser.id,
        text: clean,
        createdAt: new Date().toISOString(),
        likes: [],
      };
      const shouldNotify = post.authorId !== currentUser.id;
      return {
        ...prev,
        posts: prev.posts.map((p) =>
          p.id === postId ? { ...p, comments: [...p.comments, newComment] } : p
        ),
        notifications: shouldNotify
          ? [
              {
                id: `n_${Date.now()}`,
                recipientId: post.authorId,
                actorId: currentUser.id,
                type: 'comment',
                title: 'New Comment',
                body: `@${currentUser.username} commented: "${clean.slice(0, 60)}"`,
                postId,
                isReadBy: [],
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
  };

  const toggleBookmarkPost = (postId: string) => {
    if (!currentUser) return;
    const isSaved = currentUser.savedPostIds.includes(postId);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              savedPostIds: isSaved
                ? u.savedPostIds.filter((id) => id !== postId)
                : [...u.savedPostIds, postId],
            }
          : u
      ),
    }));
    showToast(isSaved ? 'Removed from saved posts' : 'Saved to your collection');
  };

  const createPost: HallPassContextValue['createPost'] = ({
    media,
    caption,
    location,
    category,
    taggedUserIds = [],
  }) => {
    if (!currentUser) return;
    if (!currentUser.permissions.canPost) {
      showToast('Posting is restricted for your account by Administration.');
      return;
    }
    media.forEach((m) => {
      if (m.url?.startsWith('data:')) {
        void saveMediaToVault(m.id, 'image', m.url);
      }
    });
    const hashtags = caption.match(/#[a-zA-Z0-9_]+/g) ?? [];
    const mentions = caption.match(/@[a-zA-Z0-9_.]+/g) ?? [];
    const newPost = {
      id: `p_${Date.now()}`,
      authorId: currentUser.id,
      media,
      caption: caption.trim(),
      location: location?.trim() || undefined,
      category,
      hashtags,
      mentions,
      taggedUserIds,
      likes: [],
      comments: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      posts: [newPost, ...prev.posts],
    }));
    showToast('Post shared to Konnect!');
  };

  const createStory: HallPassContextValue['createStory'] = ({
    media,
    textOverlay,
    sticker,
    pollQuestion,
    pollOptionA,
    pollOptionB,
  }) => {
    if (!currentUser) return;
    if (!currentUser.permissions.canPost) {
      showToast('Posting stories is restricted for your account.');
      return;
    }
    if (media.url?.startsWith('data:')) {
      void saveMediaToVault(media.id, 'image', media.url);
    }
    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const hasPoll = Boolean(pollQuestion?.trim() && pollOptionA?.trim() && pollOptionB?.trim());
    const newStory: Story = {
      id: `s_${Date.now()}`,
      authorId: currentUser.id,
      media,
      textOverlay: textOverlay?.trim() || undefined,
      sticker,
      poll: hasPoll
        ? {
            question: pollQuestion!.trim(),
            options: [
              { id: `po_${Date.now()}_a`, label: pollOptionA!.trim(), votes: [] },
              { id: `po_${Date.now()}_b`, label: pollOptionB!.trim(), votes: [] },
            ],
          }
        : undefined,
      viewedBy: [currentUser.id],
      reactions: [],
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };
    setState((prev) => ({
      ...prev,
      stories: [newStory, ...prev.stories],
    }));
    showToast('Added to your Story!');
  };

  const markStoryViewed = (storyId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      stories: prev.stories.map((s) =>
        s.id === storyId && !s.viewedBy.includes(currentUser.id)
          ? { ...s, viewedBy: [...s.viewedBy, currentUser.id] }
          : s
      ),
    }));
  };

  const voteStoryPoll = (storyId: string, optionId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      stories: prev.stories.map((s) => {
        if (s.id !== storyId || !s.poll) return s;
        return {
          ...s,
          poll: {
            ...s.poll,
            options: s.poll.options.map((opt) => ({
              ...opt,
              votes:
                opt.id === optionId
                  ? Array.from(new Set([...opt.votes, currentUser.id]))
                  : opt.votes.filter((id) => id !== currentUser.id),
            })),
          },
        };
      }),
    }));
  };

  const reactToStory = (storyId: string, emoji: string) => {
    if (!currentUser) return;
    setState((prev) => {
      const story = prev.stories.find((s) => s.id === storyId);
      if (!story) return prev;
      const shouldNotify = story.authorId !== currentUser.id;
      return {
        ...prev,
        stories: prev.stories.map((s) =>
          s.id === storyId
            ? {
                ...s,
                reactions: [
                  ...s.reactions,
                  { userId: currentUser.id, emoji, createdAt: new Date().toISOString() },
                ],
              }
            : s
        ),
        notifications: shouldNotify
          ? [
              {
                id: `n_${Date.now()}`,
                recipientId: story.authorId,
                actorId: currentUser.id,
                type: 'story_reply',
                title: 'Story Reaction',
                body: `@${currentUser.username} reacted ${emoji} to your story.`,
                isReadBy: [],
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      };
    });
    showToast(`Sent ${emoji} reaction`);
  };

  const replyToStory = (storyId: string, text: string) => {
    if (!currentUser || !text.trim()) return;
    if (!state.settings.allowStoryReplies) {
      showToast('Story replies are currently disabled by campus administration.');
      return;
    }
    const story = state.stories.find((s) => s.id === storyId);
    if (!story) return;
    const chatId = startOrGetChat([story.authorId]);
    if (!chatId) return;
    setState((prev) => {
      const msg = {
        id: `msg_${Date.now()}`,
        senderId: currentUser.id,
        text: text.trim(),
        storyReplyRef: {
          storyId: story.id,
          previewText: story.textOverlay || story.sticker || 'Story Reply',
        },
        readBy: [currentUser.id],
        reactions: [],
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: [...c.messages, msg],
                unreadBy: c.participantIds.filter((id) => id !== currentUser.id),
                updatedAt: new Date().toISOString(),
              }
            : c
        ),
        notifications:
          story.authorId !== currentUser.id
            ? [
                {
                  id: `n_${Date.now()}`,
                  recipientId: story.authorId,
                  actorId: currentUser.id,
                  type: 'story_reply',
                  title: 'Story Reply',
                  body: `@${currentUser.username} replied to your story: "${text.trim().slice(0, 50)}"`,
                  isReadBy: [],
                  createdAt: new Date().toISOString(),
                },
                ...prev.notifications,
              ]
            : prev.notifications,
      };
    });
    showToast('Reply sent to DMs!');
  };

  const createReel: HallPassContextValue['createReel'] = ({
    media,
    caption,
    audioTrack,
    category,
  }) => {
    if (!currentUser) return;
    if (!currentUser.permissions.canPost) {
      showToast('Creating reels is restricted for your account.');
      return;
    }
    if (media.url?.startsWith('data:')) {
      void saveMediaToVault(media.id, 'image', media.url);
    }
    const hashtags = caption.match(/#[a-zA-Z0-9_]+/g) ?? [];
    setState((prev) => ({
      ...prev,
      reels: [
        {
          id: `r_${Date.now()}`,
          authorId: currentUser.id,
          media,
          caption: caption.trim(),
          audioTrack: audioTrack.trim() || `Original Audio · @${currentUser.username}`,
          category,
          hashtags,
          likes: [],
          comments: [],
          views: 1,
          createdAt: new Date().toISOString(),
        },
        ...prev.reels,
      ],
    }));
    showToast('Reel published!');
  };

  const toggleLikeReel = (reelId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => {
        if (r.id !== reelId) return r;
        const liked = r.likes.includes(currentUser.id);
        return {
          ...r,
          likes: liked ? r.likes.filter((id) => id !== currentUser.id) : [...r.likes, currentUser.id],
        };
      }),
    }));
  };

  const addReelComment = (reelId: string, text: string) => {
    if (!currentUser || !text.trim()) return;
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) =>
        r.id === reelId
          ? {
              ...r,
              comments: [
                ...r.comments,
                {
                  id: `rc_${Date.now()}`,
                  userId: currentUser.id,
                  text: text.trim(),
                  createdAt: new Date().toISOString(),
                  likes: [],
                },
              ],
            }
          : r
      ),
    }));
  };

  const startOrGetChat = (participantIds: string[], groupName?: string): string => {
    if (!currentUser) return '';
    if (!currentUser.permissions.canDM) {
      showToast('Direct Messaging is restricted for your account.');
      return '';
    }
    const uniqueIds = Array.from(new Set([currentUser.id, ...participantIds]));
    const isGroup = uniqueIds.length > 2 || Boolean(groupName);
    if (!isGroup && uniqueIds.length === 2) {
      const peerId = uniqueIds.find((id) => id !== currentUser.id)!;
      const peer = state.users.find((u) => u.id === peerId);
      if (peer?.permissions.blockedUserIds.includes(currentUser.id)) {
        showToast(`@${peer.username} is not accepting messages right now.`);
        return '';
      }
      if (peer?.permissions.allowDMsFrom === 'off') {
        showToast(`@${peer.username} has disabled incoming DMs.`);
        return '';
      }
      if (
        peer?.permissions.allowDMsFrom === 'following' &&
        !peer.following.includes(currentUser.id)
      ) {
        showToast(`@${peer.username} only accepts DMs from classmates they follow.`);
        return '';
      }
      const existing = state.chats.find(
        (c) =>
          !c.isGroup &&
          c.participantIds.length === uniqueIds.length &&
          uniqueIds.every((id) => c.participantIds.includes(id))
      );
      if (existing) return existing.id;
    }
    const newId = `ch_${Date.now()}`;
    setState((prev) => ({
      ...prev,
      chats: [
        {
          id: newId,
          isGroup,
          groupName: groupName?.trim() || (isGroup ? 'Campus Group Chat' : undefined),
          groupSubtitle: isGroup ? `${uniqueIds.length} members` : undefined,
          participantIds: uniqueIds,
          messages: [],
          unreadBy: [],
          disappearingMode: 'off',
          pinnedBy: [],
          mutedBy: [],
          updatedAt: new Date().toISOString(),
        },
        ...prev.chats,
      ],
    }));
    return newId;
  };

  const sendMessage = (
    chatId: string,
    text: string,
    opts?: SendMessageOptions | string
  ) => {
    if (!currentUser) return;
    if (!currentUser.permissions.canDM) {
      showToast('Direct Messaging is restricted for your account.');
      return;
    }
    const options: SendMessageOptions =
      typeof opts === 'string' ? { sharedPostId: opts } : opts || {};

    if (
      !text.trim() &&
      !options.sharedPostId &&
      !options.attachmentUrl &&
      !options.voiceNote
    ) {
      return;
    }

    if (options.voiceNote && !state.settings.allowVoiceNotes) {
      showToast('Voice notes are currently disabled by Campus Administration.');
      return;
    }

    const msgId = `msg_${Date.now()}`;
    if (options.attachmentUrl?.startsWith('data:')) {
      void saveMediaToVault(`att_${msgId}`, 'attachment', options.attachmentUrl);
    }
    if (options.voiceNote?.audioUrl?.startsWith('data:')) {
      void saveMediaToVault(`vn_${msgId}`, 'audio', options.voiceNote.audioUrl);
    }

    setState((prev) => {
      const chat = prev.chats.find((c) => c.id === chatId);
      if (!chat) return prev;
      const expiresAt =
        chat.disappearingMode === '24h' && prev.settings.allowDisappearingDMs
          ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
          : undefined;
      const msg = {
        id: msgId,
        senderId: currentUser.id,
        text: text.trim(),
        sharedPostId: options.sharedPostId,
        attachmentUrl: options.attachmentUrl,
        voiceNote: options.voiceNote,
        replyToMessageId: options.replyToMessageId,
        readBy: [currentUser.id],
        expiresAt,
        reactions: [],
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        chats: prev.chats.map((c) =>
          c.id === chatId
            ? {
                ...c,
                messages: [...c.messages, msg],
                unreadBy: c.participantIds.filter((id) => id !== currentUser.id),
                updatedAt: new Date().toISOString(),
              }
            : c
        ),
      };
    });
  };

  const deleteMessage = (chatId: string, messageId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? { ...c, messages: c.messages.filter((m) => m.id !== messageId) }
          : c
      ),
    }));
    showToast('Message unsent');
  };

  const reactToMessage = (chatId: string, messageId: string, emoji: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) => {
                if (m.id !== messageId) return m;
                const exists = m.reactions.some(
                  (r) => r.userId === currentUser.id && r.emoji === emoji
                );
                return {
                  ...m,
                  reactions: exists
                    ? m.reactions.filter(
                        (r) => !(r.userId === currentUser.id && r.emoji === emoji)
                      )
                    : [
                        ...m.reactions.filter((r) => r.userId !== currentUser.id),
                        { userId: currentUser.id, emoji },
                      ],
                };
              }),
            }
          : c
      ),
    }));
  };

  const markChatRead = (chatId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              unreadBy: c.unreadBy.filter((id) => id !== currentUser.id),
              messages: c.messages.map((m) => ({
                ...m,
                readBy: Array.from(new Set([...(m.readBy || []), currentUser.id])),
              })),
            }
          : c
      ),
    }));
  };

  const toggleChatPin = (chatId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => {
        if (c.id !== chatId) return c;
        const pinned = (c.pinnedBy || []).includes(currentUser.id);
        return {
          ...c,
          pinnedBy: pinned
            ? (c.pinnedBy || []).filter((id) => id !== currentUser.id)
            : [...(c.pinnedBy || []), currentUser.id],
        };
      }),
    }));
  };

  const toggleChatMute = (chatId: string) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => {
        if (c.id !== chatId) return c;
        const muted = (c.mutedBy || []).includes(currentUser.id);
        return {
          ...c,
          mutedBy: muted
            ? (c.mutedBy || []).filter((id) => id !== currentUser.id)
            : [...(c.mutedBy || []), currentUser.id],
        };
      }),
    }));
  };

  const setChatDisappearingMode = (chatId: string, mode: 'off' | '24h') => {
    if (mode === '24h' && !state.settings.allowDisappearingDMs) {
      showToast('Disappearing messages are disabled by Administration.');
      return;
    }
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, disappearingMode: mode } : c)),
    }));
    showToast(mode === '24h' ? '24-hour disappearing messages enabled' : 'Disappearing messages off');
  };

  const clearChatHistory = (chatId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, messages: [] } : c)),
    }));
    showToast('Conversation cleared');
  };

  const toggleFollow = (targetUserId: string) => {
    if (!currentUser || targetUserId === currentUser.id) return;
    const isFollowing = currentUser.following.includes(targetUserId);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === currentUser.id) {
          return {
            ...u,
            following: isFollowing
              ? u.following.filter((id) => id !== targetUserId)
              : [...u.following, targetUserId],
          };
        }
        if (u.id === targetUserId) {
          return {
            ...u,
            followers: isFollowing
              ? u.followers.filter((id) => id !== currentUser.id)
              : [...u.followers, currentUser.id],
          };
        }
        return u;
      }),
      notifications: !isFollowing
        ? [
            {
              id: `n_${Date.now()}`,
              recipientId: targetUserId,
              actorId: currentUser.id,
              type: 'follow',
              title: 'New Follower',
              body: `@${currentUser.username} started following you.`,
              isReadBy: [],
              createdAt: new Date().toISOString(),
            },
            ...prev.notifications,
          ]
        : prev.notifications,
    }));
  };

  const updateProfile: HallPassContextValue['updateProfile'] = (updates) => {
    if (!currentUser) return;
    if (updates.avatarUrl?.startsWith('data:')) {
      void saveMediaToVault(`avatar_${currentUser.id}`, 'image', updates.avatarUrl);
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              ...updates,
              classYearLabel: updates.grade ? gradeToClassYear(updates.grade) : u.classYearLabel,
            }
          : u
      ),
    }));
    showToast('Profile updated');
  };

  const updateUserPermissions = (updates: Partial<UserPermissions>) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              isOnline:
                updates.showOnlineStatus !== undefined ? updates.showOnlineStatus : u.isOnline,
              permissions: { ...u.permissions, ...updates },
            }
          : u
      ),
    }));
    showToast('Privacy & permissions updated');
  };

  const toggleBlockUser = (targetUserId: string) => {
    if (!currentUser || targetUserId === currentUser.id) return;
    const isBlocked = currentUser.permissions.blockedUserIds.includes(targetUserId);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              permissions: {
                ...u.permissions,
                blockedUserIds: isBlocked
                  ? u.permissions.blockedUserIds.filter((id) => id !== targetUserId)
                  : [...u.permissions.blockedUserIds, targetUserId],
              },
            }
          : u
      ),
    }));
    showToast(isBlocked ? 'Account unblocked' : 'Account blocked');
  };

  const markNotificationsRead = () => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        (n.recipientId === currentUser.id || n.recipientId === 'ALL') &&
        !n.isReadBy.includes(currentUser.id)
          ? { ...n, isReadBy: [...n.isReadBy, currentUser.id] }
          : n
      ),
    }));
  };

  const submitReport: HallPassContextValue['submitReport'] = ({
    targetType,
    targetId,
    targetAuthorId,
    parentPostId,
    parentChatId,
    reason,
    contentSnapshot,
  }) => {
    if (!currentUser) return;
    setState((prev) => ({
      ...prev,
      reports: [
        {
          id: `rep_${Date.now()}`,
          reporterId: currentUser.id,
          targetType,
          targetId,
          targetAuthorId,
          parentPostId,
          parentChatId,
          reason,
          contentSnapshot,
          status: 'open',
          createdAt: new Date().toISOString(),
        },
        ...prev.reports,
      ],
    }));
    showToast('Report submitted to Campus Administration.');
  };

  // --- VOICE & VIDEO CALLS ---
  const startCall = (
    peerUserIds: string[],
    callType: 'audio' | 'video',
    chatId?: string
  ) => {
    if (!currentUser) return;
    if (!state.settings.allowVoiceVideoCalls) {
      showToast('Voice & video calls are currently paused by Campus Administration.');
      return;
    }
    if (!currentUser.permissions.canCall) {
      showToast('Calling is restricted for your account by Administration.');
      return;
    }
    if (peerUserIds.length === 1) {
      const peer = state.users.find((u) => u.id === peerUserIds[0]);
      if (peer?.permissions.blockedUserIds.includes(currentUser.id)) {
        showToast(`Unable to call @${peer.username}.`);
        return;
      }
      if (peer?.permissions.allowCallsFrom === 'off') {
        showToast(`@${peer.username} has disabled incoming calls.`);
        return;
      }
      if (
        peer?.permissions.allowCallsFrom === 'following' &&
        !peer.following.includes(currentUser.id)
      ) {
        showToast(`@${peer.username} only accepts calls from classmates they follow.`);
        return;
      }
    }

    const sessionId = `call_${Date.now()}`;
    setActiveCall({
      id: sessionId,
      chatId,
      peerUserIds,
      callType,
      direction: 'outgoing',
      status: 'ringing',
      startedAt: new Date().toISOString(),
    });
  };

  const simulateIncomingCall = (
    callerId: string,
    callType: 'audio' | 'video',
    chatId?: string
  ) => {
    if (!currentUser || !state.settings.allowVoiceVideoCalls) {
      showToast('Voice & video calls are disabled.');
      return;
    }
    setActiveCall({
      id: `call_${Date.now()}`,
      chatId,
      peerUserIds: [callerId],
      callType,
      direction: 'incoming',
      status: 'ringing',
      startedAt: new Date().toISOString(),
    });
  };

  const acceptCall = () => {
    setActiveCall((prev) =>
      prev ? { ...prev, status: 'connected', connectedAt: new Date().toISOString() } : null
    );
  };

  const endCall = (reason?: 'completed' | 'missed' | 'declined') => {
    if (!activeCall || !currentUser) {
      setActiveCall(null);
      return;
    }
    const durationSec =
      activeCall.connectedAt
        ? Math.max(1, Math.round((Date.now() - new Date(activeCall.connectedAt).getTime()) / 1000))
        : 0;
    const finalStatus: CallRecord['status'] =
      reason || (activeCall.status === 'connected' ? 'completed' : 'missed');

    const record: CallRecord = {
      id: activeCall.id,
      callerId:
        activeCall.direction === 'outgoing' ? currentUser.id : activeCall.peerUserIds[0],
      calleeIds:
        activeCall.direction === 'outgoing' ? activeCall.peerUserIds : [currentUser.id],
      chatId: activeCall.chatId,
      callType: activeCall.callType,
      status: finalStatus,
      durationSec,
      startedAt: activeCall.startedAt,
    };

    setState((prev) => ({
      ...prev,
      calls: [record, ...prev.calls],
      chats: activeCall.chatId
        ? prev.chats.map((c) =>
            c.id === activeCall.chatId
              ? {
                  ...c,
                  messages: [
                    ...c.messages,
                    {
                      id: `msg_${Date.now()}`,
                      senderId: record.callerId,
                      text: '',
                      callEvent: {
                        callType: record.callType,
                        durationSec: record.durationSec,
                        status: record.status,
                      },
                      readBy: [currentUser.id],
                      reactions: [],
                      createdAt: new Date().toISOString(),
                    },
                  ],
                  updatedAt: new Date().toISOString(),
                }
              : c
          )
        : prev.chats,
    }));
    setActiveCall(null);
  };

  // --- ADMIN ACTIONS ---
  const adminToggleVerify = (userId: string) => {
    const target = state.users.find((u) => u.id === userId);
    if (!target) return;
    const nextVerified = !target.isVerified;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, isVerified: nextVerified } : u)),
      notifications: [
        {
          id: `n_${Date.now()}`,
          recipientId: userId,
          actorId: 'u_admin',
          type: 'verified',
          title: nextVerified ? 'Blue Tick Verified' : 'Verification Updated',
          body: nextVerified
            ? `Congratulations @${target.username}! Your account now carries the official Konnect Blue Tick.`
            : `Your verification badge status was updated by TERI Administration.`,
          isReadBy: [],
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    showToast(
      nextVerified
        ? `Blue Tick granted to @${target.username}`
        : `Blue Tick removed from @${target.username}`
    );
  };

  const adminSetFlair = (userId: string, flairBadge: string) => {
    const clean = flairBadge.trim();
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, flairBadge: clean || undefined } : u
      ),
    }));
    showToast(clean ? `Badge "${clean}" assigned` : 'Custom flair removed');
  };

  const adminUpdateUserStatus = (
    userId: string,
    status: AccountStatus,
    suspendedUntil?: string
  ) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              status,
              suspendedUntil: status === 'suspended' ? suspendedUntil || '2026-12-14' : undefined,
            }
          : u
      ),
    }));
    showToast(`Account status updated to ${status}`);
  };

  const adminUpdateUserPermissions: HallPassContextValue['adminUpdateUserPermissions'] = (
    userId,
    updates
  ) => {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, permissions: { ...u.permissions, ...updates } } : u
      ),
    }));
    showToast('Account permissions updated');
  };

  const adminResetPassword = (userId: string, newPassword: string) => {
    if (!newPassword.trim()) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, password: newPassword.trim() } : u)),
    }));
    showToast('Password reset successfully');
  };

  const adminEditUser: HallPassContextValue['adminEditUser'] = (userId, updates) => {
    if (updates.avatarUrl?.startsWith('data:')) {
      void saveMediaToVault(`avatar_${userId}`, 'image', updates.avatarUrl);
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              ...updates,
              classYearLabel: updates.grade ? gradeToClassYear(updates.grade) : u.classYearLabel,
            }
          : u
      ),
    }));
    showToast('User account updated');
  };

  const adminDeleteUser = (userId: string) => {
    if (userId === 'u_admin') return;
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      posts: prev.posts.filter((p) => p.authorId !== userId),
      stories: prev.stories.filter((s) => s.authorId !== userId),
      reels: prev.reels.filter((r) => r.authorId !== userId),
    }));
    showToast('Account and authored content removed');
  };

  const adminDeletePost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));
    showToast('Post deleted by Admin');
  };

  const adminDeleteComment = (postId: string, commentId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? { ...p, comments: p.comments.filter((c) => c.id !== commentId) }
          : p
      ),
    }));
    showToast('Comment removed');
  };

  const adminDeleteStory = (storyId: string) => {
    setState((prev) => ({
      ...prev,
      stories: prev.stories.filter((s) => s.id !== storyId),
    }));
    showToast('Story removed');
  };

  const adminDeleteReel = (reelId: string) => {
    setState((prev) => ({
      ...prev,
      reels: prev.reels.filter((r) => r.id !== reelId),
    }));
    showToast('Reel removed');
  };

  const adminResolveReport = (
    reportId: string,
    action: 'delete_content' | 'dismiss' | 'warn_user' | 'ban_user',
    note?: string
  ) => {
    const report = state.reports.find((r) => r.id === reportId);
    if (!report) return;

    setState((prev) => {
      let posts = prev.posts;
      let stories = prev.stories;
      let users = prev.users;
      let notifications = prev.notifications;

      if (action === 'delete_content') {
        if (report.targetType === 'post') {
          posts = posts.filter((p) => p.id !== report.targetId);
        } else if (report.targetType === 'comment' && report.parentPostId) {
          posts = posts.map((p) =>
            p.id === report.parentPostId
              ? { ...p, comments: p.comments.filter((c) => c.id !== report.targetId) }
              : p
          );
        } else if (report.targetType === 'story') {
          stories = stories.filter((s) => s.id !== report.targetId);
        }
      }

      if (action === 'warn_user') {
        users = users.map((u) =>
          u.id === report.targetAuthorId ? { ...u, warningCount: u.warningCount + 1 } : u
        );
        notifications = [
          {
            id: `n_${Date.now()}`,
            recipientId: report.targetAuthorId,
            actorId: 'u_admin',
            type: 'warning',
            title: 'Official Community Warning',
            body:
              note ||
              `Please keep Konnect respectful. Moderation reviewed content flagged for: ${report.reason}.`,
            isReadBy: [],
            createdAt: new Date().toISOString(),
          },
          ...notifications,
        ];
      }

      if (action === 'ban_user') {
        users = users.map((u) =>
          u.id === report.targetAuthorId ? { ...u, status: 'banned' } : u
        );
      }

      return {
        ...prev,
        posts,
        stories,
        users,
        notifications,
        reports: prev.reports.map((r) =>
          r.id === reportId
            ? {
                ...r,
                status: action === 'dismiss' ? 'dismissed' : 'resolved',
                resolutionNote: note || action.replace('_', ' '),
              }
            : r
        ),
      };
    });

    showToast(
      action === 'dismiss'
        ? 'Report dismissed'
        : action === 'delete_content'
          ? 'Offending content deleted & report resolved'
          : action === 'warn_user'
            ? 'Official warning issued to student'
            : 'Offending account banned'
    );
  };

  const adminPublishBroadcast = (
    title: string,
    body: string,
    targetGrade: 'All Grades' | 'Freshman' | 'Sophomore' | 'Junior' | 'Senior',
    pinToFeed: boolean
  ) => {
    if (!title.trim() || !body.trim()) return;
    const now = new Date().toISOString();
    const annId = `ann_${Date.now()}`;
    setState((prev) => {
      const targetUserIds =
        targetGrade === 'All Grades'
          ? ['ALL']
          : prev.users.filter((u) => u.grade === targetGrade).map((u) => u.id);

      const newNotifications = targetUserIds.map((recipientId, idx) => ({
        id: `n_${Date.now()}_${idx}`,
        recipientId,
        actorId: 'u_admin',
        type: 'broadcast' as const,
        title: `${title.trim()}${targetGrade !== 'All Grades' ? ` · ${targetGrade}s` : ''}`,
        body: body.trim(),
        isReadBy: [],
        createdAt: now,
      }));

      return {
        ...prev,
        announcements: [
          {
            id: annId,
            authorId: 'u_admin',
            title: title.trim(),
            body: body.trim(),
            targetGrade,
            pinned: pinToFeed,
            createdAt: now,
          },
          ...prev.announcements,
        ],
        notifications: [...newNotifications, ...prev.notifications],
      };
    });
    showToast(`Broadcast published to ${targetGrade}`);
  };

  const adminDeleteAnnouncement = (announcementId: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== announcementId),
    }));
    showToast('Announcement removed');
  };

  const adminUpdateSettings = (updates: Partial<PlatformSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
    showToast('Platform settings saved');
  };

  const compactMediaStorage = async () => {
    await clearMediaVault();
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => ({
        ...c,
        messages: c.messages.filter(
          (m) => !m.expiresAt || new Date(m.expiresAt).getTime() > nowMs
        ),
      })),
    }));
    showToast('Media cache cleared & expired messages compacted');
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    void clearMediaVault();
    setActiveCall(null);
    setState(INITIAL_HALLPASS_STATE);
    showToast('Campus data restored');
  };

  return (
    <HallPassContext.Provider
      value={{
        state,
        currentUser,
        toastMessage,
        activeCall,
        showToast,
        toggleTheme,
        login,
        signup,
        logout,
        setAdminStudentPreview,
        toggleLikePost,
        addComment,
        toggleBookmarkPost,
        createPost,
        createStory,
        markStoryViewed,
        voteStoryPoll,
        reactToStory,
        replyToStory,
        createReel,
        toggleLikeReel,
        addReelComment,
        sendMessage,
        deleteMessage,
        startOrGetChat,
        reactToMessage,
        markChatRead,
        toggleChatPin,
        toggleChatMute,
        setChatDisappearingMode,
        clearChatHistory,
        toggleFollow,
        updateProfile,
        updateUserPermissions,
        toggleBlockUser,
        markNotificationsRead,
        submitReport,
        startCall,
        simulateIncomingCall,
        acceptCall,
        endCall,
        adminToggleVerify,
        adminSetFlair,
        adminUpdateUserStatus,
        adminUpdateUserPermissions,
        adminResetPassword,
        adminEditUser,
        adminDeleteUser,
        adminDeletePost,
        adminDeleteComment,
        adminDeleteStory,
        adminDeleteReel,
        adminResolveReport,
        adminPublishBroadcast,
        adminDeleteAnnouncement,
        adminUpdateSettings,
        compactMediaStorage,
        resetDemoData,
      }}
    >
      {children}
    </HallPassContext.Provider>
  );
};

export function useHallPass() {
  const ctx = useContext(HallPassContext);
  if (!ctx) throw new Error('useHallPass must be used within HallPassProvider');
  return ctx;
}
