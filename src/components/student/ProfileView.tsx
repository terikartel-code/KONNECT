import React, { useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Film,
  Grid3X3,
  Heart,
  Info,
  LogOut,
  MessageCircle,
  Moon,
  Phone,
  Settings,
  Shield,
  Star,
  Sun,
  Tag,
  Trash2,
  Upload,
  UserX,
  Video,
  X,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { GradeLevel, Post, StoryHighlight } from '../../types/hallpass';
import { processAvatarFile } from '../../utils/mediaStorage';
import { Avatar } from '../common/Avatar';
import { CloseFriendsModal } from '../common/CloseFriendsModal';
import { MediaRenderer } from '../common/MediaRenderer';
import { PermissionsStorageModal } from '../common/PermissionsStorageModal';
import { ProfilePhotoModal } from '../common/ProfilePhotoModal';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { PostCard } from './PostCard';

interface ProfileViewProps {
  profileUserId: string;
  onOpenProfile: (userId: string) => void;
  onMessageUser: (userId: string) => void;
  onSearchTag: (tag: string) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profileUserId,
  onOpenProfile,
  onMessageUser,
  onSearchTag,
}) => {
  const {
    state,
    currentUser,
    toggleFollow,
    toggleBlockUser,
    startCall,
    updateProfile,
    toggleTheme,
    logout,
  } = useHallPass();

  const [tab, setTab] = useState<'posts' | 'reels' | 'tagged' | 'saved'>('posts');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [permissionsModalOpen, setPermissionsModalOpen] = useState(false);
  const [closeFriendsOpen, setCloseFriendsOpen] = useState(false);
  const [listModal, setListModal] = useState<'followers' | 'following' | null>(null);
  const [activeHighlight, setActiveHighlight] = useState<StoryHighlight | null>(null);

  const user = state.users.find((u) => u.id === profileUserId) || currentUser;
  const [editName, setEditName] = useState(user?.fullName || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editGrade, setEditGrade] = useState<GradeLevel>(user?.grade || 'S.4');
  const [editClubs, setEditClubs] = useState((user?.clubTags || []).join(', '));
  const [editAvatarUrl, setEditAvatarUrl] = useState<string | undefined>(user?.avatarUrl);
  const [editAvatarColor, setEditAvatarColor] = useState<string>(
    user?.avatarColor || 'from-rose-500 to-orange-400'
  );
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!user || !currentUser) return null;

  const isOwn = user.id === currentUser.id;
  const isFollowing = currentUser.following.includes(user.id);
  const activeNote = state.notes.find(
    (n) =>
      n.authorId === user.id &&
      new Date(n.expiresAt).getTime() > Date.now() &&
      (n.audience !== 'close_friends' ||
        n.authorId === currentUser.id ||
        (n.visibleToIds || []).includes(currentUser.id) ||
        (user.closeFriends || []).includes(currentUser.id))
  );

  const userPosts = state.posts.filter((p) => p.authorId === user.id);
  const userReels = state.reels.filter((r) => r.authorId === user.id);
  const taggedPosts = state.posts.filter((p) => p.taggedUserIds.includes(user.id));
  const savedPosts = state.posts.filter((p) => currentUser.savedPostIds.includes(p.id));

  const openEditModal = () => {
    setEditName(user.fullName);
    setEditBio(user.bio);
    setEditGrade(user.grade);
    setEditClubs(user.clubTags.join(', '));
    setEditAvatarUrl(user.avatarUrl);
    setEditAvatarColor(user.avatarColor);
    setEditOpen(true);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processAvatarFile(file, 400);
      setEditAvatarUrl(processed);
    } catch {
      // Ignore malformed file
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName: editName.trim() || user.fullName,
      bio: editBio.trim(),
      grade: editGrade,
      clubTags: editClubs
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      avatarUrl: editAvatarUrl,
      avatarColor: editAvatarColor,
    });
    setEditOpen(false);
  };

  const liveSelectedPost = selectedPost
    ? state.posts.find((p) => p.id === selectedPost.id) || null
    : null;

  const listUserIds = listModal === 'followers' ? user.followers : user.following;
  const listUsers = listUserIds
    .map((id) => state.users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u));

  const gridPosts =
    tab === 'posts' ? userPosts : tab === 'tagged' ? taggedPosts : tab === 'saved' ? savedPosts : [];

  return (
    <div className="max-w-4xl mx-auto py-4 lg:py-8 px-3 sm:px-6 space-y-6">
      {/* Profile Header */}
      <section className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="flex items-center justify-between sm:justify-start gap-4">
            {isOwn ? (
              <button
                type="button"
                onClick={() => setPhotoModalOpen(true)}
                className="relative group rounded-full cursor-pointer focus:outline-none"
                title={user.avatarUrl ? 'Change profile picture' : 'Add profile picture'}
                aria-label={user.avatarUrl ? 'Change profile picture' : 'Add profile picture'}
              >
                <Avatar user={user} size="xl" />
                <span className="absolute bottom-0 right-0 w-7 h-7 md:w-8 md:h-8 rounded-full bg-sky-600 group-hover:bg-sky-700 text-white border-2 border-white dark:border-zinc-900 flex items-center justify-center shadow-sm transition-colors">
                  <Camera className="w-3.5 h-3.5 md:w-4 md:h-4" />
                </span>
              </button>
            ) : (
              <Avatar user={user} size="xl" />
            )}
            {isOwn && (
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="sm:hidden w-10 h-10 rounded-xl border border-zinc-200 dark:border-zinc-700 flex items-center justify-center cursor-pointer"
                aria-label="Settings and About"
              >
                <Settings className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-display font-bold text-xl truncate">{user.username}</h1>
                {user.isVerified && <VerifiedBadge size="md" />}
                {user.flairBadge && (
                  <>
                    <span className="text-zinc-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                      {user.flairBadge}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isOwn ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setPhotoModalOpen(true)}
                      className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{user.avatarUrl ? 'Change Photo' : 'Add Photo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={openEditModal}
                      className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-xs font-semibold cursor-pointer"
                    >
                      Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => setCloseFriendsOpen(true)}
                      className="px-3.5 py-2 rounded-xl border border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-950/35 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span>Close Friends ({(user.closeFriends || []).length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Settings</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleFollow(user.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isFollowing
                          ? 'border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100'
                          : 'bg-rose-600 text-white hover:bg-rose-700'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMessageUser(user.id)}
                      className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold cursor-pointer"
                    >
                      Message
                    </button>
                    <button
                      type="button"
                      onClick={() => startCall([user.id], 'audio')}
                      className="w-9 h-9 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                      title="Audio Call"
                      aria-label="Audio Call"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => startCall([user.id], 'video')}
                      className="w-9 h-9 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center justify-center cursor-pointer"
                      title="Video Call"
                      aria-label="Video Call"
                    >
                      <Video className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBlockUser(user.id)}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                        currentUser.permissions.blockedUserIds.includes(user.id)
                          ? 'border-rose-500 text-rose-600 bg-rose-50 dark:bg-rose-950/40'
                          : 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                      title={
                        currentUser.permissions.blockedUserIds.includes(user.id)
                          ? 'Unblock user'
                          : 'Block user'
                      }
                      aria-label="Block or unblock user"
                    >
                      <UserX className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Stats Row */}
            <div className="flex items-center gap-6 text-sm">
              <div>
                <span className="font-bold font-mono-num">{userPosts.length}</span>{' '}
                <span className="text-zinc-500 dark:text-zinc-400">posts</span>
              </div>
              <button
                type="button"
                onClick={() => setListModal('followers')}
                className="hover:underline cursor-pointer"
              >
                <span className="font-bold font-mono-num">{user.followers.length}</span>{' '}
                <span className="text-zinc-500 dark:text-zinc-400">followers</span>
              </button>
              <button
                type="button"
                onClick={() => setListModal('following')}
                className="hover:underline cursor-pointer"
              >
                <span className="font-bold font-mono-num">{user.following.length}</span>{' '}
                <span className="text-zinc-500 dark:text-zinc-400">following</span>
              </button>
            </div>

            {/* Name, Grade, Clubs & Bio */}
            <div className="space-y-1">
              <div className="text-sm font-semibold flex flex-wrap items-center gap-1.5">
                <span>{user.fullName}</span>
                <span className="text-zinc-400" aria-hidden="true">
                  ·
                </span>
                <span className="text-zinc-500 dark:text-zinc-400 font-normal">
                  {user.classYearLabel}
                </span>
                {user.clubTags.length > 0 && (
                  <>
                    <span className="text-zinc-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-400 font-normal">
                      {user.clubTags.join(' / ')}
                    </span>
                  </>
                )}
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed max-w-xl">
                {user.bio}
              </p>
              {activeNote && (
                <div className="inline-flex items-center gap-2 mt-1.5 px-3 py-1.5 rounded-2xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200/80 dark:border-sky-800 text-xs text-sky-900 dark:text-sky-100">
                  <span className="font-semibold">Note:</span>
                  <span>{activeNote.text}</span>
                  {activeNote.songOrMood && (
                    <span className="text-sky-600 dark:text-sky-400">· {activeNote.songOrMood}</span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Story Highlights */}
        {user.highlights.length > 0 && (
          <div className="mt-6 pt-5 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-5 overflow-x-auto no-scrollbar">
            {user.highlights.map((hl) => (
              <button
                key={hl.id}
                type="button"
                onClick={() => setActiveHighlight(hl)}
                className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
              >
                <div className="w-16 h-16 rounded-full p-[2px] border border-zinc-300 dark:border-zinc-700 group-hover:border-rose-500 transition-colors overflow-hidden">
                  <div className="w-full h-full rounded-full overflow-hidden">
                    <MediaRenderer media={hl.coverMedia} />
                  </div>
                </div>
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {hl.title}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Profile Content Tabs */}
      <div className="flex items-center justify-center gap-2 sm:gap-6 border-b border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setTab('posts')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === 'posts'
              ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Grid3X3 className="w-4 h-4" />
          <span>Posts</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('reels')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === 'reels'
              ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Film className="w-4 h-4" />
          <span>Reels</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('tagged')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            tab === 'tagged'
              ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50'
              : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Tagged</span>
        </button>
        {isOwn && (
          <button
            type="button"
            onClick={() => setTab('saved')}
            className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'saved'
                ? 'border-zinc-950 dark:border-zinc-50 text-zinc-950 dark:text-zinc-50'
                : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Saved</span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      {tab === 'reels' ? (
        userReels.length === 0 ? (
          <div className="py-12 text-center text-sm text-zinc-500">No reels posted yet.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {userReels.map((r) => (
              <div
                key={r.id}
                className="relative aspect-[9/14] rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
              >
                <MediaRenderer media={r.media} />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/80 to-transparent text-white text-xs">
                  <div className="line-clamp-2 font-medium">{r.caption}</div>
                  <div className="mt-1 text-white/75 font-mono-num">{r.views} views</div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : gridPosts.length === 0 ? (
        <div className="py-12 text-center text-sm text-zinc-500">
          {tab === 'posts'
            ? 'No posts shared yet.'
            : tab === 'tagged'
              ? 'No tagged photos yet.'
              : 'No saved posts yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
          {gridPosts.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPost(p)}
              className="group relative aspect-square rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 cursor-pointer"
            >
              <MediaRenderer media={p.media[0]} />
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4 text-white text-sm font-semibold font-mono-num">
                <span className="inline-flex items-center gap-1">
                  <Heart className="w-4 h-4 fill-white" />
                  {p.likes.length}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MessageCircle className="w-4 h-4 fill-white" />
                  {p.comments.length}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Selected Post Modal */}
      {liveSelectedPost && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-lg my-auto">
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              className="mb-2 ml-auto w-9 h-9 rounded-full bg-zinc-900 text-white flex items-center justify-center cursor-pointer"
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
                onSearchTag(tag);
              }}
            />
          </div>
        </div>
      )}

      {/* Highlight Viewer Modal */}
      {activeHighlight && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="relative w-full max-w-sm aspect-[9/15] rounded-3xl overflow-hidden bg-zinc-900 border border-zinc-800 flex flex-col">
            <div className="absolute top-0 inset-x-0 z-20 p-4 bg-gradient-to-b from-black/75 to-transparent flex items-center justify-between text-white">
              <span className="font-display font-bold text-sm">{activeHighlight.title}</span>
              <button
                type="button"
                onClick={() => setActiveHighlight(null)}
                className="w-8 h-8 rounded-full hover:bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <MediaRenderer media={activeHighlight.items[0]?.media || activeHighlight.coverMedia} />
            {activeHighlight.items[0]?.caption && (
              <div className="absolute bottom-0 inset-x-0 p-5 bg-gradient-to-t from-black/80 to-transparent text-white text-sm text-center">
                {activeHighlight.items[0].caption}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Followers / Following Modal */}
      {listModal && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base capitalize">{listModal}</h3>
              <button
                type="button"
                onClick={() => setListModal(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 max-h-72 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800">
              {listUsers.length === 0 ? (
                <p className="py-6 text-center text-sm text-zinc-500">No accounts yet.</p>
              ) : (
                listUsers.map((lu) => (
                  <button
                    key={lu.id}
                    type="button"
                    onClick={() => {
                      setListModal(null);
                      onOpenProfile(lu.id);
                    }}
                    className="w-full flex items-center gap-3 py-2.5 px-2 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-lg text-left cursor-pointer"
                  >
                    <Avatar user={lu} size="sm" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold flex items-center gap-1 truncate">
                        <span>{lu.username}</span>
                        {lu.isVerified && <VerifiedBadge size="xs" />}
                      </div>
                      <div className="text-xs text-zinc-500 truncate">{lu.fullName}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Edit Profile</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <Avatar
                user={{ ...user, avatarUrl: editAvatarUrl, avatarColor: editAvatarColor }}
                size="lg"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{editAvatarUrl ? 'Change Photo' : 'Add Photo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditOpen(false);
                    setPhotoModalOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera / Presets</span>
                </button>
                {editAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setEditAvatarUrl(undefined)}
                    className="px-2.5 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Full Name</label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Class</label>
              <select
                value={editGrade}
                onChange={(e) => setEditGrade(e.target.value as GradeLevel)}
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              >
                <option value="S.1">S.1 (Senior 1)</option>
                <option value="S.2">S.2 (Senior 2)</option>
                <option value="S.3">S.3 (Senior 3)</option>
                <option value="S.4">S.4 (Senior 4)</option>
                <option value="S.5">S.5 (Senior 5)</option>
                <option value="S.6">S.6 (Senior 6)</option>
                {user.role === 'club' && <option value="Official Club">Official Club</option>}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">
                Clubs & Activities (comma-separated)
              </label>
              <input
                type="text"
                value={editClubs}
                onChange={(e) => setEditClubs(e.target.value)}
                placeholder="Varsity, Robotics, Yearbook"
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Bio</label>
              <textarea
                rows={3}
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Settings & About Modal */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Settings & About</h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  setPermissionsModalOpen(true);
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 cursor-pointer"
              >
                <span className="text-sm font-medium flex items-center gap-2.5">
                  <Shield className="w-4 h-4 text-rose-600" />
                  <span>Permissions, Privacy & Storage</span>
                </span>
                <span className="text-xs font-semibold text-zinc-500">Manage</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-between p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 cursor-pointer"
              >
                <span className="text-sm font-medium flex items-center gap-2.5">
                  {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  <span>Appearance</span>
                </span>
                <span className="text-xs font-semibold text-zinc-500 capitalize">
                  {state.theme} Mode
                </span>
              </button>

              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-display font-bold">
                  <Info className="w-4 h-4 text-rose-500" />
                  <span>About KONNECT</span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  KONNECT is a high school social network designed exclusively for campus life, clubs, sports highlights, and student communities.
                </p>
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 pt-1">
                  Created by TERI
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSettingsOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {permissionsModalOpen && (
        <PermissionsStorageModal onClose={() => setPermissionsModalOpen(false)} />
      )}

      {closeFriendsOpen && (
        <CloseFriendsModal onClose={() => setCloseFriendsOpen(false)} />
      )}

      {photoModalOpen && isOwn && (
        <ProfilePhotoModal
          fullName={user.fullName}
          username={user.username}
          initialAvatarUrl={user.avatarUrl}
          initialAvatarColor={user.avatarColor}
          onSave={({ avatarUrl, avatarColor }) => {
            updateProfile({ avatarUrl, avatarColor });
            setPhotoModalOpen(false);
          }}
          onClose={() => setPhotoModalOpen(false)}
        />
      )}
    </div>
  );
};
