'use client';

import { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  UserPlus,
  KeyRound,
  Check,
  X,
  Trash2,
  Edit3,
  Search,
  Sparkles,
  Lock,
  Unlock,
  AlertCircle,
  Clock,
  UserCheck,
  UserX,
  Sliders,
} from 'lucide-react';
import { AdminModule, AdminAction } from '@prisma/client';

export type AdminUserAccessItem = {
  id: string;
  userId: string;
  grantedBy: string;
  grantedByEmail: string;
  isActive: boolean;
  notes: string | null;
  createdAt: string | Date;
  user: {
    id: string;
    name: string | null;
    email: string;
    avatar: string | null;
    plan: string;
    isAdminPanelUser: boolean;
    createdAt: string | Date;
  };
  permissions: {
    id: string;
    module: AdminModule;
    action: AdminAction;
  }[];
};

export type EligibleUserItem = {
  id: string;
  name: string | null;
  email: string;
  avatar: string | null;
  plan: string;
  createdAt: string | Date;
};

type Props = {
  masterAdminEmail: string;
  initialAdminUsers: AdminUserAccessItem[];
  initialEligibleUsers: EligibleUserItem[];
  availableModules: AdminModule[];
  availableActions: AdminAction[];
};

const MODULE_LABELS: Record<AdminModule, { label: string; desc: string }> = {
  [AdminModule.DASHBOARD]: {
    label: 'Dashboard & Metrics',
    desc: 'Platform volume, user acquisition, and financial totals',
  },
  [AdminModule.ANALYTICS]: {
    label: 'AI & Diagnostics',
    desc: 'Multi-AI engine health, tax regimes, and risk breakdowns',
  },
  [AdminModule.USERS]: {
    label: 'User Directory',
    desc: 'List of registered platform investors and profile tiers',
  },
  [AdminModule.AUDIT]: {
    label: 'Security Audit Trail',
    desc: 'Immutable security event logs, IPs, and administrative mutations',
  },
  [AdminModule.EMERGENCY]: {
    label: 'Emergency Deals',
    desc: 'Manage liquid MF yields, sweep FDs, and partner affiliate deals',
  },
  [AdminModule.INSURANCE]: {
    label: 'Insurance & Co-Pilot',
    desc: 'Curate health/term deals and configure AI Co-Pilot parameters',
  },
  [AdminModule.ACCESS_MGMT]: {
    label: 'Access Management (Master Only)',
    desc: 'Reserved strictly for Root Administrator',
  },
  [AdminModule.CREDIT_SYSTEM]: {
    label: 'Credit System & AI Quotas',
    desc: 'Configure plan caps, use-case costs, groups, and manual bonus grants',
  },
  [AdminModule.MONETIZATION]: {
    label: 'Partner Monetization & Feature Flags',
    desc: 'Configure 100% free user partner revenue streams, milestone thresholds, and lead tracking',
  },
  [AdminModule.AI_ENGINE]: {
    label: 'AI Usage & Cost Control',
    desc: 'Monitor token expenditure, provider routing, and per-feature AI toggles',
  },
  [AdminModule.SCHEDULER]: {
    label: 'Scheduled Tasks & Automation',
    desc: 'Manage automated cron jobs, monthly top-ups, health checks, and task execution',
  },
  [AdminModule.SYSTEM_ALERTS]: {
    label: 'Operational Alerts & Notifications',
    desc: 'Review and acknowledge live operational alerts, cost spikes, and pending actions',
  },
};

export function AdminAccessManager({
  masterAdminEmail,
  initialAdminUsers,
  initialEligibleUsers,
  availableModules,
  availableActions,
}: Props) {
  const [adminUsers, setAdminUsers] = useState<AdminUserAccessItem[]>(initialAdminUsers);
  const [eligibleUsers, setEligibleUsers] = useState<EligibleUserItem[]>(initialEligibleUsers);
  const [searchEligibleQuery, setSearchEligibleQuery] = useState('');
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Grant Access Modal State
  const [isGrantModalOpen, setIsGrantModalOpen] = useState(false);
  const [selectedUserToGrant, setSelectedUserToGrant] = useState<EligibleUserItem | null>(null);
  const [grantNotes, setGrantNotes] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<Record<string, Set<AdminAction>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Permissions Modal State
  const [editingAdminUser, setEditingAdminUser] = useState<AdminUserAccessItem | null>(null);
  const [confirmingRevokeId, setConfirmingRevokeId] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Modules that can be assigned (excluding ACCESS_MGMT which is Master Admin only)
  const assignableModules = availableModules.filter((m) => m !== AdminModule.ACCESS_MGMT);

  // Initialize fresh permission state
  const resetPermissionSelection = () => {
    const fresh: Record<string, Set<AdminAction>> = {};
    for (const mod of assignableModules) {
      fresh[mod] = new Set<AdminAction>();
    }
    setSelectedPermissions(fresh);
  };

  const handleOpenGrantModal = (user?: EligibleUserItem) => {
    resetPermissionSelection();
    setGrantNotes('');
    if (user) {
      setSelectedUserToGrant(user);
    } else {
      setSelectedUserToGrant(eligibleUsers[0] || null);
    }
    setIsGrantModalOpen(true);
  };

  const handleOpenEditModal = (adminItem: AdminUserAccessItem) => {
    const existingPerms: Record<string, Set<AdminAction>> = {};
    for (const mod of assignableModules) {
      existingPerms[mod] = new Set<AdminAction>();
    }
    for (const p of adminItem.permissions) {
      if (existingPerms[p.module]) {
        existingPerms[p.module].add(p.action);
      }
    }
    setSelectedPermissions(existingPerms);
    setGrantNotes(adminItem.notes || '');
    setEditingAdminUser(adminItem);
  };

  // Quick Preset Handlers
  const applyPreset = (preset: 'FULL' | 'EDITOR' | 'READONLY' | 'CLEAR') => {
    const updated: Record<string, Set<AdminAction>> = {};
    for (const mod of assignableModules) {
      if (preset === 'FULL') {
        updated[mod] = new Set<AdminAction>(availableActions);
      } else if (preset === 'EDITOR') {
        updated[mod] = new Set<AdminAction>([
          AdminAction.VIEW,
          AdminAction.ADD,
          AdminAction.EDIT,
          AdminAction.UPLOAD_SINGLE,
          AdminAction.UPLOAD_CSV,
        ].filter(a => availableActions.includes(a)));
      } else if (preset === 'READONLY') {
        updated[mod] = new Set<AdminAction>([AdminAction.VIEW]);
      } else {
        updated[mod] = new Set<AdminAction>();
      }
    }
    setSelectedPermissions(updated);
  };

  const toggleAction = (module: AdminModule, action: AdminAction) => {
    setSelectedPermissions((prev) => {
      const currentSet = new Set(prev[module] || []);
      if (currentSet.has(action)) {
        currentSet.delete(action);
      } else {
        currentSet.add(action);
      }
      return { ...prev, [module]: currentSet };
    });
  };

  // Submit Grant Access
  const handleGrantAccessSubmit = async () => {
    if (!selectedUserToGrant) {
      showToast('Please select a user to grant admin access to.', 'error');
      return;
    }

    const payloadPermissions = Object.entries(selectedPermissions)
      .map(([mod, actionsSet]) => ({
        module: mod as AdminModule,
        actions: Array.from(actionsSet),
      }))
      .filter((item) => item.actions.length > 0);

    if (payloadPermissions.length === 0) {
      showToast('Please assign at least one module permission.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/access', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: selectedUserToGrant.id,
          notes: grantNotes.trim() || undefined,
          permissions: payloadPermissions,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to grant admin access');
      }

      showToast(`Admin panel access granted to ${selectedUserToGrant.email}!`);
      setIsGrantModalOpen(false);

      // Re-fetch updated list
      const refreshRes = await fetch('/api/admin/access');
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        setAdminUsers(refreshData.data?.adminUsers || []);
        setEligibleUsers(refreshData.data?.eligibleUsers || []);
      }
    } catch (err: any) {
      showToast(err.message || 'Error granting admin access', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Edit Permissions
  const handleEditPermissionsSubmit = async () => {
    if (!editingAdminUser) return;

    const payloadPermissions = Object.entries(selectedPermissions).map(([mod, actionsSet]) => ({
      module: mod as AdminModule,
      actions: Array.from(actionsSet),
    }));

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin/access', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: editingAdminUser.userId,
          notes: grantNotes.trim() || undefined,
          permissions: payloadPermissions,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update admin permissions');
      }

      showToast(`Permissions updated for ${editingAdminUser.user.email}!`);
      setEditingAdminUser(null);

      // Re-fetch
      const refreshRes = await fetch('/api/admin/access');
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        setAdminUsers(refreshData.data?.adminUsers || []);
      }
    } catch (err: any) {
      showToast(err.message || 'Error updating permissions', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Toggle Active/Suspended status
  const handleToggleActive = async (adminItem: AdminUserAccessItem) => {
    const updatedStatus = !adminItem.isActive;
    try {
      const res = await fetch('/api/admin/access', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: adminItem.userId,
          isActive: updatedStatus,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to change user status');
      }

      setAdminUsers((prev) =>
        prev.map((item) =>
          item.userId === adminItem.userId ? { ...item, isActive: updatedStatus } : item
        )
      );

      showToast(
        `${adminItem.user.email} is now ${updatedStatus ? 'Activated' : 'Suspended (Access Disabled)'}`
      );
    } catch (err: any) {
      showToast(err.message || 'Error toggling user status', 'error');
    }
  };

  // Revoke Admin Access entirely
  const handleRevokeAccess = async (adminItem: AdminUserAccessItem) => {
    setConfirmingRevokeId(null);
    try {
      const res = await fetch(`/api/admin/access?userId=${adminItem.userId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to revoke admin access');
      }

      showToast(`Admin access revoked from ${adminItem.user.email}`);

      // Refresh list
      const refreshRes = await fetch('/api/admin/access');
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        setAdminUsers(refreshData.data?.adminUsers || []);
        setEligibleUsers(refreshData.data?.eligibleUsers || []);
      }
    } catch (err: any) {
      showToast(err.message || 'Error revoking access', 'error');
    }
  };

  const filteredEligible = eligibleUsers.filter(
    (u) =>
      u.email.toLowerCase().includes(searchEligibleQuery.toLowerCase()) ||
      (u.name && u.name.toLowerCase().includes(searchEligibleQuery.toLowerCase()))
  );

  return (
    <div className='space-y-6 pb-12'>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-4 py-3 shadow-lg flex items-center gap-2 text-xs font-semibold animate-in fade-in slide-in-from-bottom-2 ${
            toast.type === 'error'
              ? 'bg-rose-600 text-white shadow-rose-500/20'
              : 'bg-emerald-600 text-white shadow-emerald-500/20'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className='h-4 w-4' /> : <Check className='h-4 w-4' />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1'>
              <KeyRound className='h-3 w-3' /> ROLE-BASED ACCESS CONTROL (RBAC)
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Admin Panel Access & Rights
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            Grant normal users access to the admin panel with granular per-module rights (VIEW, ADD, EDIT, DELETE)
          </p>
        </div>

        <button
          onClick={() => handleOpenGrantModal()}
          className='inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white px-4 py-2 text-xs font-bold shadow-md shadow-purple-500/20 transition-all self-start sm:self-auto'
        >
          <UserPlus className='h-4 w-4' />
          <span>Grant New Admin Access</span>
        </button>
      </div>

      {/* Master Admin Root Security Banner */}
      <div className='rounded-2xl border border-amber-200/90 dark:border-amber-900/60 bg-gradient-to-r from-amber-50/80 via-white to-amber-50/50 dark:from-amber-950/30 dark:via-gray-900 dark:to-amber-950/20 p-5 shadow-xs'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
          <div className='flex items-start sm:items-center gap-3.5'>
            <div className='h-10 w-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0'>
              <ShieldCheck className='h-5 w-5' />
            </div>
            <div>
              <div className='flex items-center gap-2'>
                <h3 className='font-bold text-gray-900 dark:text-white text-sm'>
                  Master Root Administrator
                </h3>
                <span className='rounded-md bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200 text-[10px] font-mono px-2 py-0.5 font-bold'>
                  IMMUTABLE FULL ACCESS
                </span>
              </div>
              <p className='text-xs text-gray-600 dark:text-gray-300 font-mono mt-0.5'>
                {masterAdminEmail}
              </p>
              <p className='text-[11px] text-gray-500 dark:text-gray-400 mt-1'>
                Defined securely via environment variable (`MASTER_ADMIN_EMAIL`). Holds permanent root privileges and is the sole authority permitted to grant or revoke administrative rights.
              </p>
            </div>
          </div>
          <div className='flex items-center gap-2 self-start md:self-auto text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-100/70 dark:bg-amber-950/60 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-900'>
            <Lock className='h-3.5 w-3.5' />
            <span>Root Authority Active</span>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className='grid grid-cols-1 sm:grid-cols-3 gap-4'>
        <div className='glass-card p-4 border border-gray-200/80 dark:border-gray-800/80 shadow-xs flex items-center justify-between'>
          <div>
            <p className='text-xs font-medium text-gray-500 dark:text-gray-400'>Delegated Admin Users</p>
            <p className='text-2xl font-black text-gray-900 dark:text-white mt-0.5'>
              {adminUsers.length}
            </p>
            <p className='text-[10px] text-purple-600 dark:text-purple-400 font-semibold mt-1'>
              Assigned custom access
            </p>
          </div>
          <div className='h-10 w-10 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center'>
            <KeyRound className='h-5 w-5' />
          </div>
        </div>

        <div className='glass-card p-4 border border-gray-200/80 dark:border-gray-800/80 shadow-xs flex items-center justify-between'>
          <div>
            <p className='text-xs font-medium text-gray-500 dark:text-gray-400'>Active Administrators</p>
            <p className='text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5'>
              {adminUsers.filter((u) => u.isActive).length}
            </p>
            <p className='text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold mt-1'>
              Currently authorized
            </p>
          </div>
          <div className='h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center'>
            <UserCheck className='h-5 w-5' />
          </div>
        </div>

        <div className='glass-card p-4 border border-gray-200/80 dark:border-gray-800/80 shadow-xs flex items-center justify-between'>
          <div>
            <p className='text-xs font-medium text-gray-500 dark:text-gray-400'>Suspended / Inactive</p>
            <p className='text-2xl font-black text-gray-500 dark:text-gray-400 mt-0.5'>
              {adminUsers.filter((u) => !u.isActive).length}
            </p>
            <p className='text-[10px] text-gray-500 font-semibold mt-1'>Access temporarily paused</p>
          </div>
          <div className='h-10 w-10 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 flex items-center justify-center'>
            <UserX className='h-5 w-5' />
          </div>
        </div>
      </div>

      {/* Admin Users Table */}
      <div className='glass-card border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl overflow-hidden'>
        <div className='p-4 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
          <div className='flex items-center gap-2'>
            <Sliders className='h-4 w-4 text-purple-600' />
            <h2 className='text-sm font-bold text-gray-900 dark:text-white'>
              Configured Admin Panel Users ({adminUsers.length})
            </h2>
          </div>
          <span className='text-xs text-gray-500'>
            Changes take effect immediately on next request
          </span>
        </div>

        {adminUsers.length === 0 ? (
          <div className='p-12 text-center space-y-3'>
            <div className='h-12 w-12 rounded-2xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center'>
              <KeyRound className='h-6 w-6' />
            </div>
            <h3 className='font-bold text-gray-900 dark:text-white text-base'>
              No Delegated Admin Users Yet
            </h3>
            <p className='text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto'>
              Only the Master Administrator currently has access. Click &quot;Grant New Admin Access&quot; to allow other registered platform users into specific sections.
            </p>
            <button
              onClick={() => handleOpenGrantModal()}
              className='inline-flex items-center gap-2 rounded-xl bg-purple-600 text-white px-4 py-2 text-xs font-bold hover:bg-purple-500 transition-colors'
            >
              <UserPlus className='h-4 w-4' />
              <span>Grant First Admin User</span>
            </button>
          </div>
        ) : (
          <div className='divide-y divide-gray-100 dark:divide-gray-800'>
            {adminUsers.map((admin) => (
              <div
                key={admin.id}
                className='p-5 hover:bg-gray-50/40 dark:hover:bg-gray-800/30 transition-colors space-y-4'
              >
                <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
                  {/* User Profile */}
                  <div className='flex items-start gap-3.5'>
                    <div className='h-10 w-10 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold flex items-center justify-center text-sm shrink-0'>
                      {(admin.user.name || admin.user.email).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className='flex items-center gap-2'>
                        <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                          {admin.user.name || 'Anonymous Investor'}
                        </h4>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            admin.isActive
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                              : 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-400'
                          }`}
                        >
                          {admin.isActive ? 'ACTIVE' : 'SUSPENDED'}
                        </span>
                        <span className='rounded-md bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-[10px] font-bold px-2 py-0.5'>
                          {admin.user.plan}
                        </span>
                      </div>
                      <p className='text-xs font-mono text-gray-500 dark:text-gray-400 mt-0.5'>
                        {admin.user.email}
                      </p>
                      {admin.notes && (
                        <p className='text-[11px] text-gray-600 dark:text-gray-300 italic mt-1'>
                          Note: &quot;{admin.notes}&quot;
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className='flex items-center gap-2 self-start md:self-auto'>
                    <button
                      onClick={() => handleToggleActive(admin)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                        admin.isActive
                          ? 'border-amber-200 text-amber-700 dark:border-amber-900/60 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                          : 'border-emerald-200 text-emerald-700 dark:border-emerald-900/60 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                      title={admin.isActive ? 'Temporarily pause access' : 'Reactivate access'}
                    >
                      {admin.isActive ? <Lock className='h-3.5 w-3.5' /> : <Unlock className='h-3.5 w-3.5' />}
                      <span>{admin.isActive ? 'Suspend' : 'Activate'}</span>
                    </button>

                    <button
                      onClick={() => handleOpenEditModal(admin)}
                      className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-bold transition-all'
                    >
                      <Edit3 className='h-3.5 w-3.5 text-purple-600' />
                      <span>Edit Rights</span>
                    </button>

                    {confirmingRevokeId === admin.userId ? (
                      <div className='inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/60 p-1 rounded-xl border border-rose-300 dark:border-rose-800'>
                        <span className='text-[10px] font-bold text-rose-700 dark:text-rose-300 px-1'>Revoke?</span>
                        <button
                          onClick={() => handleRevokeAccess(admin)}
                          className='px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-700'
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setConfirmingRevokeId(null)}
                          className='px-1.5 py-0.5 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 text-[10px]'
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmingRevokeId(admin.userId)}
                        className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-all'
                        title='Completely revoke admin access'
                      >
                        <Trash2 className='h-3.5 w-3.5' />
                        <span>Revoke</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Permissions Badges */}
                <div className='pt-2 border-t border-gray-100/80 dark:border-gray-800/80'>
                  <p className='text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2'>
                    Granted Module Permissions
                  </p>
                  <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2'>
                    {assignableModules.map((mod) => {
                      const permsForMod = admin.permissions.filter((p) => p.module === mod);
                      const hasAny = permsForMod.length > 0;
                      return (
                        <div
                          key={mod}
                          className={`p-2.5 rounded-xl border text-xs flex flex-col justify-between ${
                            hasAny
                              ? 'bg-purple-50/40 dark:bg-purple-950/20 border-purple-200/70 dark:border-purple-900/40'
                              : 'bg-gray-50/30 dark:bg-gray-900/30 border-gray-100 dark:border-gray-800/60 opacity-60'
                          }`}
                        >
                          <span className='font-bold text-gray-800 dark:text-gray-200 text-[11px] mb-1.5'>
                            {MODULE_LABELS[mod]?.label || mod}
                          </span>
                          <div className='flex flex-wrap gap-1'>
                            {availableActions.map((act) => {
                              const isGranted = permsForMod.some((p) => p.action === act);
                              return (
                                <span
                                  key={act}
                                  className={`rounded px-1.5 py-0.5 text-[9px] font-mono font-bold ${
                                    isGranted
                                      ? 'bg-purple-600 text-white'
                                      : 'bg-gray-200 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
                                  }`}
                                >
                                  {act}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MODAL: Grant Admin Access to User */}
      {isGrantModalOpen && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs'>
          <div className='glass-card w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-gray-200 dark:border-gray-800 p-6 shadow-2xl bg-white dark:bg-gray-900 space-y-6'>
            <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2.5'>
                <div className='h-9 w-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center'>
                  <UserPlus className='h-5 w-5' />
                </div>
                <div>
                  <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                    Grant Admin Panel Access
                  </h3>
                  <p className='text-xs text-gray-500 dark:text-gray-400'>
                    Select a registered user and specify their allowed administrative permissions
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsGrantModalOpen(false)}
                className='text-gray-400 hover:text-gray-600 dark:hover:text-white p-1 rounded-lg'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {/* User Selection */}
            <div className='space-y-2'>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300'>
                1. Select Platform User
              </label>

              <div className='relative mb-2'>
                <Search className='absolute left-3 top-2.5 h-4 w-4 text-gray-400' />
                <input
                  type='text'
                  value={searchEligibleQuery}
                  onChange={(e) => setSearchEligibleQuery(e.target.value)}
                  placeholder='Search by email or name...'
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-3 py-2 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500'
                />
              </div>

              <div className='max-h-36 overflow-y-auto rounded-xl border border-gray-200 dark:border-gray-700 divide-y divide-gray-100 dark:divide-gray-800 bg-gray-50/50 dark:bg-gray-800/40'>
                {filteredEligible.length === 0 ? (
                  <div className='p-4 text-center text-xs text-gray-400'>
                    No eligible users found matching your search.
                  </div>
                ) : (
                  filteredEligible.map((u) => {
                    const isSelected = selectedUserToGrant?.id === u.id;
                    return (
                      <div
                        key={u.id}
                        onClick={() => setSelectedUserToGrant(u)}
                        className={`p-2.5 px-3 flex items-center justify-between cursor-pointer text-xs transition-colors ${
                          isSelected
                            ? 'bg-purple-100/80 dark:bg-purple-950/60 font-bold text-purple-900 dark:text-purple-200'
                            : 'hover:bg-gray-100/60 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300'
                        }`}
                      >
                        <div className='flex items-center gap-2'>
                          <div className='h-6 w-6 rounded-full bg-purple-200 dark:bg-purple-900 text-purple-700 dark:text-purple-300 text-[10px] font-bold flex items-center justify-center'>
                            {(u.name || u.email).charAt(0).toUpperCase()}
                          </div>
                          <span>{u.name || 'Anonymous User'}</span>
                          <span className='font-mono text-gray-400 text-[11px]'>({u.email})</span>
                        </div>
                        {isSelected && <Check className='h-4 w-4 text-purple-600' />}
                      </div>
                    );
                  })
                )}
              </div>

              {selectedUserToGrant && (
                <div className='p-3 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-900/60 flex items-center justify-between text-xs'>
                  <div>
                    <span className='font-bold text-purple-900 dark:text-purple-200'>Selected: </span>
                    <span className='text-gray-700 dark:text-gray-300 font-mono'>
                      {selectedUserToGrant.email}
                    </span>
                  </div>
                  <span className='text-[10px] bg-purple-200 dark:bg-purple-900 text-purple-800 dark:text-purple-300 px-2 py-0.5 rounded font-bold'>
                    {selectedUserToGrant.plan} Plan
                  </span>
                </div>
              )}
            </div>

            {/* Optional Notes */}
            <div className='space-y-1'>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300'>
                2. Assignment Notes / Purpose (Optional)
              </label>
              <input
                type='text'
                value={grantNotes}
                onChange={(e) => setGrantNotes(e.target.value)}
                placeholder='e.g. Risk analyst, Ops coordinator, Content moderator...'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500'
              />
            </div>

            {/* Permissions Matrix */}
            <div className='space-y-3'>
              <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2'>
                <label className='block text-xs font-bold text-gray-700 dark:text-gray-300'>
                  3. Configure Granular Rights
                </label>
                {/* Presets */}
                <div className='flex items-center gap-1.5'>
                  <span className='text-[11px] text-gray-400 font-medium'>Presets:</span>
                  <button
                    type='button'
                    onClick={() => applyPreset('READONLY')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 text-gray-700 dark:text-gray-300 transition-colors'
                  >
                    View Only
                  </button>
                  <button
                    type='button'
                    onClick={() => applyPreset('EDITOR')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 hover:bg-purple-200 text-purple-700 dark:text-purple-300 transition-colors'
                  >
                    Editor (No Delete)
                  </button>
                  <button
                    type='button'
                    onClick={() => applyPreset('FULL')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-purple-600 hover:bg-purple-500 text-white transition-colors'
                  >
                    Full Rights
                  </button>
                  <button
                    type='button'
                    onClick={() => applyPreset('CLEAR')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 hover:bg-rose-200 text-rose-700 dark:text-rose-300 transition-colors'
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className='border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-800 text-xs'>
                {assignableModules.map((mod) => {
                  const currentSet = selectedPermissions[mod] || new Set();
                  return (
                    <div
                      key={mod}
                      className='p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-gray-900/60'
                    >
                      <div>
                        <h5 className='font-bold text-gray-900 dark:text-white'>
                          {MODULE_LABELS[mod]?.label || mod}
                        </h5>
                        <p className='text-[11px] text-gray-500 dark:text-gray-400'>
                          {MODULE_LABELS[mod]?.desc}
                        </p>
                      </div>

                      {/* Action Checkboxes */}
                      <div className='flex items-center gap-2 self-start sm:self-auto'>
                        {availableActions.map((act) => {
                          const isChecked = currentSet.has(act);
                          return (
                            <button
                              key={act}
                              type='button'
                              onClick={() => toggleAction(mod, act)}
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${
                                isChecked
                                  ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                  : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100'
                              }`}
                            >
                              <div
                                className={`h-3 w-3 rounded-xs border flex items-center justify-center ${
                                  isChecked
                                    ? 'bg-white border-white text-purple-600'
                                    : 'border-gray-400'
                                }`}
                              >
                                {isChecked && <Check className='h-2.5 w-2.5' />}
                              </div>
                              <span>{act}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Modal Actions */}
            <div className='flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800'>
              <button
                type='button'
                onClick={() => setIsGrantModalOpen(false)}
                className='px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={isSubmitting || !selectedUserToGrant}
                onClick={handleGrantAccessSubmit}
                className='inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md shadow-purple-500/20 disabled:opacity-50 transition-all'
              >
                {isSubmitting ? (
                  <span className='flex items-center gap-1.5'>Saving Rights...</span>
                ) : (
                  <>
                    <Check className='h-4 w-4' />
                    <span>Authorize Admin Access</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit Permissions for Existing Admin */}
      {editingAdminUser && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs'>
          <div className='glass-card w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl border border-gray-200 dark:border-gray-800 p-6 shadow-2xl bg-white dark:bg-gray-900 space-y-6'>
            <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2.5'>
                <div className='h-9 w-9 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center'>
                  <Edit3 className='h-5 w-5' />
                </div>
                <div>
                  <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                    Modify Admin Rights for {editingAdminUser.user.name || 'User'}
                  </h3>
                  <p className='text-xs font-mono text-gray-500 dark:text-gray-400'>
                    {editingAdminUser.user.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditingAdminUser(null)}
                className='text-gray-400 hover:text-gray-600 dark:hover:text-white p-1 rounded-lg'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {/* Notes */}
            <div className='space-y-1'>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300'>
                Assignment Note / Responsibility
              </label>
              <input
                type='text'
                value={grantNotes}
                onChange={(e) => setGrantNotes(e.target.value)}
                placeholder='e.g. Risk analyst, Ops coordinator...'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500'
              />
            </div>

            {/* Granular Matrix */}
            <div className='space-y-3'>
              <div className='flex items-center justify-between'>
                <label className='block text-xs font-bold text-gray-700 dark:text-gray-300'>
                  Module Rights Matrix
                </label>
                <div className='flex items-center gap-1.5'>
                  <button
                    type='button'
                    onClick={() => applyPreset('READONLY')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                  >
                    View Only
                  </button>
                  <button
                    type='button'
                    onClick={() => applyPreset('EDITOR')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                  >
                    Editor
                  </button>
                  <button
                    type='button'
                    onClick={() => applyPreset('FULL')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-purple-600 text-white'
                  >
                    Full
                  </button>
                  <button
                    type='button'
                    onClick={() => applyPreset('CLEAR')}
                    className='text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                  >
                    Clear All
                  </button>
                </div>
              </div>

              <div className='border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-800 text-xs'>
                {assignableModules.map((mod) => {
                  const currentSet = selectedPermissions[mod] || new Set();
                  return (
                    <div
                      key={mod}
                      className='p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-gray-900/60'
                    >
                      <div>
                        <h5 className='font-bold text-gray-900 dark:text-white'>
                          {MODULE_LABELS[mod]?.label || mod}
                        </h5>
                        <p className='text-[11px] text-gray-500 dark:text-gray-400'>
                          {MODULE_LABELS[mod]?.desc}
                        </p>
                      </div>

                      <div className='flex items-center gap-2 self-start sm:self-auto'>
                        {availableActions.map((act) => {
                          const isChecked = currentSet.has(act);
                          return (
                            <button
                              key={act}
                              type='button'
                              onClick={() => toggleAction(mod, act)}
                              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all ${
                                isChecked
                                  ? 'bg-purple-600 text-white border-purple-600'
                                  : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:bg-gray-100'
                              }`}
                            >
                              <div
                                className={`h-3 w-3 rounded-xs border flex items-center justify-center ${
                                  isChecked
                                    ? 'bg-white border-white text-purple-600'
                                    : 'border-gray-400'
                                }`}
                              >
                                {isChecked && <Check className='h-2.5 w-2.5' />}
                              </div>
                              <span>{act}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className='flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800'>
              <button
                type='button'
                onClick={() => setEditingAdminUser(null)}
                className='px-4 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={isSubmitting}
                onClick={handleEditPermissionsSubmit}
                className='inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-md shadow-purple-500/20 transition-all'
              >
                {isSubmitting ? 'Updating...' : 'Save Updated Rights'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
