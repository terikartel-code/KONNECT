import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  BarChart3,
  Camera,
  CheckCircle2,
  Download,
  Eye,
  Flag,
  HardDrive,
  Key,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Pencil,
  Plus,
  Search,
  Shield,
  Sliders,
  Smartphone,
  Sun,
  Trash2,
  UserCheck,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { AccountStatus, GradeLevel, User } from '../../types/hallpass';
import { StorageBreakdown, formatBytes, inspectAppStorage } from '../../utils/mediaStorage';
import { formatRelativeTime } from '../../utils/time';
import { CURRENT_APP_VERSION } from '../../version';
import { Avatar } from '../common/Avatar';
import { MediaRenderer } from '../common/MediaRenderer';
import { ProfilePhotoModal } from '../common/ProfilePhotoModal';
import { VerifiedBadge } from '../common/VerifiedBadge';

type AdminTab =
  | 'overview'
  | 'verification'
  | 'users'
  | 'moderation'
  | 'broadcasts'
  | 'payments'
  | 'controls';

const PRESET_FLAIRS = [
  'Student Council',
  'Class President',
  'Varsity Captain',
  'Official Club',
  'Yearbook Editor',
  'Robotics Lead',
];

export const AdminDashboard: React.FC = () => {
  const {
    state,
    currentUser,
    toggleTheme,
    logout,
    setAdminStudentPreview,
    adminToggleVerify,
    adminSetFlair,
    adminUpdateUserStatus,
    adminUpdateUserPermissions,
    adminResetPassword,
    adminEditUser,
    adminDeleteUser,
    adminDeletePost,
    adminDeleteStory,
    adminDeleteReel,
    adminModerateConfession,
    adminDeleteConfession,
    adminResolveReport,
    adminPublishBroadcast,
    adminDeleteAnnouncement,
    adminUpdateSettings,
    adminResolvePaymentOrder,
    compactMediaStorage,
    resetDemoData,
  } = useHallPass();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [storageInfo, setStorageInfo] = useState<StorageBreakdown | null>(null);

  useEffect(() => {
    if (activeTab === 'controls') {
      void inspectAppStorage().then(setStorageInfo);
    }
  }, [activeTab]);

  // Verification tab state
  const [verifySearch, setVerifySearch] = useState('');
  const [customFlairInput, setCustomFlairInput] = useState<Record<string, string>>({});

  // Users tab state
  const [userSearch, setUserSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AccountStatus>('all');
  const [inspectUser, setInspectUser] = useState<User | null>(null);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [adminPhotoModalOpen, setAdminPhotoModalOpen] = useState(false);
  const [editForm, setEditForm] = useState<{
    fullName: string;
    username: string;
    grade: GradeLevel;
    bio: string;
    avatarUrl?: string;
    avatarColor: string;
  }>({ fullName: '', username: '', grade: 'S.4', bio: '', avatarColor: 'from-rose-500 to-orange-400' });
  const [resetPwdUser, setResetPwdUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('konnect123');

  // Moderation tab state
  const [modSubTab, setModSubTab] = useState<'reports' | 'confessions' | 'posts' | 'stories' | 'reels'>('reports');

  // Broadcasts tab state
  const [broadcastTitle, setBroadcastTitle] = useState('');
  const [broadcastBody, setBroadcastBody] = useState('');
  const [broadcastGrade, setBroadcastGrade] = useState<
    'All Classes' | 'All Grades' | 'S.1' | 'S.2' | 'S.3' | 'S.4' | 'S.5' | 'S.6'
  >('All Classes');
  const [broadcastPin, setBroadcastPin] = useState(true);

  // Controls tab state
  const [newHashtag, setNewHashtag] = useState('');

  // Payments & Updates tab state
  const [momoForm, setMomoForm] = useState({
    mtnMomoNumber: state.settings.mtnMomoNumber,
    airtelMoneyNumber: state.settings.airtelMoneyNumber,
    momoRecipientName: state.settings.momoRecipientName,
    vipBadgePriceUgx: String(state.settings.vipBadgePriceUgx),
    shoutoutPriceUgx: String(state.settings.shoutoutPriceUgx),
    marketBoostPriceUgx: String(state.settings.marketBoostPriceUgx),
  });
  const [updateForm, setUpdateForm] = useState({
    latestAppVersion: state.settings.latestAppVersion,
    apkDownloadUrl: state.settings.apkDownloadUrl,
    updateNotes: state.settings.updateNotes,
  });

  useEffect(() => {
    setMomoForm({
      mtnMomoNumber: state.settings.mtnMomoNumber,
      airtelMoneyNumber: state.settings.airtelMoneyNumber,
      momoRecipientName: state.settings.momoRecipientName,
      vipBadgePriceUgx: String(state.settings.vipBadgePriceUgx),
      shoutoutPriceUgx: String(state.settings.shoutoutPriceUgx),
      marketBoostPriceUgx: String(state.settings.marketBoostPriceUgx),
    });
    setUpdateForm({
      latestAppVersion: state.settings.latestAppVersion,
      apkDownloadUrl: state.settings.apkDownloadUrl,
      updateNotes: state.settings.updateNotes,
    });
  }, [state.settings]);

  if (!currentUser || currentUser.role !== 'admin') return null;

  const nonAdminUsers = state.users.filter((u) => u.role !== 'admin');
  const totalStudents = nonAdminUsers.filter((u) => u.role === 'student').length;
  const dailyActive = nonAdminUsers.filter((u) => u.isOnline && u.status === 'active').length + 342;
  const postsToday = state.posts.length + 18;
  const openReportsCount = state.reports.filter((r) => r.status === 'open').length;
  const pendingConfessionsCount = state.confessions.filter((c) => c.status === 'pending').length;
  const pendingPaymentsCount = state.paymentOrders.filter((o) => o.status === 'pending').length;
  const totalEarnedUgx = state.paymentOrders
    .filter((o) => o.status === 'approved')
    .reduce((sum, o) => sum + o.amountUgx, 0);
  const verifiedCount = nonAdminUsers.filter((u) => u.isVerified).length;

  const maxLikes = Math.max(...state.dailyMetrics.map((d) => d.likes), 1);

  const navItems: {
    id: AdminTab;
    label: string;
    Icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview & Analytics', Icon: BarChart3 },
    { id: 'verification', label: 'Blue Tick & Badges', Icon: BadgeCheck },
    { id: 'users', label: 'User Management', Icon: Users },
    {
      id: 'moderation',
      label: 'Moderation & Reports',
      Icon: Flag,
      badge: openReportsCount + pendingConfessionsCount,
    },
    { id: 'broadcasts', label: 'School Broadcasts', Icon: Megaphone },
    {
      id: 'payments',
      label: 'Payments & Updates',
      Icon: Wallet,
      badge: pendingPaymentsCount,
    },
    { id: 'controls', label: 'Platform Controls', Icon: Sliders },
  ];

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setEditForm({
      fullName: u.fullName,
      username: u.username,
      grade: u.grade,
      bio: u.bio,
      avatarUrl: u.avatarUrl,
      avatarColor: u.avatarColor,
    });
  };

  const handleSaveEditUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    adminEditUser(editingUser.id, editForm);
    setEditingUser(null);
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPwdUser) return;
    adminResetPassword(resetPwdUser.id, newPassword);
    setResetPwdUser(null);
  };

  const handlePublishBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastTitle.trim() || !broadcastBody.trim()) return;
    adminPublishBroadcast(broadcastTitle, broadcastBody, broadcastGrade, broadcastPin);
    setBroadcastTitle('');
    setBroadcastBody('');
  };

  const handleAddHashtag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newHashtag.trim();
    if (!clean) return;
    const formatted = clean.startsWith('#') ? clean : `#${clean}`;
    if (!state.settings.trendingHashtags.includes(formatted)) {
      adminUpdateSettings({
        trendingHashtags: [...state.settings.trendingHashtags, formatted],
      });
    }
    setNewHashtag('');
  };

  const filteredVerifyUsers = nonAdminUsers.filter((u) => {
    const q = verifySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      u.grade.toLowerCase().includes(q)
    );
  });

  const filteredTableUsers = nonAdminUsers.filter((u) => {
    if (statusFilter !== 'all' && u.status !== statusFilter) return false;
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.username.toLowerCase().includes(q) ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.studentId.toLowerCase().includes(q)
    );
  });

  const SidebarContent = () => (
    <div className="flex flex-col h-full justify-between p-4">
      <div className="space-y-6">
        <div className="px-2 pt-1 flex items-center gap-2.5">
          <img
            src="/assets/aistudio/_____________________________TikTok_b1222756.jfif"
            alt="KONNECT"
            className="w-9 h-9 rounded-full object-cover border border-zinc-300 dark:border-zinc-700 bg-black shrink-0"
          />
          <div>
            <div className="font-brand font-extrabold text-base leading-tight">KONNECT</div>
            <div className="text-xs text-zinc-500 dark:text-zinc-400">Admin Command</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAdminStudentPreview(true)}
          className="w-full px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Eye className="w-4 h-4" />
          <span>Switch to Student View</span>
        </button>

        <nav className="space-y-1">
          {navItems.map(({ id, label, Icon, badge }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveTab(id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 hover:text-zinc-950 dark:hover:text-zinc-100 font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </span>
                {badge ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold font-mono-num ${
                      active
                        ? 'bg-rose-500 text-white'
                        : 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-4 border-t border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          {state.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>{state.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
        <div className="px-3 pt-2 text-[11px] text-zinc-400">
          Created by <span className="font-semibold text-zinc-700 dark:text-zinc-300">TERI</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen watery-bg text-zinc-950 dark:text-zinc-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 fixed inset-y-0 left-0 bg-white/88 dark:bg-slate-950/85 backdrop-blur-md border-r border-sky-200/80 dark:border-sky-900/60 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />
          <div className="relative w-72 max-w-[82vw] bg-white dark:bg-zinc-900 h-full z-10 border-r border-zinc-200 dark:border-zinc-800">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 px-4 sm:px-6 bg-white/88 dark:bg-slate-950/85 backdrop-blur-md border-b border-sky-200/80 dark:border-sky-900/60 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl border border-zinc-200 dark:border-zinc-800 flex items-center justify-center cursor-pointer"
              aria-label="Open admin menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-zinc-500">TERI Administration</span>
              <span className="text-zinc-400" aria-hidden="true">
                /
              </span>
              <span className="font-semibold truncate">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAdminStudentPreview(true)}
              className="lg:hidden px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
            >
              Student View
            </button>
            <span className="hidden sm:inline text-xs text-zinc-500 font-mono-num">
              @{currentUser.username}
            </span>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* 1. OVERVIEW & ANALYTICS */}
          {activeTab === 'overview' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs text-zinc-500">Total Students</div>
                  <div className="font-display font-bold text-2xl mt-1 font-mono-num">
                    {totalStudents}
                  </div>
                  <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                    Active campus roster
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs text-zinc-500">Daily Active Users</div>
                  <div className="font-display font-bold text-2xl mt-1 font-mono-num">
                    {dailyActive}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Past 24 hours</div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs text-zinc-500">Posts Today</div>
                  <div className="font-display font-bold text-2xl mt-1 font-mono-num">
                    {postsToday}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Photos, carousels & reels</div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs text-zinc-500">Open Reports</div>
                  <div
                    className={`font-display font-bold text-2xl mt-1 font-mono-num ${
                      openReportsCount > 0
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-emerald-600'
                    }`}
                  >
                    {openReportsCount}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('moderation')}
                    className="text-xs text-rose-600 dark:text-rose-400 hover:underline mt-1 cursor-pointer"
                  >
                    Review queue
                  </button>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs text-zinc-500">Verified Accounts</div>
                  <div className="font-display font-bold text-2xl mt-1 font-mono-num text-sky-600 dark:text-sky-400">
                    {verifiedCount}
                  </div>
                  <div className="text-xs text-zinc-500 mt-1">Blue Tick holders</div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* 7-Day Engagement Chart */}
                <div className="lg:col-span-8 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <h2 className="font-display font-bold text-base">
                        7-Day Campus Engagement
                      </h2>
                      <p className="text-xs text-zinc-500">
                        Daily likes, posts, and active student sessions
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-zinc-500">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                        Likes
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-sm bg-zinc-800 dark:bg-zinc-200" />
                        Active Users
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-52 pt-4 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                    {state.dailyMetrics.map((d) => {
                      const likeHeight = Math.max(12, Math.round((d.likes / maxLikes) * 145));
                      const userHeight = Math.max(10, Math.round((d.activeUsers / maxLikes) * 145));
                      return (
                        <div key={d.day} className="flex flex-col items-center justify-end h-full">
                          <div className="text-[11px] font-mono-num text-zinc-500 mb-1">
                            {d.likes}
                          </div>
                          <div className="w-full flex items-end justify-center gap-1">
                            <div
                              style={{ height: `${likeHeight}px` }}
                              className="w-4 sm:w-5 rounded-t-md bg-rose-500 transition-all"
                              title={`${d.day}: ${d.likes} likes`}
                            />
                            <div
                              style={{ height: `${userHeight}px` }}
                              className="w-3 sm:w-4 rounded-t-md bg-zinc-800 dark:bg-zinc-200 transition-all"
                              title={`${d.day}: ${d.activeUsers} active users`}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-7 gap-2 sm:gap-4 text-center pt-2">
                    {state.dailyMetrics.map((d) => (
                      <div key={d.day}>
                        <div className="text-xs font-semibold">{d.day}</div>
                        <div className="text-[11px] text-zinc-500 font-mono-num">
                          {d.posts} posts
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Top Trending Hashtags */}
                <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 flex flex-col justify-between">
                  <div>
                    <h2 className="font-display font-bold text-base mb-1">
                      Top Trending Hashtags
                    </h2>
                    <p className="text-xs text-zinc-500 mb-4">
                      Featured topics across Explore & Feed
                    </p>
                    <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                      {state.settings.trendingHashtags.map((tag, i) => {
                        const count = state.posts.filter((p) =>
                          p.hashtags.some((h) => h.toLowerCase() === tag.toLowerCase())
                        ).length;
                        return (
                          <div
                            key={tag}
                            className="py-2.5 flex items-center justify-between text-sm"
                          >
                            <div>
                              <span className="text-xs font-mono-num text-zinc-400 mr-2">
                                0{i + 1}
                              </span>
                              <span className="font-semibold">{tag}</span>
                            </div>
                            <span className="text-xs font-mono-num text-zinc-500">
                              {count} posts
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('controls')}
                    className="mt-4 w-full py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    Manage Trending Topics
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 2. BLUE TICK & BADGE MANAGEMENT */}
          {activeTab === 'verification' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-lg">Blue Tick & Badge Control</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Grant or revoke verified Blue Ticks and assign custom high school flair badges.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={verifySearch}
                    onChange={(e) => setVerifySearch(e.target.value)}
                    placeholder="Search student or club..."
                    className="w-full h-10 pl-10 pr-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                </div>
              </div>

              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
                {filteredVerifyUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar user={u} size="md" />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm flex items-center gap-1.5">
                          <span className="truncate">{u.fullName}</span>
                          {u.isVerified && <VerifiedBadge size="sm" />}
                        </div>
                        <div className="text-xs text-zinc-500">
                          @{u.username} · {u.classYearLabel}
                          {u.flairBadge ? ` · ${u.flairBadge}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Flair Selector */}
                      <select
                        value={u.flairBadge || ''}
                        onChange={(e) => adminSetFlair(u.id, e.target.value)}
                        className="h-9 px-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                        aria-label={`Assign flair for ${u.username}`}
                      >
                        <option value="">No Flair Badge</option>
                        {PRESET_FLAIRS.map((fl) => (
                          <option key={fl} value={fl}>
                            {fl}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={customFlairInput[u.id] ?? ''}
                          onChange={(e) =>
                            setCustomFlairInput((prev) => ({
                              ...prev,
                              [u.id]: e.target.value,
                            }))
                          }
                          placeholder="Custom flair..."
                          className="h-9 w-28 px-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = customFlairInput[u.id] || '';
                            adminSetFlair(u.id, val);
                            setCustomFlairInput((prev) => ({ ...prev, [u.id]: '' }));
                          }}
                          className="h-9 px-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          Set
                        </button>
                      </div>

                      {/* 1-Click Blue Tick Toggle */}
                      <button
                        type="button"
                        onClick={() => adminToggleVerify(u.id)}
                        className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          u.isVerified
                            ? 'bg-sky-600 text-white hover:bg-sky-700'
                            : 'border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>{u.isVerified ? 'Verified (Toggle Off)' : 'Grant Blue Tick'}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. USER MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
                  {(['all', 'active', 'suspended', 'banned'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                        statusFilter === st
                          ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                          : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, @handle, ID..."
                    className="w-full h-10 pl-10 pr-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                </div>
              </div>

              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500">
                      <th className="py-3 px-4 font-semibold">Account</th>
                      <th className="py-3 px-4 font-semibold">Grade / ID</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Warnings</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-sm">
                    {filteredTableUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar user={u} size="sm" />
                            <div>
                              <div className="font-semibold flex items-center gap-1">
                                <span>{u.fullName}</span>
                                {u.isVerified && <VerifiedBadge size="xs" />}
                              </div>
                              <div className="text-xs text-zinc-500">@{u.username}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs">
                          <div className="font-medium">{u.classYearLabel}</div>
                          {u.studentId && (
                            <div className="text-zinc-500 font-mono-num">{u.studentId}</div>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs font-semibold capitalize inline-flex items-center gap-1 ${
                              u.status === 'active'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : u.status === 'suspended'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {u.status === 'active' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            )}
                            {u.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-num text-xs">
                          {u.warningCount}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => setInspectUser(u)}
                              className="px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(u)}
                              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                              title="Edit user info"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetPwdUser(u);
                                setNewPassword('konnect123');
                              }}
                              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                              title="Reset password"
                            >
                              <Key className="w-3.5 h-3.5" />
                            </button>
                            {u.status === 'active' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => adminUpdateUserStatus(u.id, 'suspended')}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:opacity-90 cursor-pointer"
                                >
                                  Suspend
                                </button>
                                <button
                                  type="button"
                                  onClick={() => adminUpdateUserStatus(u.id, 'banned')}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-semibold hover:opacity-90 cursor-pointer"
                                >
                                  Ban
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => adminUpdateUserStatus(u.id, 'active')}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Restore</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => adminDeleteUser(u.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              title="Delete account"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. CONTENT MODERATION & REPORTS QUEUE */}
          {activeTab === 'moderation' && (
            <div className="space-y-4">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setModSubTab('reports')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    modSubTab === 'reports'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-500'
                  }`}
                >
                  Reports Queue ({openReportsCount} open)
                </button>
                <button
                  type="button"
                  onClick={() => setModSubTab('confessions')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    modSubTab === 'confessions'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-500'
                  }`}
                >
                  Confessions Queue ({pendingConfessionsCount} pending)
                </button>
                <button
                  type="button"
                  onClick={() => setModSubTab('posts')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    modSubTab === 'posts'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-500'
                  }`}
                >
                  All Posts ({state.posts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModSubTab('stories')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    modSubTab === 'stories'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-500'
                  }`}
                >
                  Stories ({state.stories.length})
                </button>
                <button
                  type="button"
                  onClick={() => setModSubTab('reels')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    modSubTab === 'reels'
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                      : 'text-zinc-500'
                  }`}
                >
                  Reels ({state.reels.length})
                </button>
              </div>

              {modSubTab === 'reports' && (
                <div className="space-y-3">
                  {state.reports.length === 0 ? (
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-500">
                      No reports in the queue.
                    </div>
                  ) : (
                    state.reports.map((rep) => {
                      const reporter = state.users.find((u) => u.id === rep.reporterId);
                      const offender = state.users.find((u) => u.id === rep.targetAuthorId);
                      return (
                        <div
                          key={rep.id}
                          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 text-xs">
                              <span
                                className={`font-semibold uppercase tracking-wide ${
                                  rep.status === 'open'
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-emerald-600 dark:text-emerald-400'
                                }`}
                              >
                                {rep.status}
                              </span>
                              <span className="text-zinc-400">·</span>
                              <span className="font-semibold capitalize">{rep.targetType}</span>
                              <span className="text-zinc-400">·</span>
                              <span className="text-zinc-500">
                                Reported by @{reporter?.username || 'student'} ·{' '}
                                {formatRelativeTime(rep.createdAt)}
                              </span>
                            </div>
                            {offender && (
                              <span className="text-xs text-zinc-500">
                                Author: <strong className="text-zinc-800 dark:text-zinc-200">@{offender.username}</strong>
                              </span>
                            )}
                          </div>

                          <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3 text-sm space-y-1">
                            <div className="text-xs font-semibold text-zinc-500">
                              Reason: {rep.reason}
                            </div>
                            <p className="text-zinc-800 dark:text-zinc-200">
                              "{rep.contentSnapshot}"
                            </p>
                          </div>

                          {rep.status === 'open' ? (
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => adminResolveReport(rep.id, 'delete_content')}
                                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                Delete Content
                              </button>
                              <button
                                type="button"
                                onClick={() => adminResolveReport(rep.id, 'warn_user')}
                                className="px-3.5 py-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                              >
                                Issue Official Warning
                              </button>
                              <button
                                type="button"
                                onClick={() => adminResolveReport(rep.id, 'ban_user')}
                                className="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold cursor-pointer"
                              >
                                Ban Offender
                              </button>
                              <button
                                type="button"
                                onClick={() => adminResolveReport(rep.id, 'dismiss')}
                                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                              >
                                Dismiss Report
                              </button>
                            </div>
                          ) : (
                            <div className="text-xs text-zinc-500">
                              Resolution: <span className="capitalize font-medium">{rep.resolutionNote}</span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {modSubTab === 'confessions' && (
                <div className="space-y-3">
                  {state.confessions.length === 0 ? (
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-10 text-center text-sm text-zinc-500">
                      No confessions or Q&A submissions yet.
                    </div>
                  ) : (
                    [...state.confessions]
                      .sort((a, b) => {
                        if (a.status === 'pending' && b.status !== 'pending') return -1;
                        if (a.status !== 'pending' && b.status === 'pending') return 1;
                        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                      })
                      .map((c) => {
                        const author = state.users.find((u) => u.id === c.authorId);
                        return (
                          <div
                            key={c.id}
                            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 sm:p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`font-semibold uppercase tracking-wide ${
                                    c.status === 'pending'
                                      ? 'text-amber-600 dark:text-amber-400'
                                      : c.status === 'approved'
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {c.status}
                                </span>
                                <span className="text-zinc-400">·</span>
                                <span className="font-semibold uppercase">
                                  {c.kind === 'qa' ? 'Campus Q&A' : 'Confession'}
                                </span>
                                <span className="text-zinc-400">·</span>
                                <span className="text-zinc-500">{c.topic}</span>
                                <span className="text-zinc-400">·</span>
                                <span className="text-zinc-500">
                                  Alias: <strong className="text-zinc-800 dark:text-zinc-200">{c.alias}</strong>
                                </span>
                              </div>
                              <span className="text-zinc-500">
                                Real Author:{' '}
                                <strong className="text-zinc-800 dark:text-zinc-200">
                                  @{author?.username || c.authorId}
                                </strong>{' '}
                                · {formatRelativeTime(c.createdAt)}
                              </span>
                            </div>

                            <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3 text-sm text-zinc-900 dark:text-zinc-100">
                              {c.text}
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {c.status !== 'approved' && (
                                <button
                                  type="button"
                                  onClick={() => adminModerateConfession(c.id, 'approved')}
                                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                                >
                                  Approve & Publish
                                </button>
                              )}
                              {c.status !== 'rejected' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    adminModerateConfession(
                                      c.id,
                                      'rejected',
                                      'Does not meet campus posting guidelines.'
                                    )
                                  }
                                  className="px-3.5 py-2 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer"
                                >
                                  Reject
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => adminDeleteConfession(c.id)}
                                className="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              )}

              {modSubTab === 'posts' && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {state.posts.map((p) => {
                    const author = state.users.find((u) => u.id === p.authorId);
                    return (
                      <div
                        key={p.id}
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden flex flex-col justify-between"
                      >
                        <div className="aspect-[4/3] bg-zinc-100 dark:bg-zinc-950">
                          <MediaRenderer media={p.media[0]} />
                        </div>
                        <div className="p-4 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold">@{author?.username}</span>
                            <span className="text-zinc-500">{p.category}</span>
                          </div>
                          <p className="text-xs text-zinc-600 dark:text-zinc-300 line-clamp-2">
                            {p.caption}
                          </p>
                          <button
                            type="button"
                            onClick={() => adminDeletePost(p.id)}
                            className="w-full py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-100 dark:hover:bg-rose-950/70 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove Post</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {modSubTab === 'stories' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {state.stories.map((s) => {
                    const author = state.users.find((u) => u.id === s.authorId);
                    return (
                      <div
                        key={s.id}
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden"
                      >
                        <div className="aspect-[9/14] relative">
                          <MediaRenderer media={s.media} />
                        </div>
                        <div className="p-3 space-y-2">
                          <div className="text-xs font-semibold truncate">@{author?.username}</div>
                          <button
                            type="button"
                            onClick={() => adminDeleteStory(s.id)}
                            className="w-full py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs font-semibold cursor-pointer"
                          >
                            Delete Story
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {modSubTab === 'reels' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {state.reels.map((r) => {
                    const author = state.users.find((u) => u.id === r.authorId);
                    return (
                      <div
                        key={r.id}
                        className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden"
                      >
                        <div className="aspect-[9/14] relative">
                          <MediaRenderer media={r.media} />
                        </div>
                        <div className="p-3 space-y-2">
                          <div className="text-xs font-semibold truncate">@{author?.username}</div>
                          <p className="text-xs text-zinc-500 line-clamp-1">{r.caption}</p>
                          <button
                            type="button"
                            onClick={() => adminDeleteReel(r.id)}
                            className="w-full py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-600 text-xs font-semibold cursor-pointer"
                          >
                            Delete Reel
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 5. SCHOOL-WIDE BROADCASTS & ANNOUNCEMENTS */}
          {activeTab === 'broadcasts' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={handlePublishBroadcast}
                className="lg:col-span-5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4 h-fit"
              >
                <h2 className="font-display font-bold text-base">Compose School Broadcast</h2>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Announcement Title
                  </label>
                  <input
                    type="text"
                    required
                    value={broadcastTitle}
                    onChange={(e) => setBroadcastTitle(e.target.value)}
                    placeholder="e.g. Early Dismissal Schedule"
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Target Class
                  </label>
                  <select
                    value={broadcastGrade}
                    onChange={(e) =>
                      setBroadcastGrade(
                        e.target.value as
                          | 'All Classes'
                          | 'All Grades'
                          | 'S.1'
                          | 'S.2'
                          | 'S.3'
                          | 'S.4'
                          | 'S.5'
                          | 'S.6'
                      )
                    }
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  >
                    <option value="All Classes">All Classes</option>
                    <option value="S.1">S.1 Only</option>
                    <option value="S.2">S.2 Only</option>
                    <option value="S.3">S.3 Only</option>
                    <option value="S.4">S.4 Only</option>
                    <option value="S.5">S.5 Only</option>
                    <option value="S.6">S.6 Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={broadcastBody}
                    onChange={(e) => setBroadcastBody(e.target.value)}
                    placeholder="Write official school update..."
                    className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
                  />
                </div>
                <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={broadcastPin}
                    onChange={(e) => setBroadcastPin(e.target.checked)}
                    className="w-4 h-4 accent-rose-600"
                  />
                  <span>Pin banner to Student Home Feed</span>
                </label>
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold cursor-pointer"
                >
                  Publish Broadcast
                </button>
              </form>

              <div className="lg:col-span-7 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-3">
                <h2 className="font-display font-bold text-base">Active Announcements</h2>
                {state.announcements.length === 0 ? (
                  <p className="text-sm text-zinc-500 py-6">No active broadcasts.</p>
                ) : (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {state.announcements.map((a) => (
                      <div key={a.id} className="py-3.5 flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="text-xs text-rose-600 dark:text-rose-400 font-semibold">
                            {a.targetGrade} · {a.pinned ? 'Pinned in Feed' : 'Notification Only'} ·{' '}
                            {formatRelativeTime(a.createdAt)}
                          </div>
                          <div className="font-semibold text-sm">{a.title}</div>
                          <p className="text-sm text-zinc-600 dark:text-zinc-300">{a.body}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => adminDeleteAnnouncement(a.id)}
                          className="p-2 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                          title="Delete announcement"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 6. PLATFORM & FEATURE CONTROLS */}
          {activeTab === 'controls' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4">
                <h2 className="font-display font-bold text-base">App-Wide Feature Controls</h2>
                <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {[
                    {
                      key: 'allowStoryReplies' as const,
                      title: 'Allow Story Replies',
                      desc: 'Let students send DM replies directly from Stories.',
                    },
                    {
                      key: 'allowGroupDMs' as const,
                      title: 'Allow Group DMs',
                      desc: 'Allow students to create multi-member study & club group chats.',
                    },
                    {
                      key: 'allowVoiceVideoCalls' as const,
                      title: 'Allow Voice & Video Calls',
                      desc: 'Enable 1-on-1 and group audio/video calls across KONNECT.',
                    },
                    {
                      key: 'allowVoiceNotes' as const,
                      title: 'Allow Voice Notes in DMs',
                      desc: 'Allow students to record and send audio voice memos in chat.',
                    },
                    {
                      key: 'allowDisappearingDMs' as const,
                      title: 'Allow 24h Disappearing Messages',
                      desc: 'Let students toggle 24-hour auto-expiring chats in personal DMs.',
                    },
                    {
                      key: 'signupsOpen' as const,
                      title: 'New Student Signups Open',
                      desc: 'Allow new students to register via the KONNECT Sign Up form.',
                    },
                    {
                      key: 'maintenanceMode' as const,
                      title: 'Maintenance Mode',
                      desc: 'Temporarily pause student feed access while Admin remains active.',
                    },
                  ].map((item) => {
                    const enabled = state.settings[item.key];
                    return (
                      <div
                        key={item.key}
                        className="py-3.5 flex items-center justify-between gap-4"
                      >
                        <div>
                          <div className="text-sm font-semibold">{item.title}</div>
                          <div className="text-xs text-zinc-500 mt-0.5">{item.desc}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            adminUpdateSettings({ [item.key]: !enabled })
                          }
                          className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                            enabled ? 'bg-rose-600' : 'bg-zinc-300 dark:bg-zinc-700'
                          }`}
                          aria-label={`Toggle ${item.title}`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full bg-white transition-transform ${
                              enabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-5">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-rose-500" />
                      <span>System Storage & Media Vault</span>
                    </h2>
                    <span className="text-xs text-zinc-500 font-mono-num">
                      {state.calls.length} call logs
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3">
                      <div className="text-xs text-zinc-500">App State (localStorage)</div>
                      <div className="font-display font-bold text-lg font-mono-num mt-0.5">
                        {storageInfo ? formatBytes(storageInfo.localStateBytes) : '—'}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3">
                      <div className="text-xs text-zinc-500">Media Vault (IndexedDB)</div>
                      <div className="font-display font-bold text-lg font-mono-num mt-0.5">
                        {storageInfo ? formatBytes(storageInfo.vaultBytes) : '—'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await compactMediaStorage();
                      const next = await inspectAppStorage();
                      setStorageInfo(next);
                    }}
                    className="w-full py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-xs font-semibold cursor-pointer"
                  >
                    Compact Media Cache & Purge Expired Messages
                  </button>
                </div>

                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4">
                  <h2 className="font-display font-bold text-base">
                    Manage Featured & Trending Hashtags
                  </h2>
                  <form onSubmit={handleAddHashtag} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newHashtag}
                      onChange={(e) => setNewHashtag(e.target.value)}
                      placeholder="#Homecoming2026"
                      className="flex-1 h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </form>

                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {state.settings.trendingHashtags.map((tag) => (
                      <div
                        key={tag}
                        className="py-2.5 flex items-center justify-between text-sm"
                      >
                        <span className="font-semibold">{tag}</span>
                        <button
                          type="button"
                          onClick={() =>
                            adminUpdateSettings({
                              trendingHashtags: state.settings.trendingHashtags.filter(
                                (t) => t !== tag
                              ),
                            })
                          }
                          className="text-xs text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                    <div className="text-xs text-zinc-500">
                      Restore initial campus database defaults
                    </div>
                    <button
                      type="button"
                      onClick={resetDemoData}
                      className="px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Reset Campus Data
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 6. PAYMENTS & APP UPDATES */}
          {activeTab === 'payments' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl font-bold">
                  Mobile Money & App Updates
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Confirm student MTN MoMo / Airtel Money payments and push APK updates to phones.
                </p>
              </div>

              {/* Revenue Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs font-medium text-zinc-500">Total Earned</div>
                  <div className="font-mono-num text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                    UGX {totalEarnedUgx.toLocaleString()}
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs font-medium text-zinc-500">Pending Confirmation</div>
                  <div className="font-mono-num text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                    {pendingPaymentsCount}
                  </div>
                </div>
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs font-medium text-zinc-500">Current App Build</div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    v{CURRENT_APP_VERSION}
                  </div>
                </div>
              </div>

              {/* Pending Orders Queue */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
                  <h2 className="font-display font-bold text-base">
                    MTN MoMo & Airtel Money Orders
                  </h2>
                  <span className="text-xs text-zinc-500 font-mono-num">
                    {state.paymentOrders.length} total
                  </span>
                </div>
                {state.paymentOrders.length === 0 ? (
                  <div className="p-8 text-center text-sm text-zinc-500">
                    No Mobile Money orders submitted yet. Students can pay via Boosts & MoMo Shop.
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                    {[...state.paymentOrders]
                      .sort((a, b) => {
                        if (a.status === 'pending' && b.status !== 'pending') return -1;
                        if (a.status !== 'pending' && b.status === 'pending') return 1;
                        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                      })
                      .map((ord) => {
                        const buyer = state.users.find((u) => u.id === ord.buyerId);
                        return (
                          <div
                            key={ord.id}
                            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
                                <span>{buyer ? `@${buyer.username}` : ord.buyerId}</span>
                                <span className="text-zinc-400">·</span>
                                <span className="capitalize">
                                  {ord.productType.replace('_', ' ')}
                                </span>
                                <span className="font-mono-num text-rose-600 dark:text-rose-400">
                                  UGX {ord.amountUgx.toLocaleString()}
                                </span>
                              </div>
                              <div className="text-xs text-zinc-500 font-mono-num">
                                {ord.provider === 'mtn_momo' ? 'MTN MoMo' : 'Airtel Money'} · TX:{' '}
                                <span className="text-zinc-900 dark:text-zinc-100 font-semibold">
                                  {ord.transactionId}
                                </span>{' '}
                                · Phone: {ord.senderPhone} · {formatRelativeTime(ord.createdAt)}
                              </div>
                              {ord.details && (
                                <p className="text-xs text-zinc-600 dark:text-zinc-300">
                                  Details: &ldquo;{ord.details}&rdquo;
                                </p>
                              )}
                            </div>

                            {ord.status === 'pending' ? (
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => adminResolvePaymentOrder(ord.id, 'approved')}
                                  className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Approve & Unlock</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    adminResolvePaymentOrder(
                                      ord.id,
                                      'rejected',
                                      'Transaction ID not received yet'
                                    )
                                  }
                                  className="h-9 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 text-rose-600 text-xs font-semibold inline-flex items-center gap-1 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                              </div>
                            ) : (
                              <span
                                className={`text-xs font-semibold capitalize shrink-0 ${
                                  ord.status === 'approved'
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }`}
                              >
                                {ord.status}
                              </span>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Mobile Money Numbers & Prices */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    adminUpdateSettings({
                      mtnMomoNumber: momoForm.mtnMomoNumber.trim(),
                      airtelMoneyNumber: momoForm.airtelMoneyNumber.trim(),
                      momoRecipientName: momoForm.momoRecipientName.trim() || 'TERI KONNECT',
                      vipBadgePriceUgx: parseInt(momoForm.vipBadgePriceUgx, 10) || 2000,
                      shoutoutPriceUgx: parseInt(momoForm.shoutoutPriceUgx, 10) || 3000,
                      marketBoostPriceUgx: parseInt(momoForm.marketBoostPriceUgx, 10) || 2000,
                    });
                  }}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-amber-500" />
                    <h2 className="font-display font-bold text-base">
                      Uganda Mobile Money Setup
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">
                        MTN MoMo Number
                      </label>
                      <input
                        type="text"
                        value={momoForm.mtnMomoNumber}
                        onChange={(e) =>
                          setMomoForm((f) => ({ ...f, mtnMomoNumber: e.target.value }))
                        }
                        placeholder="e.g. 0772 123 456"
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">
                        Airtel Money Number
                      </label>
                      <input
                        type="text"
                        value={momoForm.airtelMoneyNumber}
                        onChange={(e) =>
                          setMomoForm((f) => ({ ...f, airtelMoneyNumber: e.target.value }))
                        }
                        placeholder="e.g. 0752 123 456"
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">
                      Registered Account Name (Shown to Students)
                    </label>
                    <input
                      type="text"
                      value={momoForm.momoRecipientName}
                      onChange={(e) =>
                        setMomoForm((f) => ({ ...f, momoRecipientName: e.target.value }))
                      }
                      placeholder="TERI KONNECT"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">
                        VIP / Tick (UGX)
                      </label>
                      <input
                        type="number"
                        min={500}
                        step={500}
                        value={momoForm.vipBadgePriceUgx}
                        onChange={(e) =>
                          setMomoForm((f) => ({ ...f, vipBadgePriceUgx: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">
                        Shoutout (UGX)
                      </label>
                      <input
                        type="number"
                        min={500}
                        step={500}
                        value={momoForm.shoutoutPriceUgx}
                        onChange={(e) =>
                          setMomoForm((f) => ({ ...f, shoutoutPriceUgx: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">
                        Boost (UGX)
                      </label>
                      <input
                        type="number"
                        min={500}
                        step={500}
                        value={momoForm.marketBoostPriceUgx}
                        onChange={(e) =>
                          setMomoForm((f) => ({ ...f, marketBoostPriceUgx: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-semibold cursor-pointer"
                  >
                    Save MoMo Numbers & Prices
                  </button>
                </form>

                {/* Publish APK App Update */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    adminUpdateSettings({
                      latestAppVersion: updateForm.latestAppVersion.trim() || CURRENT_APP_VERSION,
                      apkDownloadUrl: updateForm.apkDownloadUrl.trim(),
                      updateNotes: updateForm.updateNotes.trim(),
                    });
                  }}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-rose-500" />
                    <h2 className="font-display font-bold text-base">
                      Push In-App APK Update Notice
                    </h2>
                  </div>

                  <p className="text-xs text-zinc-500 leading-relaxed">
                    When you raise the Latest Version above{' '}
                    <span className="font-mono-num font-semibold">v{CURRENT_APP_VERSION}</span>,
                    students on older APKs immediately see an Update button linking to your new APK.
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">
                      Latest App Version
                    </label>
                    <input
                      type="text"
                      value={updateForm.latestAppVersion}
                      onChange={(e) =>
                        setUpdateForm((f) => ({ ...f, latestAppVersion: e.target.value }))
                      }
                      placeholder="e.g. 1.2.0"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">
                      APK Download Link (GitHub Release / Google Drive)
                    </label>
                    <input
                      type="url"
                      value={updateForm.apkDownloadUrl}
                      onChange={(e) =>
                        setUpdateForm((f) => ({ ...f, apkDownloadUrl: e.target.value }))
                      }
                      placeholder="https://github.com/.../releases/latest/download/Konnect.apk"
                      className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-500 mb-1">
                      What&apos;s New Notes
                    </label>
                    <textarea
                      rows={2}
                      maxLength={300}
                      value={updateForm.updateNotes}
                      onChange={(e) =>
                        setUpdateForm((f) => ({ ...f, updateNotes: e.target.value }))
                      }
                      placeholder="New School Plug marketplace & Mobile Money boosts!"
                      className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Publish Update Notice
                  </button>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Inspect User Modal */}
      {inspectUser && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Student Account Details</h3>
              <button
                type="button"
                onClick={() => setInspectUser(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-3.5">
              <Avatar user={inspectUser} size="lg" />
              <div>
                <div className="font-bold flex items-center gap-1.5">
                  <span>{inspectUser.fullName}</span>
                  {inspectUser.isVerified && <VerifiedBadge size="sm" />}
                </div>
                <div className="text-xs text-zinc-500">
                  @{inspectUser.username} · {inspectUser.email}
                </div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  {inspectUser.classYearLabel}
                  {inspectUser.studentId ? ` · ID: ${inspectUser.studentId}` : ''}
                </div>
              </div>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">{inspectUser.bio}</p>
            <div className="grid grid-cols-3 gap-2 text-center bg-zinc-50 dark:bg-zinc-950 rounded-xl p-3 text-xs">
              <div>
                <div className="font-bold font-mono-num">
                  {state.posts.filter((p) => p.authorId === inspectUser.id).length}
                </div>
                <div className="text-zinc-500">Posts</div>
              </div>
              <div>
                <div className="font-bold font-mono-num">{inspectUser.followers.length}</div>
                <div className="text-zinc-500">Followers</div>
              </div>
              <div>
                <div className="font-bold font-mono-num">{inspectUser.warningCount}</div>
                <div className="text-zinc-500">Warnings</div>
              </div>
            </div>

            {(() => {
              const liveUser = state.users.find((u) => u.id === inspectUser.id) || inspectUser;
              return (
                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                  <div className="text-xs font-semibold text-zinc-500">
                    Account Capability Permissions
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { key: 'canPost', label: 'Can Post' },
                        { key: 'canDM', label: 'Can DM' },
                        { key: 'canCall', label: 'Can Call' },
                      ] as const
                    ).map((perm) => {
                      const active = liveUser.permissions[perm.key];
                      return (
                        <button
                          key={perm.key}
                          type="button"
                          onClick={() =>
                            adminUpdateUserPermissions(liveUser.id, {
                              [perm.key]: !active,
                            })
                          }
                          className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                            active
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              : 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {perm.label}: {active ? 'On' : 'Off'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditUser}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl space-y-3.5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <h3 className="font-display font-bold text-base">Edit User Info</h3>
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-3.5">
              <Avatar
                user={{
                  fullName: editForm.fullName || editingUser.fullName,
                  username: editForm.username || editingUser.username,
                  avatarUrl: editForm.avatarUrl,
                  avatarColor: editForm.avatarColor,
                  isOnline: editingUser.isOnline,
                }}
                size="lg"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdminPhotoModalOpen(true)}
                  className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{editForm.avatarUrl ? 'Change Photo' : 'Add Photo'}</span>
                </button>
                {editForm.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setEditForm((f) => ({ ...f, avatarUrl: undefined }))}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Full Name</label>
              <input
                type="text"
                value={editForm.fullName}
                onChange={(e) => setEditForm((f) => ({ ...f, fullName: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Username</label>
              <input
                type="text"
                value={editForm.username}
                onChange={(e) => setEditForm((f) => ({ ...f, username: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Class</label>
              <select
                value={editForm.grade}
                onChange={(e) =>
                  setEditForm((f) => ({ ...f, grade: e.target.value as GradeLevel }))
                }
                className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
              >
                <option value="S.1">S.1 (Senior 1)</option>
                <option value="S.2">S.2 (Senior 2)</option>
                <option value="S.3">S.3 (Senior 3)</option>
                <option value="S.4">S.4 (Senior 4)</option>
                <option value="S.5">S.5 (Senior 5)</option>
                <option value="S.6">S.6 (Senior 6)</option>
                <option value="Official Club">Official Club</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-500 mb-1">Bio</label>
              <textarea
                rows={2}
                value={editForm.bio}
                onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
                className="w-full p-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm resize-none"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingUser(null)}
                className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetPwdUser && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleResetPassword}
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 shadow-xl space-y-4"
          >
            <h3 className="font-display font-bold text-base">
              Reset Password for @{resetPwdUser.username}
            </h3>
            <input
              type="text"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono-num"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetPwdUser(null)}
                className="px-4 py-2 rounded-xl text-sm text-zinc-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold cursor-pointer"
              >
                Reset Password
              </button>
            </div>
          </form>
        </div>
      )}
      {/* Admin User Profile Photo Modal */}
      {editingUser && adminPhotoModalOpen && (
        <ProfilePhotoModal
          title={
            editForm.avatarUrl
              ? `Change Photo for @${editingUser.username}`
              : `Add Photo for @${editingUser.username}`
          }
          fullName={editForm.fullName || editingUser.fullName}
          username={editForm.username || editingUser.username}
          initialAvatarUrl={editForm.avatarUrl}
          initialAvatarColor={editForm.avatarColor}
          onSave={({ avatarUrl, avatarColor }) => {
            setEditForm((f) => ({ ...f, avatarUrl, avatarColor }));
            setAdminPhotoModalOpen(false);
          }}
          onClose={() => setAdminPhotoModalOpen(false)}
        />
      )}
    </div>
  );
};
