'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Bell,
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  Target,
  Receipt,
  CheckCircle2,
  AlertTriangle,
  Clock,
  CheckCheck,
  Trash2,
  ExternalLink,
  ArrowUpRight,
  Search,
  Filter,
  PiggyBank,
  TrendingUp,
  Inbox,
  Loader2,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';

export type AlertItemData = {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string | Date;
  data?: string | null;
};

type Props = {
  initialAlerts: AlertItemData[];
};

export function AlertsView({ initialAlerts }: Props) {
  const [alerts, setAlerts] = useState<AlertItemData[]>(initialAlerts);
  const [filterTab, setFilterTab] = useState<'ALL' | 'UNREAD' | 'GOALS' | 'TAX' | 'EMERGENCY' | 'PROTECTION'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMarkingAll, setIsMarkingAll] = useState(false);
  const [isClearingRead, setIsClearingRead] = useState(false);
  const queryClient = useQueryClient();

  // Deduplicate alerts by type + title to guarantee clean display with zero duplicate cards
  const uniqueAlerts = useMemo(() => {
    const seen = new Set<string>();
    return alerts.filter((a) => {
      const key = `${a.type}:${a.title.trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [alerts]);

  const unreadCount = uniqueAlerts.filter((a) => !a.read).length;
  const readCount = uniqueAlerts.length - unreadCount;

  // Filtered alerts
  const filteredAlerts = useMemo(() => {
    return uniqueAlerts.filter((alert) => {
      // Tab filter
      let matchesTab = true;
      if (filterTab === 'UNREAD') matchesTab = !alert.read;
      else if (filterTab === 'GOALS') matchesTab = alert.type.includes('GOAL');
      else if (filterTab === 'TAX') matchesTab = alert.type.includes('TAX');
      else if (filterTab === 'EMERGENCY') matchesTab = alert.type.includes('EMERGENCY');
      else if (filterTab === 'PROTECTION') matchesTab = alert.type.includes('INSURANCE');

      // Search filter
      const matchesSearch =
        searchQuery.trim() === '' ||
        alert.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        alert.message.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesTab && matchesSearch;
    });
  }, [uniqueAlerts, filterTab, searchQuery]);

  // Mark all as read
  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || isMarkingAll) return;
    setIsMarkingAll(true);
    // Optimistic update
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
    try {
      await fetch('/api/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllRead: true }),
      });
      // Invalidate React Query to sync Header bell badge
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    } catch {}
    setIsMarkingAll(false);
  };

  // Toggle single alert read status
  const handleToggleRead = async (id: string, currentRead: boolean) => {
    const nextRead = !currentRead;
    // Optimistic update
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, read: nextRead } : a)));
    try {
      await fetch('/api/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, read: nextRead }),
      });
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    } catch {}
  };

  // Delete single alert
  const handleDeleteAlert = async (id: string) => {
    // Optimistic delete
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    try {
      await fetch(`/api/alerts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    } catch {}
  };

  // Clear all read alerts
  const handleClearAllRead = async () => {
    if (readCount === 0 || isClearingRead) return;
    setIsClearingRead(true);
    // Optimistic delete read items
    setAlerts((prev) => prev.filter((a) => !a.read));
    try {
      await fetch('/api/alerts?clearAllRead=true', {
        method: 'DELETE',
      });
      queryClient.invalidateQueries({ queryKey: ['alerts'] });
    } catch {}
    setIsClearingRead(false);
  };

  // Icon & Tone helper
  const getAlertIcon = (type: string) => {
    if (type.includes('TAX')) {
      return { icon: Receipt, color: 'text-amber-600 bg-amber-500/10 border-amber-500/20' };
    }
    if (type.includes('GOAL')) {
      return { icon: Target, color: 'text-blue-600 bg-blue-500/10 border-blue-500/20' };
    }
    if (type.includes('EMERGENCY')) {
      return { icon: ShieldAlert, color: 'text-emerald-600 bg-emerald-500/10 border-emerald-500/20' };
    }
    if (type.includes('INSURANCE')) {
      return { icon: ShieldCheck, color: 'text-violet-600 bg-violet-500/10 border-violet-500/20' };
    }
    if (type.includes('CORPUS')) {
      return { icon: PiggyBank, color: 'text-purple-600 bg-purple-500/10 border-purple-500/20' };
    }
    return { icon: Bell, color: 'text-blue-600 bg-blue-500/10 border-blue-500/20' };
  };

  // DeepLink parser
  const getDeepLink = (dataStr?: string | null): string | null => {
    if (!dataStr) return null;
    try {
      const parsed = JSON.parse(dataStr);
      return parsed.deepLink || null;
    } catch {
      return null;
    }
  };

  return (
    <div className='space-y-6 pb-12 pt-2 sm:pt-4'>
      {/* Header Banner */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2'>
            <Bell className='h-7 w-7 text-blue-600' /> Notifications & Alerts
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500 shrink-0' />
            Automated alerts for SIP deadlines, tax actions, and portfolio rebalancing
          </p>
        </div>

        {/* Header Actions */}
        <div className='flex items-center gap-2 flex-wrap self-start sm:self-auto'>
          <span className='rounded-full bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 px-3 py-1 text-xs font-bold text-blue-600 dark:text-blue-400'>
            {unreadCount} Unread
          </span>
          <button
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0 || isMarkingAll}
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-all shadow-xs'
          >
            {isMarkingAll ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <CheckCheck className='h-3.5 w-3.5 text-blue-600' />}
            <span>Mark All Read</span>
          </button>
          {readCount > 0 && (
            <button
              onClick={handleClearAllRead}
              disabled={isClearingRead}
              className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-50 transition-all shadow-xs'
            >
              {isClearingRead ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Trash2 className='h-3.5 w-3.5' />}
              <span>Clear Read</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs & Search Bar */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800 pb-3'>
        {/* Category Pills */}
        <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar'>
          {[
            { id: 'ALL', label: `All (${uniqueAlerts.length})` },
            { id: 'UNREAD', label: `Unread (${unreadCount})` },
            { id: 'GOALS', label: 'Goals & SIPs' },
            { id: 'TAX', label: 'Tax Deadlines' },
            { id: 'EMERGENCY', label: 'Emergency Fund' },
            { id: 'PROTECTION', label: 'Insurance' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                filterTab === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Live Search */}
        <div className='relative w-full sm:w-60'>
          <Search className='absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400' />
          <input
            type='text'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search notifications...'
            className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-3 py-1.5 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500'
          />
        </div>
      </div>

      {/* Alert List */}
      {filteredAlerts.length > 0 ? (
        <div className='glass-card border border-gray-200/80 dark:border-gray-800/80 shadow-xs overflow-hidden rounded-2xl divide-y divide-gray-100 dark:divide-gray-800'>
          {filteredAlerts.map((alert) => {
            const isUnread = !alert.read;
            const iconConfig = getAlertIcon(alert.type);
            const Icon = iconConfig.icon;
            const deepLink = getDeepLink(alert.data);
            const dateStr = new Date(alert.createdAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div
                key={alert.id}
                className={`p-4 sm:p-5 flex items-start gap-4 transition-all ${
                  isUnread
                    ? 'bg-blue-50/40 dark:bg-blue-950/20 border-l-4 border-l-blue-600'
                    : 'hover:bg-gray-50/60 dark:hover:bg-gray-800/40 border-l-4 border-l-transparent'
                }`}
              >
                {/* Type Icon */}
                <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${iconConfig.color}`}>
                  <Icon className='h-5 w-5' />
                </div>

                {/* Content Area */}
                <div className='flex-1 space-y-1.5 min-w-0'>
                  <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-1'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h3 className={`text-sm sm:text-base font-bold ${isUnread ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                        {alert.title}
                      </h3>
                      {isUnread && (
                        <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide'>
                          New
                        </span>
                      )}
                    </div>
                    <span className='text-[11px] text-gray-400 font-medium shrink-0 flex items-center gap-1 font-mono'>
                      <Clock className='h-3 w-3 text-gray-400' />
                      {dateStr}
                    </span>
                  </div>

                  <p className='text-xs text-gray-600 dark:text-gray-400 leading-relaxed max-w-3xl'>
                    {alert.message}
                  </p>

                  {/* Actions Bar */}
                  <div className='flex items-center gap-3 pt-2 flex-wrap'>
                    {deepLink && (
                      <Link
                        href={deepLink}
                        className='inline-flex items-center gap-1 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline'
                      >
                        <span>Take Action</span>
                        <ArrowUpRight className='h-3.5 w-3.5' />
                      </Link>
                    )}

                    <button
                      onClick={() => handleToggleRead(alert.id, alert.read)}
                      className='inline-flex items-center gap-1 text-[11px] font-semibold text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors'
                    >
                      <CheckCircle2 className={`h-3 w-3 ${alert.read ? 'text-gray-400' : 'text-blue-500'}`} />
                      <span>{alert.read ? 'Mark as Unread' : 'Mark as Read'}</span>
                    </button>

                    <button
                      onClick={() => handleDeleteAlert(alert.id)}
                      className='inline-flex items-center gap-1 text-[11px] font-semibold text-gray-400 hover:text-rose-600 transition-colors'
                      title='Delete this notification'
                    >
                      <Trash2 className='h-3 w-3' />
                      <span>Dismiss</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className='glass-card p-12 text-center border border-gray-200/80 dark:border-gray-800/80 rounded-2xl space-y-3'>
          <div className='mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400'>
            <Inbox className='h-7 w-7' />
          </div>
          <h3 className='text-base font-bold text-gray-900 dark:text-white'>
            {filterTab === 'UNREAD' ? 'All caught up!' : 'No notifications found'}
          </h3>
          <p className='text-xs text-gray-500 max-w-sm mx-auto leading-relaxed'>
            {filterTab === 'UNREAD'
              ? 'You have zero unread notifications. All your financial deadlines and priorities are in order.'
              : searchQuery
              ? `No alerts matching "${searchQuery}". Try a different keyword.`
              : 'You have no alerts in this category.'}
          </p>
        </div>
      )}
    </div>
  );
}
