'use client';

import { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  Users,
  Percent,
  CheckCircle2,
  AlertTriangle,
  Eye,
  Settings,
  ExternalLink,
  Download,
  Filter,
  Search,
  RefreshCw,
  Sliders,
  Shield,
  CreditCard,
  Building,
  FileSpreadsheet,
  FileCheck,
} from 'lucide-react';

interface MonetizationModule {
  id: string;
  key: string;
  label: string;
  category: string;
  description: string;
  isEnabled: boolean;
  minUserThreshold: number;
  rolloutPercentage: number;
  partnerName: string | null;
  partnerUrl: string | null;
  payoutInfo: string | null;
  badgeText: string | null;
  bannerHeadline: string | null;
  bannerSubtext: string | null;
  updatedAt: string | Date;
}

interface ActivityLog {
  id: string;
  userId: string;
  userEmail: string | null;
  userName: string | null;
  moduleKey: string;
  partnerName: string;
  productName: string;
  targetUrl: string;
  estimatedPayout: string | null;
  userFinancialContext: string | null;
  createdAt: string;
}

export function AdminMonetizationManager({
  initialConfigs,
  platformUserCount,
  userPermissions,
  isMaster,
}: {
  initialConfigs: MonetizationModule[];
  platformUserCount: number;
  userPermissions?: Record<string, boolean>;
  isMaster?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<'modules' | 'leads'>('modules');
  const [modules, setModules] = useState<MonetizationModule[]>(initialConfigs);
  const [userCount] = useState<number>(platformUserCount);
  const [editingModule, setEditingModule] = useState<MonetizationModule | null>(null);
  const [previewModule, setPreviewModule] = useState<MonetizationModule | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Leads Activity Tab State
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [activitiesTotal, setActivitiesTotal] = useState(0);
  const [selectedModuleFilter, setSelectedModuleFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoadingLeads, setIsLoadingLeads] = useState(false);
  const [leadsPage, setLeadsPage] = useState(1);
  const [leadsTotalPages, setLeadsTotalPages] = useState(1);

  const canEdit = isMaster || userPermissions?.EDIT;

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const handleToggle = async (key: string, currentEnabled: boolean) => {
    if (!canEdit) {
      showToast('You do not have permission to modify module settings', 'error');
      return;
    }

    const nextState = !currentEnabled;
    // Optimistic UI update
    setModules((prev) =>
      prev.map((m) => (m.key === key ? { ...m, isEnabled: nextState } : m))
    );

    try {
      const res = await fetch(`/api/admin/monetization/${key}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isEnabled: nextState }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update module');
      }
      showToast(`${key} ${nextState ? 'enabled' : 'disabled'} successfully`);
    } catch (err: any) {
      // Revert optimistic update
      setModules((prev) =>
        prev.map((m) => (m.key === key ? { ...m, isEnabled: currentEnabled } : m))
      );
      showToast(err.message || 'Update failed', 'error');
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingModule || !canEdit) return;

    if (!editingModule.partnerName?.trim()) {
      showToast('Partner Name is required', 'error');
      return;
    }

    if (!editingModule.bannerHeadline?.trim()) {
      showToast('Banner Headline is required', 'error');
      return;
    }

    if (editingModule.partnerUrl?.trim() && !/^https?:\/\//i.test(editingModule.partnerUrl.trim())) {
      showToast('Partner Redirect URL must begin with http:// or https://', 'error');
      return;
    }

    if (editingModule.minUserThreshold < 0) {
      showToast('User Milestone Threshold cannot be negative', 'error');
      return;
    }

    if (editingModule.rolloutPercentage < 0 || editingModule.rolloutPercentage > 100) {
      showToast('Canary Rollout percentage must be between 0% and 100%', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/admin/monetization/${editingModule.key}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingModule),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save configuration');
      }

      setModules((prev) =>
        prev.map((m) => (m.key === editingModule.key ? data.data.config : m))
      );
      showToast(`Configuration for ${editingModule.label} updated!`);
      setEditingModule(null);
    } catch (err: any) {
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const loadActivities = async (page = 1, modFilter = selectedModuleFilter, search = searchQuery) => {
    setIsLoadingLeads(true);
    try {
      const query = new URLSearchParams({
        page: String(page),
        pageSize: '15',
        moduleKey: modFilter,
        search,
      });
      const res = await fetch(`/api/admin/monetization/activities?${query}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setActivities(data.data.activities);
        setActivitiesTotal(data.data.total);
        setLeadsPage(data.data.page);
        setLeadsTotalPages(data.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load leads:', err);
    } finally {
      setIsLoadingLeads(false);
    }
  };

  const handleTabChange = (tab: 'modules' | 'leads') => {
    setActiveTab(tab);
    if (tab === 'leads' && activities.length === 0) {
      loadActivities(1);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'LENDING':
        return <Building className='h-4 w-4 text-amber-500' />;
      case 'CARDS':
        return <CreditCard className='h-4 w-4 text-indigo-500' />;
      case 'DEPOSITS':
        return <TrendingUp className='h-4 w-4 text-emerald-500' />;
      case 'INSURANCE':
        return <Shield className='h-4 w-4 text-blue-500' />;
      case 'TAX':
        return <FileCheck className='h-4 w-4 text-purple-500' />;
      default:
        return <DollarSign className='h-4 w-4 text-gray-500' />;
    }
  };

  return (
    <div className='space-y-6'>
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 rounded-xl px-4 py-3 shadow-xl text-sm font-medium transition-all ${
            notification.type === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-rose-600 text-white'
          }`}
        >
          {notification.message}
        </div>
      )}

      {/* Header Banner */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-slate-900/40 border border-purple-800/40 rounded-2xl p-6 backdrop-blur-md'>
        <div>
          <div className='flex items-center gap-2'>
            <div className='h-10 w-10 rounded-xl bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300'>
              <DollarSign className='h-6 w-6' />
            </div>
            <div>
              <h1 className='text-2xl font-bold text-white'>Partner Monetization & Feature Flags</h1>
              <p className='text-sm text-gray-400'>
                100% Free Consumer Tier • Gated Partner Bounties • User Milestone Triggers • Canary Rollouts
              </p>
            </div>
          </div>
        </div>

        {/* Global User Metric Pill */}
        <div className='flex items-center gap-3 bg-slate-800/80 border border-slate-700/60 rounded-xl px-4 py-2.5'>
          <Users className='h-5 w-5 text-purple-400' />
          <div>
            <div className='text-xs text-gray-400 uppercase tracking-wider font-semibold'>Total Registered Users</div>
            <div className='text-lg font-bold text-white'>{userCount.toLocaleString('en-IN')} Users</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className='flex items-center gap-2 border-b border-gray-800'>
        <button
          onClick={() => handleTabChange('modules')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'modules'
              ? 'border-purple-500 text-purple-400 bg-purple-500/10'
              : 'border-transparent text-gray-400 hover:text-white hover:border-gray-700'
          }`}
        >
          <Sliders className='h-4 w-4' />
          Partner Modules & Milestones ({modules.length})
        </button>
        <button
          onClick={() => handleTabChange('leads')}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === 'leads'
              ? 'border-purple-500 text-purple-400 bg-purple-500/10'
              : 'border-transparent text-gray-400 hover:text-white hover:border-gray-700'
          }`}
        >
          <FileSpreadsheet className='h-4 w-4' />
          Lead Activity & Reconciliation ({activitiesTotal})
        </button>
      </div>

      {/* TAB 1: MODULES & MILESTONES */}
      {activeTab === 'modules' && (
        <div className='space-y-4'>
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
            {modules.map((mod) => {
              const isThresholdMet = userCount >= mod.minUserThreshold;
              const isLive = mod.isEnabled && isThresholdMet && mod.rolloutPercentage > 0;
              const thresholdPct =
                mod.minUserThreshold > 0
                  ? Math.min(100, Math.round((userCount / mod.minUserThreshold) * 100))
                  : 100;

              return (
                <div
                  key={mod.key}
                  className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isLive
                      ? 'bg-slate-900/90 border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                      : mod.isEnabled
                      ? 'bg-slate-900/70 border-amber-500/30 shadow-md'
                      : 'bg-slate-900/40 border-slate-800 opacity-80'
                  }`}
                >
                  <div>
                    {/* Top Row: Category & Status Badge */}
                    <div className='flex items-center justify-between mb-3'>
                      <div className='flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-medium text-gray-300'>
                        {getCategoryIcon(mod.category)}
                        <span>{mod.category}</span>
                      </div>

                      {/* Status Pill */}
                      {isLive ? (
                        <span className='inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'>
                          <CheckCircle2 className='h-3 w-3' />
                          {mod.rolloutPercentage === 100 ? '100% Live' : `${mod.rolloutPercentage}% Canary`}
                        </span>
                      ) : mod.isEnabled ? (
                        <span className='inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30'>
                          <AlertTriangle className='h-3 w-3' />
                          Threshold Pending
                        </span>
                      ) : (
                        <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-800 text-gray-400 border border-gray-700'>
                          Disabled
                        </span>
                      )}
                    </div>

                    {/* Title & Description */}
                    <h3 className='font-bold text-white text-base'>{mod.label}</h3>
                    <p className='text-xs text-gray-400 mt-1 line-clamp-2'>{mod.description}</p>

                    {/* Payout & Partner Info */}
                    <div className='mt-4 p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/50 space-y-1 text-xs'>
                      <div className='flex justify-between'>
                        <span className='text-gray-400'>Partner:</span>
                        <span className='text-white font-medium'>{mod.partnerName || 'None set'}</span>
                      </div>
                      <div className='flex justify-between'>
                        <span className='text-gray-400'>Payout:</span>
                        <span className='text-emerald-400 font-semibold'>{mod.payoutInfo || 'N/A'}</span>
                      </div>
                    </div>

                    {/* Milestone Progress Bar */}
                    <div className='mt-4 space-y-1.5'>
                      <div className='flex justify-between text-xs'>
                        <span className='text-gray-400'>Activation Milestone:</span>
                        <span className='text-gray-300 font-medium'>
                          {userCount} / {mod.minUserThreshold.toLocaleString('en-IN')} Users ({thresholdPct}%)
                        </span>
                      </div>
                      <div className='h-2 w-full bg-slate-800 rounded-full overflow-hidden'>
                        <div
                          className={`h-full transition-all rounded-full ${
                            isThresholdMet ? 'bg-emerald-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${thresholdPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Canary Rollout Percentage Badge */}
                    <div className='mt-3 flex items-center justify-between text-xs bg-slate-800/40 p-2 rounded-lg'>
                      <span className='text-gray-400 flex items-center gap-1'>
                        <Percent className='h-3.5 w-3.5 text-purple-400' /> Rollout:
                      </span>
                      <span className='font-semibold text-purple-300'>
                        {mod.rolloutPercentage}% of Users
                      </span>
                    </div>
                  </div>

                  {/* Actions & Master Toggle */}
                  <div className='mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between'>
                    <div className='flex items-center gap-2'>
                      <button
                        onClick={() => setPreviewModule(mod)}
                        title='Preview Consumer Card'
                        className='p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-300 hover:text-white transition-colors'
                      >
                        <Eye className='h-4 w-4' />
                      </button>
                      <button
                        onClick={() => setEditingModule(mod)}
                        disabled={!canEdit}
                        title='Edit Settings & Rollout'
                        className='p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-gray-300 hover:text-white transition-colors disabled:opacity-40'
                      >
                        <Settings className='h-4 w-4' />
                      </button>
                    </div>

                    {/* Toggle Switch */}
                    <label className='relative inline-flex items-center cursor-pointer'>
                      <input
                        type='checkbox'
                        className='sr-only peer'
                        checked={mod.isEnabled}
                        disabled={!canEdit}
                        onChange={() => handleToggle(mod.key, mod.isEnabled)}
                      />
                      <div className="w-11 h-6 bg-slate-700 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 peer-disabled:opacity-50"></div>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: LEAD STREAM & COMMISSION RECONCILIATION */}
      {activeTab === 'leads' && (
        <div className='space-y-4'>
          {/* Controls: Filter, Search & Export */}
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-xl border border-slate-800'>
            <div className='flex flex-wrap items-center gap-3'>
              {/* Module Filter */}
              <div className='flex items-center gap-2'>
                <Filter className='h-4 w-4 text-gray-400' />
                <select
                  value={selectedModuleFilter}
                  onChange={(e) => {
                    setSelectedModuleFilter(e.target.value);
                    loadActivities(1, e.target.value, searchQuery);
                  }}
                  className='bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-3 py-2 focus:ring-purple-500 focus:border-purple-500'
                >
                  <option value='ALL'>All Categories</option>
                  <option value='LOAN_REFINANCING'>Home Loans</option>
                  <option value='CREDIT_CARDS'>Credit Cards</option>
                  <option value='HIGH_YIELD_FD'>High-Yield FDs</option>
                  <option value='INSURANCE_DEALS'>Insurance Protection</option>
                  <option value='CA_TAX_MARKETPLACE'>CA Tax Assistance</option>
                </select>
              </div>

              {/* Search Bar */}
              <div className='relative'>
                <Search className='absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400' />
                <input
                  type='text'
                  placeholder='Search by email, user or product...'
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadActivities(1, selectedModuleFilter, searchQuery)}
                  className='bg-slate-800 border border-slate-700 text-white text-xs rounded-lg pl-8 pr-3 py-2 w-64 focus:ring-purple-500 focus:border-purple-500'
                />
              </div>

              <button
                onClick={() => loadActivities(1, selectedModuleFilter, searchQuery)}
                disabled={isLoadingLeads}
                className='px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-gray-200 flex items-center gap-1.5'
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingLeads ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {/* CSV Export Button */}
            <a
              href={`/api/admin/monetization/export?moduleKey=${selectedModuleFilter}`}
              download
              className='inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md transition-colors'
            >
              <Download className='h-4 w-4' />
              Export Leads CSV
            </a>
          </div>

          {/* Leads Table */}
          <div className='overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/40'>
            <table className='w-full text-left text-xs text-gray-300'>
              <thead className='bg-slate-800/80 uppercase text-[10px] tracking-wider text-gray-400 border-b border-slate-700'>
                <tr>
                  <th className='px-4 py-3'>Timestamp</th>
                  <th className='px-4 py-3'>User</th>
                  <th className='px-4 py-3'>Category</th>
                  <th className='px-4 py-3'>Product & Partner</th>
                  <th className='px-4 py-3'>Est. Payout</th>
                  <th className='px-4 py-3'>User Financial Context</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-800'>
                {activities.length === 0 ? (
                  <tr>
                    <td colSpan={6} className='px-4 py-8 text-center text-gray-500'>
                      {isLoadingLeads ? 'Loading lead activity...' : 'No lead clicks recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  activities.map((act) => (
                    <tr key={act.id} className='hover:bg-slate-800/30 transition-colors'>
                      <td className='px-4 py-3 whitespace-nowrap text-gray-400'>
                        {new Date(act.createdAt).toLocaleString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className='px-4 py-3 whitespace-nowrap'>
                        <div className='font-semibold text-white'>{act.userName || 'Anonymous'}</div>
                        <div className='text-gray-400 text-[11px]'>{act.userEmail || 'No email'}</div>
                      </td>
                      <td className='px-4 py-3 whitespace-nowrap'>
                        <span className='px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[11px] font-medium'>
                          {act.moduleKey}
                        </span>
                      </td>
                      <td className='px-4 py-3'>
                        <div className='font-medium text-white'>{act.productName}</div>
                        <div className='text-gray-400 text-[11px] flex items-center gap-1'>
                          <span>{act.partnerName}</span>
                          <ExternalLink className='h-3 w-3 opacity-60' />
                        </div>
                      </td>
                      <td className='px-4 py-3 whitespace-nowrap'>
                        <span className='text-emerald-400 font-semibold'>{act.estimatedPayout || 'N/A'}</span>
                      </td>
                      <td className='px-4 py-3 max-w-xs truncate text-gray-400 font-mono text-[11px]'>
                        {act.userFinancialContext || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {leadsTotalPages > 1 && (
            <div className='flex items-center justify-between text-xs text-gray-400 px-2'>
              <div>
                Showing page {leadsPage} of {leadsTotalPages} ({activitiesTotal} total leads)
              </div>
              <div className='flex items-center gap-2'>
                <button
                  disabled={leadsPage <= 1}
                  onClick={() => loadActivities(leadsPage - 1)}
                  className='px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40'
                >
                  Previous
                </button>
                <button
                  disabled={leadsPage >= leadsTotalPages}
                  onClick={() => loadActivities(leadsPage + 1)}
                  className='px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40'
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* EDIT CONFIG DRAWER / MODAL */}
      {editingModule && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs'>
          <div className='bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl'>
            <div className='flex items-center justify-between pb-4 border-b border-slate-800'>
              <h3 className='text-lg font-bold text-white flex items-center gap-2'>
                <Settings className='h-5 w-5 text-purple-400' />
                Configure {editingModule.label}
              </h3>
              <button
                onClick={() => setEditingModule(null)}
                className='text-gray-400 hover:text-white p-1 rounded-lg'
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveConfig} className='mt-4 space-y-4'>
              {/* Active Toggle & Milestone Threshold */}
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div>
                  <label className='block text-xs font-semibold text-gray-300 mb-1'>
                    Minimum User Milestone Threshold
                  </label>
                  <input
                    type='number'
                    min='0'
                    value={editingModule.minUserThreshold}
                    onChange={(e) =>
                      setEditingModule({
                        ...editingModule,
                        minUserThreshold: Number(e.target.value),
                      })
                    }
                    className='w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm focus:ring-purple-500 focus:border-purple-500'
                  />
                  <p className='text-[11px] text-gray-400 mt-1'>
                    Feature stays dormant until platform reaches this user count (0 = no threshold).
                  </p>
                </div>

                {/* Rollout Percentage Slider */}
                <div>
                  <div className='flex justify-between items-center mb-1'>
                    <label className='text-xs font-semibold text-gray-300'>
                      Canary Rollout: {editingModule.rolloutPercentage}%
                    </label>
                    <div className='flex gap-1'>
                      {[5, 25, 50, 100].map((pct) => (
                        <button
                          key={pct}
                          type='button'
                          onClick={() => setEditingModule({ ...editingModule, rolloutPercentage: pct })}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            editingModule.rolloutPercentage === pct
                              ? 'bg-purple-600 text-white'
                              : 'bg-slate-800 text-gray-400 hover:text-white'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type='range'
                    min='0'
                    max='100'
                    step='1'
                    value={editingModule.rolloutPercentage}
                    onChange={(e) =>
                      setEditingModule({
                        ...editingModule,
                        rolloutPercentage: Number(e.target.value),
                      })
                    }
                    className='w-full accent-purple-500 cursor-pointer'
                  />
                  <p className='text-[11px] text-purple-300 mt-1'>
                    Deterministic hash cohort. 5% testing allows safe canary release before 100% rollout.
                  </p>
                </div>
              </div>

              {/* Partner Details */}
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div>
                  <label className='block text-xs font-semibold text-gray-300 mb-1'>Partner Name</label>
                  <input
                    type='text'
                    value={editingModule.partnerName || ''}
                    onChange={(e) =>
                      setEditingModule({ ...editingModule, partnerName: e.target.value })
                    }
                    className='w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm'
                  />
                </div>
                <div>
                  <label className='block text-xs font-semibold text-gray-300 mb-1'>Estimated Payout Text</label>
                  <input
                    type='text'
                    value={editingModule.payoutInfo || ''}
                    onChange={(e) =>
                      setEditingModule({ ...editingModule, payoutInfo: e.target.value })
                    }
                    className='w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm'
                  />
                </div>
              </div>

              {/* Partner Redirect URL */}
              <div>
                <label className='block text-xs font-semibold text-gray-300 mb-1'>
                  Partner Affiliate Redirect URL
                </label>
                <input
                  type='url'
                  placeholder='https://partner.com/dhanai-lead'
                  value={editingModule.partnerUrl || ''}
                  onChange={(e) =>
                    setEditingModule({ ...editingModule, partnerUrl: e.target.value })
                  }
                  className='w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm font-mono text-xs'
                />
              </div>

              {/* Consumer Banner Copy */}
              <div>
                <div className='flex items-center justify-between mb-1'>
                  <label className='text-xs font-semibold text-gray-300'>Badge Highlight</label>
                  <span className='text-[10px] text-gray-500'>{(editingModule.badgeText || '').length}/60</span>
                </div>
                <input
                  type='text'
                  maxLength={60}
                  placeholder='e.g., INSTANT CASHBACK, ZERO BROKERAGE'
                  value={editingModule.badgeText || ''}
                  onChange={(e) =>
                    setEditingModule({ ...editingModule, badgeText: e.target.value })
                  }
                  className='w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm'
                />
              </div>

              <div>
                <div className='flex items-center justify-between mb-1'>
                  <label className='text-xs font-semibold text-gray-300'>Headline *</label>
                  <span className='text-[10px] text-gray-500'>{(editingModule.bannerHeadline || '').length}/120</span>
                </div>
                <input
                  type='text'
                  maxLength={120}
                  placeholder='Compelling value proposition for user dashboard banner'
                  value={editingModule.bannerHeadline || ''}
                  onChange={(e) =>
                    setEditingModule({ ...editingModule, bannerHeadline: e.target.value })
                  }
                  className='w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm'
                  required
                />
              </div>

              <div>
                <div className='flex items-center justify-between mb-1'>
                  <label className='text-xs font-semibold text-gray-300'>Subtext</label>
                  <span className='text-[10px] text-gray-500'>{(editingModule.bannerSubtext || '').length}/300</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={300}
                  placeholder='Explaining how this partner tool accelerates wealth or saves taxes...'
                  value={editingModule.bannerSubtext || ''}
                  onChange={(e) =>
                    setEditingModule({ ...editingModule, bannerSubtext: e.target.value })
                  }
                  className='w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-sm'
                />
              </div>

              {/* Footer */}
              <div className='flex items-center justify-end gap-3 pt-4 border-t border-slate-800'>
                <button
                  type='button'
                  onClick={() => setEditingModule(null)}
                  className='px-4 py-2 rounded-xl text-sm font-medium text-gray-400 hover:text-white bg-slate-800'
                >
                  Cancel
                </button>
                <button
                  type='submit'
                  disabled={isSaving}
                  className='px-5 py-2 rounded-xl text-sm font-semibold text-white bg-purple-600 hover:bg-purple-500 shadow-lg shadow-purple-900/30'
                >
                  {isSaving ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PREVIEW SANDBOX MODAL */}
      {previewModule && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs'>
          <div className='bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-lg p-6 shadow-2xl'>
            <div className='flex items-center justify-between pb-3 border-b border-slate-800'>
              <h3 className='text-sm font-bold text-white flex items-center gap-2'>
                <Eye className='h-4 w-4 text-purple-400' />
                Consumer Card Sandbox Preview
              </h3>
              <button
                onClick={() => setPreviewModule(null)}
                className='text-gray-400 hover:text-white p-1 rounded-lg'
              >
                ✕
              </button>
            </div>

            <div className='mt-4 p-5 rounded-2xl bg-gradient-to-br from-slate-900 via-purple-950/20 to-slate-900 border border-purple-500/30 shadow-xl'>
              <div className='flex items-center justify-between gap-2 mb-2'>
                <span className='px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30'>
                  {previewModule.badgeText || 'Special Offer'}
                </span>
                <span className='text-[11px] text-gray-400 font-medium'>
                  Partnered with {previewModule.partnerName || 'Verified Provider'}
                </span>
              </div>

              <h4 className='text-base font-bold text-white mt-2'>{previewModule.bannerHeadline}</h4>
              <p className='text-xs text-gray-300 mt-1 leading-relaxed'>{previewModule.bannerSubtext}</p>

              <div className='mt-4 pt-3 border-t border-purple-900/40 flex items-center justify-between'>
                <div className='text-xs text-emerald-400 font-semibold'>100% Free for DhanAI Users</div>
                <button
                  type='button'
                  className='inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md transition-colors'
                >
                  Explore Offer <ExternalLink className='h-3 w-3' />
                </button>
              </div>
            </div>

            <p className='text-center text-[11px] text-gray-500 mt-4'>
              This is an interactive simulation of how the card appears on the consumer screen when activated.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
