'use client';

import { useState } from 'react';
import {
  Bell,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle2,
  Check,
  X,
  ExternalLink,
  RefreshCw,
  ShieldAlert,
  Archive,
  Layers,
} from 'lucide-react';
import Link from 'next/link';

export type AdminAlertItem = {
  id: string;
  type: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO' | 'SUCCESS';
  title: string;
  message: string;
  entityType: string | null;
  entityId: string | null;
  actionUrl: string | null;
  isRead: boolean;
  isDismissed: boolean;
  metadata: string | null;
  createdAt: string | Date;
};

type Props = {
  initialAlerts: AdminAlertItem[];
  initialCounts: {
    critical: number;
    warning: number;
    info: number;
    totalActive: number;
  };
};

export function AdminAlertsManager({ initialAlerts, initialCounts }: Props) {
  const [alerts, setAlerts] = useState<AdminAlertItem[]>(initialAlerts);
  const [counts, setCounts] = useState(initialCounts);
  const [selectedSeverity, setSelectedSeverity] = useState<string>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/alerts?severity=${selectedSeverity}`);
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setAlerts(json.data.alerts);
          setCounts(json.data.counts);
          showToast('Operational alerts refreshed');
        }
      }
    } catch {
      showToast('Failed to refresh alerts');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDismiss = async (alertId: string) => {
    try {
      const res = await fetch('/api/admin/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DISMISS', alertId }),
      });
      if (res.ok) {
        setAlerts((prev) => prev.filter((a) => a.id !== alertId));
        showToast('Alert dismissed');
      }
    } catch {
      showToast('Failed to dismiss alert');
    }
  };

  const handleMarkRead = async (alertId: string) => {
    try {
      const res = await fetch('/api/admin/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'MARK_READ', alertId }),
      });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a))
        );
      }
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/admin/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'MARK_ALL_READ' }),
      });
      if (res.ok) {
        setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
        showToast('All alerts marked as read');
      }
    } catch {
      showToast('Failed to update alerts');
    }
  };

  const handleDismissAll = async () => {
    if (!confirm('Are you sure you want to dismiss all active alerts?')) return;
    try {
      const res = await fetch('/api/admin/alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'DISMISS_ALL' }),
      });
      if (res.ok) {
        setAlerts([]);
        setCounts({ critical: 0, warning: 0, info: 0, totalActive: 0 });
        showToast('All active alerts dismissed');
      }
    } catch {
      showToast('Failed to dismiss all alerts');
    }
  };

  const filteredAlerts = selectedSeverity === 'ALL'
    ? alerts
    : alerts.filter((a) => a.severity === selectedSeverity);

  return (
    <div className='space-y-6 pb-12'>
      {/* Toast Notification */}
      {toast && (
        <div className='fixed bottom-6 right-6 z-50 rounded-2xl bg-slate-900 text-white border border-purple-500/40 px-5 py-3.5 text-xs font-semibold shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 backdrop-blur-xl'>
          <Check className='h-4 w-4 text-emerald-400 shrink-0' />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-950/80 text-purple-300 border border-purple-500/30 text-[10px] font-extrabold px-3 py-0.5 inline-flex items-center gap-1.5 uppercase tracking-wider'>
              <Bell className='h-3 w-3 text-purple-400' /> Live Operations Center
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-black text-white tracking-tight mt-1.5'>
            Operational Alerts & Actions
          </h1>
          <p className='text-xs sm:text-sm text-gray-400 mt-1 max-w-3xl'>
            Real-time notifications for automated tasks, AI cost spikes, pending maker/checker approvals, and elevated security warnings.
          </p>
        </div>

        <div className='flex items-center gap-2.5'>
          {alerts.length > 0 && (
            <>
              <button
                onClick={handleMarkAllRead}
                className='inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-gray-300 hover:text-white hover:border-purple-500/40 hover:bg-slate-800 transition-all'
              >
                <Check className='h-3.5 w-3.5 text-emerald-400' />
                <span>Mark All Read</span>
              </button>
              <button
                onClick={handleDismissAll}
                className='inline-flex items-center gap-1.5 rounded-xl border border-rose-800/40 bg-rose-950/30 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-950/60 hover:text-white transition-all'
              >
                <Archive className='h-3.5 w-3.5' />
                <span>Dismiss All</span>
              </button>
            </>
          )}

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className='inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-gray-300 hover:text-white hover:border-purple-500/40 hover:bg-slate-800 transition-all disabled:opacity-50'
          >
            <RefreshCw className={`h-3.5 w-3.5 text-purple-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Severity Filter Tabs */}
      <div className='flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto'>
        <button
          onClick={() => setSelectedSeverity('ALL')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            selectedSeverity === 'ALL'
              ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
          }`}
        >
          <span>All Active Alerts</span>
          <span className='px-1.5 py-0.2 rounded-md bg-white/20 text-[10px]'>{counts.totalActive}</span>
        </button>

        <button
          onClick={() => setSelectedSeverity('CRITICAL')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            selectedSeverity === 'CRITICAL'
              ? 'bg-rose-600 text-white shadow-md shadow-rose-900/30'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
          }`}
        >
          <AlertCircle className='h-3.5 w-3.5 text-rose-400' />
          <span>Critical</span>
          <span className='px-1.5 py-0.2 rounded-md bg-white/20 text-[10px]'>{counts.critical}</span>
        </button>

        <button
          onClick={() => setSelectedSeverity('WARNING')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            selectedSeverity === 'WARNING'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-900/30'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
          }`}
        >
          <AlertTriangle className='h-3.5 w-3.5 text-amber-400' />
          <span>Warnings</span>
          <span className='px-1.5 py-0.2 rounded-md bg-white/20 text-[10px]'>{counts.warning}</span>
        </button>

        <button
          onClick={() => setSelectedSeverity('INFO')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 ${
            selectedSeverity === 'INFO'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-900/30'
              : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
          }`}
        >
          <Info className='h-3.5 w-3.5 text-blue-400' />
          <span>System Info</span>
          <span className='px-1.5 py-0.2 rounded-md bg-white/20 text-[10px]'>{counts.info}</span>
        </button>
      </div>

      {/* Alerts List */}
      {filteredAlerts.length === 0 ? (
        <div className='p-12 rounded-2xl border border-slate-800 bg-slate-900/40 text-center text-gray-400 text-xs space-y-3'>
          <CheckCircle2 className='h-10 w-10 text-emerald-400 mx-auto' />
          <p className='font-bold text-sm text-gray-200'>All Operations Normal</p>
          <p className='text-gray-400 max-w-md mx-auto'>
            There are no pending operational warnings or failed tasks in this view.
          </p>
        </div>
      ) : (
        <div className='space-y-3'>
          {filteredAlerts.map((alert) => {
            const isCrit = alert.severity === 'CRITICAL';
            const isWarn = alert.severity === 'WARNING';
            const isInfo = alert.severity === 'INFO';

            return (
              <div
                key={alert.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                  !alert.isRead ? 'border-l-4' : ''
                } ${
                  isCrit
                    ? 'border-rose-500/40 bg-gradient-to-r from-slate-900 via-slate-900 to-rose-950/20 border-l-rose-500'
                    : isWarn
                    ? 'border-amber-500/40 bg-gradient-to-r from-slate-900 via-slate-900 to-amber-950/20 border-l-amber-500'
                    : 'border-slate-800 bg-slate-900/90 border-l-purple-500'
                }`}
              >
                <div className='flex items-start gap-3 min-w-0'>
                  <div
                    className={`p-2 rounded-xl shrink-0 mt-0.5 ${
                      isCrit
                        ? 'bg-rose-950/80 text-rose-400 border border-rose-800/50'
                        : isWarn
                        ? 'bg-amber-950/80 text-amber-400 border border-amber-800/50'
                        : 'bg-purple-950/80 text-purple-300 border border-purple-800/50'
                    }`}
                  >
                    {isCrit ? (
                      <AlertCircle className='h-4 w-4' />
                    ) : isWarn ? (
                      <AlertTriangle className='h-4 w-4' />
                    ) : (
                      <Info className='h-4 w-4' />
                    )}
                  </div>

                  <div className='space-y-1 min-w-0'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[9px] font-black uppercase ${
                          isCrit
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : isWarn
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                        }`}
                      >
                        {alert.severity}
                      </span>
                      <h4 className='font-black text-sm text-white'>{alert.title}</h4>
                      {!alert.isRead && (
                        <span className='h-2 w-2 rounded-full bg-purple-400' title='Unread' />
                      )}
                    </div>

                    <p className='text-xs text-gray-300 leading-relaxed'>{alert.message}</p>

                    <div className='flex items-center gap-3 pt-1 text-[10px] text-gray-400 font-mono'>
                      <span>{new Date(alert.createdAt).toLocaleString('en-IN')}</span>
                      {alert.entityType && (
                        <>
                          <span>•</span>
                          <span className='text-purple-300'>{alert.entityType}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className='flex items-center gap-1.5 shrink-0 self-center'>
                  {alert.actionUrl && (
                    <Link
                      href={alert.actionUrl}
                      onClick={() => handleMarkRead(alert.id)}
                      className='inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-900/30'
                    >
                      <span>Take Action</span>
                      <ExternalLink className='h-3 w-3' />
                    </Link>
                  )}

                  {!alert.isRead && (
                    <button
                      onClick={() => handleMarkRead(alert.id)}
                      title='Mark as Read'
                      className='p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-gray-400 hover:text-white'
                    >
                      <Check className='h-3.5 w-3.5' />
                    </button>
                  )}

                  <button
                    onClick={() => handleDismiss(alert.id)}
                    title='Dismiss Alert'
                    className='p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-gray-400 hover:text-rose-400 hover:border-rose-800/40'
                  >
                    <X className='h-3.5 w-3.5' />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
