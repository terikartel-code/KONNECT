import React, { useState } from 'react';
import {
  Compass,
  Download,
  Film,
  Heart,
  Home,
  LogOut,
  MessageCircle,
  Moon,
  PlusSquare,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Wrench,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { PaymentProductType } from '../../types/hallpass';
import { CURRENT_APP_VERSION, compareSemver } from '../../version';
import { Avatar } from '../common/Avatar';
import { PermissionsStorageModal } from '../common/PermissionsStorageModal';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { UpdateNoticeModal } from '../common/UpdateNoticeModal';
import { CreateModal } from './CreateModal';
import { ExploreView } from './ExploreView';
import { FeedView } from './FeedView';
import { KonnectShopModal } from './KonnectShopModal';
import { MessagesView } from './MessagesView';
import { NotificationsView } from './NotificationsView';
import { ProfileView } from './ProfileView';
import { ReelsView } from './ReelsView';
import { StoryViewer } from './StoryViewer';

type NavTab = 'home' | 'explore' | 'reels' | 'messages' | 'notifications' | 'profile';

export const StudentShell: React.FC = () => {
  const {
    state,
    currentUser,
    toggleTheme,
    logout,
    setAdminStudentPreview,
    startOrGetChat,
  } = useHallPass();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [profileUserId, setProfileUserId] = useState<string>(currentUser?.id || '');
  const [exploreQuery, setExploreQuery] = useState('');
  const [exploreMode, setExploreMode] = useState<'posts' | 'market'>('posts');
  const [storyAuthorId, setStoryAuthorId] = useState<string | null>(null);
  const [createMode, setCreateMode] = useState<'post' | 'story' | 'reel' | null>(null);
  const [permissionsOpen, setPermissionsOpen] = useState(false);
  const [shopConfig, setShopConfig] = useState<{
    open: boolean;
    product?: PaymentProductType;
    listingId?: string;
  } | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);

  if (!currentUser) return null;

  const latestVersion = state.settings.latestAppVersion || CURRENT_APP_VERSION;
  const hasUpdate = compareSemver(latestVersion, CURRENT_APP_VERSION) > 0;

  // Maintenance Mode check for non-admin users
  if (state.settings.maintenanceMode && currentUser.role !== 'admin') {
    return (
      <div className="min-h-screen watery-bg text-zinc-950 dark:text-zinc-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-3xl bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border border-sky-200/80 dark:border-sky-900/60 p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <Wrench className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-bold">Campus Maintenance</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">
            KONNECT is temporarily paused for scheduled updates by TERI Administration. Check back shortly!
          </p>
          <button
            type="button"
            onClick={logout}
            className="px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-semibold cursor-pointer"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  const unreadDMs = state.chats.filter(
    (c) => c.participantIds.includes(currentUser.id) && c.unreadBy.includes(currentUser.id)
  ).length;

  const unreadNotifications = state.notifications.filter(
    (n) =>
      (n.recipientId === currentUser.id || n.recipientId === 'ALL') &&
      !n.isReadBy.includes(currentUser.id)
  ).length;

  const openProfile = (userId: string) => {
    setProfileUserId(userId);
    setActiveTab('profile');
  };

  const openSearchTag = (tag: string) => {
    setExploreMode('posts');
    setExploreQuery(tag);
    setActiveTab('explore');
  };

  const openMarket = () => {
    setExploreQuery('');
    setExploreMode('market');
    setActiveTab('explore');
  };

  const handleMessageUser = (targetUserId: string) => {
    startOrGetChat([targetUserId]);
    setActiveTab('messages');
  };

  const navItems: {
    id: NavTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'explore', label: 'Explore', Icon: Compass },
    { id: 'reels', label: 'Reels', Icon: Film },
    { id: 'messages', label: 'Messages', Icon: MessageCircle, badge: unreadDMs },
    { id: 'notifications', label: 'Activity', Icon: Heart, badge: unreadNotifications },
  ];

  return (
    <div className="min-h-screen watery-bg text-zinc-950 dark:text-zinc-50 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white/88 dark:bg-slate-950/85 backdrop-blur-md border-r border-sky-200/80 dark:border-sky-900/60 p-4 justify-between z-30">
        <div className="space-y-6">
          {/* Brand */}
          <div className="px-3 pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <img
                src="/assets/aistudio/_____________________________TikTok_b1222756.jfif"
                alt="KONNECT"
                className="w-8 h-8 rounded-full object-cover border border-zinc-300 dark:border-zinc-700 bg-black shrink-0"
              />
              <span className="font-brand font-extrabold text-xl">KONNECT</span>
            </button>
          </div>

          {currentUser.role === 'admin' && state.adminStudentPreview && (
            <button
              type="button"
              onClick={() => setAdminStudentPreview(false)}
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold flex items-center justify-center gap-2 hover:opacity-90 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Return to Admin Console</span>
            </button>
          )}

          {hasUpdate && (
            <button
              type="button"
              onClick={() => setUpdateModalOpen(true)}
              className="w-full px-3 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                <span>Update v{latestVersion} Ready</span>
              </span>
              <span className="text-[10px] font-mono-num opacity-90">APK</span>
            </button>
          )}

          {/* Nav Links */}
          <nav className="space-y-1">
            {navItems.map(({ id, label, Icon, badge }) => {
              const active = activeTab === id && (id !== 'explore' || exploreMode === 'posts');
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (id === 'explore') {
                      setExploreQuery('');
                      setExploreMode('posts');
                    }
                    setActiveTab(id);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm transition-colors cursor-pointer ${
                    active
                      ? 'font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50'
                      : 'font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  <span className="flex items-center gap-3.5">
                    <Icon className={`w-5 h-5 ${active ? 'text-rose-600 dark:text-rose-400' : ''}`} />
                    <span>{label}</span>
                  </span>
                  {badge ? (
                    <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-bold font-mono-num">
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}

            <button
              type="button"
              onClick={openMarket}
              className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-xl text-sm transition-colors cursor-pointer ${
                activeTab === 'explore' && exploreMode === 'market'
                  ? 'font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50'
                  : 'font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              <ShoppingBag
                className={`w-5 h-5 ${
                  activeTab === 'explore' && exploreMode === 'market'
                    ? 'text-rose-600 dark:text-rose-400'
                    : ''
                }`}
              />
              <span>School Plug</span>
            </button>

            <button
              type="button"
              onClick={() => setShopConfig({ open: true, product: 'blue_tick' })}
              className="w-full flex items-center gap-3.5 px-3 py-3 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>Boosts & MoMo Shop</span>
            </button>

            <button
              type="button"
              onClick={() => setCreateMode('post')}
              className="w-full flex items-center gap-3.5 px-3 py-3 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <PlusSquare className="w-5 h-5" />
              <span>Create</span>
            </button>

            <button
              type="button"
              onClick={() => openProfile(currentUser.id)}
              className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                activeTab === 'profile' && profileUserId === currentUser.id
                  ? 'font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50'
                  : 'font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
              }`}
            >
              <Avatar user={currentUser} size="xs" />
              <span>Profile</span>
            </button>
          </nav>
        </div>

        {/* Bottom Controls + Created by TERI */}
        <div className="space-y-1.5 pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <PWAInstallButton variant="sidebar" />
          <button
            type="button"
            onClick={() => setPermissionsOpen(true)}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            <span>Permissions & Storage</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{state.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>

          <div className="px-3 pt-2 text-[11px] text-zinc-400 dark:text-zinc-500 flex items-center justify-between">
            <span>
              Created by <span className="font-semibold text-zinc-600 dark:text-zinc-300">TERI</span>
            </span>
            <span className="font-mono-num">v{CURRENT_APP_VERSION}</span>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Top Bar (<= 52px) */}
      <header className="lg:hidden sticky top-0 z-30 h-12 px-3 bg-white/88 dark:bg-slate-950/85 backdrop-blur-md border-b border-sky-200/80 dark:border-sky-900/60 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className="flex items-center gap-2 cursor-pointer"
        >
          <img
            src="/assets/aistudio/_____________________________TikTok_b1222756.jfif"
            alt="KONNECT"
            className="w-7 h-7 rounded-full object-cover border border-zinc-300 dark:border-zinc-700 bg-black shrink-0"
          />
          <span className="font-brand font-extrabold text-base">KONNECT</span>
        </button>

        <div className="flex items-center gap-0.5">
          <PWAInstallButton variant="header" />
          {currentUser.role === 'admin' && state.adminStudentPreview && (
            <button
              type="button"
              onClick={() => setAdminStudentPreview(false)}
              className="px-2 py-1 rounded-lg bg-zinc-950 dark:bg-zinc-100 text-white dark:text-zinc-950 text-[11px] font-semibold mr-1 cursor-pointer"
            >
              Admin
            </button>
          )}
          {hasUpdate && (
            <button
              type="button"
              onClick={() => setUpdateModalOpen(true)}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-rose-600 dark:text-rose-400 cursor-pointer"
              aria-label="Update available"
            >
              <Download className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setShopConfig({ open: true, product: 'blue_tick' })}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-amber-500 cursor-pointer"
            aria-label="Boosts and MoMo Shop"
          >
            <Sparkles className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer"
            aria-label="Toggle theme"
          >
            {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notifications')}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer"
            aria-label="Activity"
          >
            <Heart className="w-5 h-5" />
            {unreadNotifications > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-600" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('messages')}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center text-zinc-700 dark:text-zinc-300 cursor-pointer"
            aria-label="Messages"
          >
            <MessageCircle className="w-5 h-5" />
            {unreadDMs > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-600" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 pb-16 lg:pb-6">
        {activeTab === 'home' && (
          <FeedView
            onOpenStory={(authorId) => setStoryAuthorId(authorId)}
            onOpenCreateStory={() => setCreateMode('story')}
            onOpenProfile={openProfile}
            onSearchTag={openSearchTag}
            onOpenMarket={openMarket}
            onOpenShop={() => setShopConfig({ open: true, product: 'blue_tick' })}
          />
        )}
        {activeTab === 'explore' && (
          <ExploreView
            initialQuery={exploreQuery}
            initialMode={exploreMode}
            onModeChange={setExploreMode}
            onOpenProfile={openProfile}
            onMessageSeller={handleMessageUser}
            onOpenBoostShop={(listingId) =>
              setShopConfig({ open: true, product: 'market_boost', listingId })
            }
          />
        )}
        {activeTab === 'reels' && <ReelsView onOpenProfile={openProfile} />}
        {activeTab === 'messages' && <MessagesView onOpenProfile={openProfile} />}
        {activeTab === 'notifications' && <NotificationsView onOpenProfile={openProfile} />}
        {activeTab === 'profile' && (
          <ProfileView
            profileUserId={profileUserId}
            onOpenProfile={openProfile}
            onMessageUser={handleMessageUser}
            onSearchTag={openSearchTag}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (<= 56px, keeps sticky total < 15% of mobile viewport) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md border-t border-sky-200/80 dark:border-sky-900/60 grid grid-cols-5 items-center">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`h-full flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'home' ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'
          }`}
          aria-label="Home"
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5">Home</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setExploreQuery('');
            setActiveTab('explore');
          }}
          className={`h-full flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'explore' ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'
          }`}
          aria-label="Explore"
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5">Explore</span>
        </button>
        <button
          type="button"
          onClick={() => setCreateMode('post')}
          className="h-full flex flex-col items-center justify-center text-zinc-700 dark:text-zinc-200 cursor-pointer"
          aria-label="Create"
        >
          <PlusSquare className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5">Create</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reels')}
          className={`h-full flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'reels' ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'
          }`}
          aria-label="Reels"
        >
          <Film className="w-5 h-5" />
          <span className="text-[10px] font-medium mt-0.5">Reels</span>
        </button>
        <button
          type="button"
          onClick={() => openProfile(currentUser.id)}
          className={`h-full flex flex-col items-center justify-center cursor-pointer ${
            activeTab === 'profile' ? 'text-rose-600 dark:text-rose-400' : 'text-zinc-500'
          }`}
          aria-label="Profile"
        >
          <Avatar user={currentUser} size="xs" />
          <span className="text-[10px] font-medium mt-0.5">Profile</span>
        </button>
      </nav>

      {/* Modals */}
      {storyAuthorId && (
        <StoryViewer
          initialAuthorId={storyAuthorId}
          onClose={() => setStoryAuthorId(null)}
          onOpenProfile={openProfile}
        />
      )}

      {createMode && (
        <CreateModal initialMode={createMode} onClose={() => setCreateMode(null)} />
      )}

      {permissionsOpen && (
        <PermissionsStorageModal onClose={() => setPermissionsOpen(false)} />
      )}

      {shopConfig?.open && (
        <KonnectShopModal
          initialProduct={shopConfig.product}
          initialListingId={shopConfig.listingId}
          onClose={() => setShopConfig(null)}
        />
      )}

      {updateModalOpen && (
        <UpdateNoticeModal onClose={() => setUpdateModalOpen(false)} />
      )}
    </div>
  );
};
