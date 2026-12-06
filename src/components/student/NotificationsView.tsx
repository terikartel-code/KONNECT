import React, { useEffect } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  Heart,
  Megaphone,
  MessageCircle,
  UserPlus,
} from 'lucide-react';
import { useHallPass } from '../../context/HallPassContext';
import { NotificationItem } from '../../types/hallpass';
import { formatRelativeTime } from '../../utils/time';
import { Avatar } from '../common/Avatar';

interface NotificationsViewProps {
  onOpenProfile: (userId: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({ onOpenProfile }) => {
  const { state, currentUser, markNotificationsRead } = useHallPass();

  useEffect(() => {
    markNotificationsRead();
  }, []);

  if (!currentUser) return null;

  const myNotifications = state.notifications
    .filter((n) => n.recipientId === currentUser.id || n.recipientId === 'ALL')
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'verified':
        return <BadgeCheck className="w-5 h-5 text-sky-500" />;
      case 'broadcast':
        return <Megaphone className="w-5 h-5 text-rose-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-amber-500" />;
      case 'like':
        return <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />;
      case 'follow':
        return <UserPlus className="w-5 h-5 text-indigo-500" />;
      default:
        return <MessageCircle className="w-5 h-5 text-emerald-500" />;
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4 lg:py-6 px-3 sm:px-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-xl">Activity</h1>
        <span className="text-xs text-zinc-500 font-mono-num">
          {myNotifications.length} updates
        </span>
      </div>

      {myNotifications.length === 0 ? (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-12 text-center">
          <Bell className="w-8 h-8 text-zinc-400 mx-auto mb-2" />
          <p className="font-display font-bold text-base">All caught up</p>
          <p className="text-sm text-zinc-500 mt-1">
            Likes, comments, Blue Tick alerts, and school broadcasts will appear here.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl divide-y divide-zinc-100 dark:divide-zinc-800 overflow-hidden">
          {myNotifications.map((item) => {
            const actor = state.users.find((u) => u.id === item.actorId);
            return (
              <div
                key={item.id}
                className={`p-4 flex items-start gap-3.5 transition-colors ${
                  item.type === 'warning'
                    ? 'bg-amber-50/60 dark:bg-amber-950/20'
                    : item.type === 'verified'
                      ? 'bg-sky-50/50 dark:bg-sky-950/20'
                      : ''
                }`}
              >
                <div className="relative shrink-0">
                  {actor && actor.role !== 'admin' ? (
                    <Avatar
                      user={actor}
                      size="md"
                      onClick={() => onOpenProfile(actor.id)}
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center">
                      {getIcon(item.type)}
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      {item.title}
                    </span>
                    <span className="text-xs text-zinc-400 shrink-0">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-600 dark:text-zinc-300 mt-0.5 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
