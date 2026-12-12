'use client';

import { useState, useEffect } from 'react';
import {
  Coins,
  ShieldAlert,
  Sparkles,
  Users,
  Settings,
  Plus,
  RefreshCw,
  Search,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet,
  Layers,
  Award,
  ArrowUpRight,
  ArrowDownLeft,
  Calendar,
  Lock,
  ChevronRight,
  Trash2,
  UserPlus,
  UserCheck,
  Check,
  X,
  Loader2,
  Sliders,
} from 'lucide-react';
import { PlanCreditConfig, UseCaseConfig } from '@/lib/credits/types';
import { ActionPermissionMap } from '@/lib/admin/permissions';
import { AdminBatchTopUpCard } from './admin-batch-topup-card';

type TabType = 'plans' | 'usecases' | 'users' | 'groups' | 'grants' | 'ledger';

type Props = {
  initialPlanConfigs: PlanCreditConfig[];
  initialUseCases: UseCaseConfig[];
  userPermissions: ActionPermissionMap;
  isMaster: boolean;
};

export function AdminCreditManager({
  initialPlanConfigs,
  initialUseCases,
  userPermissions,
  isMaster,
}: Props) {
  const [activeTab, setActiveTab] = useState<TabType>('plans');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Tab 1: Plan Configs
  const [planConfigs, setPlanConfigs] = useState<PlanCreditConfig[]>(initialPlanConfigs);
  const [savingPlan, setSavingPlan] = useState<string | null>(null);

  // Tab 2: Use Cases
  const [useCases, setUseCases] = useState<UseCaseConfig[]>(initialUseCases);
  const [savingUseCase, setSavingUseCase] = useState<string | null>(null);

  // Tab 3: User Overrides & Search
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [selectedUserDetails, setSelectedUserDetails] = useState<any | null>(null);
  const [isLoadingUserDetails, setIsLoadingUserDetails] = useState(false);
  const [customMaxBalance, setCustomMaxBalance] = useState<string>('');
  const [overrideNotes, setOverrideNotes] = useState<string>('');
  const [isSavingOverride, setIsSavingOverride] = useState(false);
  const [adjustAmount, setAdjustAmount] = useState<string>('');
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [isAdjusting, setIsAdjusting] = useState(false);

  // Tab 4: Groups
  const [groups, setGroups] = useState<any[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [isCreatingGroup, setIsCreatingGroup] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<any | null>(null);
  const [groupMembers, setGroupMembers] = useState<any[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [addUserToGroupQuery, setAddUserToGroupQuery] = useState('');
  const [memberSearchResults, setMemberSearchResults] = useState<any[]>([]);

  // Tab 5: Bonus Grants
  const [grants, setGrants] = useState<any[]>([]);
  const [isLoadingGrants, setIsLoadingGrants] = useState(false);
  const [grantTargetType, setGrantTargetType] = useState<'USER' | 'GROUP'>('USER');
  const [grantTargetUserId, setGrantTargetUserId] = useState('');
  const [grantTargetGroupId, setGrantTargetGroupId] = useState('');
  const [grantAmount, setGrantAmount] = useState<string>('5');
  const [grantReason, setGrantReason] = useState<string>('Special incentive bonus');
  const [isSubmittingGrant, setIsSubmittingGrant] = useState(false);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  // Tab 6: Ledger
  const [transactions, setTransactions] = useState<any[]>([]);
  const [ledgerPage, setLedgerPage] = useState(1);
  const [ledgerTotalPages, setLedgerTotalPages] = useState(1);
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState<string>('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [isLoadingLedger, setIsLoadingLedger] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const canEdit = isMaster || userPermissions.EDIT;
  const canAdd = isMaster || userPermissions.ADD;
  const canDelete = isMaster || userPermissions.DELETE;

  // Initial load helper for tabs
  useEffect(() => {
    if (activeTab === 'groups') {
      loadGroups();
    } else if (activeTab === 'grants') {
      loadGrants();
      loadGroups();
    } else if (activeTab === 'ledger') {
      loadLedger(1, ledgerTypeFilter, ledgerSearch);
    }
  }, [activeTab]);

  // Load Groups
  const loadGroups = async () => {
    setIsLoadingGroups(true);
    try {
      const res = await fetch('/api/admin/credits/groups');
      const data = await res.json();
      if (res.ok && data.data) {
        setGroups(data.data);
      }
    } catch {
      showToast('Failed to load credit groups', 'error');
    } finally {
      setIsLoadingGroups(false);
    }
  };

  // Load Grants
  const loadGrants = async () => {
    setIsLoadingGrants(true);
    try {
      const res = await fetch('/api/admin/credits/grants');
      const data = await res.json();
      if (res.ok && data.data) {
        setGrants(data.data);
      }
    } catch {
      showToast('Failed to load bonus grants', 'error');
    } finally {
      setIsLoadingGrants(false);
    }
  };

  // Load Ledger
  const loadLedger = async (page: number, type: string, search: string) => {
    setIsLoadingLedger(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: '20' });
      if (type !== 'ALL') params.append('type', type);
      if (search.trim()) params.append('search', search.trim());

      const res = await fetch(`/api/admin/credits/transactions?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.data) {
        setTransactions(data.data.transactions || []);
        setLedgerTotalPages(data.data.pagination?.totalPages || 1);
        setLedgerPage(page);
      }
    } catch {
      showToast('Failed to load ledger transactions', 'error');
    } finally {
      setIsLoadingLedger(false);
    }
  };

  // Save Plan Config
  const handleSavePlanConfig = async (plan: string) => {
    if (!canEdit) return;
    const cfg = planConfigs.find((c) => c.plan === plan);
    if (!cfg) return;

    setSavingPlan(plan);
    try {
      const res = await fetch(`/api/admin/credits/config/${plan}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          signupBonus: cfg.signupBonus,
          monthlyTopup: cfg.monthlyTopup,
          maxBalance: cfg.maxBalance,
          isActive: cfg.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update plan configuration');
      showToast(`Updated ${plan} credit rules successfully!`);
    } catch (err: any) {
      showToast(err.message || 'Error saving plan', 'error');
    } finally {
      setSavingPlan(null);
    }
  };

  // Save Use Case
  const handleSaveUseCase = async (uc: UseCaseConfig) => {
    if (!canEdit) return;
    setSavingUseCase(uc.key);
    try {
      const res = await fetch(`/api/admin/credits/use-cases/${uc.key}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          creditCost: uc.creditCost,
          isActive: uc.isActive,
          label: uc.label,
          description: uc.description,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update use case');
      showToast(`Saved ${uc.label} quota cost: ${uc.creditCost} credit(s)`);
    } catch (err: any) {
      showToast(err.message || 'Error saving use case', 'error');
    } finally {
      setSavingUseCase(null);
    }
  };

  // Search users for override
  const handleSearchUsers = async (query: string) => {
    if (!query.trim() || query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearchingUsers(true);
    try {
      const res = await fetch(`/api/admin/users?search=${encodeURIComponent(query)}&limit=8`);
      const data = await res.json();
      if (res.ok && data.data?.users) {
        setSearchResults(data.data.users);
      }
    } catch {
      // quiet fail
    } finally {
      setIsSearchingUsers(false);
    }
  };

  // Select user and fetch their detailed credit info
  const handleSelectUser = async (user: any) => {
    setSelectedUser(user);
    setIsLoadingUserDetails(true);
    try {
      const res = await fetch(`/api/admin/credits/users/${user.id}`);
      const data = await res.json();
      if (res.ok && data.data) {
        setSelectedUserDetails(data.data);
        setCustomMaxBalance(data.data.user?.creditOverride?.maxBalance !== null && data.data.user?.creditOverride?.maxBalance !== undefined ? String(data.data.user.creditOverride.maxBalance) : '');
        setOverrideNotes(data.data.user?.creditOverride?.notes || '');
      }
    } catch {
      showToast('Failed to load user credit details', 'error');
    } finally {
      setIsLoadingUserDetails(false);
    }
  };

  // Save User Override
  const handleSaveUserOverride = async () => {
    if (!canEdit || !selectedUser) return;
    setIsSavingOverride(true);
    try {
      const parsedMax = customMaxBalance.trim() ? parseInt(customMaxBalance) : null;
      const res = await fetch(`/api/admin/credits/users/${selectedUser.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          maxBalance: parsedMax,
          notes: overrideNotes.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update user override');
      showToast('User credit override updated successfully!');
      handleSelectUser(selectedUser);
    } catch (err: any) {
      showToast(err.message || 'Error saving override', 'error');
    } finally {
      setIsSavingOverride(false);
    }
  };

  // Execute Manual Credit Adjustment
  const handleExecuteAdjustment = async () => {
    if (!canEdit || !selectedUser) return;
    const amountNum = parseInt(adjustAmount);
    if (isNaN(amountNum) || amountNum === 0) {
      showToast('Please enter a valid non-zero adjustment amount', 'error');
      return;
    }
    if (!adjustReason.trim()) {
      showToast('Please provide a reason for the adjustment', 'error');
      return;
    }

    setIsAdjusting(true);
    try {
      const res = await fetch(`/api/admin/credits/users/${selectedUser.id}/adjust`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountNum,
          reason: adjustReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to adjust balance');
      showToast(`Balance adjusted! New balance: ${data.data.newBalance} credits`);
      setAdjustAmount('');
      setAdjustReason('');
      handleSelectUser(selectedUser);
    } catch (err: any) {
      showToast(err.message || 'Error adjusting balance', 'error');
    } finally {
      setIsAdjusting(false);
    }
  };

  // Create Group
  const handleCreateGroup = async () => {
    if (!canAdd || !newGroupName.trim()) return;
    setIsCreatingGroup(true);
    try {
      const res = await fetch('/api/admin/credits/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newGroupName.trim(),
          description: newGroupDesc.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create group');
      showToast(`Group "${newGroupName}" created!`);
      setNewGroupName('');
      setNewGroupDesc('');
      loadGroups();
    } catch (err: any) {
      showToast(err.message || 'Error creating group', 'error');
    } finally {
      setIsCreatingGroup(false);
    }
  };

  // Delete Group
  const handleDeleteGroup = async (groupId: string, name: string) => {
    if (!canDelete) return;

    try {
      const res = await fetch(`/api/admin/credits/groups/${groupId}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete group');
      showToast(`Group "${name}" deleted`);
      if (selectedGroup?.id === groupId) {
        setSelectedGroup(null);
        setGroupMembers([]);
      }
      loadGroups();
    } catch (err: any) {
      showToast(err.message || 'Error deleting group', 'error');
    }
  };

  // Load Members of Group
  const handleSelectGroup = async (group: any) => {
    setSelectedGroup(group);
    setIsLoadingMembers(true);
    try {
      const res = await fetch(`/api/admin/credits/groups/${group.id}/members`);
      const data = await res.json();
      if (res.ok && data.data) {
        setGroupMembers(data.data);
      }
    } catch {
      showToast('Failed to load group members', 'error');
    } finally {
      setIsLoadingMembers(false);
    }
  };

  // Add Member to Group
  const handleAddMemberToGroup = async (userId: string) => {
    if (!canEdit || !selectedGroup) return;
    try {
      const res = await fetch(`/api/admin/credits/groups/${selectedGroup.id}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIds: [userId] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add member');
      showToast('Member added to group');
      setAddUserToGroupQuery('');
      setMemberSearchResults([]);
      handleSelectGroup(selectedGroup);
      loadGroups();
    } catch (err: any) {
      showToast(err.message || 'Error adding member', 'error');
    }
  };

  // Remove Member from Group
  const handleRemoveMember = async (userId: string) => {
    if (!canDelete || !selectedGroup) return;
    try {
      const res = await fetch(`/api/admin/credits/groups/${selectedGroup.id}/members`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
      if (!res.ok) throw new Error('Failed to remove member');
      showToast('Member removed from group');
      handleSelectGroup(selectedGroup);
      loadGroups();
    } catch (err: any) {
      showToast(err.message || 'Error removing member', 'error');
    }
  };

  // Submit Bonus Grant
  const handleSubmitGrant = async () => {
    if (!canAdd) return;
    const amountNum = parseInt(grantAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      showToast('Please enter a positive credit grant amount', 'error');
      return;
    }
    if (!grantReason.trim()) {
      showToast('Please provide a reason for the bonus grant', 'error');
      return;
    }

    if (grantTargetType === 'USER' && !grantTargetUserId) {
      showToast('Please select a target user', 'error');
      return;
    }
    if (grantTargetType === 'GROUP' && !grantTargetGroupId) {
      showToast('Please select a target group', 'error');
      return;
    }

    setIsSubmittingGrant(true);
    try {
      const res = await fetch('/api/admin/credits/grants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetType: grantTargetType,
          targetUserId: grantTargetType === 'USER' ? grantTargetUserId : undefined,
          targetGroupId: grantTargetType === 'GROUP' ? grantTargetGroupId : undefined,
          amount: amountNum,
          reason: grantReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to apply bonus grant');
      showToast(data.data?.message || 'Bonus grant applied successfully!');
      setGrantAmount('5');
      setGrantReason('Special incentive bonus');
      setGrantTargetUserId('');
      loadGrants();
    } catch (err: any) {
      showToast(err.message || 'Error submitting grant', 'error');
    } finally {
      setIsSubmittingGrant(false);
    }
  };

  return (
    <div className='space-y-6'>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-bold shadow-2xl backdrop-blur-xl border transition-all animate-in fade-in slide-in-from-top-4 ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/40 shadow-emerald-950/50'
              : 'bg-rose-950/90 text-rose-200 border-rose-500/40 shadow-rose-950/50'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle className='h-4 w-4 text-emerald-400 shrink-0' />
          ) : (
            <AlertCircle className='h-4 w-4 text-rose-400 shrink-0' />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className='relative overflow-hidden rounded-3xl border border-purple-800/40 bg-gradient-to-br from-slate-950 via-purple-950/50 to-slate-900 p-6 sm:p-8 text-white shadow-xl shadow-purple-950/20'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-6'>
          <div className='space-y-2'>
            <div className='flex items-center gap-2.5'>
              <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/30'>
                <Coins className='h-5 w-5 font-black' />
              </div>
              <span className='rounded-full bg-purple-900/60 border border-purple-500/30 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-purple-300'>
                Point System Governance
              </span>
            </div>
            <h1 className='text-2xl sm:text-3xl font-black tracking-tight text-white'>
              AI Credit System & Quota Management
            </h1>
            <p className='text-xs sm:text-sm text-purple-200/80 max-w-2xl'>
              Configure onboarding credits, recurring monthly allowances (1st of month), AI feature unit consumption costs, user overrides, client groups, and manual bonus grants.
            </p>
          </div>

          <div className='flex items-center gap-2 shrink-0 self-start md:self-auto'>
            <a
              href='/api/admin/credits/transactions/export'
              className='inline-flex items-center gap-2 rounded-xl bg-purple-900/40 border border-purple-600/40 px-3.5 py-2 text-xs font-bold text-purple-200 hover:bg-purple-800/50 transition-all shadow-sm'
            >
              <FileSpreadsheet className='h-4 w-4 text-amber-400' />
              <span>Export Ledger CSV</span>
            </a>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className='flex items-center gap-2 mt-6 overflow-x-auto pb-1 scrollbar-none border-b border-purple-900/40'>
          {[
            { id: 'plans', label: 'Plan Policy Rules', icon: Sliders },
            { id: 'usecases', label: 'AI Service Costs', icon: Sparkles },
            { id: 'users', label: 'User Overrides & Adjust', icon: Users },
            { id: 'groups', label: 'Client Groups', icon: Layers },
            { id: 'grants', label: 'Bonus Grants', icon: Award },
            { id: 'ledger', label: 'Audit Ledger', icon: FileSpreadsheet },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30'
                    : 'text-purple-300/70 hover:text-white hover:bg-purple-950/40'
                }`}
              >
                <Icon className='h-4 w-4' />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: PLAN POLICY RULES
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'plans' && (
        <div className='space-y-6'>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-5'>
            {planConfigs.map((cfg) => {
              const isFree = cfg.plan === 'FREE';
              const isPro = cfg.plan === 'PRO';
              const isElite = cfg.plan === 'ELITE';
              const isSaving = savingPlan === cfg.plan;

              return (
                <div
                  key={cfg.plan}
                  className={`relative rounded-3xl border p-5 sm:p-6 transition-all shadow-lg ${
                    isFree
                      ? 'border-slate-800 bg-slate-900/80'
                      : isPro
                      ? 'border-blue-800/60 bg-gradient-to-b from-blue-950/40 to-slate-900/90'
                      : 'border-amber-800/60 bg-gradient-to-b from-amber-950/40 to-slate-900/90'
                  }`}
                >
                  <div className='flex items-center justify-between mb-4'>
                    <div className='flex items-center gap-2'>
                      <span
                        className={`rounded-xl px-3 py-1 text-xs font-black uppercase tracking-wider ${
                          isFree
                            ? 'bg-slate-800 text-slate-300'
                            : isPro
                            ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                            : 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                        }`}
                      >
                        {cfg.plan} TIER
                      </span>
                    </div>
                    <label className='relative inline-flex items-center cursor-pointer'>
                      <input
                        type='checkbox'
                        checked={cfg.isActive}
                        disabled={!canEdit}
                        onChange={(e) => {
                          setPlanConfigs((prev) =>
                            prev.map((c) =>
                              c.plan === cfg.plan ? { ...c, isActive: e.target.checked } : c
                            )
                          );
                        }}
                        className='sr-only peer'
                      />
                      <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-600"></div>
                    </label>
                  </div>

                  <p className='text-xs text-slate-400 mb-6'>
                    {isFree && 'Default parameters for standard registered retail users.'}
                    {isPro && 'Enhanced quotas for high-activity PRO investors.'}
                    {isElite && 'Maximum allocations for premium ELITE members.'}
                  </p>

                  <div className='space-y-4'>
                    <div>
                      <div className='flex justify-between text-xs mb-1.5'>
                        <span className='font-bold text-slate-300 flex items-center gap-1.5'>
                          <Sparkles className='h-3.5 w-3.5 text-amber-400' /> First Login Bonus
                        </span>
                        <span className='font-mono font-bold text-amber-400'>
                          {cfg.signupBonus} pts
                        </span>
                      </div>
                      <input
                        type='number'
                        min={0}
                        max={1000}
                        value={cfg.signupBonus}
                        disabled={!canEdit}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          setPlanConfigs((prev) =>
                            prev.map((c) => (c.plan === cfg.plan ? { ...c, signupBonus: val } : c))
                          );
                        }}
                        className='w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>

                    <div>
                      <div className='flex justify-between text-xs mb-1.5'>
                        <span className='font-bold text-slate-300 flex items-center gap-1.5'>
                          <Calendar className='h-3.5 w-3.5 text-blue-400' /> Monthly Top-Up (1st of month)
                        </span>
                        <span className='font-mono font-bold text-blue-400'>
                          +{cfg.monthlyTopup} pts
                        </span>
                      </div>
                      <input
                        type='number'
                        min={0}
                        max={1000}
                        value={cfg.monthlyTopup}
                        disabled={!canEdit}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          setPlanConfigs((prev) =>
                            prev.map((c) => (c.plan === cfg.plan ? { ...c, monthlyTopup: val } : c))
                          );
                        }}
                        className='w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>

                    <div>
                      <div className='flex justify-between text-xs mb-1.5'>
                        <span className='font-bold text-slate-300 flex items-center gap-1.5'>
                          <Lock className='h-3.5 w-3.5 text-purple-400' /> Maximum Allowed Cap
                        </span>
                        <span className='font-mono font-bold text-purple-400'>
                          {cfg.maxBalance} pts max
                        </span>
                      </div>
                      <input
                        type='number'
                        min={1}
                        max={5000}
                        value={cfg.maxBalance}
                        disabled={!canEdit}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 1;
                          setPlanConfigs((prev) =>
                            prev.map((c) => (c.plan === cfg.plan ? { ...c, maxBalance: val } : c))
                          );
                        }}
                        className='w-full rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>
                  </div>

                  <div className='mt-6 pt-4 border-t border-slate-800/80'>
                    <button
                      type='button'
                      disabled={!canEdit || isSaving}
                      onClick={() => handleSavePlanConfig(cfg.plan)}
                      className='w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs py-2.5 transition-all shadow-md shadow-purple-600/20'
                    >
                      {isSaving ? <Loader2 className='h-4 w-4 animate-spin' /> : <Check className='h-4 w-4' />}
                      <span>Save {cfg.plan} Rules</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className='rounded-2xl border border-purple-900/30 bg-purple-950/20 p-4 text-xs text-purple-300/90 flex items-start gap-3'>
            <ShieldAlert className='h-5 w-5 text-purple-400 shrink-0 mt-0.5' />
            <div>
              <p className='font-bold text-purple-200'>Policy Stacking & Hard Blocking Rules</p>
              <p className='mt-1 text-[11px] leading-relaxed'>
                Monthly allowances automatically stack onto existing unused points up to the configured Maximum Cap. On reaching 0 credits, all AI models execute a Hard 402 Block until the next 1st of month refresh or manual admin grant.
              </p>
            </div>
          </div>

          {/* 1M+ Chunked Batch Top-Up & Notifications Dispatcher */}
          <AdminBatchTopUpCard canEdit={canEdit} />
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: AI SERVICE COSTS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'usecases' && (
        <div className='space-y-4'>
          <div className='rounded-3xl border border-slate-800 bg-slate-900/70 overflow-hidden shadow-lg'>
            <div className='p-5 border-b border-slate-800/80 flex items-center justify-between'>
              <div>
                <h3 className='text-sm font-black text-white uppercase tracking-wider'>
                  AI Feature Quota Consumption Costs
                </h3>
                <p className='text-xs text-slate-400 mt-0.5'>
                  Configure how many credits each financial AI feature consumes upon invocation.
                </p>
              </div>
            </div>

            <div className='divide-y divide-slate-800'>
              {useCases.map((uc) => {
                const isSaving = savingUseCase === uc.key;
                return (
                  <div
                    key={uc.key}
                    className='p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-800/30 transition-colors'
                  >
                    <div className='flex items-start gap-3.5'>
                      <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-950/80 border border-purple-700/50 text-purple-300'>
                        <Sparkles className='h-5 w-5' />
                      </div>
                      <div>
                        <div className='flex items-center gap-2'>
                          <span className='font-bold text-white text-sm'>{uc.label}</span>
                          <span className='font-mono text-[10px] text-purple-400 bg-purple-950/80 px-2 py-0.5 rounded-md border border-purple-800/40'>
                            {uc.key}
                          </span>
                        </div>
                        <p className='text-xs text-slate-400 mt-0.5'>{uc.description}</p>
                      </div>
                    </div>

                    <div className='flex items-center gap-4 self-end md:self-auto shrink-0'>
                      <div className='flex items-center gap-2'>
                        <span className='text-xs text-slate-400'>Cost per use:</span>
                        <div className='flex items-center gap-1.5'>
                          <input
                            type='number'
                            min={0}
                            max={100}
                            value={uc.creditCost}
                            disabled={!canEdit}
                            onChange={(e) => {
                              const cost = parseInt(e.target.value) || 0;
                              setUseCases((prev) =>
                                prev.map((u) => (u.key === uc.key ? { ...u, creditCost: cost } : u))
                              );
                            }}
                            className='w-16 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-center text-xs font-mono font-bold text-amber-400 focus:border-purple-500 focus:outline-none'
                          />
                          <span className='text-xs font-semibold text-slate-400'>pt(s)</span>
                        </div>
                      </div>

                      <label className='relative inline-flex items-center cursor-pointer'>
                        <input
                          type='checkbox'
                          checked={uc.isActive}
                          disabled={!canEdit}
                          onChange={(e) => {
                            setUseCases((prev) =>
                              prev.map((u) => (u.key === uc.key ? { ...u, isActive: e.target.checked } : u))
                            );
                          }}
                          className='sr-only peer'
                        />
                        <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                      </label>

                      <button
                        type='button'
                        disabled={!canEdit || isSaving}
                        onClick={() => handleSaveUseCase(uc)}
                        className='inline-flex items-center gap-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs px-3.5 py-2 transition-all shadow-sm'
                      >
                        {isSaving ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Check className='h-3.5 w-3.5' />}
                        <span>Update</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: USER OVERRIDES & ADJUSTMENTS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'users' && (
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6'>
          {/* User Search & Selection Column */}
          <div className='lg:col-span-5 space-y-4'>
            <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-4'>
              <h3 className='text-sm font-black text-white uppercase tracking-wider flex items-center gap-2'>
                <Search className='h-4 w-4 text-purple-400' /> Locate Platform Investor
              </h3>

              <div className='relative'>
                <input
                  type='text'
                  value={userSearchQuery}
                  placeholder='Search user by name or email...'
                  onChange={(e) => {
                    setUserSearchQuery(e.target.value);
                    handleSearchUsers(e.target.value);
                  }}
                  className='w-full rounded-2xl border border-slate-700/80 bg-slate-950/80 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-purple-500 focus:outline-none'
                />
                {isSearchingUsers && (
                  <Loader2 className='absolute right-3.5 top-3 h-4 w-4 animate-spin text-purple-400' />
                )}
              </div>

              {searchResults.length > 0 && (
                <div className='divide-y divide-slate-800/80 max-h-60 overflow-y-auto custom-scrollbar border border-slate-800 rounded-2xl bg-slate-950/50'>
                  {searchResults.map((u) => (
                    <button
                      key={u.id}
                      type='button'
                      onClick={() => handleSelectUser(u)}
                      className={`w-full text-left p-3 flex items-center justify-between text-xs transition-colors ${
                        selectedUser?.id === u.id ? 'bg-purple-900/30 text-white' : 'hover:bg-slate-800/50 text-slate-300'
                      }`}
                    >
                      <div>
                        <p className='font-bold text-white'>{u.name || 'Unnamed Investor'}</p>
                        <p className='text-[11px] text-slate-400 font-mono'>{u.email}</p>
                      </div>
                      <span className='rounded-md bg-purple-950 px-2 py-0.5 text-[10px] font-bold text-purple-300 border border-purple-800/40'>
                        {u.plan}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedUserDetails && (
              <div className='rounded-3xl border border-purple-900/50 bg-gradient-to-b from-purple-950/30 to-slate-900/90 p-5 shadow-lg space-y-4'>
                <div className='flex items-center justify-between'>
                  <span className='text-xs font-bold text-purple-300 uppercase tracking-wider'>
                    Active Credit Balance
                  </span>
                  <span className='rounded-full bg-emerald-950 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300'>
                    LIVE QUOTA
                  </span>
                </div>

                <div className='flex items-baseline gap-2'>
                  <span className='text-4xl font-black text-amber-400 font-mono'>
                    {selectedUserDetails.creditInfo?.balance ?? 0}
                  </span>
                  <span className='text-sm font-semibold text-slate-400'>
                    / {selectedUserDetails.creditInfo?.maxBalance ?? 10} pts allowed
                  </span>
                </div>

                <div className='grid grid-cols-2 gap-3 text-xs border-t border-purple-900/40 pt-3 text-slate-400'>
                  <div>
                    <span className='text-[10px] uppercase font-bold text-slate-500 block'>Lifetime Earned</span>
                    <span className='font-mono font-bold text-emerald-400'>
                      +{selectedUserDetails.creditInfo?.lifetimeEarned ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className='text-[10px] uppercase font-bold text-slate-500 block'>Lifetime Used</span>
                    <span className='font-mono font-bold text-rose-400'>
                      -{selectedUserDetails.creditInfo?.lifetimeUsed ?? 0}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* User Overrides and Adjustments Actions Column */}
          <div className='lg:col-span-7 space-y-4'>
            {selectedUser ? (
              <div className='space-y-4'>
                {/* 1. Special Max Balance Override Form */}
                <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-4'>
                  <div className='flex items-center justify-between'>
                    <h3 className='text-sm font-black text-white uppercase tracking-wider flex items-center gap-2'>
                      <Sliders className='h-4 w-4 text-purple-400' /> Per-User Special Max Cap Override
                    </h3>
                    {selectedUserDetails?.creditInfo?.hasOverride && (
                      <span className='rounded-full bg-amber-950/80 border border-amber-500/40 px-2.5 py-0.5 text-[10px] font-bold text-amber-300'>
                        Custom Override Active
                      </span>
                    )}
                  </div>

                  <p className='text-xs text-slate-400'>
                    Allows overriding the default {selectedUser.plan} max cap (e.g. for VIP accounts, enterprise demos, or partner clients). Leave blank to revert to standard tier policy.
                  </p>

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <label className='block text-xs font-bold text-slate-300 mb-1.5'>
                        Custom Max Balance (points)
                      </label>
                      <input
                        type='number'
                        min={1}
                        max={10000}
                        value={customMaxBalance}
                        placeholder='e.g. 50 (blank = default)'
                        disabled={!canEdit}
                        onChange={(e) => setCustomMaxBalance(e.target.value)}
                        className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>
                    <div>
                      <label className='block text-xs font-bold text-slate-300 mb-1.5'>
                        Reason / VIP Notes
                      </label>
                      <input
                        type='text'
                        value={overrideNotes}
                        maxLength={500}
                        placeholder='e.g. Priority beta investor'
                        disabled={!canEdit}
                        onChange={(e) => setOverrideNotes(e.target.value)}
                        className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>
                  </div>

                  <div className='flex justify-end gap-2 pt-2'>
                    {selectedUserDetails?.creditInfo?.hasOverride && (
                      <button
                        type='button'
                        disabled={!canEdit || isSavingOverride}
                        onClick={() => {
                          setCustomMaxBalance('');
                          setOverrideNotes('');
                          handleSaveUserOverride();
                        }}
                        className='inline-flex items-center gap-1.5 rounded-xl border border-rose-800/50 bg-rose-950/40 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-900/50 transition-all'
                      >
                        <Trash2 className='h-3.5 w-3.5' /> Clear Override
                      </button>
                    )}
                    <button
                      type='button'
                      disabled={!canEdit || isSavingOverride}
                      onClick={handleSaveUserOverride}
                      className='inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 transition-all shadow-md shadow-purple-600/20'
                    >
                      {isSavingOverride ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Check className='h-3.5 w-3.5' />}
                      <span>Save Override</span>
                    </button>
                  </div>
                </div>

                {/* 2. Manual Immediate Balance Adjustment */}
                <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-4'>
                  <h3 className='text-sm font-black text-white uppercase tracking-wider flex items-center gap-2'>
                    <Coins className='h-4 w-4 text-amber-400' /> Manual Balance Adjustment
                  </h3>

                  <p className='text-xs text-slate-400'>
                    Directly grant bonus credits (+) or deduct credits (-) from this specific investor.
                  </p>

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                    <div>
                      <label className='block text-xs font-bold text-slate-300 mb-1.5'>
                        Adjustment Amount (+ / -)
                      </label>
                      <input
                        type='number'
                        value={adjustAmount}
                        placeholder='e.g. +5 or -2'
                        disabled={!canEdit}
                        onChange={(e) => setAdjustAmount(e.target.value)}
                        className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono font-bold text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>
                    <div>
                      <label className='block text-xs font-bold text-slate-300 mb-1.5'>
                        Audit Reason
                      </label>
                      <input
                        type='text'
                        value={adjustReason}
                        maxLength={500}
                        placeholder='e.g. Goodwill refund for query timeout'
                        disabled={!canEdit}
                        onChange={(e) => setAdjustReason(e.target.value)}
                        className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>
                  </div>

                  <div className='flex justify-end pt-2'>
                    <button
                      type='button'
                      disabled={!canEdit || isAdjusting}
                      onClick={handleExecuteAdjustment}
                      className='inline-flex items-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold text-xs px-4 py-2 transition-all shadow-md shadow-amber-600/20'
                    >
                      {isAdjusting ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Award className='h-3.5 w-3.5' />}
                      <span>Execute Adjustment</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className='rounded-3xl border border-dashed border-slate-800 p-12 text-center text-slate-500 space-y-2'>
                <Users className='h-8 w-8 mx-auto text-slate-600' />
                <p className='text-xs font-bold text-slate-400'>No user selected</p>
                <p className='text-[11px] max-w-sm mx-auto'>
                  Search for a user on the left to inspect their balance, set custom max capacity overrides, or issue instant manual adjustments.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 4: CLIENT GROUPS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'groups' && (
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6'>
          {/* Group List & Creation */}
          <div className='lg:col-span-5 space-y-4'>
            {/* Create Group Form */}
            {canAdd && (
              <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-3.5'>
                <h3 className='text-sm font-black text-white uppercase tracking-wider flex items-center gap-2'>
                  <Plus className='h-4 w-4 text-purple-400' /> Create New Client Group
                </h3>
                <input
                  type='text'
                  value={newGroupName}
                  placeholder='Group Name (e.g. Beta Testers, HNI Clients)'
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                />
                <input
                  type='text'
                  value={newGroupDesc}
                  placeholder='Description (optional)'
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                />
                <button
                  type='button'
                  disabled={isCreatingGroup || !newGroupName.trim()}
                  onClick={handleCreateGroup}
                  className='w-full inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-xs py-2 transition-all shadow-md shadow-purple-600/20'
                >
                  {isCreatingGroup ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Plus className='h-3.5 w-3.5' />}
                  <span>Create Group</span>
                </button>
              </div>
            )}

            {/* Existing Groups List */}
            <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-3'>
              <h3 className='text-sm font-black text-white uppercase tracking-wider flex items-center justify-between'>
                <span>Configured Groups ({groups.length})</span>
                <button
                  onClick={loadGroups}
                  disabled={isLoadingGroups}
                  className='text-slate-400 hover:text-white transition-colors'
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoadingGroups ? 'animate-spin' : ''}`} />
                </button>
              </h3>

              <div className='divide-y divide-slate-800 max-h-96 overflow-y-auto custom-scrollbar'>
                {groups.map((g) => (
                  <div
                    key={g.id}
                    className={`p-3 rounded-2xl transition-colors flex items-center justify-between gap-3 ${
                      selectedGroup?.id === g.id ? 'bg-purple-950/40 border border-purple-800/40' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <button
                      type='button'
                      onClick={() => handleSelectGroup(g)}
                      className='text-left flex-1 min-w-0'
                    >
                      <p className='font-bold text-white text-xs truncate'>{g.name}</p>
                      {g.description && <p className='text-[11px] text-slate-400 truncate'>{g.description}</p>}
                      <span className='inline-block mt-1 text-[10px] font-bold text-purple-300 bg-purple-950 px-2 py-0.5 rounded-md'>
                        {g.memberCount} members
                      </span>
                    </button>

                    {canDelete && (
                      confirmDeleteGroupId === g.id ? (
                        <div className='flex items-center gap-1.5 bg-rose-950/60 p-0.5 px-1.5 rounded-lg border border-rose-800'>
                          <button
                            type='button'
                            onClick={() => {
                              setConfirmDeleteGroupId(null);
                              handleDeleteGroup(g.id, g.name);
                            }}
                            className='text-[10px] font-bold text-rose-400 hover:text-rose-300'
                          >
                            Del?
                          </button>
                          <button
                            type='button'
                            onClick={() => setConfirmDeleteGroupId(null)}
                            className='text-[10px] text-slate-400 hover:text-slate-300'
                          >
                            &times;
                          </button>
                        </div>
                      ) : (
                        <button
                          type='button'
                          onClick={() => setConfirmDeleteGroupId(g.id)}
                          className='text-slate-500 hover:text-rose-400 p-1 transition-colors'
                          title='Delete group'
                        >
                          <Trash2 className='h-3.5 w-3.5' />
                        </button>
                      )
                    )}
                  </div>
                ))}

                {groups.length === 0 && !isLoadingGroups && (
                  <p className='text-xs text-slate-500 text-center py-6'>No client groups created yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* Group Members View Column */}
          <div className='lg:col-span-7 space-y-4'>
            {selectedGroup ? (
              <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-4'>
                <div className='flex items-center justify-between'>
                  <div>
                    <h3 className='text-sm font-black text-white uppercase tracking-wider'>
                      Group: {selectedGroup.name}
                    </h3>
                    <p className='text-xs text-slate-400'>{groupMembers.length} active member(s)</p>
                  </div>
                  <span className='rounded-full bg-purple-950 border border-purple-800/40 px-3 py-1 text-[10px] font-mono text-purple-300'>
                    {selectedGroup.id}
                  </span>
                </div>

                {/* Add member search */}
                {canEdit && (
                  <div className='p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2'>
                    <label className='block text-xs font-bold text-slate-300'>Add User to this Group</label>
                    <div className='flex gap-2'>
                      <input
                        type='text'
                        value={addUserToGroupQuery}
                        placeholder='Search user email...'
                        onChange={async (e) => {
                          setAddUserToGroupQuery(e.target.value);
                          if (e.target.value.length >= 2) {
                            try {
                              const res = await fetch(`/api/admin/users?search=${encodeURIComponent(e.target.value)}&limit=5`);
                              const d = await res.json();
                              setMemberSearchResults(d.data?.users || []);
                            } catch {}
                          } else {
                            setMemberSearchResults([]);
                          }
                        }}
                        className='flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-purple-500 focus:outline-none'
                      />
                    </div>

                    {memberSearchResults.length > 0 && (
                      <div className='divide-y divide-slate-800 border border-slate-800 rounded-xl bg-slate-900 max-h-40 overflow-y-auto custom-scrollbar mt-1'>
                        {memberSearchResults.map((u) => (
                          <div key={u.id} className='p-2 flex items-center justify-between text-xs'>
                            <div>
                              <p className='font-bold text-white'>{u.name || u.email}</p>
                              <p className='text-[10px] text-slate-400 font-mono'>{u.email}</p>
                            </div>
                            <button
                              type='button'
                              onClick={() => handleAddMemberToGroup(u.id)}
                              className='rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-bold px-2.5 py-1'
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Members list */}
                <div className='divide-y divide-slate-800 border border-slate-800 rounded-2xl overflow-hidden max-h-96 overflow-y-auto custom-scrollbar'>
                  {groupMembers.map((m) => (
                    <div key={m.id} className='p-3 flex items-center justify-between text-xs hover:bg-slate-800/30'>
                      <div>
                        <p className='font-bold text-white'>{m.userName || 'Unnamed Investor'}</p>
                        <p className='text-[11px] text-slate-400 font-mono'>{m.userEmail}</p>
                      </div>
                      <div className='flex items-center gap-3'>
                        <span className='font-mono font-bold text-amber-400 text-xs'>
                          {m.currentBalance} pts
                        </span>
                        {canDelete && (
                          <button
                            type='button'
                            onClick={() => handleRemoveMember(m.userId)}
                            className='text-slate-500 hover:text-rose-400 p-1 transition-colors'
                            title='Remove member from group'
                          >
                            <X className='h-3.5 w-3.5' />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {groupMembers.length === 0 && !isLoadingMembers && (
                    <p className='text-xs text-slate-500 text-center py-8'>No members in this group yet.</p>
                  )}
                </div>
              </div>
            ) : (
              <div className='rounded-3xl border border-dashed border-slate-800 p-12 text-center text-slate-500 space-y-2'>
                <Layers className='h-8 w-8 mx-auto text-slate-600' />
                <p className='text-xs font-bold text-slate-400'>Select a group</p>
                <p className='text-[11px] max-w-sm mx-auto'>
                  Pick a group from the list on the left to manage its enrolled users and apply group-wide credit grants.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 5: BONUS GRANTS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'grants' && (
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-6'>
          {/* Grant Submission Form */}
          <div className='lg:col-span-5 space-y-4'>
            <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-4'>
              <h3 className='text-sm font-black text-white uppercase tracking-wider flex items-center gap-2'>
                <Award className='h-4 w-4 text-amber-400' /> Grant Bonus Allowance
              </h3>

              <div className='flex rounded-xl bg-slate-950 p-1 border border-slate-800 text-xs font-bold'>
                <button
                  type='button'
                  onClick={() => setGrantTargetType('USER')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    grantTargetType === 'USER' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Individual User
                </button>
                <button
                  type='button'
                  onClick={() => setGrantTargetType('GROUP')}
                  className={`flex-1 py-1.5 rounded-lg transition-all ${
                    grantTargetType === 'GROUP' ? 'bg-purple-600 text-white shadow-sm' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Entire Client Group
                </button>
              </div>

              {grantTargetType === 'USER' ? (
                <div>
                  <label className='block text-xs font-bold text-slate-300 mb-1.5'>Target User ID / Email</label>
                  <input
                    type='text'
                    value={grantTargetUserId}
                    placeholder='Paste target user ID...'
                    onChange={(e) => setGrantTargetUserId(e.target.value)}
                    className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white focus:border-purple-500 focus:outline-none'
                  />
                </div>
              ) : (
                <div>
                  <label className='block text-xs font-bold text-slate-300 mb-1.5'>Select Target Group</label>
                  <select
                    value={grantTargetGroupId}
                    onChange={(e) => setGrantTargetGroupId(e.target.value)}
                    className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                  >
                    <option value=''>-- Choose group --</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.memberCount} members)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className='block text-xs font-bold text-slate-300 mb-1.5'>Bonus Amount (points)</label>
                <input
                  type='number'
                  min={1}
                  max={1000}
                  value={grantAmount}
                  onChange={(e) => setGrantAmount(e.target.value)}
                  className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono font-bold text-amber-400 focus:border-purple-500 focus:outline-none'
                />
              </div>

              <div>
                <label className='block text-xs font-bold text-slate-300 mb-1.5'>Reason for Grant</label>
                <input
                  type='text'
                  value={grantReason}
                  maxLength={500}
                  placeholder='e.g. Festival campaign bonus, early adopter incentive'
                  onChange={(e) => setGrantReason(e.target.value)}
                  className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-semibold text-white focus:border-purple-500 focus:outline-none'
                />
              </div>

              <button
                type='button'
                disabled={!canAdd || isSubmittingGrant}
                onClick={handleSubmitGrant}
                className='w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs py-2.5 transition-all shadow-md shadow-amber-500/20'
              >
                {isSubmittingGrant ? <Loader2 className='h-4 w-4 animate-spin' /> : <Award className='h-4 w-4' />}
                <span>Apply Bonus Grant Immediately</span>
              </button>
            </div>
          </div>

          {/* Historical Grants Ledger */}
          <div className='lg:col-span-7 space-y-4'>
            <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-3'>
              <div className='flex items-center justify-between'>
                <h3 className='text-sm font-black text-white uppercase tracking-wider'>
                  Bonus Grant History ({grants.length})
                </h3>
                <button onClick={loadGrants} className='text-slate-400 hover:text-white'>
                  <RefreshCw className={`h-3.5 w-3.5 ${isLoadingGrants ? 'animate-spin' : ''}`} />
                </button>
              </div>

              <div className='divide-y divide-slate-800 border border-slate-800 rounded-2xl overflow-hidden max-h-[500px] overflow-y-auto custom-scrollbar'>
                {grants.map((g) => (
                  <div key={g.id} className='p-3.5 hover:bg-slate-800/30 text-xs space-y-1.5'>
                    <div className='flex items-center justify-between'>
                      <div className='flex items-center gap-2'>
                        <span className='rounded-md bg-purple-950 px-2 py-0.5 text-[10px] font-bold text-purple-300 border border-purple-800/40'>
                          {g.targetType}
                        </span>
                        <span className='font-bold text-white'>
                          {g.targetType === 'GROUP' ? g.group?.name || 'Group' : `User: ${g.targetUserId?.slice(0, 10)}...`}
                        </span>
                      </div>
                      <span className='font-mono font-bold text-amber-400'>
                        +{g.amount} pts
                      </span>
                    </div>

                    <p className='text-slate-400 text-[11px]'>{g.reason}</p>

                    <div className='flex items-center justify-between text-[10px] text-slate-500 pt-1'>
                      <span>Granted by {g.grantedByEmail}</span>
                      <span>{new Date(g.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}

                {grants.length === 0 && !isLoadingGrants && (
                  <p className='text-xs text-slate-500 text-center py-10'>No bonus grants issued yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 6: AUDIT LEDGER
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'ledger' && (
        <div className='rounded-3xl border border-slate-800 bg-slate-900/70 p-5 shadow-lg space-y-4'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4'>
            <div>
              <h3 className='text-sm font-black text-white uppercase tracking-wider'>
                Immutable Credit Ledger
              </h3>
              <p className='text-xs text-slate-400 mt-0.5'>
                Every credit movement is immutably timestamped and tracked.
              </p>
            </div>

            <div className='flex items-center gap-2.5 flex-wrap'>
              <select
                value={ledgerTypeFilter}
                onChange={(e) => {
                  setLedgerTypeFilter(e.target.value);
                  loadLedger(1, e.target.value, ledgerSearch);
                }}
                className='rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:outline-none'
              >
                <option value='ALL'>All Event Types</option>
                <option value='SIGNUP_BONUS'>SIGNUP_BONUS</option>
                <option value='MONTHLY_TOPUP'>MONTHLY_TOPUP</option>
                <option value='AI_USAGE'>AI_USAGE</option>
                <option value='BONUS_GRANT'>BONUS_GRANT</option>
                <option value='ADMIN_ADJUSTMENT'>ADMIN_ADJUSTMENT</option>
              </select>

              <input
                type='text'
                value={ledgerSearch}
                placeholder='Filter by email/desc...'
                onChange={(e) => {
                  setLedgerSearch(e.target.value);
                  loadLedger(1, ledgerTypeFilter, e.target.value);
                }}
                className='rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white focus:outline-none w-44'
              />

              <button
                onClick={() => loadLedger(ledgerPage, ledgerTypeFilter, ledgerSearch)}
                className='p-1.5 rounded-xl border border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
              >
                <RefreshCw className={`h-4 w-4 ${isLoadingLedger ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className='border border-slate-800 rounded-2xl overflow-x-auto'>
            <table className='w-full text-left text-xs'>
              <thead className='bg-slate-950/80 text-slate-400 font-bold border-b border-slate-800'>
                <tr>
                  <th className='p-3'>Timestamp</th>
                  <th className='p-3'>Investor</th>
                  <th className='p-3'>Type</th>
                  <th className='p-3 text-right'>Delta</th>
                  <th className='p-3 text-right'>Balance After</th>
                  <th className='p-3'>Description</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-800 text-slate-300'>
                {transactions.map((t) => {
                  const isPositive = t.amount > 0;
                  return (
                    <tr key={t.id} className='hover:bg-slate-800/30 font-medium'>
                      <td className='p-3 text-slate-400 font-mono text-[11px] whitespace-nowrap'>
                        {new Date(t.createdAt).toLocaleString()}
                      </td>
                      <td className='p-3 whitespace-nowrap'>
                        <p className='font-bold text-white'>{t.user?.name || 'User'}</p>
                        <p className='text-[10px] text-slate-400 font-mono'>{t.user?.email}</p>
                      </td>
                      <td className='p-3 whitespace-nowrap'>
                        <span className='rounded-md bg-purple-950/80 border border-purple-800/40 px-2 py-0.5 text-[10px] font-bold text-purple-300'>
                          {t.type}
                        </span>
                      </td>
                      <td className={`p-3 text-right font-mono font-bold whitespace-nowrap ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {isPositive ? `+${t.amount}` : t.amount}
                      </td>
                      <td className='p-3 text-right font-mono font-bold text-white whitespace-nowrap'>
                        {t.balanceAfter}
                      </td>
                      <td className='p-3 text-slate-400 text-[11px] max-w-xs truncate'>
                        {t.description}
                      </td>
                    </tr>
                  );
                })}

                {transactions.length === 0 && !isLoadingLedger && (
                  <tr>
                    <td colSpan={6} className='p-8 text-center text-slate-500'>
                      No transactions found matching current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className='flex items-center justify-between text-xs text-slate-400 pt-2'>
            <span>Page {ledgerPage} of {ledgerTotalPages}</span>
            <div className='flex gap-2'>
              <button
                type='button'
                disabled={ledgerPage <= 1 || isLoadingLedger}
                onClick={() => loadLedger(ledgerPage - 1, ledgerTypeFilter, ledgerSearch)}
                className='px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 disabled:opacity-40 hover:text-white'
              >
                Previous
              </button>
              <button
                type='button'
                disabled={ledgerPage >= ledgerTotalPages || isLoadingLedger}
                onClick={() => loadLedger(ledgerPage + 1, ledgerTypeFilter, ledgerSearch)}
                className='px-3 py-1.5 rounded-xl border border-slate-700 bg-slate-950 disabled:opacity-40 hover:text-white'
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
