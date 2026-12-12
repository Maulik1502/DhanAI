'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ExternalLink,
  DollarSign,
  Percent,
  Check,
  X,
  Loader2,
  RefreshCw,
  Award,
  Bot,
  Sliders,
  Save,
  RotateCcw,
  Download,
  UploadCloud,
  FileSpreadsheet,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileText,
  Filter,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import { type InsuranceDeal, sanitizePriorityOrder } from '@/lib/market/insurance-deals';
import { AdminModule, AdminAction, type ModulePermissionMap } from '@/lib/admin/permissions';

export type InsuranceDealRequestItem = {
  id: string;
  dealRefId?: string | null;
  category: string;
  provider: string;
  planName: string;
  coverAmount: number;
  annualPremium: number;
  originalPremium?: number | null;
  discountText?: string | null;
  discountPercent?: number | null;
  claimSettlementRatio: number;
  solvencyRatio: number;
  features: string[];
  bestFor: string;
  rating: number;
  networkHospitals?: number | null;
  sourceUrl?: string | null;
  affiliateCommission?: string | null;
  priorityOrder?: number | null;
  isSponsored: boolean;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  uploadedBy: string;
  uploadedByEmail: string;
  csvBatchId?: string | null;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

type Props = {
  initialDeals?: InsuranceDeal[];
  initialRequests?: InsuranceDealRequestItem[];
  userPermissions?: {
    isMaster: boolean;
    permissions: ModulePermissionMap;
  };
};

export function AdminInsuranceManager({
  initialDeals = [],
  initialRequests = [],
  userPermissions,
}: Props) {
  const [deals, setDeals] = useState<InsuranceDeal[]>(initialDeals);
  const [requests, setRequests] = useState<InsuranceDealRequestItem[]>(initialRequests);
  const [activeTab, setActiveTab] = useState<'APPROVED' | 'REQUESTS' | 'IMPORT'>('APPROVED');
  const [requestFilter, setRequestFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');

  // Modals state
  const [editingDeal, setEditingDeal] = useState<InsuranceDeal | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [previewDeal, setPreviewDeal] = useState<InsuranceDeal | null>(null);
  const [approvingRequest, setApprovingRequest] = useState<InsuranceDealRequestItem | null>(null);
  const [rejectingRequest, setRejectingRequest] = useState<InsuranceDealRequestItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [confirmDeleteDealId, setConfirmDeleteDealId] = useState<string | null>(null);

  // Status & loading
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');

  // Permission flags
  const isMaster = !!userPermissions?.isMaster;
  const insurancePerms = userPermissions?.permissions?.[AdminModule.INSURANCE];
  const canUploadSingle = isMaster || !!insurancePerms?.UPLOAD_SINGLE || !!insurancePerms?.ADD;
  const canUploadCSV = isMaster || !!insurancePerms?.UPLOAD_CSV;
  const canApprove = isMaster || !!insurancePerms?.APPROVE;
  const canEdit = isMaster || !!insurancePerms?.EDIT;
  const canDelete = isMaster || !!insurancePerms?.DELETE;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  // Toggle deal active status
  const handleToggleActive = async (deal: InsuranceDeal) => {
    if (!canEdit) {
      showToast('Permission denied: EDIT permission required');
      return;
    }
    const updated = { ...deal, isActive: !deal.isActive };
    try {
      const res = await fetch('/api/admin/insurance-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDeals((prev) => prev.map((d) => (d.id === deal.id ? updated : d)));
        showToast(`${deal.planName} is now ${updated.isActive ? 'Visible to Users' : 'Hidden from Users'}`);
      }
    } catch {
      showToast('Failed to update deal status');
    }
  };

  // Toggle deal auto-update allowance
  const handleToggleAutoUpdate = async (deal: InsuranceDeal) => {
    if (!canEdit) {
      showToast('Permission denied: EDIT permission required');
      return;
    }
    const updated = { ...deal, autoUpdateAllowed: !deal.autoUpdateAllowed };
    try {
      const res = await fetch('/api/admin/insurance-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDeals((prev) => prev.map((d) => (d.id === deal.id ? updated : d)));
        showToast(
          `${deal.planName} auto-sync is now ${updated.autoUpdateAllowed ? 'Automatic (Direct updates)' : 'Staged (Creates request)'}`
        );
      }
    } catch {
      showToast('Failed to update auto-sync setting');
    }
  };

  // Toggle sponsored badge
  const handleToggleSponsored = async (deal: InsuranceDeal) => {
    if (!canEdit) {
      showToast('Permission denied: EDIT permission required');
      return;
    }
    const nextSponsored = !deal.isSponsored;
    const nextPriority = nextSponsored ? 1 : 101;
    const updated = { ...deal, isSponsored: nextSponsored, priorityOrder: nextPriority };

    try {
      const res = await fetch('/api/admin/insurance-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDeals((prev) => {
          const list = prev.map((d) => (d.id === deal.id ? updated : d));
          return list.sort((a, b) => {
            if (a.isSponsored && !b.isSponsored) return -1;
            if (!a.isSponsored && b.isSponsored) return 1;
            return (a.priorityOrder ?? 999) - (b.priorityOrder ?? 999);
          });
        });
        showToast(`${deal.planName} sponsorship updated (${nextSponsored ? 'Priority #1-100' : 'Priority #101+'})`);
      }
    } catch {
      showToast('Failed to update sponsorship');
    }
  };

  // Move priority order up or down
  const handleMoveOrder = async (deal: InsuranceDeal, direction: 'UP' | 'DOWN') => {
    if (!canEdit) {
      showToast('Permission denied: EDIT permission required');
      return;
    }
    const isSponsored = !!deal.isSponsored;
    const minPriority = isSponsored ? 1 : 101;
    const maxPriority = isSponsored ? 100 : 9999;
    const current = deal.priorityOrder ?? (isSponsored ? 1 : 101);
    const newOrder = direction === 'UP' ? Math.max(minPriority, current - 1) : Math.min(maxPriority, current + 1);

    const updated = { ...deal, priorityOrder: newOrder };

    try {
      const res = await fetch('/api/admin/insurance-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDeals((prev) => {
          const next = prev.map((d) => (d.id === deal.id ? updated : d));
          return next.sort((a, b) => {
            if (a.isSponsored && !b.isSponsored) return -1;
            if (!a.isSponsored && b.isSponsored) return 1;
            return (a.priorityOrder ?? 999) - (b.priorityOrder ?? 999);
          });
        });
        showToast(`Priority updated to #${newOrder}`);
      }
    } catch {
      showToast('Failed to update priority');
    }
  };

  // Delete an approved deal
  const handleDeleteDeal = async (id: string) => {
    if (!canDelete) {
      showToast('Permission denied: DELETE permission required');
      return;
    }
    setConfirmDeleteDealId(null);
    try {
      const res = await fetch(`/api/admin/insurance-deals?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDeals((prev) => prev.filter((d) => d.id !== id));
        showToast('Insurance deal removed from consumer feed');
      }
    } catch {
      showToast('Failed to delete deal');
    }
  };

  // Trigger market sync
  const handleMarketSync = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/insurance-deals', { method: 'PUT' });
      const data = await res.json();
      if (res.ok) {
        // Refetch both deals and requests
        const [refreshedDeals, refreshedRequests] = await Promise.all([
          fetch('/api/admin/insurance-deals').then((r) => r.json()),
          fetch('/api/admin/insurance-deals/requests').then((r) => r.json()),
        ]);

        if (refreshedDeals.data) setDeals(refreshedDeals.data);
        if (refreshedRequests.data) setRequests(refreshedRequests.data);

        showToast(
          `Sync complete: ${data.data?.autoUpdatedCount || 0} direct updates, ${data.data?.queuedRequestsCount || 0} queued in Request Board.`
        );
      } else {
        showToast(data.error || 'Failed to sync market deals');
      }
    } catch {
      showToast('Sync network error');
    } finally {
      setRefreshing(false);
    }
  };

  // Confirm Request Approval
  const handleConfirmApproval = async (
    req: InsuranceDealRequestItem,
    priorityOrder: number,
    isSponsored: boolean,
    autoUpdateAllowed: boolean
  ) => {
    try {
      const res = await fetch(`/api/admin/insurance-deals/requests/${req.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'APPROVE',
          priorityOrder,
          isSponsored,
          autoUpdateAllowed,
        }),
      });

      const json = await res.json();
      if (res.ok && json.data) {
        // Update requests state
        setRequests((prev) =>
          prev.map((r) => (r.id === req.id ? { ...r, status: 'APPROVED' } : r))
        );
        // Add or update in deals
        setDeals((prev) => {
          const exists = prev.some((d) => d.id === json.data.deal.id);
          const next = exists
            ? prev.map((d) => (d.id === json.data.deal.id ? json.data.deal : d))
            : [...prev, json.data.deal];
          return next.sort((a, b) => {
            if (a.isSponsored && !b.isSponsored) return -1;
            if (!a.isSponsored && b.isSponsored) return 1;
            return (a.priorityOrder ?? 999) - (b.priorityOrder ?? 999);
          });
        });

        setApprovingRequest(null);
        showToast(`Approved ${req.planName}! It is now visible to investors.`);
      } else {
        showToast(json.error || 'Failed to approve deal');
      }
    } catch {
      showToast('Network error during approval');
    }
  };

  // Confirm Request Rejection
  const handleConfirmRejection = async () => {
    if (!rejectingRequest) return;
    const trimmedReason = rejectionReason.trim();
    if (trimmedReason.length < 10) {
      showToast('Rejection reason must be at least 10 characters for compliance records');
      return;
    }
    try {
      const res = await fetch(`/api/admin/insurance-deals/requests/${rejectingRequest.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REJECT',
          rejectionReason: trimmedReason,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setRequests((prev) =>
          prev.map((r) =>
            r.id === rejectingRequest.id
              ? { ...r, status: 'REJECTED', rejectionReason: trimmedReason }
              : r
          )
        );
        setRejectingRequest(null);
        setRejectionReason('');
        showToast(`Request rejected: ${rejectingRequest.planName}`);
      } else {
        showToast(json.error || 'Failed to reject request');
      }
    } catch {
      showToast('Network error during rejection');
    }
  };

  // Asynchronously refetch pending requests without full page reload
  const refreshRequests = async () => {
    try {
      setRefreshing(true);
      const res = await fetch('/api/admin/insurance-deals/requests');
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setRequests(json.data);
        }
      }
    } catch {
      // ignore
    } finally {
      setRefreshing(false);
    }
  };

  // Pending count for tab badge
  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;

  const filteredRequests = requests.filter((r) => {
    if (requestFilter === 'ALL') return true;
    return r.status === requestFilter;
  });

  return (
    <div className='space-y-6'>
      {/* Top Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 text-[10px] font-extrabold px-2.5 py-0.5'>
              GOVERNANCE & APPROVAL PIPELINE
            </span>
            <span className='text-[10px] text-gray-400 font-mono'>
              Sponsored: #1-100 • Standard: #101+
            </span>
          </div>
          <h2 className='text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white mt-1'>
            Insurance Deals & Market Management
          </h2>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            Zero unconfirmed deals: All partner uploads and market fetches require approval before investor visibility.
          </p>
        </div>

        <div className='flex items-center gap-2 flex-wrap'>
          {/* Link to Co-Pilot Config Screen */}
          <Link
            href='/admin/insurance/config'
            className='inline-flex items-center gap-1.5 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50/50 dark:bg-purple-950/30 px-3.5 py-2 text-xs font-bold text-purple-700 dark:text-purple-300 hover:bg-purple-100/50 shadow-xs transition-all'
            title='Configure AI Protection Co-Pilot quotas and prompt'
          >
            <Bot className='h-3.5 w-3.5 text-purple-600' />
            <span>Co-Pilot Config</span>
          </Link>

          <a
            href='/api/admin/insurance-deals/export'
            download
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 shadow-xs transition-all'
            title='Export Approved Insurance Deals as CSV'
          >
            <Download className='h-3.5 w-3.5 text-purple-600' />
            <span>Export CSV</span>
          </a>

          <button
            onClick={handleMarketSync}
            disabled={refreshing}
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3.5 py-2 text-xs font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 shadow-xs transition-all disabled:opacity-50'
            title='Fetch latest rates. Direct updates if auto-update is ON; creates requests if OFF'
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Market Sync</span>
          </button>

          {canUploadSingle && (
            <button
              onClick={() => setActiveTab('IMPORT')}
              className='inline-flex items-center gap-1.5 rounded-xl bg-purple-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-purple-500/20 hover:bg-purple-500 transition-all'
            >
              <Plus className='h-3.5 w-3.5' />
              <span>Add / Import Deal</span>
            </button>
          )}
        </div>
      </div>

      {toast && (
        <div className='p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-bold animate-in fade-in duration-150 flex items-center gap-2'>
          <Check className='h-4 w-4 text-emerald-600' />
          <span>{toast}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className='flex items-center gap-2 border-b border-gray-200 dark:border-gray-800 pb-2'>
        <button
          type='button'
          onClick={() => setActiveTab('APPROVED')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'APPROVED'
              ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/20'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          <Award className='h-4 w-4' />
          <span>Approved Deals (Consumer Visible: {deals.length})</span>
        </button>

        <button
          type='button'
          onClick={() => setActiveTab('REQUESTS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all relative ${
            activeTab === 'REQUESTS'
              ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/20'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          <Clock className='h-4 w-4' />
          <span>Request Board & Approvals</span>
          {pendingCount > 0 && (
            <span className='ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-400 text-gray-950'>
              {pendingCount}
            </span>
          )}
        </button>

        {(canUploadSingle || canUploadCSV) && (
          <button
            type='button'
            onClick={() => setActiveTab('IMPORT')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'IMPORT'
                ? 'bg-purple-600 text-white shadow-sm shadow-purple-500/20'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            <UploadCloud className='h-4 w-4' />
            <span>Upload & CSV Import</span>
          </button>
        )}
      </div>

      {/* TAB 1: APPROVED DEALS */}
      {activeTab === 'APPROVED' && (
        <div className='glass-card rounded-2xl border border-gray-200/80 dark:border-gray-800/80 overflow-hidden shadow-xs'>
          <div className='p-3.5 bg-gray-50/50 dark:bg-gray-900/40 border-b border-gray-200/80 dark:border-gray-800 flex items-center justify-between text-xs'>
            <div className='flex items-center gap-2 text-gray-500'>
              <Award className='h-4 w-4 text-purple-600' />
              <span>
                <strong>{deals.filter((d) => d.isActive !== false).length}</strong> deals currently published to investors
              </span>
            </div>
            <div className='text-[11px] text-gray-400'>
              Only deals in this table appear in the investor portal
            </div>
          </div>

          <div className='overflow-x-auto'>
            <table className='w-full text-left text-xs text-gray-600 dark:text-gray-300'>
              <thead className='bg-gray-50/80 dark:bg-gray-900/60 text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 border-b border-gray-200/80 dark:border-gray-800'>
                <tr>
                  <th className='p-3.5'>Rank & Priority</th>
                  <th className='p-3.5'>Partner & Plan</th>
                  <th className='p-3.5'>Category</th>
                  <th className='p-3.5'>Cover / Pricing</th>
                  <th className='p-3.5'>Discount & Promo</th>
                  <th className='p-3.5'>Auto-Sync Setting</th>
                  <th className='p-3.5'>Visibility</th>
                  <th className='p-3.5 text-right'>Actions</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-gray-100 dark:divide-gray-800'>
                {deals.map((deal, idx) => (
                  <tr
                    key={deal.id}
                    className={`hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition-colors ${
                      !deal.isActive ? 'opacity-60 bg-gray-50/30' : ''
                    }`}
                  >
                    {/* Priority & Rank */}
                    <td className='p-3.5 font-bold'>
                      <div className='flex items-center gap-1.5'>
                        <span className='font-mono text-sm font-extrabold text-gray-900 dark:text-white'>
                          #{deal.priorityOrder ?? (deal.isSponsored ? 1 : 101)}
                        </span>
                        <div className='flex flex-col'>
                          <button
                            onClick={() => handleMoveOrder(deal, 'UP')}
                            disabled={!canEdit}
                            className='p-0.5 rounded text-gray-400 hover:text-purple-600 disabled:opacity-30'
                            title='Move Priority Up'
                          >
                            <ArrowUp className='h-3 w-3' />
                          </button>
                          <button
                            onClick={() => handleMoveOrder(deal, 'DOWN')}
                            disabled={!canEdit}
                            className='p-0.5 rounded text-gray-400 hover:text-purple-600 disabled:opacity-30'
                            title='Move Priority Down'
                          >
                            <ArrowDown className='h-3 w-3' />
                          </button>
                        </div>
                        {deal.isSponsored ? (
                          <span className='rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-[9px] font-extrabold px-1.5 py-0.5'>
                            SPONSORED (1-100)
                          </span>
                        ) : (
                          <span className='rounded bg-gray-100 dark:bg-gray-800 text-gray-500 text-[9px] font-mono px-1.5 py-0.5'>
                            101+
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Partner & Policy */}
                    <td className='p-3.5'>
                      <div>
                        <p className='font-bold text-gray-900 dark:text-white text-xs sm:text-sm'>
                          {deal.planName}
                        </p>
                        <p className='text-xs text-gray-500 dark:text-gray-400'>
                          {deal.provider} • CSR {deal.claimSettlementRatio}% • Solvency {deal.solvencyRatio}
                        </p>
                      </div>
                    </td>

                    {/* Category */}
                    <td className='p-3.5'>
                      <span className='rounded-md bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2 py-0.5'>
                        {deal.category}
                      </span>
                    </td>

                    {/* Cover & Price */}
                    <td className='p-3.5 font-mono'>
                      <p className='font-bold text-gray-900 dark:text-white'>
                        {formatINR(deal.coverAmount)}
                      </p>
                      <p className='text-emerald-600 dark:text-emerald-400 font-semibold'>
                        {formatINR(deal.annualPremium)}/yr
                      </p>
                    </td>

                    {/* Discount */}
                    <td className='p-3.5'>
                      {deal.discountText ? (
                        <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
                          <Percent className='h-2.5 w-2.5' />
                          {deal.discountText}
                        </span>
                      ) : (
                        <span className='text-gray-400 italic text-[11px]'>Standard Rate</span>
                      )}
                    </td>

                    {/* Auto-Sync Toggle */}
                    <td className='p-3.5'>
                      <button
                        onClick={() => handleToggleAutoUpdate(deal)}
                        disabled={!canEdit}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                          deal.autoUpdateAllowed
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                            : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                        }`}
                        title={
                          deal.autoUpdateAllowed
                            ? 'Auto-Update ON: Nightly market sync updates directly'
                            : 'Auto-Update OFF: Market updates queued in Request Board'
                        }
                      >
                        <RefreshCw className='h-3 w-3' />
                        <span>{deal.autoUpdateAllowed ? 'Auto-Apply' : 'Approval Required'}</span>
                      </button>
                    </td>

                    {/* Visibility Switch */}
                    <td className='p-3.5'>
                      <button
                        onClick={() => handleToggleActive(deal)}
                        disabled={!canEdit}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all ${
                          deal.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                            : 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                        }`}
                      >
                        {deal.isActive ? <Eye className='h-3 w-3' /> : <EyeOff className='h-3 w-3' />}
                        <span>{deal.isActive ? 'Visible' : 'Hidden'}</span>
                      </button>
                    </td>

                    {/* Actions */}
                    <td className='p-3.5 text-right'>
                      <div className='flex items-center justify-end gap-1.5'>
                        <button
                          onClick={() => handleToggleSponsored(deal)}
                          disabled={!canEdit}
                          className={`p-1.5 rounded-lg border text-xs ${
                            deal.isSponsored
                              ? 'border-amber-300 bg-amber-50 text-amber-600 dark:bg-amber-950 dark:border-amber-800'
                              : 'border-gray-200 text-gray-400 hover:text-amber-600 dark:border-gray-700'
                          }`}
                          title={deal.isSponsored ? 'Remove Sponsored Badge' : 'Pin to Top 100 as Sponsored'}
                        >
                          <Award className='h-3.5 w-3.5' />
                        </button>
                        <button
                          onClick={() => setPreviewDeal(deal)}
                          className='p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-purple-600 hover:border-purple-300 dark:border-gray-700 dark:text-gray-300'
                          title='Preview Deal as Consumer'
                        >
                          <Eye className='h-3.5 w-3.5' />
                        </button>
                        {canEdit && (
                          <button
                            onClick={() => {
                              setEditingDeal(deal);
                              setIsEditModalOpen(true);
                            }}
                            className='p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:text-blue-600 hover:border-blue-300 dark:border-gray-700 dark:text-gray-300'
                            title='Edit Deal Details'
                          >
                            <Edit2 className='h-3.5 w-3.5' />
                          </button>
                        )}
                        {canDelete && (
                          confirmDeleteDealId === deal.id ? (
                            <div className='flex items-center gap-1 bg-rose-50 dark:bg-rose-950/60 p-0.5 px-1 rounded-lg border border-rose-200 dark:border-rose-900'>
                              <button
                                onClick={() => handleDeleteDeal(deal.id)}
                                className='px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-700'
                              >
                                Del?
                              </button>
                              <button
                                onClick={() => setConfirmDeleteDealId(null)}
                                className='px-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 text-[10px]'
                              >
                                &times;
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteDealId(deal.id)}
                              className='p-1.5 rounded-lg border border-gray-200 text-gray-400 hover:text-rose-600 hover:border-rose-300 dark:border-gray-700'
                              title='Delete Deal'
                            >
                              <Trash2 className='h-3.5 w-3.5' />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}

                {deals.length === 0 && (
                  <tr>
                    <td colSpan={8} className='p-8 text-center text-gray-400'>
                      No approved insurance deals found. Click "Add / Import Deal" or "Market Sync" to populate.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: REQUEST BOARD */}
      {activeTab === 'REQUESTS' && (
        <div className='space-y-4'>
          {/* Sub-filter tabs */}
          <div className='flex items-center gap-2'>
            <span className='text-xs font-bold text-gray-500 flex items-center gap-1 mr-1'>
              <Filter className='h-3.5 w-3.5' /> Status:
            </span>
            {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setRequestFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  requestFilter === st
                    ? 'bg-purple-600 text-white shadow-xs'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200'
                }`}
              >
                {st} {st === 'PENDING' && pendingCount > 0 && `(${pendingCount})`}
              </button>
            ))}
          </div>

          <div className='glass-card rounded-2xl border border-gray-200/80 dark:border-gray-800/80 overflow-hidden shadow-xs'>
            <div className='overflow-x-auto'>
              <table className='w-full text-left text-xs text-gray-600 dark:text-gray-300'>
                <thead className='bg-gray-50/80 dark:bg-gray-900/60 text-[11px] uppercase font-bold text-gray-500 dark:text-gray-400 border-b border-gray-200/80 dark:border-gray-800'>
                  <tr>
                    <th className='p-3.5'>Submitted At & By</th>
                    <th className='p-3.5'>Plan & Provider</th>
                    <th className='p-3.5'>Category</th>
                    <th className='p-3.5'>Cover / Premium</th>
                    <th className='p-3.5'>Metrics (CSR/Solvency)</th>
                    <th className='p-3.5'>Notes / Batch</th>
                    <th className='p-3.5'>Status</th>
                    <th className='p-3.5 text-right'>Action</th>
                  </tr>
                </thead>
                <tbody className='divide-y divide-gray-100 dark:divide-gray-800'>
                  {filteredRequests.map((req) => (
                    <tr key={req.id} className='hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition-colors'>
                      {/* Submitter */}
                      <td className='p-3.5'>
                        <p className='font-bold text-gray-900 dark:text-white'>
                          {new Date(req.createdAt).toLocaleDateString()}
                        </p>
                        <p className='text-[11px] text-gray-400 font-mono'>
                          {req.uploadedByEmail}
                        </p>
                      </td>

                      {/* Policy & Provider */}
                      <td className='p-3.5'>
                        <div className='flex items-center gap-1.5'>
                          <p className='font-bold text-gray-900 dark:text-white'>
                            {req.planName}
                          </p>
                          {req.isSponsored && (
                            <span className='rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 text-[8px] font-black px-1.5 py-0.5'>
                              SPONSORED
                            </span>
                          )}
                        </div>
                        <p className='text-xs text-gray-500'>{req.provider}</p>
                      </td>

                      {/* Category */}
                      <td className='p-3.5'>
                        <span className='rounded-md bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2 py-0.5'>
                          {req.category}
                        </span>
                      </td>

                      {/* Cover & Premium */}
                      <td className='p-3.5 font-mono'>
                        <p className='font-bold text-gray-900 dark:text-white'>
                          {formatINR(req.coverAmount)}
                        </p>
                        <p className='text-emerald-600 font-semibold'>
                          {formatINR(req.annualPremium)}/yr
                        </p>
                      </td>

                      {/* Metrics */}
                      <td className='p-3.5'>
                        <p className='text-xs'>CSR: <strong>{req.claimSettlementRatio}%</strong></p>
                        <p className='text-[11px] text-gray-400'>Solvency: {req.solvencyRatio} • Rating: {req.rating}</p>
                      </td>

                      {/* Notes / Batch */}
                      <td className='p-3.5 max-w-xs'>
                        <p className='text-xs text-gray-600 dark:text-gray-300 truncate'>
                          {req.notes || (req.csvBatchId ? `Batch: ${req.csvBatchId}` : 'Single Submission')}
                        </p>
                        {req.rejectionReason && (
                          <p className='text-[10px] text-rose-600 dark:text-rose-400 font-semibold'>
                            Reason: {req.rejectionReason}
                          </p>
                        )}
                      </td>

                      {/* Status */}
                      <td className='p-3.5'>
                        {req.status === 'PENDING' && (
                          <span className='inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold px-2.5 py-0.5'>
                            <Clock className='h-3 w-3' /> PENDING APPROVAL
                          </span>
                        )}
                        {req.status === 'APPROVED' && (
                          <span className='inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold px-2.5 py-0.5'>
                            <CheckCircle2 className='h-3 w-3' /> APPROVED
                          </span>
                        )}
                        {req.status === 'REJECTED' && (
                          <span className='inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 text-[10px] font-extrabold px-2.5 py-0.5'>
                            <XCircle className='h-3 w-3' /> REJECTED
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className='p-3.5 text-right'>
                        {req.status === 'PENDING' ? (
                          canApprove ? (
                            <div className='flex items-center justify-end gap-1.5'>
                              <button
                                onClick={() => setApprovingRequest(req)}
                                className='inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-xs hover:bg-emerald-500'
                              >
                                <Check className='h-3 w-3' />
                                <span>Approve</span>
                              </button>
                              <button
                                onClick={() => {
                                  setRejectingRequest(req);
                                  setRejectionReason('');
                                }}
                                className='inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 text-xs font-bold'
                              >
                                <X className='h-3 w-3' />
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span className='text-[11px] text-gray-400 italic'>Approval required by admin</span>
                          )
                        ) : (
                          <span className='text-[11px] text-gray-400 font-mono'>
                            {req.reviewedBy ? `by ${req.reviewedBy.split('@')[0]}` : 'Processed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredRequests.length === 0 && (
                    <tr>
                      <td colSpan={8} className='p-8 text-center text-gray-400'>
                        No requests found for status "{requestFilter}".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: UPLOAD & CSV IMPORT */}
      {activeTab === 'IMPORT' && (
        <UploadAndImportPanel
          canApprove={canApprove}
          canUploadCSV={canUploadCSV}
          canUploadSingle={canUploadSingle}
          onDealSubmitted={(newReq) => {
            setRequests((prev) => [newReq, ...prev]);
            setActiveTab('REQUESTS');
            setRequestFilter('PENDING');
            showToast('Deal submitted to Request Board for approval!');
          }}
          onDirectlyPublished={(publishedDeal) => {
            setDeals((prev) => [publishedDeal, ...prev]);
            setActiveTab('APPROVED');
            showToast('Deal directly published to consumer feed!');
          }}
          onBatchSubmitted={async () => {
            await refreshRequests();
            setActiveTab('REQUESTS');
            setRequestFilter('PENDING');
            showToast('Bulk batch deals imported to Request Board for approval!');
          }}
        />
      )}

      {/* MODAL: Approve Deal Request */}
      {approvingRequest && (
        <ApproveDealModal
          request={approvingRequest}
          onClose={() => setApprovingRequest(null)}
          onConfirm={(priority, isSponsored, autoUpdate) =>
            handleConfirmApproval(approvingRequest, priority, isSponsored, autoUpdate)
          }
        />
      )}

      {/* MODAL: Reject Deal Request */}
      {rejectingRequest && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs'>
          <div className='w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl p-6 shadow-2xl border border-gray-200 dark:border-gray-800 space-y-4'>
            <div className='flex items-center gap-2 text-rose-600 font-bold'>
              <XCircle className='h-5 w-5' />
              <span>Reject Insurance Deal Request</span>
            </div>
            <p className='text-xs text-gray-500'>
              Rejecting <strong>{rejectingRequest.planName}</strong> ({rejectingRequest.provider}). Provide a reason for compliance audit records (minimum 10 characters):
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder='e.g., Claim settlement ratio below DhanAI minimum threshold 95%'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 text-xs focus:outline-none focus:border-rose-500'
            />
            <div className='flex items-center justify-between pt-1'>
              <span className={`text-[11px] font-medium ${rejectionReason.trim().length >= 10 ? 'text-emerald-500' : 'text-gray-400'}`}>
                {rejectionReason.trim().length} / 10 chars min
              </span>
              <div className='flex items-center gap-2'>
                <button
                  type='button'
                  onClick={() => {
                    setRejectingRequest(null);
                    setRejectionReason('');
                  }}
                  className='px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                >
                  Cancel
                </button>
                <button
                  type='button'
                  disabled={rejectionReason.trim().length < 10}
                  onClick={handleConfirmRejection}
                  className='px-4 py-2 rounded-xl bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold hover:bg-rose-500 shadow-sm transition-all'
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Edit Deal Modal */}
      {isEditModalOpen && (
        <EditDealModal
          isOpen={isEditModalOpen}
          deal={editingDeal}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditingDeal(null);
          }}
          onSave={(saved) => {
            setDeals((prev) => {
              const exists = prev.some((d) => d.id === saved.id);
              const list = exists ? prev.map((d) => (d.id === saved.id ? saved : d)) : [...prev, saved];
              return list.sort((a, b) => {
                if (a.isSponsored && !b.isSponsored) return -1;
                if (!a.isSponsored && b.isSponsored) return 1;
                return (a.priorityOrder ?? 999) - (b.priorityOrder ?? 999);
              });
            });
            setIsEditModalOpen(false);
            setEditingDeal(null);
            showToast(`Saved ${saved.planName} successfully!`);
          }}
        />
      )}

      {/* MODAL: Consumer Preview Modal */}
      {previewDeal && (
        <ConsumerPreviewModal deal={previewDeal} onClose={() => setPreviewDeal(null)} />
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// SUB-PANEL: Upload CSV & Single Deal Form
// ------------------------------------------------------------------------------------------------
function UploadAndImportPanel({
  canApprove,
  canUploadCSV,
  canUploadSingle,
  onDealSubmitted,
  onDirectlyPublished,
  onBatchSubmitted,
}: {
  canApprove: boolean;
  canUploadCSV: boolean;
  canUploadSingle: boolean;
  onDealSubmitted: (req: InsuranceDealRequestItem) => void;
  onDirectlyPublished: (deal: InsuranceDeal) => void;
  onBatchSubmitted?: () => Promise<void> | void;
}) {
  const [mode, setMode] = useState<'CSV' | 'SINGLE'>(canUploadCSV ? 'CSV' : 'SINGLE');

  // CSV States
  const [csvText, setCsvText] = useState('');
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [csvError, setCsvError] = useState('');
  const [isSubmittingCSV, setIsSubmittingCSV] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Single Form States
  const [category, setCategory] = useState<'TERM' | 'HEALTH' | 'CRITICAL_ILLNESS' | 'MOTOR'>('TERM');
  const [provider, setProvider] = useState('');
  const [planName, setPlanName] = useState('');
  const [coverAmount, setCoverAmount] = useState('10000000');
  const [annualPremium, setAnnualPremium] = useState('12000');
  const [originalPremium, setOriginalPremium] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [claimSettlementRatio, setClaimSettlementRatio] = useState('99.5');
  const [solvencyRatio, setSolvencyRatio] = useState('2.0');
  const [features, setFeatures] = useState('Zero room rent limit\nUnlimited restoration');
  const [bestFor, setBestFor] = useState('Reliable family protection');
  const [rating, setRating] = useState('4.8');
  const [networkHospitals, setNetworkHospitals] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [affiliateCommission, setAffiliateCommission] = useState('15% First-Year Commission');
  const [isSponsored, setIsSponsored] = useState(false);
  const [priorityOrder, setPriorityOrder] = useState('101');
  const [directPublish, setDirectPublish] = useState(false);
  const [isSubmittingSingle, setIsSubmittingSingle] = useState(false);
  const [singleError, setSingleError] = useState('');

  // Handle CSV file selection
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setCsvText(text);
      parseCSV(text);
    };
    reader.readAsText(file);
  };

  // Parse raw CSV string
  const parseCSV = (content: string) => {
    setCsvError('');
    try {
      const lines = content.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      if (lines.length < 2) {
        setCsvError('CSV must have a header row and at least 1 data row.');
        setParsedRows([]);
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));
      const rows = [];

      for (let i = 1; i < lines.length; i++) {
        // Simple comma split handling quotes
        const match = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g);
        const values = lines[i].split(',').map((v) => v.trim().replace(/^["']|["']$/g, ''));
        
        const rowObj: any = {};
        headers.forEach((h, idx) => {
          rowObj[h] = values[idx] || '';
        });

        // Basic validation
        if (rowObj.provider && rowObj.planName) {
          rows.push({
            category: (rowObj.category || 'TERM').toUpperCase(),
            provider: rowObj.provider,
            planName: rowObj.planName,
            coverAmount: parseFloat(rowObj.coverAmount) || 10000000,
            annualPremium: parseFloat(rowObj.annualPremium) || 10000,
            originalPremium: rowObj.originalPremium ? parseFloat(rowObj.originalPremium) : undefined,
            discountText: rowObj.discountText || undefined,
            discountPercent: rowObj.discountPercent ? parseFloat(rowObj.discountPercent) : undefined,
            claimSettlementRatio: parseFloat(rowObj.claimSettlementRatio) || 98.0,
            solvencyRatio: parseFloat(rowObj.solvencyRatio) || 1.8,
            features: rowObj.features ? rowObj.features.split(';') : ['Comprehensive Cover'],
            bestFor: rowObj.bestFor || 'Reliable market plan',
            rating: parseFloat(rowObj.rating) || 4.5,
            networkHospitals: rowObj.networkHospitals ? parseInt(rowObj.networkHospitals) : undefined,
            sourceUrl: rowObj.sourceUrl || undefined,
            affiliateCommission: rowObj.affiliateCommission || undefined,
            isSponsored: rowObj.isSponsored?.toLowerCase() === 'true' || rowObj.isSponsored === '1',
          });
        }
      }

      setParsedRows(rows);
      if (rows.length === 0) {
        setCsvError('No valid rows found. Check column headers.');
      }
    } catch (err: any) {
      setCsvError(`Failed to parse CSV: ${err.message}`);
    }
  };

  // Submit CSV rows to Request Board
  const handleSubmitCSV = async () => {
    if (parsedRows.length === 0) return;
    setIsSubmittingCSV(true);
    setCsvError('');

    try {
      const res = await fetch('/api/admin/insurance-deals/import-csv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchName: `Batch Upload (${parsedRows.length} deals)`,
          rows: parsedRows,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setParsedRows([]);
        setCsvText('');
        if (onBatchSubmitted) {
          await onBatchSubmitted();
        } else {
          window.location.reload();
        }
      } else {
        setCsvError(json.error || 'Failed to submit batch');
      }
    } catch {
      setCsvError('Network error uploading CSV');
    } finally {
      setIsSubmittingCSV(false);
    }
  };

  // Download Sample CSV template
  const downloadSampleCSV = () => {
    const header = 'category,provider,planName,coverAmount,annualPremium,originalPremium,discountText,claimSettlementRatio,solvencyRatio,features,bestFor,rating,networkHospitals,affiliateCommission,isSponsored\n';
    const sample = 'TERM,HDFC Life,Click 2 Protect Super,10000000,11450,12900,11% Online Direct Discount,99.5,2.03,Accidental Death Benefit;Terminal Illness,Highest Claim Reliability,4.9,0,20% FYC,true\nHEALTH,Care Health,Care Supreme Comprehensive,1000000,13800,15300,10% Multi-Year Discount,95.2,1.82,Unlimited recharge;No room rent cap,Best Value Family Floater,4.8,11400,15% Direct Commission,false';
    const blob = new Blob([header + sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dhanai_insurance_deals_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Submit Single Deal Form
  const handleSubmitSingle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSingleError('');

    // Regulatory and bounds validation
    const csrVal = parseFloat(claimSettlementRatio);
    if (isNaN(csrVal) || csrVal < 0 || csrVal > 100) {
      setSingleError('Claim Settlement Ratio must be between 0% and 100%');
      return;
    }

    const solVal = parseFloat(solvencyRatio);
    if (isNaN(solVal) || solVal < 1.0) {
      setSingleError('Solvency Ratio must be at least 1.0 (IRDAI regulatory floor is 1.5)');
      return;
    }

    const ratingVal = parseFloat(rating);
    if (isNaN(ratingVal) || ratingVal < 1.0 || ratingVal > 5.0) {
      setSingleError('Rating must be between 1.0 and 5.0');
      return;
    }

    if (sourceUrl.trim() && !/^https?:\/\//i.test(sourceUrl.trim())) {
      setSingleError('Partner URL must begin with http:// or https://');
      return;
    }

    setIsSubmittingSingle(true);

    try {
      const payload = {
        category,
        provider: provider.trim(),
        planName: planName.trim(),
        coverAmount: parseFloat(coverAmount) || 10000000,
        annualPremium: parseFloat(annualPremium) || 12000,
        originalPremium: originalPremium ? parseFloat(originalPremium) : undefined,
        discountText: discountText.trim() || undefined,
        discountPercent: discountPercent ? parseFloat(discountPercent) : undefined,
        claimSettlementRatio: csrVal,
        solvencyRatio: solVal,
        features: features.split('\n').map((f) => f.trim()).filter(Boolean),
        bestFor: bestFor.trim(),
        rating: ratingVal,
        networkHospitals: networkHospitals ? parseInt(networkHospitals) : undefined,
        sourceUrl: sourceUrl.trim() || undefined,
        affiliateCommission: affiliateCommission.trim() || undefined,
        isSponsored,
        priorityOrder: parseInt(priorityOrder) || (isSponsored ? 1 : 101),
        directPublish: directPublish && canApprove,
      };

      const res = await fetch('/api/admin/insurance-deals/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok) {
        if (payload.directPublish && json.data?.deal) {
          onDirectlyPublished(json.data.deal);
        } else {
          onDealSubmitted(json.data);
        }
      } else {
        setSingleError(json.error || 'Failed to submit deal');
      }
    } catch {
      setSingleError('Network error');
    } finally {
      setIsSubmittingSingle(false);
    }
  };

  return (
    <div className='glass-card rounded-2xl border border-gray-200/80 dark:border-gray-800/80 p-6 shadow-xs space-y-6'>
      {/* Mode Switcher */}
      <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
        <div className='flex items-center gap-2'>
          {canUploadCSV && (
            <button
              type='button'
              onClick={() => setMode('CSV')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'CSV'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
            >
              <FileSpreadsheet className='h-4 w-4' />
              <span>Bulk CSV Import</span>
            </button>
          )}

          {canUploadSingle && (
            <button
              type='button'
              onClick={() => setMode('SINGLE')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'SINGLE'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'
              }`}
            >
              <Plus className='h-4 w-4' />
              <span>Single Deal Form</span>
            </button>
          )}
        </div>

        <div className='flex items-center gap-2 text-xs text-gray-500'>
          <ShieldCheck className='h-4 w-4 text-emerald-600' />
          <span>Staging Guard Active: Submissions enter Request Board for review</span>
        </div>
      </div>

      {/* MODE 1: CSV IMPORT */}
      {mode === 'CSV' && (
        <div className='space-y-6'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/60 dark:border-purple-900/40'>
            <div>
              <h4 className='font-bold text-gray-900 dark:text-white text-sm'>
                Bulk CSV Deals Uploader
              </h4>
              <p className='text-xs text-gray-500'>
                Upload multiple policies at once. All rows are staged into the Request Board for approval before publishing.
              </p>
            </div>
            <button
              type='button'
              onClick={downloadSampleCSV}
              className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-purple-300 dark:border-purple-800 bg-white dark:bg-gray-800 text-purple-700 dark:text-purple-300 text-xs font-bold hover:bg-purple-50'
            >
              <Download className='h-3.5 w-3.5' />
              <span>Download CSV Template</span>
            </button>
          </div>

          {/* Drag & Drop Box */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className='border-2 border-dashed border-gray-300 dark:border-gray-700 hover:border-purple-500 rounded-2xl p-8 text-center cursor-pointer transition-all hover:bg-purple-50/10'
          >
            <input
              ref={fileInputRef}
              type='file'
              accept='.csv'
              onChange={handleFileUpload}
              className='hidden'
            />
            <FileSpreadsheet className='h-10 w-10 text-purple-500 mx-auto mb-2' />
            <p className='font-bold text-sm text-gray-800 dark:text-gray-200'>
              Click to browse or drop your .csv file here
            </p>
            <p className='text-xs text-gray-400 mt-1'>
              Supported fields: provider, planName, category, coverAmount, annualPremium, CSR, solvencyRatio, features
            </p>
          </div>

          {/* CSV Text Input (Alternative) */}
          <div className='space-y-2'>
            <label className='block text-xs font-bold text-gray-700 dark:text-gray-300'>
              Or Paste CSV Data Directly:
            </label>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                parseCSV(e.target.value);
              }}
              placeholder='category,provider,planName,coverAmount,annualPremium,claimSettlementRatio,solvencyRatio...'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-3 text-xs font-mono focus:outline-none focus:border-purple-500'
            />
          </div>

          {csvError && (
            <div className='p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2'>
              <AlertCircle className='h-4 w-4 shrink-0' />
              <span>{csvError}</span>
            </div>
          )}

          {/* Preview Parsed Rows */}
          {parsedRows.length > 0 && (
            <div className='space-y-3 pt-2'>
              <div className='flex items-center justify-between'>
                <h4 className='text-xs font-black uppercase text-gray-500 tracking-wider'>
                  Preview: {parsedRows.length} Deals Detected
                </h4>
                <button
                  type='button'
                  onClick={handleSubmitCSV}
                  disabled={isSubmittingCSV}
                  className='inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-md shadow-purple-500/20 hover:bg-purple-500 disabled:opacity-50'
                >
                  {isSubmittingCSV ? (
                    <>
                      <Loader2 className='h-4 w-4 animate-spin' />
                      <span>Submitting Batch to Request Board...</span>
                    </>
                  ) : (
                    <>
                      <Check className='h-4 w-4' />
                      <span>Submit {parsedRows.length} Deals for Approval</span>
                    </>
                  )}
                </button>
              </div>

              <div className='border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden max-h-60 overflow-y-auto'>
                <table className='w-full text-left text-xs'>
                  <thead className='bg-gray-50 dark:bg-gray-900 text-[10px] uppercase font-bold text-gray-500'>
                    <tr>
                      <th className='p-2.5'>#</th>
                      <th className='p-2.5'>Plan & Provider</th>
                      <th className='p-2.5'>Category</th>
                      <th className='p-2.5'>Cover</th>
                      <th className='p-2.5'>Premium</th>
                      <th className='p-2.5'>CSR</th>
                      <th className='p-2.5'>Sponsored</th>
                    </tr>
                  </thead>
                  <tbody className='divide-y divide-gray-100 dark:divide-gray-800'>
                    {parsedRows.map((r, i) => (
                      <tr key={i} className='hover:bg-gray-50/50'>
                        <td className='p-2.5 font-mono text-gray-400'>{i + 1}</td>
                        <td className='p-2.5 font-bold text-gray-900 dark:text-white'>
                          {r.planName} <span className='text-gray-400 font-normal'>({r.provider})</span>
                        </td>
                        <td className='p-2.5'>{r.category}</td>
                        <td className='p-2.5 font-mono'>{formatINR(r.coverAmount)}</td>
                        <td className='p-2.5 font-mono text-emerald-600'>{formatINR(r.annualPremium)}/yr</td>
                        <td className='p-2.5'>{r.claimSettlementRatio}%</td>
                        <td className='p-2.5'>{r.isSponsored ? 'Yes (1-100)' : 'No (101+)'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 2: SINGLE FORM */}
      {mode === 'SINGLE' && (
        <form onSubmit={handleSubmitSingle} className='space-y-4'>
          {singleError && (
            <div className='p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold'>
              {singleError}
            </div>
          )}

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Insurance Provider *
              </label>
              <input
                type='text'
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                placeholder='e.g. HDFC Life, Care Health, Niva Bupa'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Plan Name *
              </label>
              <input
                type='text'
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder='e.g. Click 2 Protect Super'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs font-bold focus:outline-none focus:border-purple-500'
              >
                <option value='TERM'>Term Life (TERM)</option>
                <option value='HEALTH'>Health Insurance (HEALTH)</option>
                <option value='CRITICAL_ILLNESS'>Critical Illness</option>
                <option value='MOTOR'>Motor / Vehicle</option>
              </select>
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Sum Insured (Cover Amount ₹) *
              </label>
              <input
                type='number'
                value={coverAmount}
                onChange={(e) => setCoverAmount(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs font-mono font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Annual Premium (₹/year) *
              </label>
              <input
                type='number'
                value={annualPremium}
                onChange={(e) => setAnnualPremium(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs font-mono font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Claim Settlement Ratio (%) *
              </label>
              <input
                type='number'
                step='0.01'
                value={claimSettlementRatio}
                onChange={(e) => setClaimSettlementRatio(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs font-mono font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Solvency Ratio (IRDAI &gt; 1.5) *
              </label>
              <input
                type='number'
                step='0.01'
                value={solvencyRatio}
                onChange={(e) => setSolvencyRatio(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs font-mono font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Exclusive Discount Text
              </label>
              <input
                type='text'
                value={discountText}
                onChange={(e) => setDiscountText(e.target.value)}
                placeholder='e.g. 10% Online Direct Discount'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-2.5 text-xs focus:outline-none focus:border-purple-500'
              />
            </div>
          </div>

          {/* Sponsored & Priority Setting */}
          <div className='p-4 rounded-xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 space-y-3'>
            <div className='flex items-center justify-between'>
              <div>
                <label className='flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white cursor-pointer'>
                  <input
                    type='checkbox'
                    checked={isSponsored}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setIsSponsored(checked);
                      setPriorityOrder(checked ? '1' : '101');
                    }}
                    className='rounded border-gray-300 text-purple-600 focus:ring-purple-500'
                  />
                  <span>Mark as Sponsored / Featured Partner</span>
                </label>
                <p className='text-[11px] text-gray-400 ml-5'>
                  {isSponsored
                    ? 'Sponsored deals rank 1 to 100 with special highlight badge'
                    : 'Standard deals start sequence at #101+'}
                </p>
              </div>

              <div className='w-32'>
                <label className='block text-[10px] font-bold text-gray-500 uppercase'>
                  Priority Rank
                </label>
                <input
                  type='number'
                  min={isSponsored ? 1 : 101}
                  max={isSponsored ? 100 : 9999}
                  value={priorityOrder}
                  onChange={(e) => setPriorityOrder(e.target.value)}
                  className='w-full rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-1.5 text-xs font-mono font-bold'
                />
              </div>
            </div>

            {canApprove && (
              <div className='pt-2 border-t border-gray-200 dark:border-gray-800'>
                <label className='flex items-center gap-2 text-xs font-bold text-purple-700 dark:text-purple-300 cursor-pointer'>
                  <input
                    type='checkbox'
                    checked={directPublish}
                    onChange={(e) => setDirectPublish(e.target.checked)}
                    className='rounded border-purple-400 text-purple-600 focus:ring-purple-500'
                  />
                  <span>Direct Publish (Skip Request Board — Authorized Admin Privilege)</span>
                </label>
              </div>
            )}
          </div>

          <div className='flex items-center justify-end gap-3 pt-2'>
            <button
              type='submit'
              disabled={isSubmittingSingle}
              className='inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-md shadow-purple-500/20 hover:bg-purple-500 disabled:opacity-50'
            >
              {isSubmittingSingle ? (
                <>
                  <Loader2 className='h-4 w-4 animate-spin' />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Plus className='h-4 w-4' />
                  <span>{directPublish ? 'Publish Directly to Users' : 'Submit to Request Board'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// MODAL: Approve Deal Request with Priority Rules
// ------------------------------------------------------------------------------------------------
function ApproveDealModal({
  request,
  onClose,
  onConfirm,
}: {
  request: InsuranceDealRequestItem;
  onClose: () => void;
  onConfirm: (priority: number, isSponsored: boolean, autoUpdate: boolean) => void;
}) {
  const [isSponsored, setIsSponsored] = useState(request.isSponsored || false);
  const [priorityOrder, setPriorityOrder] = useState<string>(
    request.priorityOrder?.toString() || (request.isSponsored ? '1' : '101')
  );
  const [autoUpdateAllowed, setAutoUpdateAllowed] = useState(false);

  const handleApprove = () => {
    const rawPriority = parseInt(priorityOrder);
    const sanitized = sanitizePriorityOrder(rawPriority, isSponsored);
    onConfirm(sanitized, isSponsored, autoUpdateAllowed);
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs'>
      <div className='w-full max-w-lg bg-white dark:bg-gray-900 rounded-3xl p-6 shadow-2xl border border-gray-200 dark:border-gray-800 space-y-5'>
        <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2 text-emerald-600 font-bold'>
            <CheckCircle2 className='h-5 w-5' />
            <span className='text-sm'>Approve & Publish Insurance Deal</span>
          </div>
          <button onClick={onClose} className='text-gray-400 hover:text-gray-600'>
            <X className='h-5 w-5' />
          </button>
        </div>

        <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-xs space-y-1.5'>
          <p className='font-bold text-gray-900 dark:text-white text-sm'>
            {request.planName}
          </p>
          <p className='text-gray-500'>
            {request.provider} • {request.category} • CSR: {request.claimSettlementRatio}%
          </p>
          <p className='font-mono text-emerald-600 font-bold'>
            Cover: {formatINR(request.coverAmount)} • Premium: {formatINR(request.annualPremium)}/yr
          </p>
        </div>

        {/* Priority & Sponsored Settings */}
        <div className='space-y-3 text-xs'>
          <label className='flex items-center gap-2 font-bold cursor-pointer'>
            <input
              type='checkbox'
              checked={isSponsored}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsSponsored(checked);
                setPriorityOrder(checked ? '1' : '101');
              }}
              className='rounded text-purple-600 focus:ring-purple-500'
            />
            <span>Mark as Sponsored / Featured Partner</span>
          </label>
          <p className='text-[11px] text-gray-400 ml-5'>
            Sponsored deals occupy ranks #1 to #100. Standard deals start at #101+.
          </p>

          <div className='pt-1'>
            <label className='block font-bold text-gray-700 dark:text-gray-300 mb-1'>
              Sequence / Priority Rank:
            </label>
            <input
              type='number'
              min={isSponsored ? 1 : 101}
              max={isSponsored ? 100 : 9999}
              value={priorityOrder}
              onChange={(e) => setPriorityOrder(e.target.value)}
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2 text-xs font-mono font-bold'
            />
          </div>

          <div className='pt-2 border-t border-gray-100 dark:border-gray-800'>
            <label className='flex items-center gap-2 font-bold cursor-pointer'>
              <input
                type='checkbox'
                checked={autoUpdateAllowed}
                onChange={(e) => setAutoUpdateAllowed(e.target.checked)}
                className='rounded text-emerald-600 focus:ring-emerald-500'
              />
              <span>Allow Automatic Market Sync Updates for this Deal</span>
            </label>
            <p className='text-[11px] text-gray-400 ml-5'>
              If checked, future rate updates will auto-apply directly. If unchecked, updates will be routed through the Request Board.
            </p>
          </div>
        </div>

        <div className='flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800'>
          <button
            type='button'
            onClick={onClose}
            className='px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100'
          >
            Cancel
          </button>
          <button
            type='button'
            onClick={handleApprove}
            className='px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-500 shadow-sm shadow-emerald-500/20'
          >
            Publish to Consumer Feed
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// MODAL: Edit Deal Modal
// ------------------------------------------------------------------------------------------------
function EditDealModal({
  isOpen,
  deal,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  deal: InsuranceDeal | null;
  onClose: () => void;
  onSave: (deal: InsuranceDeal) => void;
}) {
  const [provider, setProvider] = useState(deal?.provider || '');
  const [planName, setPlanName] = useState(deal?.planName || '');
  const [category, setCategory] = useState<'TERM' | 'HEALTH' | 'CRITICAL_ILLNESS' | 'MOTOR'>(
    deal?.category || 'TERM'
  );
  const [coverAmount, setCoverAmount] = useState(deal?.coverAmount?.toString() || '10000000');
  const [annualPremium, setAnnualPremium] = useState(deal?.annualPremium?.toString() || '11000');
  const [originalPremium, setOriginalPremium] = useState(deal?.originalPremium?.toString() || '');
  const [discountText, setDiscountText] = useState(deal?.discountText || '');
  const [discountPercent, setDiscountPercent] = useState(deal?.discountPercent?.toString() || '');
  const [claimSettlementRatio, setClaimSettlementRatio] = useState(
    deal?.claimSettlementRatio?.toString() || '99.5'
  );
  const [solvencyRatio, setSolvencyRatio] = useState(deal?.solvencyRatio?.toString() || '2.0');
  const [bestFor, setBestFor] = useState(deal?.bestFor || 'Reliable protection');
  const [rating, setRating] = useState(deal?.rating?.toString() || '4.9');
  const [sourceUrl, setSourceUrl] = useState(deal?.sourceUrl || '');
  const [affiliateCommission, setAffiliateCommission] = useState(deal?.affiliateCommission || '');
  const [priorityOrder, setPriorityOrder] = useState(deal?.priorityOrder?.toString() || '101');
  const [isSponsored, setIsSponsored] = useState(deal?.isSponsored || false);
  const [autoUpdateAllowed, setAutoUpdateAllowed] = useState(deal?.autoUpdateAllowed || false);
  const [isActive, setIsActive] = useState(deal?.isActive !== false);
  const [featuresText, setFeaturesText] = useState(deal?.features?.join('\n') || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!provider.trim() || !planName.trim()) {
      setError('Provider and plan name are required');
      return;
    }

    const csrVal = parseFloat(claimSettlementRatio);
    if (isNaN(csrVal) || csrVal < 0 || csrVal > 100) {
      setError('Claim Settlement Ratio must be between 0% and 100%');
      return;
    }

    const solVal = parseFloat(solvencyRatio);
    if (isNaN(solVal) || solVal < 1.0) {
      setError('Solvency Ratio must be at least 1.0 (IRDAI regulatory floor is 1.5)');
      return;
    }

    const ratingVal = parseFloat(rating);
    if (isNaN(ratingVal) || ratingVal < 1.0 || ratingVal > 5.0) {
      setError('Rating must be between 1.0 and 5.0');
      return;
    }

    if (sourceUrl.trim() && !/^https?:\/\//i.test(sourceUrl.trim())) {
      setError('Partner URL must begin with http:// or https://');
      return;
    }

    const rawPriority = parseInt(priorityOrder);
    const sanitizedPriority = sanitizePriorityOrder(rawPriority, isSponsored);

    const payload: InsuranceDeal = {
      id: deal?.id || `${category.toLowerCase()}-${provider.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      category,
      provider: provider.trim(),
      planName: planName.trim(),
      coverAmount: parseFloat(coverAmount) || 10000000,
      annualPremium: parseFloat(annualPremium) || 12000,
      originalPremium: originalPremium ? parseFloat(originalPremium) : undefined,
      discountText: discountText.trim() || undefined,
      discountPercent: discountPercent ? parseFloat(discountPercent) : undefined,
      claimSettlementRatio: csrVal,
      solvencyRatio: solVal,
      bestFor: bestFor.trim(),
      rating: ratingVal,
      sourceUrl: sourceUrl.trim() || undefined,
      affiliateCommission: affiliateCommission.trim() || undefined,
      priorityOrder: sanitizedPriority,
      isSponsored,
      isActive,
      autoUpdateAllowed,
      features: featuresText.split('\n').map((f) => f.trim()).filter(Boolean),
      updatedAt: new Date().toISOString(),
    };

    setLoading(true);
    try {
      const res = await fetch('/api/admin/insurance-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok && json.data) {
        onSave(json.data);
      } else {
        setError(json.error || 'Failed to save deal');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs'>
      <div className='w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-900 rounded-3xl p-6 shadow-2xl border border-gray-200 dark:border-gray-800 space-y-5'>
        <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
          <h3 className='font-bold text-gray-900 dark:text-white text-base'>
            {deal ? 'Edit Approved Insurance Deal' : 'Add Insurance Deal'}
          </h3>
          <button onClick={onClose} className='text-gray-400 hover:text-gray-600'>
            <X className='h-5 w-5' />
          </button>
        </div>

        {error && (
          <div className='p-3 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold'>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className='space-y-4'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Provider
              </label>
              <input
                type='text'
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2.5 text-xs font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Plan Name
              </label>
              <input
                type='text'
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2.5 text-xs font-bold focus:outline-none focus:border-purple-500'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2.5 text-xs font-bold'
              >
                <option value='TERM'>Term Life (TERM)</option>
                <option value='HEALTH'>Health Insurance (HEALTH)</option>
                <option value='CRITICAL_ILLNESS'>Critical Illness</option>
                <option value='MOTOR'>Motor / Vehicle</option>
              </select>
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Cover Amount (₹)
              </label>
              <input
                type='number'
                value={coverAmount}
                onChange={(e) => setCoverAmount(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2.5 text-xs font-mono font-bold'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Annual Premium (₹/year)
              </label>
              <input
                type='number'
                value={annualPremium}
                onChange={(e) => setAnnualPremium(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2.5 text-xs font-mono font-bold'
                required
              />
            </div>

            <div>
              <label className='block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1'>
                Claim Settlement Ratio (%)
              </label>
              <input
                type='number'
                step='0.01'
                value={claimSettlementRatio}
                onChange={(e) => setClaimSettlementRatio(e.target.value)}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2.5 text-xs font-mono font-bold'
                required
              />
            </div>
          </div>

          <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-3'>
            <div className='flex items-center justify-between'>
              <label className='flex items-center gap-2 text-xs font-bold cursor-pointer'>
                <input
                  type='checkbox'
                  checked={isSponsored}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsSponsored(checked);
                    setPriorityOrder(checked ? '1' : '101');
                  }}
                  className='rounded text-purple-600'
                />
                <span>Sponsored / Featured Partner (Ranks #1-100)</span>
              </label>

              <div className='w-28'>
                <label className='block text-[10px] font-bold text-gray-400'>Priority Order</label>
                <input
                  type='number'
                  min={isSponsored ? 1 : 101}
                  max={isSponsored ? 100 : 9999}
                  value={priorityOrder}
                  onChange={(e) => setPriorityOrder(e.target.value)}
                  className='w-full rounded-lg border border-gray-200 dark:border-gray-700 p-1 text-xs font-mono'
                />
              </div>
            </div>

            <label className='flex items-center gap-2 text-xs font-bold cursor-pointer'>
              <input
                type='checkbox'
                checked={autoUpdateAllowed}
                onChange={(e) => setAutoUpdateAllowed(e.target.checked)}
                className='rounded text-emerald-600'
              />
              <span>Allow Automatic Market Sync Updates (Directly refresh without review)</span>
            </label>
          </div>

          <div className='space-y-1'>
            <label className='block text-xs font-bold text-gray-700 dark:text-gray-300'>
              Features / Highlights (one per line)
            </label>
            <textarea
              rows={3}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-2.5 text-xs'
            />
          </div>

          <div className='flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-gray-800'>
            <button
              type='button'
              onClick={onClose}
              className='px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={loading}
              className='px-5 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-500 shadow-sm'
            >
              {loading ? 'Saving...' : 'Save Deal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// MODAL: Consumer Preview Modal
// ------------------------------------------------------------------------------------------------
function ConsumerPreviewModal({
  deal,
  onClose,
}: {
  deal: InsuranceDeal;
  onClose: () => void;
}) {
  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/70 backdrop-blur-xs animate-in fade-in duration-200'>
      <div className='relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 p-6 space-y-5 overflow-hidden'>
        <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2'>
            <span className='px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-[10px] uppercase'>
              Live Consumer Preview
            </span>
            <span className='text-xs text-gray-400'>Insurance Protection Card</span>
          </div>
          <button
            onClick={onClose}
            className='p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        {/* Consumer Card */}
        <div className='p-5 rounded-2xl border-2 border-purple-500/30 bg-gradient-to-br from-white via-purple-50/20 to-white dark:from-gray-900 dark:via-purple-950/20 dark:to-gray-900 shadow-xl space-y-4'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <div className='flex items-center gap-2'>
                <h4 className='font-black text-gray-900 dark:text-white text-base'>
                  {deal.planName}
                </h4>
                {deal.isSponsored && (
                  <span className='px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-extrabold text-[9px] border border-amber-300/40'>
                    FEATURED PARTNER
                  </span>
                )}
              </div>
              <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
                Provider: <strong className='text-gray-800 dark:text-gray-200'>{deal.provider}</strong> • CSR: <strong className='text-emerald-600'>{deal.claimSettlementRatio}%</strong>
              </p>
            </div>
            <span className='px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold shrink-0'>
              {deal.category}
            </span>
          </div>

          <div className='grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-xs'>
            <div>
              <p className='text-[10px] text-gray-400 uppercase font-bold'>Sum Insured (Cover)</p>
              <p className='font-black text-base text-gray-900 dark:text-white font-mono'>
                {formatINR(deal.coverAmount)}
              </p>
            </div>
            <div>
              <p className='text-[10px] text-gray-400 uppercase font-bold'>Annual Premium</p>
              <p className='font-black text-base text-emerald-600 dark:text-emerald-400 font-mono'>
                {formatINR(deal.annualPremium)}/yr
              </p>
            </div>
          </div>

          {deal.discountText && (
            <div className='flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold'>
              <Percent className='h-4 w-4 shrink-0 text-emerald-600' />
              <span>Exclusive Offer: {deal.discountText}</span>
            </div>
          )}

          {deal.features && deal.features.length > 0 && (
            <div className='space-y-1.5 text-xs text-gray-600 dark:text-gray-300'>
              <p className='text-[10px] uppercase font-bold text-gray-400'>Policy Highlights</p>
              <ul className='space-y-1'>
                {deal.features.map((b: string, i: number) => (
                  <li key={i} className='flex items-center gap-1.5 text-[11px]'>
                    <Check className='h-3 w-3 text-emerald-500 shrink-0' />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className='pt-2 flex items-center justify-between'>
            <span className='text-[10px] text-gray-400 font-mono'>
              Sequence: #{deal.priorityOrder ?? (deal.isSponsored ? 1 : 101)}
            </span>
            <span className='inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-md shadow-purple-500/20'>
              <span>View Details & Apply</span>
              <ExternalLink className='h-3.5 w-3.5' />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
