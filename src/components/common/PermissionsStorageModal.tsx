import React, { useEffect, useState } from 'react';
import {
  Bell,
  Camera,
  Download,
  HardDrive,
  Lock,
  MapPin,
  Mic,
  Shield,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import {
  BrowserPermissionState,
  StorageBreakdown,
  formatBytes,
  inspectAppStorage,
  queryBrowserPermission,
} from '../../utils/mediaStorage';
import { Avatar } from './Avatar';

interface PermissionsStorageModalProps {
  initialTab?: 'device' | 'privacy' | 'storage';
  onClose: () => void;
}

export const PermissionsStorageModal: React.FC<PermissionsStorageModalProps> = ({
  initialTab = 'device',
  onClose,
}) => {
  const {
    state,
    currentUser,
    updateUserPermissions,
    toggleBlockUser,
    compactMediaStorage,
    showToast,
  } = useHallPass();

  const [tab, setTab] = useState<'device' | 'privacy' | 'storage'>(initialTab);
  const [camPerm, setCamPerm] = useState<BrowserPermissionState>('prompt');
  const [micPerm, setMicPerm] = useState<BrowserPermissionState>('prompt');
  const [notifPerm, setNotifPerm] = useState<BrowserPermissionState>('prompt');
  const [geoPerm, setGeoPerm] = useState<BrowserPermissionState>('prompt');
  const [campusCoords, setCampusCoords] = useState<string | null>(null);
  const [storage, setStorage] = useState<StorageBreakdown | null>(null);

  const refreshPermissionsAndStorage = async () => {
    const [c, m, n, g, st] = await Promise.all([
      queryBrowserPermission('camera'),
      queryBrowserPermission('microphone'),
      queryBrowserPermission('notifications'),
      queryBrowserPermission('geolocation'),
      inspectAppStorage(),
    ]);
    setCamPerm(c);
    setMicPerm(m);
    setNotifPerm(n);
    setGeoPerm(g);
    setStorage(st);
  };

  useEffect(() => {
    void refreshPermissionsAndStorage();
  }, []);

  if (!currentUser) return null;

  const requestCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((t) => t.stop());
      setCamPerm('granted');
      showToast('Camera permission granted');
    } catch {
      setCamPerm('denied');
      showToast('Camera access was blocked or unavailable');
    }
  };

  const requestMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPerm('granted');
      showToast('Microphone permission granted');
    } catch {
      setMicPerm('denied');
      showToast('Microphone access was blocked or unavailable');
    }
  };

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifPerm('unsupported');
      showToast('Browser notifications not supported in this view');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      const mapped: BrowserPermissionState = res === 'default' ? 'prompt' : res;
      setNotifPerm(mapped);
      if (res === 'granted') {
        new Notification('Konnect Alerts Active', {
          body: 'You will now receive campus DM, call, and announcement alerts.',
        });
      }
      showToast(`Notifications: ${res}`);
    } catch {
      showToast('Unable to request notification permission');
    }
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setGeoPerm('unsupported');
      showToast('Geolocation not supported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoPerm('granted');
        setCampusCoords(
          `${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`
        );
        showToast('Campus location verified');
      },
      () => {
        setGeoPerm('denied');
        showToast('Location access declined');
      }
    );
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        id: currentUser.id,
        username: currentUser.username,
        fullName: currentUser.fullName,
        grade: currentUser.grade,
        permissions: currentUser.permissions,
      },
      posts: state.posts.filter((p) => p.authorId === currentUser.id),
      chats: state.chats.filter((c) => c.participantIds.includes(currentUser.id)),
      calls: state.calls.filter(
        (c) => c.callerId === currentUser.id || c.calleeIds.includes(currentUser.id)
      ),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `konnect_${currentUser.username}_backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Personal Konnect backup downloaded');
  };

  const handleCompact = async () => {
    await compactMediaStorage();
    await refreshPermissionsAndStorage();
  };

  const blockedUsers = currentUser.permissions.blockedUserIds
    .map((id) => state.users.find((u) => u.id === id))
    .filter((u): u is NonNullable<typeof u> => Boolean(u));

  const permLabel = (p: BrowserPermissionState) => {
    if (p === 'granted') return { text: 'Allowed', cls: 'text-emerald-600 dark:text-emerald-400' };
    if (p === 'denied') return { text: 'Blocked', cls: 'text-rose-600 dark:text-rose-400' };
    if (p === 'unsupported') return { text: 'Unavailable', cls: 'text-zinc-400' };
    return { text: 'Ask / Prompt', cls: 'text-amber-600 dark:text-amber-400' };
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-rose-600" />
            <h2 className="font-display font-bold text-base">
              Permissions, Privacy & Storage
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setTab('device')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'device'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-500'
              }`}
            >
              Device Access
            </button>
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'privacy'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-500'
              }`}
            >
              DM & Call Privacy
            </button>
            <button
              type="button"
              onClick={() => setTab('storage')}
              className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'storage'
                  ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                  : 'text-zinc-500'
              }`}
            >
              Storage & Data
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {tab === 'device' && (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {[
                {
                  Icon: Camera,
                  title: 'Camera',
                  desc: 'Used for video calls, story snaps, and photo posts.',
                  status: camPerm,
                  action: requestCamera,
                },
                {
                  Icon: Mic,
                  title: 'Microphone',
                  desc: 'Used for audio/video calls and personal DM voice notes.',
                  status: micPerm,
                  action: requestMicrophone,
                },
                {
                  Icon: Bell,
                  title: 'Notifications',
                  desc: 'Instant alerts for DMs, missed calls, and announcements.',
                  status: notifPerm,
                  action: requestNotifications,
                },
                {
                  Icon: MapPin,
                  title: 'Campus Location',
                  desc: campusCoords
                    ? `Detected coords: ${campusCoords}`
                    : 'Auto-tag Main Quad, Library, or Stadium on posts.',
                  status: geoPerm,
                  action: requestLocation,
                },
              ].map((item) => {
                const badge = permLabel(item.status);
                return (
                  <div
                    key={item.title}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center shrink-0 mt-0.5">
                        <item.Icon className="w-4 h-4 text-zinc-700 dark:text-zinc-300" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold flex items-center gap-2">
                          <span>{item.title}</span>
                          <span className={`text-xs font-medium ${badge.cls}`}>
                            · {badge.text}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">{item.desc}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={item.action}
                      className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800 shrink-0 cursor-pointer"
                    >
                      {item.status === 'granted' ? 'Test' : 'Enable'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Who can send you Personal Messages (DMs)
                  </label>
                  <select
                    value={currentUser.permissions.allowDMsFrom}
                    onChange={(e) =>
                      updateUserPermissions({
                        allowDMsFrom: e.target.value as 'everyone' | 'following' | 'off',
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  >
                    <option value="everyone">Everyone at School</option>
                    <option value="following">Only Classmates I Follow</option>
                    <option value="off">No One (Pause DMs)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-500 mb-1">
                    Who can Voice & Video Call you
                  </label>
                  <select
                    value={currentUser.permissions.allowCallsFrom}
                    onChange={(e) =>
                      updateUserPermissions({
                        allowCallsFrom: e.target.value as 'everyone' | 'following' | 'off',
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm"
                  >
                    <option value="everyone">Everyone at School</option>
                    <option value="following">Only Classmates I Follow</option>
                    <option value="off">No One (Do Not Disturb)</option>
                  </select>
                </div>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800 border-t border-zinc-200 dark:border-zinc-800 pt-2">
                {[
                  {
                    key: 'showOnlineStatus' as const,
                    label: 'Show Activity Status',
                    desc: 'Let friends see your green online dot in DMs.',
                  },
                  {
                    key: 'allowTagging' as const,
                    label: 'Allow Photo Tagging',
                    desc: 'Let classmates tag you in posts and reels.',
                  },
                  {
                    key: 'allowStoryReshare' as const,
                    label: 'Allow Story Replies & Sharing',
                    desc: 'Let classmates reply to your campus stories.',
                  },
                ].map((toggle) => {
                  const val = currentUser.permissions[toggle.key];
                  return (
                    <div
                      key={toggle.key}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <div className="text-sm font-semibold">{toggle.label}</div>
                        <div className="text-xs text-zinc-500">{toggle.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateUserPermissions({ [toggle.key]: !val })}
                        className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                          val ? 'bg-rose-600' : 'bg-zinc-300 dark:bg-zinc-700'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-full bg-white transition-transform ${
                            val ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Blocked Users */}
              <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-500 mb-2">
                  <UserX className="w-3.5 h-3.5" />
                  <span>Blocked Accounts ({blockedUsers.length})</span>
                </div>
                {blockedUsers.length === 0 ? (
                  <p className="text-xs text-zinc-400">
                    You haven’t blocked any classmates.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {blockedUsers.map((bu) => (
                      <div
                        key={bu.id}
                        className="flex items-center justify-between p-2 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800"
                      >
                        <div className="flex items-center gap-2">
                          <Avatar user={bu} size="xs" />
                          <span className="text-xs font-semibold">@{bu.username}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleBlockUser(bu.id)}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Unblock
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'storage' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5">
                  <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5" />
                    <span>App Database</span>
                  </div>
                  <div className="font-display font-bold text-lg font-mono-num mt-1">
                    {storage ? formatBytes(storage.localStateBytes) : '—'}
                  </div>
                  <div className="text-[11px] text-zinc-400">Posts, DMs & Call Logs</div>
                </div>
                <div className="rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3.5">
                  <div className="text-xs text-zinc-500 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    <span>IndexedDB Media Vault</span>
                  </div>
                  <div className="font-display font-bold text-lg font-mono-num mt-1">
                    {storage ? formatBytes(storage.vaultBytes) : '—'}
                  </div>
                  <div className="text-[11px] text-zinc-400 font-mono-num">
                    {storage?.vaultItemCount ?? 0} stored media items
                  </div>
                </div>
              </div>

              {storage?.browserQuotaBytes && (
                <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Browser Storage Quota</span>
                    <span className="font-mono-num text-zinc-500">
                      {formatBytes(storage.browserUsageBytes || 0)} /{' '}
                      {formatBytes(storage.browserQuotaBytes)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full bg-rose-600 rounded-full"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            2,
                            ((storage.browserUsageBytes || 0) / storage.browserQuotaBytes) * 100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full h-11 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download My Konnect Data (.json)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCompact}
                  className="w-full h-11 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-950/70 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Clear Media Cache & Expired Messages</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
