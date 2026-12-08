export type UserRole = 'student' | 'club' | 'admin';

export type AccountStatus = 'active' | 'suspended' | 'banned';

export type GradeLevel =
  | 'S.1'
  | 'S.2'
  | 'S.3'
  | 'S.4'
  | 'S.5'
  | 'S.6'
  | 'Official Club'
  | 'Administration';

export type ExploreCategory = 'All' | 'Sports' | 'Clubs' | 'Memes' | 'Events';

export type MediaFilter = 'normal' | 'warm' | 'cool' | 'bw' | 'vintage' | 'vivid';

export type ChatThemeId = 'default' | 'ocean' | 'midnight' | 'sunset' | 'rose';

export interface UserPermissions {
  allowDMsFrom: 'everyone' | 'following' | 'off';
  allowCallsFrom: 'everyone' | 'following' | 'off';
  showOnlineStatus: boolean;
  allowTagging: boolean;
  allowStoryReshare: boolean;
  blockedUserIds: string[];
  // Admin-enforced account capability flags
  canPost: boolean;
  canDM: boolean;
  canCall: boolean;
}

export interface MediaAsset {
  id: string;
  type: 'image' | 'poster' | 'reel';
  url?: string;
  posterTheme?:
    | 'spirit_week'
    | 'taco_tuesday'
    | 'prom_2026'
    | 'ap_bio'
    | 'track_meet'
    | 'senior_sunrise'
    | 'talent_show'
    | 'library_finals'
    | 'pep_band'
    | 'meme_monday';
  posterTitle?: string;
  posterSubtitle?: string;
  posterBadge?: string;
  filter?: MediaFilter;
  aspectRatio?: '1:1' | '4:5' | '4:3' | '9:16';
}

export interface StoryHighlight {
  id: string;
  title: string;
  coverMedia: MediaAsset;
  items: {
    id: string;
    media: MediaAsset;
    caption: string;
    createdAt: string;
  }[];
}

export interface User {
  id: string;
  uid?: string;
  fullName: string;
  username: string;
  email: string;
  studentId: string;
  password: string;
  role: UserRole;
  grade: GradeLevel;
  classYearLabel: string;
  clubTags: string[];
  flairBadge?: string;
  isVerified: boolean;
  status: AccountStatus;
  suspendedUntil?: string;
  warningCount: number;
  bio: string;
  avatarUrl?: string;
  avatarColor: string;
  isOnline: boolean;
  followers: string[];
  following: string[];
  closeFriends: string[];
  savedPostIds: string[];
  highlights: StoryHighlight[];
  permissions: UserPermissions;
  joinedAt: string;
}

export interface CampusNote {
  id: string;
  authorId: string;
  text: string;
  songOrMood?: string;
  audience: 'everyone' | 'close_friends';
  visibleToIds?: string[];
  createdAt: string;
  expiresAt: string;
}

export interface PostComment {
  id: string;
  userId: string;
  text: string;
  createdAt: string;
  likes: string[];
}

export interface Post {
  id: string;
  authorId: string;
  media: MediaAsset[];
  caption: string;
  location?: string;
  category: Exclude<ExploreCategory, 'All'>;
  hashtags: string[];
  mentions: string[];
  taggedUserIds: string[];
  likes: string[];
  comments: PostComment[];
  isPinnedAnnouncement?: boolean;
  createdAt: string;
}

export interface StoryPoll {
  question: string;
  options: {
    id: string;
    label: string;
    votes: string[];
  }[];
}

export interface Story {
  id: string;
  authorId: string;
  audience?: 'everyone' | 'close_friends';
  visibleToIds?: string[];
  media: MediaAsset;
  textOverlay?: string;
  sticker?: 'Spirit Week' | 'Game Day' | 'Study Grind' | 'Prom 2026' | 'Go Wildcats!';
  poll?: StoryPoll;
  viewedBy: string[];
  reactions: { userId: string; emoji: string; createdAt: string }[];
  createdAt: string;
  expiresAt: string;
}

export interface Reel {
  id: string;
  authorId: string;
  media: MediaAsset;
  caption: string;
  audioTrack: string;
  category: Exclude<ExploreCategory, 'All'>;
  hashtags: string[];
  likes: string[];
  comments: PostComment[];
  views: number;
  createdAt: string;
}

export interface ConfessionReply {
  id: string;
  userId: string;
  alias: string;
  text: string;
  isAdminReply?: boolean;
  createdAt: string;
}

export type ConfessionStatus = 'pending' | 'approved' | 'rejected';

export interface Confession {
  id: string;
  authorId: string;
  alias: string;
  kind: 'confession' | 'qa';
  topic: string;
  text: string;
  status: ConfessionStatus;
  moderatorNote?: string;
  likes: string[];
  replies: ConfessionReply[];
  createdAt: string;
  updatedAt: string;
}

export interface VoiceNoteData {
  durationSec: number;
  audioUrl?: string;
  waveform: number[];
}

export interface CallEventData {
  callType: 'audio' | 'video';
  durationSec: number;
  status: 'completed' | 'missed' | 'declined';
}

export interface DirectMessage {
  id: string;
  senderId: string;
  text: string;
  sharedPostId?: string;
  attachmentUrl?: string;
  viewOnce?: boolean;
  viewedOnceBy?: string[];
  voiceNote?: VoiceNoteData;
  callEvent?: CallEventData;
  replyToMessageId?: string;
  storyReplyRef?: {
    storyId: string;
    previewText: string;
  };
  readBy?: string[];
  expiresAt?: string;
  reactions: { userId: string; emoji: string }[];
  createdAt: string;
}

export interface ChatThread {
  id: string;
  isGroup: boolean;
  groupName?: string;
  groupSubtitle?: string;
  participantIds: string[];
  messages: DirectMessage[];
  unreadBy: string[];
  disappearingMode?: 'off' | '24h';
  theme?: ChatThemeId;
  pinnedBy?: string[];
  mutedBy?: string[];
  lastMessageSnippet?: string;
  updatedAt: string;
}

export interface CallRecord {
  id: string;
  callerId: string;
  calleeIds: string[];
  chatId?: string;
  callType: 'audio' | 'video';
  status: 'completed' | 'missed' | 'declined';
  durationSec: number;
  startedAt: string;
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'follow'
  | 'story_reply'
  | 'verified'
  | 'broadcast'
  | 'warning'
  | 'mention'
  | 'call'
  | 'confession'
  | 'payment';

export interface NotificationItem {
  id: string;
  recipientId: string;
  actorId: string;
  type: NotificationType;
  title: string;
  body: string;
  postId?: string;
  isReadBy: string[];
  createdAt: string;
}

export type ReportTargetType = 'post' | 'comment' | 'story' | 'dm' | 'confession';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetAuthorId: string;
  parentPostId?: string;
  parentChatId?: string;
  reason: string;
  contentSnapshot: string;
  status: ReportStatus;
  resolutionNote?: string;
  createdAt: string;
}

export interface SchoolAnnouncement {
  id: string;
  authorId: string;
  title: string;
  body: string;
  targetGrade: 'All Classes' | 'All Grades' | 'S.1' | 'S.2' | 'S.3' | 'S.4' | 'S.5' | 'S.6';
  pinned: boolean;
  createdAt: string;
}

export type MobileMoneyProvider = 'mtn_momo' | 'airtel_money';

export type PaymentProductType =
  | 'blue_tick'
  | 'vip_flair'
  | 'pinned_shoutout'
  | 'market_boost';

export type PaymentOrderStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentOrder {
  id: string;
  buyerId: string;
  provider: MobileMoneyProvider;
  productType: PaymentProductType;
  amountUgx: number;
  transactionId: string;
  senderPhone: string;
  details?: string;
  targetListingId?: string;
  status: PaymentOrderStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export type MarketCategory =
  | 'Snacks & Drinks'
  | 'Books & Notes'
  | 'Fashion & Kicks'
  | 'Tech & Gear'
  | 'Services';

export interface MarketListing {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  priceUgx: number;
  category: MarketCategory;
  condition: 'New' | 'Like New' | 'Service';
  imageUrl?: string;
  contactNote?: string;
  isBoosted: boolean;
  status: 'active' | 'sold';
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSettings {
  allowStoryReplies: boolean;
  allowGroupDMs: boolean;
  allowVoiceVideoCalls: boolean;
  allowVoiceNotes: boolean;
  allowDisappearingDMs: boolean;
  maintenanceMode: boolean;
  signupsOpen: boolean;
  trendingHashtags: string[];
  mtnMomoNumber: string;
  airtelMoneyNumber: string;
  momoRecipientName: string;
  vipBadgePriceUgx: number;
  shoutoutPriceUgx: number;
  marketBoostPriceUgx: number;
  latestAppVersion: string;
  apkDownloadUrl: string;
  updateNotes: string;
}

export interface DailyMetric {
  day: string;
  posts: number;
  likes: number;
  activeUsers: number;
}

export interface HallPassState {
  users: User[];
  posts: Post[];
  stories: Story[];
  reels: Reel[];
  notes: CampusNote[];
  confessions: Confession[];
  paymentOrders: PaymentOrder[];
  marketListings: MarketListing[];
  chats: ChatThread[];
  calls: CallRecord[];
  notifications: NotificationItem[];
  reports: ModerationReport[];
  announcements: SchoolAnnouncement[];
  settings: PlatformSettings;
  dailyMetrics: DailyMetric[];
  currentUserId: string | null;
  adminStudentPreview: boolean;
  theme: 'light' | 'dark';
}
