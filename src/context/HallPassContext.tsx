import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  stripUndefined,
  toIsoString,
} from '../firebase';
import { DEFAULT_USER_PERMISSIONS, INITIAL_HALLPASS_STATE } from '../data/seedData';
import {
  AccountStatus,
  CallRecord,
  CampusNote,
  ChatThemeId,
  ChatThread,
  Confession,
  DirectMessage,
  ExploreCategory,
  GradeLevel,
  HallPassState,
  MarketCategory,
  MarketListing,
  MediaAsset,
  MobileMoneyProvider,
  ModerationReport,
  NotificationItem,
  PaymentOrder,
  PaymentProductType,
  PlatformSettings,
  Post,
  Reel,
  ReportTargetType,
  SchoolAnnouncement,
  Story,
  User,
  UserPermissions,
  VoiceNoteData,
} from '../types/hallpass';
import { clearMediaVault, saveMediaToVault } from '../utils/mediaStorage';

const STORAGE_KEY = 'hallpass_v1_state';
const OWNER_ADMIN_EMAIL = 'terikartel@gmail.com';

function normalizeGrade(raw: unknown): GradeLevel {
  switch (raw) {
    case 'S.1':
    case 'S.2':
    case 'S.3':
    case 'S.4':
    case 'S.5':
    case 'S.6':
    case 'Official Club':
    case 'Administration':
      return raw;
    case 'Freshman':
      return 'S.1';
    case 'Sophomore':
      return 'S.3';
    case 'Junior':
      return 'S.5';
    case 'Senior':
      return 'S.6';
    default:
      return 'S.4';
  }
}

function gradeToClassYear(grade: GradeLevel): string {
  switch (grade) {
    case 'S.1':
      return 'Senior 1';
    case 'S.2':
      return 'Senior 2';
    case 'S.3':
      return 'Senior 3';
    case 'S.4':
      return 'Senior 4';
    case 'S.5':
      return 'Senior 5';
    case 'S.6':
      return 'Senior 6';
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
  studentId?: string;
  grade: GradeLevel;
  password: string;
  bio: string;
  avatarUrl?: string;
  avatarColor: string;
}

export interface GoogleOnboardingPayload {
  fullName: string;
  username: string;
  grade: GradeLevel;
  studentId?: string;
  bio?: string;
  avatarUrl?: string;
  avatarColor: string;
}

export interface PendingGoogleUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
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
  viewOnce?: boolean;
  voiceNote?: VoiceNoteData;
  replyToMessageId?: string;
}

interface HallPassContextValue {
  state: HallPassState;
  currentUser: User | null;
  toastMessage: string | null;
  activeCall: ActiveCallSession | null;
  cloudConnected: boolean;
  authReady: boolean;
  pendingGoogleUser: PendingGoogleUser | null;
  showToast: (msg: string) => void;
  toggleTheme: () => void;
  login: (identifier: string, password: string) => { ok: boolean; error?: string };
  signup: (payload: SignupPayload) => { ok: boolean; error?: string };
  signInWithGoogle: () => Promise<{ ok: boolean; needsOnboarding?: boolean; error?: string }>;
  completeGoogleOnboarding: (
    payload: GoogleOnboardingPayload
  ) => Promise<{ ok: boolean; error?: string }>;
  cancelGoogleOnboarding: () => Promise<void>;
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
    audience?: 'everyone' | 'close_friends';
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
  // Feature #2: Notes
  upsertNote: (
    text: string,
    songOrMood?: string,
    audience?: 'everyone' | 'close_friends'
  ) => void;
  deleteNote: () => void;
  // Feature #3: Close Friends + Moderated Confessions / Q&A
  toggleCloseFriend: (targetUserId: string) => void;
  submitConfession: (input: {
    kind: 'confession' | 'qa';
    topic: string;
    text: string;
    alias?: string;
  }) => void;
  toggleLikeConfession: (confessionId: string) => void;
  replyConfession: (confessionId: string, text: string, alias?: string) => void;
  // Feature #5: DM Glow-Up + Messaging
  sendMessage: (chatId: string, text: string, opts?: SendMessageOptions | string) => void;
  markMessageViewedOnce: (chatId: string, messageId: string) => void;
  setChatTheme: (chatId: string, theme: ChatThemeId) => void;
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
    updates: Partial<
      Pick<User, 'fullName' | 'bio' | 'grade' | 'clubTags' | 'avatarUrl' | 'avatarColor'>
    >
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
  adminModerateConfession: (
    confessionId: string,
    status: 'approved' | 'rejected',
    moderatorNote?: string
  ) => void;
  adminDeleteConfession: (confessionId: string) => void;
  adminResolveReport: (
    reportId: string,
    action: 'delete_content' | 'dismiss' | 'warn_user' | 'ban_user',
    note?: string
  ) => void;
  adminPublishBroadcast: (
    title: string,
    body: string,
    targetGrade: 'All Classes' | 'All Grades' | 'S.1' | 'S.2' | 'S.3' | 'S.4' | 'S.5' | 'S.6',
    pinToFeed: boolean
  ) => void;
  adminDeleteAnnouncement: (announcementId: string) => void;
  adminUpdateSettings: (updates: Partial<PlatformSettings>) => void;
  // Uganda Mobile Money Shop & School Plug Marketplace
  submitPaymentOrder: (input: {
    provider: MobileMoneyProvider;
    productType: PaymentProductType;
    transactionId: string;
    senderPhone: string;
    details?: string;
    targetListingId?: string;
  }) => { ok: boolean; error?: string };
  adminResolvePaymentOrder: (
    orderId: string,
    decision: 'approved' | 'rejected',
    adminNote?: string
  ) => void;
  createMarketListing: (input: {
    title: string;
    description: string;
    priceUgx: number;
    category: MarketCategory;
    condition: 'New' | 'Like New' | 'Service';
    imageUrl?: string;
    contactNote?: string;
  }) => void;
  toggleMarketListingSold: (listingId: string) => void;
  deleteMarketListing: (listingId: string) => void;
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
      notes: Array.isArray(parsed.notes)
        ? parsed.notes.filter((n) => new Date(n.expiresAt).getTime() > nowMs)
        : INITIAL_HALLPASS_STATE.notes,
      confessions: Array.isArray(parsed.confessions)
        ? parsed.confessions
        : INITIAL_HALLPASS_STATE.confessions,
      paymentOrders: Array.isArray(parsed.paymentOrders)
        ? parsed.paymentOrders
        : INITIAL_HALLPASS_STATE.paymentOrders,
      marketListings: Array.isArray(parsed.marketListings)
        ? parsed.marketListings
        : INITIAL_HALLPASS_STATE.marketListings,
      users: parsed.users.map((u) => {
        const normalizedGrade = normalizeGrade(u.grade);
        return {
          ...u,
          grade: normalizedGrade,
          classYearLabel: gradeToClassYear(normalizedGrade),
          closeFriends: Array.isArray(u.closeFriends) ? u.closeFriends : [],
          permissions: {
            ...DEFAULT_USER_PERMISSIONS,
            ...(u.permissions || {}),
          },
        };
      }),
      chats: (parsed.chats || INITIAL_HALLPASS_STATE.chats).map((c) => ({
        ...c,
        theme: c.theme || 'default',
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

function mergeById<T extends { id: string }>(cloudItems: T[], baseItems: T[]): T[] {
  const map = new Map<string, T>();
  baseItems.forEach((item) => map.set(item.id, item));
  cloudItems.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

function buildUserFirestorePayload(u: User, isCreate = false) {
  return stripUndefined({
    id: u.id,
    uid: u.uid || u.id,
    fullName: u.fullName.slice(0, 80),
    username: u.username.toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 40) || 'student',
    role: u.role,
    grade: u.grade,
    classYearLabel: u.classYearLabel.slice(0, 40),
    clubTags: (u.clubTags || []).slice(0, 10),
    ...(u.flairBadge ? { flairBadge: u.flairBadge.slice(0, 40) } : {}),
    isVerified: u.isVerified,
    status: u.status,
    ...(u.suspendedUntil ? { suspendedUntil: u.suspendedUntil.slice(0, 40) } : {}),
    warningCount: u.warningCount,
    bio: (u.bio || '').slice(0, 240),
    ...(u.avatarUrl ? { avatarUrl: u.avatarUrl.slice(0, 250000) } : {}),
    avatarColor: u.avatarColor || 'from-sky-500 to-indigo-600',
    isOnline: u.isOnline,
    followers: (u.followers || []).slice(0, 500),
    following: (u.following || []).slice(0, 500),
    closeFriends: (u.closeFriends || []).slice(0, 150),
    savedPostIds: (u.savedPostIds || []).slice(0, 200),
    highlights: (u.highlights || []).slice(0, 12),
    permissions: u.permissions,
    joinedAt: isCreate ? serverTimestamp() : Timestamp.fromDate(new Date(u.joinedAt || Date.now())),
    updatedAt: serverTimestamp(),
  });
}

export const HallPassProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<HallPassState>(loadInitialState);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveCallSession | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<PendingGoogleUser | null>(null);
  const [cloudError, setCloudError] = useState<Error | null>(null);

  // Cloud state slices merged cleanly over seed data
  const [cloudUsers, setCloudUsers] = useState<User[]>([]);
  const [cloudPosts, setCloudPosts] = useState<Post[]>([]);
  const [cloudStories, setCloudStories] = useState<Story[]>([]);
  const [cloudReels, setCloudReels] = useState<Reel[]>([]);
  const [cloudNotes, setCloudNotes] = useState<CampusNote[]>([]);
  const [cloudConfessions, setCloudConfessions] = useState<Confession[]>([]);
  const [cloudPaymentOrders, setCloudPaymentOrders] = useState<PaymentOrder[]>([]);
  const [cloudMarketListings, setCloudMarketListings] = useState<MarketListing[]>([]);
  const [cloudChats, setCloudChats] = useState<ChatThread[]>([]);
  const [cloudMessagesByChat, setCloudMessagesByChat] = useState<Record<string, DirectMessage[]>>({});
  const [cloudCalls, setCloudCalls] = useState<CallRecord[]>([]);
  const [cloudNotifications, setCloudNotifications] = useState<NotificationItem[]>([]);
  const [cloudReports, setCloudReports] = useState<ModerationReport[]>([]);
  const [cloudAnnouncements, setCloudAnnouncements] = useState<SchoolAnnouncement[]>([]);
  const [cloudSettings, setCloudSettings] = useState<PlatformSettings | null>(null);

  const cloudConnected = Boolean(authReady && firebaseUser && !pendingGoogleUser);

  const safeCloudOp = (op: Promise<unknown>, operationType: OperationType, path: string) => {
    void op.catch((err) => {
      try {
        handleFirestoreError(err, operationType, path);
      } catch (wrapped) {
        if (
          err instanceof Error &&
          err.message.toLowerCase().includes('missing or insufficient permissions')
        ) {
          setCloudError(wrapped as Error);
        }
      }
    });
  };

  if (cloudError) {
    throw cloudError;
  }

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

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setPendingGoogleUser(null);
        setCloudUsers([]);
        setCloudPosts([]);
        setCloudStories([]);
        setCloudReels([]);
        setCloudNotes([]);
        setCloudConfessions([]);
        setCloudPaymentOrders([]);
        setCloudMarketListings([]);
        setCloudChats([]);
        setCloudMessagesByChat({});
        setCloudCalls([]);
        setCloudNotifications([]);
        setCloudReports([]);
        setCloudAnnouncements([]);
        setCloudSettings(null);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          const raw = snap.data();
          const profile: User = {
            id: fbUser.uid,
            uid: fbUser.uid,
            fullName: String(raw.fullName || fbUser.displayName || 'Student'),
            username: String(raw.username || `user_${fbUser.uid.slice(0, 6)}`),
            email: fbUser.email || '',
            studentId: '',
            password: '',
            role: raw.role || 'student',
            grade: normalizeGrade(raw.grade),
            classYearLabel: gradeToClassYear(normalizeGrade(raw.grade)),
            clubTags: Array.isArray(raw.clubTags) ? raw.clubTags : [],
            flairBadge: raw.flairBadge,
            isVerified: Boolean(raw.isVerified),
            status: raw.status || 'active',
            suspendedUntil: raw.suspendedUntil,
            warningCount: Number(raw.warningCount || 0),
            bio: String(raw.bio || ''),
            avatarUrl: raw.avatarUrl || undefined,
            avatarColor: String(raw.avatarColor || 'from-sky-500 to-indigo-600'),
            isOnline: true,
            followers: Array.isArray(raw.followers) ? raw.followers : [],
            following: Array.isArray(raw.following) ? raw.following : [],
            closeFriends: Array.isArray(raw.closeFriends) ? raw.closeFriends : [],
            savedPostIds: Array.isArray(raw.savedPostIds) ? raw.savedPostIds : [],
            highlights: Array.isArray(raw.highlights) ? raw.highlights : [],
            permissions: {
              ...DEFAULT_USER_PERMISSIONS,
              ...(raw.permissions || {}),
            },
            joinedAt: toIsoString(raw.joinedAt),
          };
          setPendingGoogleUser(null);
          setState((prev) => ({
            ...prev,
            users: mergeById([profile], prev.users),
            currentUserId: fbUser.uid,
            adminStudentPreview: false,
          }));
        } else {
          setPendingGoogleUser({
            uid: fbUser.uid,
            email: fbUser.email || '',
            displayName: fbUser.displayName || 'KONNECT Student',
            photoURL: fbUser.photoURL || undefined,
          });
        }
      } catch (err) {
        console.error('Auth profile check failed:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, []);

  // Derive active user & role for Firestore listeners
  const activeCloudProfile = useMemo(() => {
    if (!firebaseUser) return null;
    return (
      cloudUsers.find((u) => u.id === firebaseUser.uid) ||
      state.users.find((u) => u.id === firebaseUser.uid) ||
      null
    );
  }, [firebaseUser, cloudUsers, state.users]);

  const isCloudAdmin =
    Boolean(firebaseUser?.emailVerified && firebaseUser.email === OWNER_ADMIN_EMAIL) ||
    activeCloudProfile?.role === 'admin';

  // Firestore real-time subscriptions (gated on authReady + firebaseUser + profile ready)
  useEffect(() => {
    if (!authReady || !firebaseUser || pendingGoogleUser) return;
    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

    const onSnapErr = (op: OperationType, path: string) => (err: unknown) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        if (
          err instanceof Error &&
          err.message.toLowerCase().includes('missing or insufficient permissions')
        ) {
          setCloudError(wrapped as Error);
        }
      }
    };

    // Users
    const usersQ = isCloudAdmin
      ? query(collection(db, 'users'), limit(80))
      : query(collection(db, 'users'), where('status', '==', 'active'), limit(80));
    unsubs.push(
      onSnapshot(
        usersQ,
        (snap) => {
          const items: User[] = snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              uid: raw.uid || d.id,
              fullName: String(raw.fullName || 'Student'),
              username: String(raw.username || d.id),
              email: d.id === uid ? firebaseUser.email || '' : '',
              studentId: '',
              password: '',
              role: raw.role || 'student',
              grade: normalizeGrade(raw.grade),
              classYearLabel: gradeToClassYear(normalizeGrade(raw.grade)),
              clubTags: Array.isArray(raw.clubTags) ? raw.clubTags : [],
              flairBadge: raw.flairBadge,
              isVerified: Boolean(raw.isVerified),
              status: raw.status || 'active',
              suspendedUntil: raw.suspendedUntil,
              warningCount: Number(raw.warningCount || 0),
              bio: String(raw.bio || ''),
              avatarUrl: raw.avatarUrl || undefined,
              avatarColor: String(raw.avatarColor || 'from-sky-500 to-indigo-600'),
              isOnline: Boolean(raw.isOnline),
              followers: Array.isArray(raw.followers) ? raw.followers : [],
              following: Array.isArray(raw.following) ? raw.following : [],
              closeFriends: Array.isArray(raw.closeFriends) ? raw.closeFriends : [],
              savedPostIds: Array.isArray(raw.savedPostIds) ? raw.savedPostIds : [],
              highlights: Array.isArray(raw.highlights) ? raw.highlights : [],
              permissions: {
                ...DEFAULT_USER_PERMISSIONS,
                ...(raw.permissions || {}),
              },
              joinedAt: toIsoString(raw.joinedAt),
            };
          });
          setCloudUsers(items);
        },
        onSnapErr(OperationType.LIST, 'users')
      )
    );

    // Posts
    unsubs.push(
      onSnapshot(
        query(collection(db, 'posts'), where('visibility', '==', 'campus'), limit(50)),
        (snap) => {
          const items: Post[] = snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              authorId: String(raw.authorId),
              media: Array.isArray(raw.media) ? raw.media : [],
              caption: String(raw.caption || ''),
              location: raw.location || undefined,
              category: raw.category || 'Events',
              hashtags: Array.isArray(raw.hashtags) ? raw.hashtags : [],
              mentions: Array.isArray(raw.mentions) ? raw.mentions : [],
              taggedUserIds: Array.isArray(raw.taggedUserIds) ? raw.taggedUserIds : [],
              likes: Array.isArray(raw.likes) ? raw.likes : [],
              comments: Array.isArray(raw.comments) ? raw.comments : [],
              isPinnedAnnouncement: Boolean(raw.isPinnedAnnouncement),
              createdAt: toIsoString(raw.createdAt),
            };
          });
          setCloudPosts(items);
        },
        onSnapErr(OperationType.LIST, 'posts')
      )
    );

    // Stories (public + visible close friends + own)
    let pubStories: Story[] = [];
    let cfStories: Story[] = [];
    let myStories: Story[] = [];
    const syncStories = () => {
      const nowMs = Date.now();
      const merged = mergeById(myStories, mergeById(cfStories, pubStories)).filter(
        (s) => new Date(s.expiresAt).getTime() > nowMs
      );
      setCloudStories(merged);
    };
    const parseStory = (d: { id: string; data: () => Record<string, unknown> }): Story => {
      const raw = d.data();
      return {
        id: d.id,
        authorId: String(raw.authorId),
        audience: (raw.audience as 'everyone' | 'close_friends') || 'everyone',
        visibleToIds: Array.isArray(raw.visibleToIds) ? (raw.visibleToIds as string[]) : [],
        media: raw.media as MediaAsset,
        textOverlay: (raw.textOverlay as string) || undefined,
        sticker: (raw.sticker as Story['sticker']) || undefined,
        poll: (raw.poll as Story['poll']) || undefined,
        viewedBy: Array.isArray(raw.viewedBy) ? (raw.viewedBy as string[]) : [],
        reactions: Array.isArray(raw.reactions)
          ? (raw.reactions as Story['reactions'])
          : [],
        createdAt: toIsoString(raw.createdAt),
        expiresAt: toIsoString(raw.expiresAt),
      };
    };
    unsubs.push(
      onSnapshot(
        query(collection(db, 'stories'), where('audience', '==', 'everyone'), limit(40)),
        (snap) => {
          pubStories = snap.docs.map(parseStory);
          syncStories();
        },
        onSnapErr(OperationType.LIST, 'stories')
      ),
      onSnapshot(
        query(collection(db, 'stories'), where('visibleToIds', 'array-contains', uid), limit(30)),
        (snap) => {
          cfStories = snap.docs.map(parseStory);
          syncStories();
        },
        onSnapErr(OperationType.LIST, 'stories')
      ),
      onSnapshot(
        query(collection(db, 'stories'), where('authorId', '==', uid), limit(15)),
        (snap) => {
          myStories = snap.docs.map(parseStory);
          syncStories();
        },
        onSnapErr(OperationType.LIST, 'stories')
      )
    );

    // Reels
    unsubs.push(
      onSnapshot(
        query(collection(db, 'reels'), where('visibility', '==', 'campus'), limit(30)),
        (snap) => {
          setCloudReels(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                authorId: String(raw.authorId),
                media: raw.media as MediaAsset,
                caption: String(raw.caption || ''),
                audioTrack: String(raw.audioTrack || 'Campus Audio'),
                category: raw.category || 'Events',
                hashtags: Array.isArray(raw.hashtags) ? raw.hashtags : [],
                likes: Array.isArray(raw.likes) ? raw.likes : [],
                comments: Array.isArray(raw.comments) ? raw.comments : [],
                views: Number(raw.views || 0),
                createdAt: toIsoString(raw.createdAt),
              };
            })
          );
        },
        onSnapErr(OperationType.LIST, 'reels')
      )
    );

    // Notes (#2)
    let pubNotes: CampusNote[] = [];
    let cfNotes: CampusNote[] = [];
    let myNotes: CampusNote[] = [];
    const syncNotes = () => {
      const nowMs = Date.now();
      setCloudNotes(
        mergeById(myNotes, mergeById(cfNotes, pubNotes)).filter(
          (n) => new Date(n.expiresAt).getTime() > nowMs
        )
      );
    };
    const parseNote = (d: { id: string; data: () => Record<string, unknown> }): CampusNote => {
      const raw = d.data();
      return {
        id: d.id,
        authorId: String(raw.authorId),
        text: String(raw.text || ''),
        songOrMood: (raw.songOrMood as string) || undefined,
        audience: (raw.audience as 'everyone' | 'close_friends') || 'everyone',
        visibleToIds: Array.isArray(raw.visibleToIds) ? (raw.visibleToIds as string[]) : [],
        createdAt: toIsoString(raw.createdAt),
        expiresAt: toIsoString(raw.expiresAt),
      };
    };
    unsubs.push(
      onSnapshot(
        query(collection(db, 'notes'), where('audience', '==', 'everyone'), limit(40)),
        (snap) => {
          pubNotes = snap.docs.map(parseNote);
          syncNotes();
        },
        onSnapErr(OperationType.LIST, 'notes')
      ),
      onSnapshot(
        query(collection(db, 'notes'), where('visibleToIds', 'array-contains', uid), limit(30)),
        (snap) => {
          cfNotes = snap.docs.map(parseNote);
          syncNotes();
        },
        onSnapErr(OperationType.LIST, 'notes')
      ),
      onSnapshot(
        query(collection(db, 'notes'), where('authorId', '==', uid), limit(5)),
        (snap) => {
          myNotes = snap.docs.map(parseNote);
          syncNotes();
        },
        onSnapErr(OperationType.LIST, 'notes')
      )
    );

    // Confessions (#3)
    const parseConfession = (d: { id: string; data: () => Record<string, unknown> }): Confession => {
      const raw = d.data();
      return {
        id: d.id,
        authorId: String(raw.authorId),
        alias: String(raw.alias || 'Anonymous Wildcat'),
        kind: (raw.kind as 'confession' | 'qa') || 'confession',
        topic: String(raw.topic || 'Campus Life'),
        text: String(raw.text || ''),
        status: (raw.status as Confession['status']) || 'pending',
        moderatorNote: (raw.moderatorNote as string) || undefined,
        likes: Array.isArray(raw.likes) ? (raw.likes as string[]) : [],
        replies: Array.isArray(raw.replies) ? (raw.replies as Confession['replies']) : [],
        createdAt: toIsoString(raw.createdAt),
        updatedAt: toIsoString(raw.updatedAt),
      };
    };
    if (isCloudAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'confessions'), limit(60)),
          (snap) => setCloudConfessions(snap.docs.map(parseConfession)),
          onSnapErr(OperationType.LIST, 'confessions')
        )
      );
    } else {
      let approvedConf: Confession[] = [];
      let myConf: Confession[] = [];
      const syncConf = () => setCloudConfessions(mergeById(myConf, approvedConf));
      unsubs.push(
        onSnapshot(
          query(collection(db, 'confessions'), where('status', '==', 'approved'), limit(50)),
          (snap) => {
            approvedConf = snap.docs.map(parseConfession);
            syncConf();
          },
          onSnapErr(OperationType.LIST, 'confessions')
        ),
        onSnapshot(
          query(collection(db, 'confessions'), where('authorId', '==', uid), limit(20)),
          (snap) => {
            myConf = snap.docs.map(parseConfession);
            syncConf();
          },
          onSnapErr(OperationType.LIST, 'confessions')
        )
      );
    }

    // Chats
    unsubs.push(
      onSnapshot(
        query(collection(db, 'chats'), where('participantIds', 'array-contains', uid), limit(30)),
        (snap) => {
          setCloudChats(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                isGroup: Boolean(raw.isGroup),
                groupName: raw.groupName || undefined,
                groupSubtitle: raw.groupSubtitle || undefined,
                participantIds: Array.isArray(raw.participantIds) ? raw.participantIds : [],
                messages: [],
                unreadBy: Array.isArray(raw.unreadBy) ? raw.unreadBy : [],
                disappearingMode: raw.disappearingMode || 'off',
                theme: raw.theme || 'default',
                pinnedBy: Array.isArray(raw.pinnedBy) ? raw.pinnedBy : [],
                mutedBy: Array.isArray(raw.mutedBy) ? raw.mutedBy : [],
                lastMessageSnippet: raw.lastMessageSnippet || undefined,
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
          );
        },
        onSnapErr(OperationType.LIST, 'chats')
      )
    );

    // Calls
    let outCalls: CallRecord[] = [];
    let inCalls: CallRecord[] = [];
    const syncCalls = () => setCloudCalls(mergeById(outCalls, inCalls));
    const parseCall = (d: { id: string; data: () => Record<string, unknown> }): CallRecord => {
      const raw = d.data();
      return {
        id: d.id,
        callerId: String(raw.callerId),
        calleeIds: Array.isArray(raw.calleeIds) ? (raw.calleeIds as string[]) : [],
        chatId: (raw.chatId as string) || undefined,
        callType: (raw.callType as 'audio' | 'video') || 'audio',
        status: (raw.status as CallRecord['status']) || 'completed',
        durationSec: Number(raw.durationSec || 0),
        startedAt: toIsoString(raw.startedAt),
      };
    };
    unsubs.push(
      onSnapshot(
        query(collection(db, 'calls'), where('callerId', '==', uid), limit(25)),
        (snap) => {
          outCalls = snap.docs.map(parseCall);
          syncCalls();
        },
        onSnapErr(OperationType.LIST, 'calls')
      ),
      onSnapshot(
        query(collection(db, 'calls'), where('calleeIds', 'array-contains', uid), limit(25)),
        (snap) => {
          inCalls = snap.docs.map(parseCall);
          syncCalls();
        },
        onSnapErr(OperationType.LIST, 'calls')
      )
    );

    // Notifications
    let myNotifs: NotificationItem[] = [];
    let allNotifs: NotificationItem[] = [];
    const syncNotifs = () => setCloudNotifications(mergeById(myNotifs, allNotifs));
    const parseNotif = (d: { id: string; data: () => Record<string, unknown> }): NotificationItem => {
      const raw = d.data();
      return {
        id: d.id,
        recipientId: String(raw.recipientId),
        actorId: String(raw.actorId),
        type: (raw.type as NotificationItem['type']) || 'broadcast',
        title: String(raw.title || ''),
        body: String(raw.body || ''),
        postId: (raw.postId as string) || undefined,
        isReadBy: Array.isArray(raw.isReadBy) ? (raw.isReadBy as string[]) : [],
        createdAt: toIsoString(raw.createdAt),
      };
    };
    unsubs.push(
      onSnapshot(
        query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(35)),
        (snap) => {
          myNotifs = snap.docs.map(parseNotif);
          syncNotifs();
        },
        onSnapErr(OperationType.LIST, 'notifications')
      ),
      onSnapshot(
        query(collection(db, 'notifications'), where('recipientId', '==', 'ALL'), limit(20)),
        (snap) => {
          allNotifs = snap.docs.map(parseNotif);
          syncNotifs();
        },
        onSnapErr(OperationType.LIST, 'notifications')
      )
    );

    // Reports
    const reportsQ = isCloudAdmin
      ? query(collection(db, 'reports'), limit(50))
      : query(collection(db, 'reports'), where('reporterId', '==', uid), limit(20));
    unsubs.push(
      onSnapshot(
        reportsQ,
        (snap) => {
          setCloudReports(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                reporterId: String(raw.reporterId),
                targetType: raw.targetType,
                targetId: String(raw.targetId),
                targetAuthorId: String(raw.targetAuthorId),
                parentPostId: raw.parentPostId || undefined,
                parentChatId: raw.parentChatId || undefined,
                reason: String(raw.reason || ''),
                contentSnapshot: String(raw.contentSnapshot || ''),
                status: raw.status || 'open',
                resolutionNote: raw.resolutionNote || undefined,
                createdAt: toIsoString(raw.createdAt),
              };
            })
          );
        },
        onSnapErr(OperationType.LIST, 'reports')
      )
    );

    // Announcements
    unsubs.push(
      onSnapshot(
        query(collection(db, 'announcements'), where('active', '==', true), limit(20)),
        (snap) => {
          setCloudAnnouncements(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                authorId: String(raw.authorId),
                title: String(raw.title || ''),
                body: String(raw.body || ''),
                targetGrade: raw.targetGrade || 'All Grades',
                pinned: Boolean(raw.pinned),
                createdAt: toIsoString(raw.createdAt),
              };
            })
          );
        },
        onSnapErr(OperationType.LIST, 'announcements')
      )
    );

    // Settings
    unsubs.push(
      onSnapshot(
        doc(db, 'settings', 'platform'),
        (snap) => {
          if (snap.exists()) {
            const raw = snap.data();
            setCloudSettings({
              ...INITIAL_HALLPASS_STATE.settings,
              allowStoryReplies: Boolean(raw.allowStoryReplies),
              allowGroupDMs: Boolean(raw.allowGroupDMs),
              allowVoiceVideoCalls: Boolean(raw.allowVoiceVideoCalls),
              allowVoiceNotes: Boolean(raw.allowVoiceNotes),
              allowDisappearingDMs: Boolean(raw.allowDisappearingDMs),
              maintenanceMode: Boolean(raw.maintenanceMode),
              signupsOpen: Boolean(raw.signupsOpen),
              trendingHashtags: Array.isArray(raw.trendingHashtags) ? raw.trendingHashtags : [],
              mtnMomoNumber: String(raw.mtnMomoNumber || ''),
              airtelMoneyNumber: String(raw.airtelMoneyNumber || ''),
              momoRecipientName: String(raw.momoRecipientName || 'TERI KONNECT'),
              vipBadgePriceUgx: Number(raw.vipBadgePriceUgx || 3000),
              shoutoutPriceUgx: Number(raw.shoutoutPriceUgx || 5000),
              marketBoostPriceUgx: Number(raw.marketBoostPriceUgx || 2000),
              latestAppVersion: String(raw.latestAppVersion || '1.1.0'),
              apkDownloadUrl: String(raw.apkDownloadUrl || ''),
              updateNotes: String(raw.updateNotes || ''),
            });
          }
        },
        onSnapErr(OperationType.GET, 'settings/platform')
      )
    );

    // Payment Orders (#1 Uganda Mobile Money)
    const ordersQ = isCloudAdmin
      ? query(collection(db, 'paymentOrders'), limit(60))
      : query(collection(db, 'paymentOrders'), where('buyerId', '==', uid), limit(30));
    unsubs.push(
      onSnapshot(
        ordersQ,
        (snap) => {
          setCloudPaymentOrders(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                buyerId: String(raw.buyerId),
                provider: (raw.provider as MobileMoneyProvider) || 'mtn_momo',
                productType: (raw.productType as PaymentProductType) || 'blue_tick',
                amountUgx: Number(raw.amountUgx || 0),
                transactionId: String(raw.transactionId || ''),
                senderPhone: String(raw.senderPhone || ''),
                details: (raw.details as string) || undefined,
                targetListingId: (raw.targetListingId as string) || undefined,
                status: (raw.status as PaymentOrder['status']) || 'pending',
                adminNote: (raw.adminNote as string) || undefined,
                createdAt: toIsoString(raw.createdAt),
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
          );
        },
        onSnapErr(OperationType.LIST, 'paymentOrders')
      )
    );

    // Campus Marketplace (#3 School Plug)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'marketListings'), limit(50)),
        (snap) => {
          setCloudMarketListings(
            snap.docs.map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                sellerId: String(raw.sellerId),
                title: String(raw.title || ''),
                description: String(raw.description || ''),
                priceUgx: Number(raw.priceUgx || 0),
                category: (raw.category as MarketCategory) || 'Snacks & Drinks',
                condition: (raw.condition as MarketListing['condition']) || 'Like New',
                imageUrl: (raw.imageUrl as string) || undefined,
                contactNote: (raw.contactNote as string) || undefined,
                isBoosted: Boolean(raw.isBoosted),
                status: (raw.status as 'active' | 'sold') || 'active',
                createdAt: toIsoString(raw.createdAt),
                updatedAt: toIsoString(raw.updatedAt),
              };
            })
          );
        },
        onSnapErr(OperationType.LIST, 'marketListings')
      )
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser?.uid, pendingGoogleUser, isCloudAdmin]);

  // Listen to messages subcollection for each active cloud chat
  const cloudChatIdsKey = useMemo(
    () =>
      cloudChats
        .slice(0, 15)
        .map((c) => c.id)
        .sort()
        .join(','),
    [cloudChats]
  );

  useEffect(() => {
    if (!authReady || !firebaseUser || pendingGoogleUser || !cloudChatIdsKey) return;
    const chatIds = cloudChatIdsKey.split(',').filter(Boolean);
    const unsubs = chatIds.map((chatId) =>
      onSnapshot(
        query(collection(db, 'chats', chatId, 'messages'), limit(80)),
        (snap) => {
          const nowMs = Date.now();
          const msgs: DirectMessage[] = snap.docs
            .map((d) => {
              const raw = d.data();
              return {
                id: d.id,
                senderId: String(raw.senderId),
                text: String(raw.text || ''),
                sharedPostId: raw.sharedPostId || undefined,
                attachmentUrl: raw.attachmentUrl || undefined,
                viewOnce: Boolean(raw.viewOnce),
                viewedOnceBy: Array.isArray(raw.viewedOnceBy) ? raw.viewedOnceBy : [],
                voiceNote: raw.voiceNote || undefined,
                callEvent: raw.callEvent || undefined,
                replyToMessageId: raw.replyToMessageId || undefined,
                storyReplyRef: raw.storyReplyRef || undefined,
                readBy: Array.isArray(raw.readBy) ? raw.readBy : [],
                expiresAt: raw.expiresAt ? toIsoString(raw.expiresAt) : undefined,
                reactions: Array.isArray(raw.reactions) ? raw.reactions : [],
                createdAt: toIsoString(raw.createdAt),
              };
            })
            .filter((m) => !m.expiresAt || new Date(m.expiresAt).getTime() > nowMs)
            .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
          setCloudMessagesByChat((prev) => ({ ...prev, [chatId]: msgs }));
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, `chats/${chatId}/messages`);
          } catch {
            // Handled cleanly in ErrorBoundary if fatal
          }
        }
      )
    );
    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, firebaseUser?.uid, pendingGoogleUser, cloudChatIdsKey]);

  // Effective merged state when signed in via Google Cloud Sync vs local mode
  const effectiveState: HallPassState = useMemo(() => {
    if (!cloudConnected) return state;
    const mergedChats = mergeById(
      cloudChats.map((c) => ({
        ...c,
        messages: cloudMessagesByChat[c.id] || c.messages,
      })),
      state.chats
    );
    return {
      ...state,
      users: mergeById(cloudUsers, state.users),
      posts: mergeById(cloudPosts, state.posts),
      stories: mergeById(cloudStories, state.stories),
      reels: mergeById(cloudReels, state.reels),
      notes: mergeById(cloudNotes, state.notes),
      confessions: mergeById(cloudConfessions, state.confessions),
      paymentOrders: mergeById(cloudPaymentOrders, state.paymentOrders),
      marketListings: mergeById(cloudMarketListings, state.marketListings),
      chats: mergedChats,
      calls: mergeById(cloudCalls, state.calls),
      notifications: mergeById(cloudNotifications, state.notifications),
      reports: mergeById(cloudReports, state.reports),
      announcements: mergeById(cloudAnnouncements, state.announcements),
      settings: cloudSettings || state.settings,
    };
  }, [
    cloudConnected,
    state,
    cloudUsers,
    cloudPosts,
    cloudStories,
    cloudReels,
    cloudNotes,
    cloudConfessions,
    cloudPaymentOrders,
    cloudMarketListings,
    cloudChats,
    cloudMessagesByChat,
    cloudCalls,
    cloudNotifications,
    cloudReports,
    cloudAnnouncements,
    cloudSettings,
  ]);

  const createdCloudChatIdsRef = useRef<Set<string>>(new Set());

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const currentUser =
    effectiveState.currentUserId
      ? effectiveState.users.find((u) => u.id === effectiveState.currentUserId) ?? null
      : null;

  const toggleTheme = () => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const signInWithGoogle = async (): Promise<{
    ok: boolean;
    needsOnboarding?: boolean;
    error?: string;
  }> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const fbUser = cred.user;
      const snap = await getDoc(doc(db, 'users', fbUser.uid));
      if (!snap.exists()) {
        setPendingGoogleUser({
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || 'KONNECT Student',
          photoURL: fbUser.photoURL || undefined,
        });
        return { ok: true, needsOnboarding: true };
      }
      showToast(`Signed in with live sync as ${fbUser.displayName || 'Student'}`);
      return { ok: true, needsOnboarding: false };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or blocked.';
      return { ok: false, error: message };
    }
  };

  const completeGoogleOnboarding = async (
    payload: GoogleOnboardingPayload
  ): Promise<{ ok: boolean; error?: string }> => {
    const fbUser = auth.currentUser;
    if (!fbUser) return { ok: false, error: 'Google session expired. Please sign in again.' };

    const cleanUsername = payload.username
      .trim()
      .toLowerCase()
      .replace(/^@/, '')
      .replace(/[^a-z0-9_.]/g, '');
    if (cleanUsername.length < 2 || !payload.fullName.trim()) {
      return { ok: false, error: 'Please enter your full name and a valid @username.' };
    }

    const isOwnerAdmin = Boolean(fbUser.emailVerified && fbUser.email === OWNER_ADMIN_EMAIL);
    const grade: GradeLevel = isOwnerAdmin ? 'Administration' : normalizeGrade(payload.grade);
    const newUser: User = {
      id: fbUser.uid,
      uid: fbUser.uid,
      fullName: payload.fullName.trim().slice(0, 80),
      username: cleanUsername.slice(0, 40),
      email: fbUser.email || '',
      studentId: (payload.studentId || '').trim().slice(0, 40),
      password: '',
      role: isOwnerAdmin ? 'admin' : 'student',
      grade,
      classYearLabel: gradeToClassYear(grade),
      clubTags: isOwnerAdmin ? ['Campus Admin'] : [],
      ...(isOwnerAdmin ? { flairBadge: 'Platform Admin' } : {}),
      isVerified: isOwnerAdmin,
      status: 'active',
      warningCount: 0,
      bio:
        payload.bio?.trim().slice(0, 240) ||
        (isOwnerAdmin
          ? 'KONNECT Platform Administrator · Created by TERI'
          : `${grade} student on KONNECT`),
      avatarUrl: payload.avatarUrl || undefined,
      avatarColor: payload.avatarColor,
      isOnline: true,
      followers: [],
      following: ['u_central', 'u_council'],
      closeFriends: [],
      savedPostIds: [],
      highlights: [],
      permissions: { ...DEFAULT_USER_PERMISSIONS },
      joinedAt: new Date().toISOString(),
    };

    try {
      await setDoc(doc(db, 'users', fbUser.uid), buildUserFirestorePayload(newUser, true));
      await setDoc(doc(db, 'users', fbUser.uid, 'private', 'info'), {
        ownerId: fbUser.uid,
        email: fbUser.email || 'student@centralhigh.edu',
        studentId: newUser.studentId,
        updatedAt: serverTimestamp(),
      });
      if (isOwnerAdmin) {
        await setDoc(doc(db, 'admins', fbUser.uid), {
          uid: fbUser.uid,
          assignedBy: fbUser.uid,
          createdAt: serverTimestamp(),
        });
      }
      setPendingGoogleUser(null);
      setState((prev) => ({
        ...prev,
        users: mergeById([newUser], prev.users),
        currentUserId: fbUser.uid,
        adminStudentPreview: false,
      }));
      showToast(`Welcome to KONNECT Live Sync, ${newUser.fullName}!`);
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
    }
  };

  const cancelGoogleOnboarding = async () => {
    setPendingGoogleUser(null);
    await signOut(auth);
  };

  const login = (identifier: string, password: string): { ok: boolean; error?: string } => {
    const normalized = identifier.trim().toLowerCase().replace(/^@/, '');
    const user = effectiveState.users.find(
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
    if (!effectiveState.settings.signupsOpen) {
      return {
        ok: false,
        error: 'New student signups are currently paused by campus administration.',
      };
    }
    const cleanUsername = payload.username.trim().toLowerCase().replace(/^@/, '');
    const cleanEmail = payload.email.trim().toLowerCase();
    if (!cleanUsername || !payload.fullName.trim() || !cleanEmail || !payload.password || !payload.grade) {
      return { ok: false, error: 'Please enter your name, username, class, email, and password.' };
    }
    if (effectiveState.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
      return { ok: false, error: 'That @username is already taken.' };
    }
    if (effectiveState.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newId = `u_${Date.now()}`;
    if (payload.avatarUrl?.startsWith('data:')) {
      void saveMediaToVault(`avatar_${newId}`, 'image', payload.avatarUrl);
    }
    const normalizedGrade = normalizeGrade(payload.grade);
    const newUser: User = {
      id: newId,
      fullName: payload.fullName.trim(),
      username: cleanUsername,
      email: cleanEmail,
      studentId: (payload.studentId || '').trim().slice(0, 40),
      password: payload.password,
      role: 'student',
      grade: normalizedGrade,
      classYearLabel: gradeToClassYear(normalizedGrade),
      clubTags: [],
      isVerified: false,
      status: 'active',
      warningCount: 0,
      bio: payload.bio.trim() || `${normalizedGrade} student on KONNECT`,
      avatarUrl: payload.avatarUrl,
      avatarColor: payload.avatarColor,
      isOnline: true,
      followers: ['u_central'],
      following: ['u_central', 'u_council'],
      closeFriends: [],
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
          title: 'Welcome to KONNECT',
          body: 'Your student profile is live! Manage your privacy, calls, and storage anytime in Settings.',
          isReadBy: [],
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    showToast(`Welcome to KONNECT, ${newUser.fullName}!`);
    return { ok: true };
  };

  const logout = () => {
    setActiveCall(null);
    setPendingGoogleUser(null);
    if (auth.currentUser) {
      void signOut(auth);
    }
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
    const targetPost = effectiveState.posts.find((p) => p.id === postId);
    if (!targetPost) return;
    const alreadyLiked = targetPost.likes.includes(currentUser.id);
    if (forceLike && alreadyLiked) return;
    const nextLikes = alreadyLiked
      ? targetPost.likes.filter((id) => id !== currentUser.id)
      : [...targetPost.likes, currentUser.id].slice(0, 500);

    setState((prev) => {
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

    if (cloudConnected && cloudPosts.some((p) => p.id === postId)) {
      safeCloudOp(
        updateDoc(doc(db, 'posts', postId), {
          likes: nextLikes,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `posts/${postId}`
      );
    }
  };

  const addComment = (postId: string, text: string) => {
    if (!currentUser || !text.trim()) return;
    if (!currentUser.permissions.canPost) {
      showToast('Commenting is restricted for your account by Administration.');
      return;
    }
    const clean = text.trim().slice(0, 300);
    const post = effectiveState.posts.find((p) => p.id === postId);
    if (!post) return;
    const newComment = {
      id: `c_${Date.now()}`,
      userId: currentUser.id,
      text: clean,
      createdAt: new Date().toISOString(),
      likes: [],
    };
    const nextComments = [...post.comments, newComment].slice(-120);

    setState((prev) => {
      const shouldNotify = post.authorId !== currentUser.id;
      return {
        ...prev,
        posts: prev.posts.map((p) => (p.id === postId ? { ...p, comments: nextComments } : p)),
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

    if (cloudConnected && cloudPosts.some((p) => p.id === postId)) {
      safeCloudOp(
        updateDoc(doc(db, 'posts', postId), {
          comments: nextComments,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `posts/${postId}`
      );
    }
  };

  const toggleBookmarkPost = (postId: string) => {
    if (!currentUser) return;
    const isSaved = currentUser.savedPostIds.includes(postId);
    const nextSaved = isSaved
      ? currentUser.savedPostIds.filter((id) => id !== postId)
      : [...currentUser.savedPostIds, postId].slice(0, 200);

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, savedPostIds: nextSaved } : u
      ),
    }));

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        updateDoc(doc(db, 'users', firebaseUser.uid), {
          savedPostIds: nextSaved,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${firebaseUser.uid}`
      );
    }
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
    const cleanCaption = caption.trim().slice(0, 1000);
    const hashtags = (cleanCaption.match(/#[a-zA-Z0-9_]+/g) ?? []).slice(0, 20);
    const mentions = (cleanCaption.match(/@[a-zA-Z0-9_.]+/g) ?? []).slice(0, 20);
    const postId = `p_${Date.now()}`;
    const newPost: Post = {
      id: postId,
      authorId: currentUser.id,
      media: media.slice(0, 6),
      caption: cleanCaption,
      location: location?.trim().slice(0, 80) || undefined,
      category,
      hashtags,
      mentions,
      taggedUserIds: taggedUserIds.slice(0, 20),
      likes: [],
      comments: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      posts: [newPost, ...prev.posts],
    }));

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(
          doc(db, 'posts', postId),
          stripUndefined({
            id: postId,
            authorId: firebaseUser.uid,
            visibility: 'campus',
            media: newPost.media,
            caption: newPost.caption,
            ...(newPost.location ? { location: newPost.location } : {}),
            category: newPost.category,
            hashtags: newPost.hashtags,
            mentions: newPost.mentions,
            taggedUserIds: newPost.taggedUserIds,
            likes: [],
            comments: [],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.CREATE,
        `posts/${postId}`
      );
    }
    showToast('Post shared to KONNECT!');
  };

  const createStory: HallPassContextValue['createStory'] = ({
    media,
    textOverlay,
    sticker,
    audience = 'everyone',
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
    const visibleToIds =
      audience === 'close_friends' ? (currentUser.closeFriends || []).slice(0, 150) : [];
    const storyId = `s_${Date.now()}`;
    const newStory: Story = {
      id: storyId,
      authorId: currentUser.id,
      audience,
      visibleToIds,
      media,
      textOverlay: textOverlay?.trim().slice(0, 200) || undefined,
      sticker,
      poll: hasPoll
        ? {
            question: pollQuestion!.trim().slice(0, 120),
            options: [
              { id: `po_${Date.now()}_a`, label: pollOptionA!.trim().slice(0, 60), votes: [] },
              { id: `po_${Date.now()}_b`, label: pollOptionB!.trim().slice(0, 60), votes: [] },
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

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(
          doc(db, 'stories', storyId),
          stripUndefined({
            id: storyId,
            authorId: firebaseUser.uid,
            audience,
            visibleToIds,
            media,
            ...(newStory.textOverlay ? { textOverlay: newStory.textOverlay } : {}),
            ...(newStory.sticker ? { sticker: newStory.sticker } : {}),
            ...(newStory.poll ? { poll: newStory.poll } : {}),
            viewedBy: [firebaseUser.uid],
            reactions: [],
            createdAt: serverTimestamp(),
            expiresAt: Timestamp.fromDate(expires),
          })
        ),
        OperationType.CREATE,
        `stories/${storyId}`
      );
    }
    showToast(
      audience === 'close_friends' ? 'Shared to Close Friends Story!' : 'Added to your Story!'
    );
  };

  const markStoryViewed = (storyId: string) => {
    if (!currentUser) return;
    const target = effectiveState.stories.find((s) => s.id === storyId);
    if (!target || target.viewedBy.includes(currentUser.id)) return;
    const nextViewed = [...target.viewedBy, currentUser.id].slice(0, 500);
    setState((prev) => ({
      ...prev,
      stories: prev.stories.map((s) =>
        s.id === storyId ? { ...s, viewedBy: nextViewed } : s
      ),
    }));
    if (cloudConnected && cloudStories.some((s) => s.id === storyId)) {
      safeCloudOp(
        updateDoc(doc(db, 'stories', storyId), { viewedBy: nextViewed }),
        OperationType.UPDATE,
        `stories/${storyId}`
      );
    }
  };

  const voteStoryPoll = (storyId: string, optionId: string) => {
    if (!currentUser) return;
    const target = effectiveState.stories.find((s) => s.id === storyId);
    if (!target || !target.poll) return;
    const nextPoll = {
      ...target.poll,
      options: target.poll.options.map((opt) => ({
        ...opt,
        votes:
          opt.id === optionId
            ? Array.from(new Set([...opt.votes, currentUser.id]))
            : opt.votes.filter((id) => id !== currentUser.id),
      })),
    };
    setState((prev) => ({
      ...prev,
      stories: prev.stories.map((s) => (s.id === storyId ? { ...s, poll: nextPoll } : s)),
    }));
    if (cloudConnected && cloudStories.some((s) => s.id === storyId)) {
      safeCloudOp(
        updateDoc(doc(db, 'stories', storyId), { poll: nextPoll }),
        OperationType.UPDATE,
        `stories/${storyId}`
      );
    }
  };

  const reactToStory = (storyId: string, emoji: string) => {
    if (!currentUser) return;
    const story = effectiveState.stories.find((s) => s.id === storyId);
    if (!story) return;
    const nextReactions = [
      ...story.reactions,
      { userId: currentUser.id, emoji, createdAt: new Date().toISOString() },
    ].slice(-200);
    const shouldNotify = story.authorId !== currentUser.id;
    setState((prev) => ({
      ...prev,
      stories: prev.stories.map((s) =>
        s.id === storyId ? { ...s, reactions: nextReactions } : s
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
    }));
    if (cloudConnected && cloudStories.some((s) => s.id === storyId)) {
      safeCloudOp(
        updateDoc(doc(db, 'stories', storyId), { reactions: nextReactions }),
        OperationType.UPDATE,
        `stories/${storyId}`
      );
    }
    showToast(`Sent ${emoji} reaction`);
  };

  const replyToStory = (storyId: string, text: string) => {
    if (!currentUser || !text.trim()) return;
    if (!effectiveState.settings.allowStoryReplies) {
      showToast('Story replies are currently disabled by campus administration.');
      return;
    }
    const story = effectiveState.stories.find((s) => s.id === storyId);
    if (!story) return;
    const chatId = startOrGetChat([story.authorId]);
    if (!chatId) return;
    const clean = text.trim().slice(0, 1200);
    sendMessage(chatId, clean, {
      replyToMessageId: undefined,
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
    const cleanCaption = caption.trim().slice(0, 600);
    const hashtags = (cleanCaption.match(/#[a-zA-Z0-9_]+/g) ?? []).slice(0, 20);
    const reelId = `r_${Date.now()}`;
    const newReel: Reel = {
      id: reelId,
      authorId: currentUser.id,
      media,
      caption: cleanCaption,
      audioTrack: (audioTrack.trim() || `Original Audio · @${currentUser.username}`).slice(0, 120),
      category,
      hashtags,
      likes: [],
      comments: [],
      views: 1,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      reels: [newReel, ...prev.reels],
    }));

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(
          doc(db, 'reels', reelId),
          stripUndefined({
            id: reelId,
            authorId: firebaseUser.uid,
            visibility: 'campus',
            media,
            caption: newReel.caption,
            audioTrack: newReel.audioTrack,
            category: newReel.category,
            hashtags: newReel.hashtags,
            likes: [],
            comments: [],
            views: 1,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.CREATE,
        `reels/${reelId}`
      );
    }
    showToast('Reel published!');
  };

  const toggleLikeReel = (reelId: string) => {
    if (!currentUser) return;
    const reel = effectiveState.reels.find((r) => r.id === reelId);
    if (!reel) return;
    const liked = reel.likes.includes(currentUser.id);
    const nextLikes = liked
      ? reel.likes.filter((id) => id !== currentUser.id)
      : [...reel.likes, currentUser.id].slice(0, 500);

    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => (r.id === reelId ? { ...r, likes: nextLikes } : r)),
    }));
    if (cloudConnected && cloudReels.some((r) => r.id === reelId)) {
      safeCloudOp(
        updateDoc(doc(db, 'reels', reelId), { likes: nextLikes, updatedAt: serverTimestamp() }),
        OperationType.UPDATE,
        `reels/${reelId}`
      );
    }
  };

  const addReelComment = (reelId: string, text: string) => {
    if (!currentUser || !text.trim()) return;
    const reel = effectiveState.reels.find((r) => r.id === reelId);
    if (!reel) return;
    const nextComments = [
      ...reel.comments,
      {
        id: `rc_${Date.now()}`,
        userId: currentUser.id,
        text: text.trim().slice(0, 300),
        createdAt: new Date().toISOString(),
        likes: [],
      },
    ].slice(-120);
    setState((prev) => ({
      ...prev,
      reels: prev.reels.map((r) => (r.id === reelId ? { ...r, comments: nextComments } : r)),
    }));
    if (cloudConnected && cloudReels.some((r) => r.id === reelId)) {
      safeCloudOp(
        updateDoc(doc(db, 'reels', reelId), {
          comments: nextComments,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `reels/${reelId}`
      );
    }
  };

  // --- FEATURE #2: INSTAGRAM-STYLE NOTES ---
  const upsertNote = (
    text: string,
    songOrMood?: string,
    audience: 'everyone' | 'close_friends' = 'everyone'
  ) => {
    if (!currentUser) return;
    const cleanText = text.trim().slice(0, 60);
    if (!cleanText) return;
    const cleanMood = songOrMood?.trim().slice(0, 50) || undefined;
    const noteId = `note_${currentUser.id}`;
    const now = new Date();
    const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const visibleToIds =
      audience === 'close_friends' ? (currentUser.closeFriends || []).slice(0, 150) : [];

    const newNote: CampusNote = {
      id: noteId,
      authorId: currentUser.id,
      text: cleanText,
      songOrMood: cleanMood,
      audience,
      visibleToIds,
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };

    setState((prev) => ({
      ...prev,
      notes: [newNote, ...prev.notes.filter((n) => n.authorId !== currentUser.id)],
    }));

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(
          doc(db, 'notes', noteId),
          stripUndefined({
            id: noteId,
            authorId: firebaseUser.uid,
            text: cleanText,
            ...(cleanMood ? { songOrMood: cleanMood } : {}),
            audience,
            visibleToIds,
            createdAt: serverTimestamp(),
            expiresAt: Timestamp.fromDate(expires),
          })
        ),
        OperationType.WRITE,
        `notes/${noteId}`
      );
    }
    showToast('Campus Note shared for 24 hours');
  };

  const deleteNote = () => {
    if (!currentUser) return;
    const noteId = `note_${currentUser.id}`;
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.authorId !== currentUser.id),
    }));
    if (cloudConnected && cloudNotes.some((n) => n.id === noteId)) {
      safeCloudOp(deleteDoc(doc(db, 'notes', noteId)), OperationType.DELETE, `notes/${noteId}`);
    }
    showToast('Note cleared');
  };

  // --- FEATURE #3a: CLOSE FRIENDS ---
  const toggleCloseFriend = (targetUserId: string) => {
    if (!currentUser || targetUserId === currentUser.id) return;
    const existingList = currentUser.closeFriends || [];
    const isAdded = existingList.includes(targetUserId);
    const nextList = isAdded
      ? existingList.filter((id) => id !== targetUserId)
      : [...existingList, targetUserId].slice(0, 150);

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, closeFriends: nextList } : u
      ),
    }));
    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        updateDoc(doc(db, 'users', firebaseUser.uid), {
          closeFriends: nextList,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${firebaseUser.uid}`
      );
    }
    showToast(isAdded ? 'Removed from Close Friends' : 'Added to Close Friends');
  };

  // --- FEATURE #3b: MODERATED CAMPUS CONFESSIONS / Q&A ---
  const submitConfession: HallPassContextValue['submitConfession'] = ({
    kind,
    topic,
    text,
    alias,
  }) => {
    if (!currentUser) return;
    if (!currentUser.permissions.canPost) {
      showToast('Submissions are restricted for your account.');
      return;
    }
    const cleanText = text.trim().slice(0, 400);
    if (cleanText.length < 3) return;
    const confId = `conf_${Date.now()}`;
    const nowIso = new Date().toISOString();
    const newConf: Confession = {
      id: confId,
      authorId: currentUser.id,
      alias: (alias?.trim() || 'Anonymous Wildcat').slice(0, 50),
      kind,
      topic: (topic.trim() || 'Campus Life').slice(0, 40),
      text: cleanText,
      status: 'pending',
      likes: [],
      replies: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      confessions: [newConf, ...prev.confessions],
    }));

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(doc(db, 'confessions', confId), {
          id: confId,
          authorId: firebaseUser.uid,
          alias: newConf.alias,
          kind: newConf.kind,
          topic: newConf.topic,
          text: newConf.text,
          status: 'pending',
          likes: [],
          replies: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        `confessions/${confId}`
      );
    }
    showToast('Submitted! Admin will review before publishing to the Campus Wall.');
  };

  const toggleLikeConfession = (confessionId: string) => {
    if (!currentUser) return;
    const conf = effectiveState.confessions.find((c) => c.id === confessionId);
    if (!conf || conf.status !== 'approved') return;
    const liked = conf.likes.includes(currentUser.id);
    const nextLikes = liked
      ? conf.likes.filter((id) => id !== currentUser.id)
      : [...conf.likes, currentUser.id].slice(0, 500);

    setState((prev) => ({
      ...prev,
      confessions: prev.confessions.map((c) =>
        c.id === confessionId ? { ...c, likes: nextLikes, updatedAt: new Date().toISOString() } : c
      ),
    }));
    if (cloudConnected && cloudConfessions.some((c) => c.id === confessionId)) {
      safeCloudOp(
        updateDoc(doc(db, 'confessions', confessionId), {
          likes: nextLikes,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `confessions/${confessionId}`
      );
    }
  };

  const replyConfession = (confessionId: string, text: string, alias?: string) => {
    if (!currentUser || !text.trim()) return;
    const conf = effectiveState.confessions.find((c) => c.id === confessionId);
    if (!conf || conf.status !== 'approved') return;
    const newReply = {
      id: `crepl_${Date.now()}`,
      userId: currentUser.id,
      alias: (alias?.trim() || (currentUser.role === 'admin' ? 'TERI Mod' : 'Campus Wildcat')).slice(
        0,
        40
      ),
      text: text.trim().slice(0, 260),
      isAdminReply: currentUser.role === 'admin',
      createdAt: new Date().toISOString(),
    };
    const nextReplies = [...conf.replies, newReply].slice(-100);

    setState((prev) => ({
      ...prev,
      confessions: prev.confessions.map((c) =>
        c.id === confessionId
          ? { ...c, replies: nextReplies, updatedAt: new Date().toISOString() }
          : c
      ),
    }));
    if (cloudConnected && cloudConfessions.some((c) => c.id === confessionId)) {
      safeCloudOp(
        updateDoc(doc(db, 'confessions', confessionId), {
          replies: nextReplies,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `confessions/${confessionId}`
      );
    }
  };

  const adminModerateConfession = (
    confessionId: string,
    status: 'approved' | 'rejected',
    moderatorNote?: string
  ) => {
    const cleanNote = moderatorNote?.trim().slice(0, 200) || undefined;
    setState((prev) => ({
      ...prev,
      confessions: prev.confessions.map((c) =>
        c.id === confessionId
          ? { ...c, status, moderatorNote: cleanNote, updatedAt: new Date().toISOString() }
          : c
      ),
    }));
    if (cloudConnected && cloudConfessions.some((c) => c.id === confessionId)) {
      safeCloudOp(
        updateDoc(
          doc(db, 'confessions', confessionId),
          stripUndefined({
            status,
            ...(cleanNote ? { moderatorNote: cleanNote } : {}),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.UPDATE,
        `confessions/${confessionId}`
      );
    }
    showToast(status === 'approved' ? 'Confession approved & published!' : 'Submission rejected');
  };

  const adminDeleteConfession = (confessionId: string) => {
    setState((prev) => ({
      ...prev,
      confessions: prev.confessions.filter((c) => c.id !== confessionId),
    }));
    if (cloudConnected && cloudConfessions.some((c) => c.id === confessionId)) {
      safeCloudOp(
        deleteDoc(doc(db, 'confessions', confessionId)),
        OperationType.DELETE,
        `confessions/${confessionId}`
      );
    }
    showToast('Submission deleted');
  };

  // --- MESSAGING & DM GLOW-UP (#5) ---
  const startOrGetChat = (participantIds: string[], groupName?: string): string => {
    if (!currentUser) return '';
    if (!currentUser.permissions.canDM) {
      showToast('Direct Messaging is restricted for your account.');
      return '';
    }
    const uniqueIds = Array.from(new Set([currentUser.id, ...participantIds])).slice(0, 25);
    const isGroup = uniqueIds.length > 2 || Boolean(groupName);
    if (!isGroup && uniqueIds.length === 2) {
      const peerId = uniqueIds.find((id) => id !== currentUser.id)!;
      const peer = effectiveState.users.find((u) => u.id === peerId);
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
      const existing = effectiveState.chats.find(
        (c) =>
          !c.isGroup &&
          c.participantIds.length === uniqueIds.length &&
          uniqueIds.every((id) => c.participantIds.includes(id))
      );
      if (existing) return existing.id;
    }

    const newId = `ch_${Date.now()}`;
    const newThread: ChatThread = {
      id: newId,
      isGroup,
      groupName: groupName?.trim().slice(0, 80) || (isGroup ? 'Campus Group Chat' : undefined),
      groupSubtitle: isGroup ? `${uniqueIds.length} members` : undefined,
      participantIds: uniqueIds,
      messages: [],
      unreadBy: [],
      disappearingMode: 'off',
      theme: 'default',
      pinnedBy: [],
      mutedBy: [],
      updatedAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      chats: [newThread, ...prev.chats],
    }));

    if (cloudConnected && firebaseUser && uniqueIds.every((id) => id.length > 0)) {
      createdCloudChatIdsRef.current.add(newId);
      safeCloudOp(
        setDoc(
          doc(db, 'chats', newId),
          stripUndefined({
            id: newId,
            isGroup,
            ...(newThread.groupName ? { groupName: newThread.groupName } : {}),
            ...(newThread.groupSubtitle ? { groupSubtitle: newThread.groupSubtitle } : {}),
            participantIds: uniqueIds,
            unreadBy: [],
            disappearingMode: 'off',
            theme: 'default',
            pinnedBy: [],
            mutedBy: [],
            lastMessageSnippet: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.CREATE,
        `chats/${newId}`
      );
    }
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

    if (options.voiceNote && !effectiveState.settings.allowVoiceNotes) {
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

    const chat = effectiveState.chats.find((c) => c.id === chatId);
    if (!chat) return;
    const expiresDate =
      chat.disappearingMode === '24h' && effectiveState.settings.allowDisappearingDMs
        ? new Date(Date.now() + 24 * 60 * 60 * 1000)
        : undefined;

    const msg: DirectMessage = {
      id: msgId,
      senderId: currentUser.id,
      text: text.trim().slice(0, 1200),
      sharedPostId: options.sharedPostId,
      attachmentUrl: options.attachmentUrl,
      viewOnce: Boolean(options.viewOnce && options.attachmentUrl),
      viewedOnceBy: [],
      voiceNote: options.voiceNote,
      replyToMessageId: options.replyToMessageId,
      readBy: [currentUser.id],
      expiresAt: expiresDate?.toISOString(),
      reactions: [],
      createdAt: new Date().toISOString(),
    };

    const unreadBy = chat.participantIds.filter((id) => id !== currentUser.id);
    const snippet = msg.viewOnce
      ? 'View-once photo'
      : msg.attachmentUrl
        ? 'Photo'
        : msg.voiceNote
          ? 'Voice note'
          : msg.text.slice(0, 120) || 'Shared a post';

    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: [...c.messages, msg],
              unreadBy,
              lastMessageSnippet: snippet,
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
    }));

    const isCloudChat =
      cloudChats.some((c) => c.id === chatId) || createdCloudChatIdsRef.current.has(chatId);
    if (cloudConnected && firebaseUser && isCloudChat) {
      const writeMsg = async () => {
        try {
          await setDoc(
            doc(db, 'chats', chatId, 'messages', msgId),
            stripUndefined({
              id: msgId,
              senderId: firebaseUser.uid,
              text: msg.text,
              ...(msg.sharedPostId ? { sharedPostId: msg.sharedPostId } : {}),
              ...(msg.attachmentUrl ? { attachmentUrl: msg.attachmentUrl.slice(0, 350000) } : {}),
              ...(msg.viewOnce ? { viewOnce: true, viewedOnceBy: [] } : {}),
              ...(msg.voiceNote ? { voiceNote: msg.voiceNote } : {}),
              ...(msg.replyToMessageId ? { replyToMessageId: msg.replyToMessageId } : {}),
              readBy: [firebaseUser.uid],
              ...(expiresDate ? { expiresAt: Timestamp.fromDate(expiresDate) } : {}),
              reactions: [],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
          await updateDoc(doc(db, 'chats', chatId), {
            unreadBy,
            lastMessageSnippet: snippet,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}/messages/${msgId}`);
          } catch (wrapped) {
            setCloudError(wrapped as Error);
          }
        }
      };
      void writeMsg();
    }
  };

  const markMessageViewedOnce = (chatId: string, messageId: string) => {
    if (!currentUser) return;
    const chat = effectiveState.chats.find((c) => c.id === chatId);
    const msg = chat?.messages.find((m) => m.id === messageId);
    if (!msg || !msg.viewOnce) return;
    const nextViewed = Array.from(new Set([...(msg.viewedOnceBy || []), currentUser.id])).slice(
      0,
      25
    );

    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, viewedOnceBy: nextViewed } : m
              ),
            }
          : c
      ),
    }));

    if (cloudConnected && cloudChats.some((c) => c.id === chatId)) {
      safeCloudOp(
        updateDoc(doc(db, 'chats', chatId, 'messages', messageId), {
          viewedOnceBy: nextViewed,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `chats/${chatId}/messages/${messageId}`
      );
    }
  };

  const setChatTheme = (chatId: string, theme: ChatThemeId) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, theme } : c)),
    }));
    if (cloudConnected && cloudChats.some((c) => c.id === chatId)) {
      safeCloudOp(
        updateDoc(doc(db, 'chats', chatId), { theme, updatedAt: serverTimestamp() }),
        OperationType.UPDATE,
        `chats/${chatId}`
      );
    }
    showToast('Chat theme updated');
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
    if (cloudConnected && cloudChats.some((c) => c.id === chatId)) {
      safeCloudOp(
        deleteDoc(doc(db, 'chats', chatId, 'messages', messageId)),
        OperationType.DELETE,
        `chats/${chatId}/messages/${messageId}`
      );
    }
    showToast('Message unsent');
  };

  const reactToMessage = (chatId: string, messageId: string, emoji: string) => {
    if (!currentUser) return;
    const chat = effectiveState.chats.find((c) => c.id === chatId);
    const msg = chat?.messages.find((m) => m.id === messageId);
    if (!msg) return;
    const exists = msg.reactions.some(
      (r) => r.userId === currentUser.id && r.emoji === emoji
    );
    const nextReactions = exists
      ? msg.reactions.filter((r) => !(r.userId === currentUser.id && r.emoji === emoji))
      : [
          ...msg.reactions.filter((r) => r.userId !== currentUser.id),
          { userId: currentUser.id, emoji },
        ].slice(0, 30);

    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, reactions: nextReactions } : m
              ),
            }
          : c
      ),
    }));
    if (cloudConnected && cloudChats.some((c) => c.id === chatId)) {
      safeCloudOp(
        updateDoc(doc(db, 'chats', chatId, 'messages', messageId), {
          reactions: nextReactions,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `chats/${chatId}/messages/${messageId}`
      );
    }
  };

  const markChatRead = (chatId: string) => {
    if (!currentUser) return;
    const chat = effectiveState.chats.find((c) => c.id === chatId);
    if (!chat) return;
    const nextUnread = chat.unreadBy.filter((id) => id !== currentUser.id);
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) =>
        c.id === chatId
          ? {
              ...c,
              unreadBy: nextUnread,
              messages: c.messages.map((m) => ({
                ...m,
                readBy: Array.from(new Set([...(m.readBy || []), currentUser.id])),
              })),
            }
          : c
      ),
    }));
    if (cloudConnected && cloudChats.some((c) => c.id === chatId) && chat.unreadBy.includes(currentUser.id)) {
      safeCloudOp(
        updateDoc(doc(db, 'chats', chatId), {
          unreadBy: nextUnread,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `chats/${chatId}`
      );
    }
  };

  const toggleChatPin = (chatId: string) => {
    if (!currentUser) return;
    const chat = effectiveState.chats.find((c) => c.id === chatId);
    if (!chat) return;
    const pinned = (chat.pinnedBy || []).includes(currentUser.id);
    const nextPinned = pinned
      ? (chat.pinnedBy || []).filter((id) => id !== currentUser.id)
      : [...(chat.pinnedBy || []), currentUser.id];
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, pinnedBy: nextPinned } : c)),
    }));
    if (cloudConnected && cloudChats.some((c) => c.id === chatId)) {
      safeCloudOp(
        updateDoc(doc(db, 'chats', chatId), { pinnedBy: nextPinned, updatedAt: serverTimestamp() }),
        OperationType.UPDATE,
        `chats/${chatId}`
      );
    }
  };

  const toggleChatMute = (chatId: string) => {
    if (!currentUser) return;
    const chat = effectiveState.chats.find((c) => c.id === chatId);
    if (!chat) return;
    const muted = (chat.mutedBy || []).includes(currentUser.id);
    const nextMuted = muted
      ? (chat.mutedBy || []).filter((id) => id !== currentUser.id)
      : [...(chat.mutedBy || []), currentUser.id];
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, mutedBy: nextMuted } : c)),
    }));
    if (cloudConnected && cloudChats.some((c) => c.id === chatId)) {
      safeCloudOp(
        updateDoc(doc(db, 'chats', chatId), { mutedBy: nextMuted, updatedAt: serverTimestamp() }),
        OperationType.UPDATE,
        `chats/${chatId}`
      );
    }
  };

  const setChatDisappearingMode = (chatId: string, mode: 'off' | '24h') => {
    if (mode === '24h' && !effectiveState.settings.allowDisappearingDMs) {
      showToast('Disappearing messages are disabled by Administration.');
      return;
    }
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, disappearingMode: mode } : c)),
    }));
    if (cloudConnected && cloudChats.some((c) => c.id === chatId)) {
      safeCloudOp(
        updateDoc(doc(db, 'chats', chatId), {
          disappearingMode: mode,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `chats/${chatId}`
      );
    }
    showToast(mode === '24h' ? '24-hour disappearing messages enabled' : 'Disappearing messages off');
  };

  const clearChatHistory = (chatId: string) => {
    setState((prev) => ({
      ...prev,
      chats: prev.chats.map((c) => (c.id === chatId ? { ...c, messages: [] } : c)),
    }));
    showToast('Conversation cleared locally');
  };

  const toggleFollow = (targetUserId: string) => {
    if (!currentUser || targetUserId === currentUser.id) return;
    const isFollowing = currentUser.following.includes(targetUserId);
    const nextFollowing = isFollowing
      ? currentUser.following.filter((id) => id !== targetUserId)
      : [...currentUser.following, targetUserId].slice(0, 500);
    const targetUser = effectiveState.users.find((u) => u.id === targetUserId);
    const nextTargetFollowers = targetUser
      ? isFollowing
        ? targetUser.followers.filter((id) => id !== currentUser.id)
        : [...targetUser.followers, currentUser.id].slice(0, 500)
      : [];

    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => {
        if (u.id === currentUser.id) return { ...u, following: nextFollowing };
        if (u.id === targetUserId) return { ...u, followers: nextTargetFollowers };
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

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        updateDoc(doc(db, 'users', firebaseUser.uid), {
          following: nextFollowing,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${firebaseUser.uid}`
      );
      if (cloudUsers.some((u) => u.id === targetUserId)) {
        safeCloudOp(
          updateDoc(doc(db, 'users', targetUserId), {
            followers: nextTargetFollowers,
            updatedAt: serverTimestamp(),
          }),
          OperationType.UPDATE,
          `users/${targetUserId}`
        );
      }
    }
  };

  const updateProfile: HallPassContextValue['updateProfile'] = (updates) => {
    if (!currentUser) return;
    if (updates.avatarUrl?.startsWith('data:')) {
      void saveMediaToVault(`avatar_${currentUser.id}`, 'image', updates.avatarUrl);
    }
    const nextClassYear = updates.grade ? gradeToClassYear(updates.grade) : currentUser.classYearLabel;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              ...updates,
              classYearLabel: nextClassYear,
            }
          : u
      ),
    }));
    if (cloudConnected && firebaseUser) {
      const payload = stripUndefined({
        ...(updates.fullName !== undefined ? { fullName: updates.fullName.slice(0, 80) } : {}),
        ...(updates.bio !== undefined ? { bio: updates.bio.slice(0, 240) } : {}),
        ...(updates.grade !== undefined
          ? { grade: updates.grade, classYearLabel: nextClassYear }
          : {}),
        ...(updates.clubTags !== undefined ? { clubTags: updates.clubTags.slice(0, 10) } : {}),
        ...(updates.avatarUrl !== undefined
          ? { avatarUrl: (updates.avatarUrl || '').slice(0, 250000) }
          : {}),
        ...(updates.avatarColor !== undefined ? { avatarColor: updates.avatarColor } : {}),
        updatedAt: serverTimestamp(),
      });
      safeCloudOp(
        updateDoc(doc(db, 'users', firebaseUser.uid), payload),
        OperationType.UPDATE,
        `users/${firebaseUser.uid}`
      );
    }
    showToast('Profile updated');
  };

  const updateUserPermissions = (updates: Partial<UserPermissions>) => {
    if (!currentUser) return;
    const nextPerms = { ...currentUser.permissions, ...updates };
    const nextOnline =
      updates.showOnlineStatus !== undefined ? updates.showOnlineStatus : currentUser.isOnline;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id
          ? {
              ...u,
              isOnline: nextOnline,
              permissions: nextPerms,
            }
          : u
      ),
    }));
    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        updateDoc(doc(db, 'users', firebaseUser.uid), {
          isOnline: nextOnline,
          permissions: nextPerms,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${firebaseUser.uid}`
      );
    }
    showToast('Privacy & permissions updated');
  };

  const toggleBlockUser = (targetUserId: string) => {
    if (!currentUser || targetUserId === currentUser.id) return;
    const isBlocked = currentUser.permissions.blockedUserIds.includes(targetUserId);
    const nextPerms = {
      ...currentUser.permissions,
      blockedUserIds: isBlocked
        ? currentUser.permissions.blockedUserIds.filter((id) => id !== targetUserId)
        : [...currentUser.permissions.blockedUserIds, targetUserId],
    };
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === currentUser.id ? { ...u, permissions: nextPerms } : u
      ),
    }));
    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        updateDoc(doc(db, 'users', firebaseUser.uid), {
          permissions: nextPerms,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${firebaseUser.uid}`
      );
    }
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
    const repId = `rep_${Date.now()}`;
    const newRep: ModerationReport = {
      id: repId,
      reporterId: currentUser.id,
      targetType,
      targetId,
      targetAuthorId,
      parentPostId,
      parentChatId,
      reason: reason.slice(0, 200),
      contentSnapshot: contentSnapshot.slice(0, 500),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      reports: [newRep, ...prev.reports],
    }));
    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(
          doc(db, 'reports', repId),
          stripUndefined({
            id: repId,
            reporterId: firebaseUser.uid,
            targetType,
            targetId,
            targetAuthorId,
            ...(parentPostId ? { parentPostId } : {}),
            ...(parentChatId ? { parentChatId } : {}),
            reason: newRep.reason,
            contentSnapshot: newRep.contentSnapshot,
            status: 'open',
            createdAt: serverTimestamp(),
          })
        ),
        OperationType.CREATE,
        `reports/${repId}`
      );
    }
    showToast('Report submitted to Campus Administration.');
  };

  // --- VOICE & VIDEO CALLS ---
  const startCall = (
    peerUserIds: string[],
    callType: 'audio' | 'video',
    chatId?: string
  ) => {
    if (!currentUser) return;
    if (!effectiveState.settings.allowVoiceVideoCalls) {
      showToast('Voice & video calls are currently paused by Campus Administration.');
      return;
    }
    if (!currentUser.permissions.canCall) {
      showToast('Calling is restricted for your account by Administration.');
      return;
    }
    if (peerUserIds.length === 1) {
      const peer = effectiveState.users.find((u) => u.id === peerUserIds[0]);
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
    if (!currentUser || !effectiveState.settings.allowVoiceVideoCalls) {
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
    const target = effectiveState.users.find((u) => u.id === userId);
    if (!target) return;
    const nextVerified = !target.isVerified;
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, isVerified: nextVerified } : u)),
      notifications: [
        {
          id: `n_${Date.now()}`,
          recipientId: userId,
          actorId: currentUser?.id || 'u_admin',
          type: 'verified',
          title: nextVerified ? 'Blue Tick Verified' : 'Verification Updated',
          body: nextVerified
            ? `Congratulations @${target.username}! Your account now carries the official KONNECT Blue Tick.`
            : `Your verification badge status was updated by TERI Administration.`,
          isReadBy: [],
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));
    if (cloudConnected && cloudUsers.some((u) => u.id === userId)) {
      safeCloudOp(
        updateDoc(doc(db, 'users', userId), {
          isVerified: nextVerified,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${userId}`
      );
    }
    showToast(
      nextVerified
        ? `Blue Tick granted to @${target.username}`
        : `Blue Tick removed from @${target.username}`
    );
  };

  const adminSetFlair = (userId: string, flairBadge: string) => {
    const clean = flairBadge.trim().slice(0, 40);
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId ? { ...u, flairBadge: clean || undefined } : u
      ),
    }));
    if (cloudConnected && cloudUsers.some((u) => u.id === userId)) {
      safeCloudOp(
        updateDoc(doc(db, 'users', userId), {
          flairBadge: clean,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${userId}`
      );
    }
    showToast(clean ? `Badge "${clean}" assigned` : 'Custom flair removed');
  };

  const adminUpdateUserStatus = (
    userId: string,
    status: AccountStatus,
    suspendedUntil?: string
  ) => {
    const susp = status === 'suspended' ? suspendedUntil || '2026-12-14' : '';
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              status,
              suspendedUntil: susp || undefined,
            }
          : u
      ),
    }));
    if (cloudConnected && cloudUsers.some((u) => u.id === userId)) {
      safeCloudOp(
        updateDoc(
          doc(db, 'users', userId),
          stripUndefined({
            status,
            ...(susp ? { suspendedUntil: susp } : {}),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.UPDATE,
        `users/${userId}`
      );
    }
    showToast(`Account status updated to ${status}`);
  };

  const adminUpdateUserPermissions: HallPassContextValue['adminUpdateUserPermissions'] = (
    userId,
    updates
  ) => {
    const target = effectiveState.users.find((u) => u.id === userId);
    if (!target) return;
    const nextPerms = { ...target.permissions, ...updates };
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, permissions: nextPerms } : u)),
    }));
    if (cloudConnected && cloudUsers.some((u) => u.id === userId)) {
      safeCloudOp(
        updateDoc(doc(db, 'users', userId), {
          permissions: nextPerms,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `users/${userId}`
      );
    }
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
    if (cloudConnected && cloudUsers.some((u) => u.id === userId)) {
      safeCloudOp(
        updateDoc(
          doc(db, 'users', userId),
          stripUndefined({
            ...updates,
            ...(updates.grade ? { classYearLabel: gradeToClassYear(updates.grade) } : {}),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.UPDATE,
        `users/${userId}`
      );
    }
    showToast('User account updated');
  };

  const adminDeleteUser = (userId: string) => {
    if (userId === 'u_admin' || userId === currentUser?.id) return;
    setState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.id !== userId),
      posts: prev.posts.filter((p) => p.authorId !== userId),
      stories: prev.stories.filter((s) => s.authorId !== userId),
      reels: prev.reels.filter((r) => r.authorId !== userId),
    }));
    if (cloudConnected && cloudUsers.some((u) => u.id === userId)) {
      safeCloudOp(deleteDoc(doc(db, 'users', userId)), OperationType.DELETE, `users/${userId}`);
    }
    showToast('Account and authored content removed');
  };

  const adminDeletePost = (postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));
    if (cloudConnected && cloudPosts.some((p) => p.id === postId)) {
      safeCloudOp(deleteDoc(doc(db, 'posts', postId)), OperationType.DELETE, `posts/${postId}`);
    }
    showToast('Post deleted by Admin');
  };

  const adminDeleteComment = (postId: string, commentId: string) => {
    const target = effectiveState.posts.find((p) => p.id === postId);
    const nextComments = target ? target.comments.filter((c) => c.id !== commentId) : [];
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, comments: nextComments } : p
      ),
    }));
    if (cloudConnected && cloudPosts.some((p) => p.id === postId)) {
      safeCloudOp(
        updateDoc(doc(db, 'posts', postId), {
          comments: nextComments,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `posts/${postId}`
      );
    }
    showToast('Comment removed');
  };

  const adminDeleteStory = (storyId: string) => {
    setState((prev) => ({
      ...prev,
      stories: prev.stories.filter((s) => s.id !== storyId),
    }));
    if (cloudConnected && cloudStories.some((s) => s.id === storyId)) {
      safeCloudOp(
        deleteDoc(doc(db, 'stories', storyId)),
        OperationType.DELETE,
        `stories/${storyId}`
      );
    }
    showToast('Story removed');
  };

  const adminDeleteReel = (reelId: string) => {
    setState((prev) => ({
      ...prev,
      reels: prev.reels.filter((r) => r.id !== reelId),
    }));
    if (cloudConnected && cloudReels.some((r) => r.id === reelId)) {
      safeCloudOp(deleteDoc(doc(db, 'reels', reelId)), OperationType.DELETE, `reels/${reelId}`);
    }
    showToast('Reel removed');
  };

  const adminResolveReport = (
    reportId: string,
    action: 'delete_content' | 'dismiss' | 'warn_user' | 'ban_user',
    note?: string
  ) => {
    const report = effectiveState.reports.find((r) => r.id === reportId);
    if (!report) return;

    if (action === 'delete_content') {
      if (report.targetType === 'post') adminDeletePost(report.targetId);
      else if (report.targetType === 'comment' && report.parentPostId) {
        adminDeleteComment(report.parentPostId, report.targetId);
      } else if (report.targetType === 'story') adminDeleteStory(report.targetId);
      else if (report.targetType === 'confession') adminDeleteConfession(report.targetId);
    }

    if (action === 'ban_user') {
      adminUpdateUserStatus(report.targetAuthorId, 'banned');
    }

    setState((prev) => ({
      ...prev,
      users:
        action === 'warn_user'
          ? prev.users.map((u) =>
              u.id === report.targetAuthorId ? { ...u, warningCount: u.warningCount + 1 } : u
            )
          : prev.users,
      notifications:
        action === 'warn_user'
          ? [
              {
                id: `n_${Date.now()}`,
                recipientId: report.targetAuthorId,
                actorId: currentUser?.id || 'u_admin',
                type: 'warning',
                title: 'Official Community Warning',
                body:
                  note ||
                  `Please keep KONNECT respectful. Moderation reviewed content flagged for: ${report.reason}.`,
                isReadBy: [],
                createdAt: new Date().toISOString(),
              },
              ...prev.notifications,
            ]
          : prev.notifications,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? {
              ...r,
              status: action === 'dismiss' ? 'dismissed' : 'resolved',
              resolutionNote: note || action.replace('_', ' '),
            }
          : r
      ),
    }));

    if (cloudConnected && cloudReports.some((r) => r.id === reportId)) {
      safeCloudOp(
        updateDoc(doc(db, 'reports', reportId), {
          status: action === 'dismiss' ? 'dismissed' : 'resolved',
          resolutionNote: (note || action.replace('_', ' ')).slice(0, 200),
        }),
        OperationType.UPDATE,
        `reports/${reportId}`
      );
    }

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
    targetGrade: 'All Classes' | 'All Grades' | 'S.1' | 'S.2' | 'S.3' | 'S.4' | 'S.5' | 'S.6',
    pinToFeed: boolean
  ) => {
    if (!title.trim() || !body.trim()) return;
    const now = new Date().toISOString();
    const annId = `ann_${Date.now()}`;
    const isAll = targetGrade === 'All Classes' || targetGrade === 'All Grades';
    setState((prev) => {
      const targetUserIds = isAll
        ? ['ALL']
        : prev.users.filter((u) => u.grade === targetGrade).map((u) => u.id);

      const newNotifications = targetUserIds.map((recipientId, idx) => ({
        id: `n_${Date.now()}_${idx}`,
        recipientId,
        actorId: currentUser?.id || 'u_admin',
        type: 'broadcast' as const,
        title: `${title.trim()}${!isAll ? ` · ${targetGrade}` : ''}`,
        body: body.trim(),
        isReadBy: [],
        createdAt: now,
      }));

      return {
        ...prev,
        announcements: [
          {
            id: annId,
            authorId: currentUser?.id || 'u_admin',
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

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(doc(db, 'announcements', annId), {
          id: annId,
          authorId: firebaseUser.uid,
          active: true,
          title: title.trim().slice(0, 140),
          body: body.trim().slice(0, 1000),
          targetGrade,
          pinned: pinToFeed,
          createdAt: serverTimestamp(),
        }),
        OperationType.CREATE,
        `announcements/${annId}`
      );
    }
    showToast(`Broadcast published to ${targetGrade}`);
  };

  const adminDeleteAnnouncement = (announcementId: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== announcementId),
    }));
    if (cloudConnected && cloudAnnouncements.some((a) => a.id === announcementId)) {
      safeCloudOp(
        deleteDoc(doc(db, 'announcements', announcementId)),
        OperationType.DELETE,
        `announcements/${announcementId}`
      );
    }
    showToast('Announcement removed');
  };

  const adminUpdateSettings = (updates: Partial<PlatformSettings>) => {
    const nextSettings: PlatformSettings = {
      ...effectiveState.settings,
      ...updates,
      trendingHashtags: (updates.trendingHashtags ?? effectiveState.settings.trendingHashtags).slice(0, 25),
      mtnMomoNumber: (updates.mtnMomoNumber ?? effectiveState.settings.mtnMomoNumber).slice(0, 40),
      airtelMoneyNumber: (updates.airtelMoneyNumber ?? effectiveState.settings.airtelMoneyNumber).slice(0, 40),
      momoRecipientName: (updates.momoRecipientName ?? effectiveState.settings.momoRecipientName).slice(0, 80),
      vipBadgePriceUgx: Math.min(5000000, Math.max(500, Math.round(updates.vipBadgePriceUgx ?? effectiveState.settings.vipBadgePriceUgx))),
      shoutoutPriceUgx: Math.min(5000000, Math.max(500, Math.round(updates.shoutoutPriceUgx ?? effectiveState.settings.shoutoutPriceUgx))),
      marketBoostPriceUgx: Math.min(5000000, Math.max(500, Math.round(updates.marketBoostPriceUgx ?? effectiveState.settings.marketBoostPriceUgx))),
      latestAppVersion: (updates.latestAppVersion ?? effectiveState.settings.latestAppVersion).trim().slice(0, 24) || '1.1.0',
      apkDownloadUrl: (updates.apkDownloadUrl ?? effectiveState.settings.apkDownloadUrl).slice(0, 400),
      updateNotes: (updates.updateNotes ?? effectiveState.settings.updateNotes).slice(0, 300),
    };
    setState((prev) => ({
      ...prev,
      settings: nextSettings,
    }));
    if (cloudConnected && isCloudAdmin) {
      safeCloudOp(
        setDoc(doc(db, 'settings', 'platform'), {
          ...nextSettings,
          updatedAt: serverTimestamp(),
        }),
        OperationType.WRITE,
        'settings/platform'
      );
    }
    showToast('Platform settings saved');
  };

  // --- #1 UGANDA MOBILE MONEY SHOP ---
  const submitPaymentOrder: HallPassContextValue['submitPaymentOrder'] = ({
    provider,
    productType,
    transactionId,
    senderPhone,
    details,
    targetListingId,
  }) => {
    if (!currentUser) return { ok: false, error: 'Please sign in first.' };
    const cleanTx = transactionId.trim().slice(0, 80);
    const cleanPhone = senderPhone.trim().slice(0, 30);
    if (cleanTx.length < 3 || cleanPhone.length < 6) {
      return { ok: false, error: 'Enter a valid Transaction ID and phone number.' };
    }
    const s = effectiveState.settings;
    const amountUgx =
      productType === 'pinned_shoutout'
        ? s.shoutoutPriceUgx
        : productType === 'market_boost'
          ? s.marketBoostPriceUgx
          : s.vipBadgePriceUgx;
    const orderId = `ord_${Date.now()}`;
    const nowIso = new Date().toISOString();
    const newOrder: PaymentOrder = {
      id: orderId,
      buyerId: currentUser.id,
      provider,
      productType,
      amountUgx,
      transactionId: cleanTx,
      senderPhone: cleanPhone,
      details: details?.trim().slice(0, 240) || undefined,
      targetListingId: targetListingId?.trim().slice(0, 128) || undefined,
      status: 'pending',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      paymentOrders: [newOrder, ...prev.paymentOrders],
    }));

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(
          doc(db, 'paymentOrders', orderId),
          stripUndefined({
            id: orderId,
            buyerId: firebaseUser.uid,
            provider,
            productType,
            amountUgx,
            transactionId: cleanTx,
            senderPhone: cleanPhone,
            ...(newOrder.details ? { details: newOrder.details } : {}),
            ...(newOrder.targetListingId ? { targetListingId: newOrder.targetListingId } : {}),
            status: 'pending',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.CREATE,
        `paymentOrders/${orderId}`
      );
    }
    showToast('Payment submitted! Admin will confirm and unlock your perk.');
    return { ok: true };
  };

  const adminResolvePaymentOrder: HallPassContextValue['adminResolvePaymentOrder'] = (
    orderId,
    decision,
    adminNote
  ) => {
    const order = effectiveState.paymentOrders.find((o) => o.id === orderId);
    if (!order) return;
    const cleanNote = adminNote?.trim().slice(0, 200) || undefined;
    const buyer = effectiveState.users.find((u) => u.id === order.buyerId);

    setState((prev) => ({
      ...prev,
      paymentOrders: prev.paymentOrders.map((o) =>
        o.id === orderId
          ? { ...o, status: decision, adminNote: cleanNote, updatedAt: new Date().toISOString() }
          : o
      ),
      notifications: [
        {
          id: `n_${Date.now()}`,
          recipientId: order.buyerId,
          actorId: currentUser?.id || 'u_admin',
          type: 'payment',
          title:
            decision === 'approved'
              ? 'Mobile Money Payment Confirmed'
              : 'Payment Needs Review',
          body:
            decision === 'approved'
              ? `Your UGX ${order.amountUgx.toLocaleString()} payment (${order.transactionId}) was confirmed!`
              : `Your order (${order.transactionId}) was not confirmed${cleanNote ? `: ${cleanNote}` : '.'}`,
          isReadBy: [],
          createdAt: new Date().toISOString(),
        },
        ...prev.notifications,
      ],
    }));

    if (cloudConnected && cloudPaymentOrders.some((o) => o.id === orderId)) {
      safeCloudOp(
        updateDoc(
          doc(db, 'paymentOrders', orderId),
          stripUndefined({
            status: decision,
            ...(cleanNote ? { adminNote: cleanNote } : {}),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.UPDATE,
        `paymentOrders/${orderId}`
      );
    }

    if (decision === 'approved') {
      if (order.productType === 'blue_tick' && buyer && !buyer.isVerified) {
        adminToggleVerify(buyer.id);
      } else if (order.productType === 'vip_flair' && buyer) {
        adminSetFlair(buyer.id, order.details || 'Campus VIP');
      } else if (order.productType === 'pinned_shoutout' && order.details) {
        adminPublishBroadcast(
          `Campus Shoutout from @${buyer?.username || 'student'}`,
          order.details,
          'All Classes',
          true
        );
      } else if (order.productType === 'market_boost' && order.targetListingId) {
        const lid = order.targetListingId;
        setState((prev) => ({
          ...prev,
          marketListings: prev.marketListings.map((m) =>
            m.id === lid ? { ...m, isBoosted: true, updatedAt: new Date().toISOString() } : m
          ),
        }));
        if (cloudConnected && cloudMarketListings.some((m) => m.id === lid)) {
          safeCloudOp(
            updateDoc(doc(db, 'marketListings', lid), {
              isBoosted: true,
              updatedAt: serverTimestamp(),
            }),
            OperationType.UPDATE,
            `marketListings/${lid}`
          );
        }
      }
      showToast('Payment approved & perk unlocked!');
    } else {
      showToast('Payment marked as rejected');
    }
  };

  // --- #3 SCHOOL PLUG MARKETPLACE ---
  const createMarketListing: HallPassContextValue['createMarketListing'] = ({
    title,
    description,
    priceUgx,
    category,
    condition,
    imageUrl,
    contactNote,
  }) => {
    if (!currentUser) return;
    if (!currentUser.permissions.canPost) {
      showToast('Posting listings is restricted for your account.');
      return;
    }
    const cleanTitle = title.trim().slice(0, 90);
    const cleanDesc = description.trim().slice(0, 400);
    if (cleanTitle.length < 2 || cleanDesc.length < 2) return;
    const cleanPrice = Math.max(0, Math.round(priceUgx));
    const listingId = `mkt_${Date.now()}`;
    const nowIso = new Date().toISOString();
    const newListing: MarketListing = {
      id: listingId,
      sellerId: currentUser.id,
      title: cleanTitle,
      description: cleanDesc,
      priceUgx: cleanPrice,
      category,
      condition,
      imageUrl: imageUrl?.slice(0, 300000) || undefined,
      contactNote: contactNote?.trim().slice(0, 100) || undefined,
      isBoosted: false,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      marketListings: [newListing, ...prev.marketListings],
    }));

    if (cloudConnected && firebaseUser) {
      safeCloudOp(
        setDoc(
          doc(db, 'marketListings', listingId),
          stripUndefined({
            id: listingId,
            sellerId: firebaseUser.uid,
            title: cleanTitle,
            description: cleanDesc,
            priceUgx: cleanPrice,
            category,
            condition,
            ...(newListing.imageUrl ? { imageUrl: newListing.imageUrl } : {}),
            ...(newListing.contactNote ? { contactNote: newListing.contactNote } : {}),
            isBoosted: false,
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        ),
        OperationType.CREATE,
        `marketListings/${listingId}`
      );
    }
    showToast('Item listed on School Plug!');
  };

  const toggleMarketListingSold = (listingId: string) => {
    const listing = effectiveState.marketListings.find((m) => m.id === listingId);
    if (!listing) return;
    const nextStatus = listing.status === 'active' ? 'sold' : 'active';
    setState((prev) => ({
      ...prev,
      marketListings: prev.marketListings.map((m) =>
        m.id === listingId ? { ...m, status: nextStatus, updatedAt: new Date().toISOString() } : m
      ),
    }));
    if (cloudConnected && cloudMarketListings.some((m) => m.id === listingId)) {
      safeCloudOp(
        updateDoc(doc(db, 'marketListings', listingId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        }),
        OperationType.UPDATE,
        `marketListings/${listingId}`
      );
    }
    showToast(nextStatus === 'sold' ? 'Marked as Sold' : 'Listing reopened');
  };

  const deleteMarketListing = (listingId: string) => {
    setState((prev) => ({
      ...prev,
      marketListings: prev.marketListings.filter((m) => m.id !== listingId),
    }));
    if (cloudConnected && cloudMarketListings.some((m) => m.id === listingId)) {
      safeCloudOp(
        deleteDoc(doc(db, 'marketListings', listingId)),
        OperationType.DELETE,
        `marketListings/${listingId}`
      );
    }
    showToast('Listing removed');
  };

  const compactMediaStorage = async () => {
    await clearMediaVault();
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => new Date(n.expiresAt).getTime() > nowMs),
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
        state: effectiveState,
        currentUser,
        toastMessage,
        activeCall,
        cloudConnected,
        authReady,
        pendingGoogleUser,
        showToast,
        toggleTheme,
        login,
        signup,
        signInWithGoogle,
        completeGoogleOnboarding,
        cancelGoogleOnboarding,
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
        upsertNote,
        deleteNote,
        toggleCloseFriend,
        submitConfession,
        toggleLikeConfession,
        replyConfession,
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
        adminModerateConfession,
        adminDeleteConfession,
        adminResolveReport,
        adminPublishBroadcast,
        adminDeleteAnnouncement,
        adminUpdateSettings,
        submitPaymentOrder,
        adminResolvePaymentOrder,
        createMarketListing,
        toggleMarketListingSold,
        deleteMarketListing,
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
