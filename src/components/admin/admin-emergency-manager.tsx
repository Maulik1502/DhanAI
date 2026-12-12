'use client';

import { useState } from 'react';
import {
  ShieldAlert,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ExternalLink,
  Percent,
  Check,
  X,
  Loader2,
  RefreshCw,
  Award,
  Layers,
  Landmark,
  PiggyBank,
  TrendingUp,
  Download,
  LayoutGrid,
  Table as TableIcon,
  ShieldCheck,
  Clock,
  DollarSign,
  AlertCircle,
  ExternalLink as LinkIcon,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import { type EmergencyDeal } from '@/lib/market/emergency-deals';

type Props = {
  initialDeals: EmergencyDeal[];
};

type ViewMode = 'CARDS' | 'TABLE';

export function AdminEmergencyManager({ initialDeals }: Props) {
  const [deals, setDeals] = useState<EmergencyDeal[]>(initialDeals);
  const [editingDeal, setEditingDeal] = useState<EmergencyDeal | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewDeal, setPreviewDeal] = useState<EmergencyDeal | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<ViewMode>('CARDS');
  const [confirmDeleteDealId, setConfirmDeleteDealId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Toggle deal active/hidden status
  const handleToggleActive = async (deal: EmergencyDeal) => {
    const updated = { ...deal, isActive: !deal.isActive };
    try {
      const res = await fetch('/api/admin/emergency-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDeals((prev) => prev.map((d) => (d.id === deal.id ? updated : d)));
        showToast(`${deal.instrumentName} is now ${updated.isActive ? 'Active (Live)' : 'Hidden from users'}`);
      }
    } catch {
      showToast('Failed to update deal status');
    }
  };

  // Toggle sponsored badge
  const handleToggleSponsored = async (deal: EmergencyDeal) => {
    const updated = { ...deal, isSponsored: !deal.isSponsored };
    try {
      const res = await fetch('/api/admin/emergency-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDeals((prev) => prev.map((d) => (d.id === deal.id ? updated : d)));
        showToast(`${deal.instrumentName} sponsorship updated`);
      }
    } catch {
      showToast('Failed to update sponsorship');
    }
  };

  // Move priority order up or down
  const handleMoveOrder = async (deal: EmergencyDeal, direction: 'UP' | 'DOWN') => {
    const currentOrder = deal.priorityOrder ?? 99;
    const newOrder = direction === 'UP' ? Math.max(1, currentOrder - 1) : currentOrder + 1;
    const updated = { ...deal, priorityOrder: newOrder };

    try {
      const res = await fetch('/api/admin/emergency-deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setDeals((prev) => {
          const next = prev.map((d) => (d.id === deal.id ? updated : d));
          return next.sort((a, b) => (a.priorityOrder ?? 99) - (b.priorityOrder ?? 99));
        });
        showToast(`Priority order updated to #${newOrder}`);
      }
    } catch {
      showToast('Failed to update priority order');
    }
  };

  // Delete a deal
  const handleDelete = async (id: string, name: string) => {
    setConfirmDeleteDealId(null);
    try {
      const res = await fetch(`/api/admin/emergency-deals?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDeals((prev) => prev.filter((d) => d.id !== id));
        showToast(`Deleted ${name}`);
      } else {
        showToast('Failed to delete deal');
      }
    } catch {
      showToast('Network error while deleting deal');
    }
  };

  // Resync from Market / Seed
  const handleRefreshMarket = async () => {
    setRefreshing(true);
    try {
      const res = await fetch('/api/admin/emergency-deals', { method: 'PUT' });
      if (res.ok) {
        const refreshed = await fetch('/api/admin/emergency-deals').then((r) => r.json());
        if (refreshed.data) {
          setDeals(refreshed.data);
        }
        showToast('Emergency deals refreshed from market data & Redis cache cleared');
      }
    } catch {
      showToast('Failed to refresh deals');
    } finally {
      setRefreshing(false);
    }
  };

  // Open Edit Modal
  const openEditModal = (deal?: EmergencyDeal) => {
    if (deal) {
      setEditingDeal(deal);
    } else {
      setEditingDeal({
        id: `deal-${Date.now()}`,
        category: 'LIQUID_MF',
        provider: '',
        instrumentName: '',
        expectedReturn: 7.15,
        instantLiquidity: 'Instant redemption up to ₹50,000 / T+1 payout',
        lockInPeriod: '0 Days',
        minInvestment: 1000,
        rating: 4.8,
        features: ['Instant liquidity access', 'Capital preservation focus', 'Low expense ratio'],
        bestFor: 'Emergency reserve parking',
        taxImplication: 'Taxed at applicable slab rates',
        discountText: 'Zero exit load after 7 days',
        sourceUrl: '',
        affiliateCommission: '0.25% AUM Trail',
        priorityOrder: deals.length + 1,
        isSponsored: false,
        isActive: true,
        updatedAt: new Date().toISOString(),
      });
    }
    setIsModalOpen(true);
  };

  const filteredDeals = selectedCategory === 'ALL'
    ? deals
    : deals.filter((d) => d.category === selectedCategory);

  const activeCount = deals.filter((d) => d.isActive !== false).length;
  const sponsoredCount = deals.filter((d) => d.isSponsored).length;
  const affiliateDealsCount = deals.filter((d) => !!d.affiliateCommission).length;

  const categoryLabels: Record<string, { label: string; icon: any; color: string; badge: string }> = {
    LIQUID_MF: {
      label: 'Liquid Mutual Fund',
      icon: TrendingUp,
      color: 'text-indigo-400 bg-indigo-950/60 border-indigo-800/60',
      badge: 'bg-indigo-950 text-indigo-300 border-indigo-700/50',
    },
    SAVINGS_ACCOUNT: {
      label: 'High-Yield Savings',
      icon: Landmark,
      color: 'text-emerald-400 bg-emerald-950/60 border-emerald-800/60',
      badge: 'bg-emerald-950 text-emerald-300 border-emerald-700/50',
    },
    SWEEP_FD: {
      label: 'Sweep-in Fixed Deposit',
      icon: PiggyBank,
      color: 'text-amber-400 bg-amber-950/60 border-amber-800/60',
      badge: 'bg-amber-950 text-amber-300 border-amber-700/50',
    },
    ARBITRAGE: {
      label: 'Arbitrage Fund (Tax Efficient)',
      icon: Layers,
      color: 'text-purple-400 bg-purple-950/60 border-purple-800/60',
      badge: 'bg-purple-950 text-purple-300 border-purple-700/50',
    },
  };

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
              <ShieldAlert className='h-3 w-3 text-purple-400' /> Emergency Reserve Monetization
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-black text-white tracking-tight mt-1.5'>
            Emergency Reserve Partner Deals
          </h1>
          <p className='text-xs sm:text-sm text-gray-400 mt-1 max-w-3xl'>
            Manage investment products shown on <code className='text-purple-300 bg-purple-950/50 px-1.5 py-0.5 rounded'>/emergency</code>, configure priority ranking, customize partner perks & track affiliate commissions.
          </p>
        </div>

        <div className='flex flex-wrap items-center gap-2.5'>
          <a
            href='/api/admin/emergency-deals/export'
            download
            className='inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-gray-300 hover:text-white hover:border-purple-500/40 hover:bg-slate-800 transition-all'
            title='Export Emergency Deals as CSV'
          >
            <Download className='h-3.5 w-3.5 text-purple-400' />
            <span>Export CSV</span>
          </a>

          <button
            onClick={handleRefreshMarket}
            disabled={refreshing}
            className='inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3.5 py-2 text-xs font-bold text-gray-300 hover:text-white hover:border-purple-500/40 hover:bg-slate-800 transition-all disabled:opacity-50'
            title='Resync market rates and purge Redis cache'
          >
            <RefreshCw className={`h-3.5 w-3.5 text-indigo-400 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Sync Market Deals'}</span>
          </button>

          <button
            onClick={() => openEditModal()}
            className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-4 py-2 text-xs font-bold shadow-lg shadow-purple-900/30 transition-all'
          >
            <Plus className='h-4 w-4' />
            <span>Add Investment Deal</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
        <div className='rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm backdrop-blur-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>Total Deals</span>
          <p className='text-2xl font-black text-white mt-1'>{deals.length}</p>
          <span className='text-[10px] text-gray-400'>Across 4 asset classes</span>
        </div>

        <div className='rounded-2xl border border-emerald-500/30 bg-emerald-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-emerald-400'>Active (Live)</span>
          <p className='text-2xl font-black text-emerald-400 mt-1'>{activeCount}</p>
          <span className='text-[10px] text-emerald-300/70'>Visible on investor portal</span>
        </div>

        <div className='rounded-2xl border border-amber-500/30 bg-amber-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-amber-400'>Featured Sponsors</span>
          <p className='text-2xl font-black text-amber-400 mt-1'>{sponsoredCount}</p>
          <span className='text-[10px] text-amber-300/70'>Pinned with partner badge</span>
        </div>

        <div className='rounded-2xl border border-purple-500/30 bg-purple-950/15 p-4 shadow-sm'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-purple-400'>Monetized Deals</span>
          <p className='text-2xl font-black text-purple-400 mt-1'>{affiliateDealsCount}</p>
          <span className='text-[10px] text-purple-300/70'>Carrying DhanAI affiliate revenue</span>
        </div>
      </div>

      {/* Controls Row: Category Filter Tabs & View Toggle */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3'>
        {/* Category Filter Tabs */}
        <div className='flex items-center gap-2 overflow-x-auto pb-1'>
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
              selectedCategory === 'ALL'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
            }`}
          >
            <span>All Instruments</span>
            <span className='px-1.5 py-0.2 rounded-md bg-white/20 text-[10px]'>{deals.length}</span>
          </button>

          {(['LIQUID_MF', 'SAVINGS_ACCOUNT', 'SWEEP_FD', 'ARBITRAGE'] as const).map((cat) => {
            const count = deals.filter((d) => d.category === cat).length;
            const info = categoryLabels[cat];
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1.5 ${
                  selectedCategory === cat
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-900/30'
                    : 'text-gray-400 hover:text-white hover:bg-slate-800/80 border border-slate-800'
                }`}
              >
                <span>{info?.label || cat}</span>
                <span className='px-1.5 py-0.2 rounded-md bg-white/20 text-[10px]'>{count}</span>
              </button>
            );
          })}
        </div>

        {/* View Switcher: Cards vs Table */}
        <div className='flex items-center gap-1 self-end sm:self-auto p-1 bg-slate-900 border border-slate-800 rounded-xl shrink-0'>
          <button
            onClick={() => setViewMode('CARDS')}
            title='Card View'
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'CARDS'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <LayoutGrid className='h-3.5 w-3.5' />
            <span>Cards</span>
          </button>
          <button
            onClick={() => setViewMode('TABLE')}
            title='Dense Table View'
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              viewMode === 'TABLE'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <TableIcon className='h-3.5 w-3.5' />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Main Deals Content Area */}
      {filteredDeals.length === 0 ? (
        <div className='p-12 rounded-2xl border border-slate-800 bg-slate-900/40 text-center text-gray-400 text-xs space-y-3'>
          <ShieldAlert className='h-8 w-8 text-gray-500 mx-auto' />
          <p className='font-bold text-sm text-gray-300'>No deals found in this category.</p>
          <p>Click &quot;Add Investment Deal&quot; or &quot;Sync Market Deals&quot; to populate products.</p>
        </div>
      ) : viewMode === 'CARDS' ? (
        /* ================= CARDS VIEW ================= */
        <div className='space-y-4'>
          {filteredDeals.map((deal) => {
            const catInfo = categoryLabels[deal.category] || {
              label: deal.category,
              color: 'text-gray-300 bg-gray-800 border-gray-700',
              badge: 'bg-gray-800 text-gray-300 border-gray-700',
            };
            const isInactive = deal.isActive === false;

            return (
              <div
                key={deal.id}
                className={`rounded-2xl border transition-all p-5 space-y-4 relative ${
                  isInactive
                    ? 'border-slate-800 bg-slate-950/60 opacity-60'
                    : deal.isSponsored
                    ? 'border-amber-500/40 bg-gradient-to-r from-slate-900/95 via-slate-900/90 to-amber-950/20 shadow-lg shadow-amber-950/10'
                    : 'border-slate-800 hover:border-purple-500/40 bg-slate-900/90 shadow-sm'
                }`}
              >
                {/* 1. TOP BAR: Priority Rank + Status Badges (Left) & Actions Toolbar (Right) */}
                <div className='flex flex-wrap items-center justify-between gap-3'>
                  {/* Left Badges */}
                  <div className='flex items-center gap-2 flex-wrap'>
                    {/* Priority Reordering Pill */}
                    <div className='inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-gray-300'>
                      <button
                        onClick={() => handleMoveOrder(deal, 'UP')}
                        title='Increase priority (Move Up)'
                        className='text-gray-400 hover:text-purple-400 transition-colors p-0.5'
                      >
                        <ArrowUp className='h-3 w-3' />
                      </button>
                      <span className='font-mono text-xs font-black text-white'>
                        #{deal.priorityOrder ?? 99}
                      </span>
                      <button
                        onClick={() => handleMoveOrder(deal, 'DOWN')}
                        title='Decrease priority (Move Down)'
                        className='text-gray-400 hover:text-purple-400 transition-colors p-0.5'
                      >
                        <ArrowDown className='h-3 w-3' />
                      </button>
                    </div>

                    {/* Category Pill */}
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-lg border ${catInfo.badge}`}>
                      {catInfo.label}
                    </span>

                    {/* Sponsored Badge */}
                    {deal.isSponsored && (
                      <span className='inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40'>
                        <Award className='h-3 w-3' /> SPONSORED PARTNER
                      </span>
                    )}

                    {/* Active/Hidden Status Pill */}
                    {isInactive ? (
                      <span className='text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-slate-800 text-gray-400 border border-slate-700'>
                        HIDDEN FROM USERS
                      </span>
                    ) : (
                      <span className='inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'>
                        <span className='h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse' />
                        ACTIVE
                      </span>
                    )}
                  </div>

                  {/* Right Actions Toolbar */}
                  <div className='flex items-center gap-1.5'>
                    {/* Toggle Active Switch */}
                    <button
                      onClick={() => handleToggleActive(deal)}
                      title={!isInactive ? 'Click to Hide from users' : 'Click to Make Live for users'}
                      className={`p-2 rounded-xl border text-xs font-semibold transition-all ${
                        !isInactive
                          ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300 hover:bg-emerald-900/50'
                          : 'border-slate-700 bg-slate-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      {!isInactive ? <Eye className='h-4 w-4' /> : <EyeOff className='h-4 w-4' />}
                    </button>

                    {/* Toggle Sponsored */}
                    <button
                      onClick={() => handleToggleSponsored(deal)}
                      title={deal.isSponsored ? 'Remove Sponsored Partner Pick' : 'Promote to Sponsored Partner Pick'}
                      className={`p-2 rounded-xl border text-xs font-semibold transition-all ${
                        deal.isSponsored
                          ? 'border-amber-500/40 bg-amber-950/40 text-amber-300 hover:bg-amber-900/50'
                          : 'border-slate-800 bg-slate-900/90 text-gray-500 hover:text-amber-400 hover:border-amber-500/30'
                      }`}
                    >
                      <Award className='h-4 w-4' />
                    </button>

                    {/* Referral Link Preview */}
                    {deal.sourceUrl && (
                      <a
                        href={deal.sourceUrl}
                        target='_blank'
                        rel='noreferrer'
                        title='Test Partner Link in New Tab'
                        className='p-2 rounded-xl border border-slate-800 bg-slate-900/90 text-gray-400 hover:text-purple-300 hover:border-purple-500/40 transition-all'
                      >
                        <ExternalLink className='h-4 w-4' />
                      </a>
                    )}

                    {/* Live Consumer Preview Modal Trigger */}
                    <button
                      onClick={() => setPreviewDeal(deal)}
                      title='Preview how investors see this deal on /emergency'
                      className='p-2 rounded-xl border border-slate-800 bg-slate-900/90 text-gray-400 hover:text-purple-300 hover:border-purple-500/40 transition-all'
                    >
                      <Eye className='h-4 w-4' />
                    </button>

                    {/* Edit Deal */}
                    <button
                      onClick={() => openEditModal(deal)}
                      title='Edit Product Details & Commission'
                      className='p-2 rounded-xl border border-purple-500/40 bg-purple-950/40 text-purple-300 hover:bg-purple-900/50 transition-all'
                    >
                      <Edit2 className='h-4 w-4' />
                    </button>

                    {/* Delete Deal */}
                    {confirmDeleteDealId === deal.id ? (
                      <div className='flex items-center gap-1 bg-rose-950/80 p-1 rounded-xl border border-rose-500/50'>
                        <button
                          onClick={() => handleDelete(deal.id, deal.instrumentName)}
                          className='px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-700'
                        >
                          Del?
                        </button>
                        <button
                          onClick={() => setConfirmDeleteDealId(null)}
                          className='px-1.5 py-0.5 rounded-lg text-rose-300 hover:text-white text-[10px]'
                        >
                          &times;
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setConfirmDeleteDealId(deal.id)}
                        title='Delete Deal'
                        className='p-2 rounded-xl border border-rose-500/40 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50 transition-all'
                      >
                        <Trash2 className='h-4 w-4' />
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. INSTRUMENT & PROVIDER TITLE ROW */}
                <div className='space-y-1.5'>
                  <div className='flex items-baseline gap-2 flex-wrap'>
                    <h3 className='font-black text-base sm:text-lg text-white tracking-tight'>
                      {deal.instrumentName}
                    </h3>
                    <span className='text-xs font-bold text-purple-300'>
                      by {deal.provider}
                    </span>
                  </div>

                  <p className='text-xs text-gray-400 line-clamp-2'>
                    {deal.bestFor}
                  </p>

                  {/* Partner Perk / Discount Banner */}
                  {deal.discountText && (
                    <div className='inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 bg-emerald-950/40 px-3 py-1 rounded-xl border border-emerald-500/30 mt-1'>
                      <Sparkles className='h-3.5 w-3.5 text-emerald-400 shrink-0' />
                      <span>{deal.discountText}</span>
                    </div>
                  )}
                </div>

                {/* 3. KEY METRICS 4-COLUMN RESPONSIVE GRID */}
                <div className='grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-slate-800/80'>
                  {/* Metric 1: Expected Return */}
                  <div className='p-3 rounded-xl bg-slate-950/60 border border-slate-800/80'>
                    <span className='text-[10px] text-gray-400 block font-bold uppercase tracking-wider'>
                      Expected Return
                    </span>
                    <div className='mt-1 flex items-baseline gap-1'>
                      <span className='font-mono font-black text-lg sm:text-xl text-emerald-400'>
                        {deal.expectedReturn.toFixed(2)}%
                      </span>
                      <span className='text-[10px] font-semibold text-gray-400'>p.a.</span>
                    </div>
                  </div>

                  {/* Metric 2: Min Investment */}
                  <div className='p-3 rounded-xl bg-slate-950/60 border border-slate-800/80'>
                    <span className='text-[10px] text-gray-400 block font-bold uppercase tracking-wider'>
                      Min Investment
                    </span>
                    <p className='mt-1 font-mono font-bold text-sm sm:text-base text-white'>
                      {deal.minInvestment === 0 ? 'Zero Balance' : formatINR(deal.minInvestment)}
                    </p>
                  </div>

                  {/* Metric 3: Liquidity Speed */}
                  <div className='p-3 rounded-xl bg-slate-950/60 border border-slate-800/80'>
                    <span className='text-[10px] text-gray-400 block font-bold uppercase tracking-wider'>
                      Liquidity Speed
                    </span>
                    <p className='mt-1 text-xs font-semibold text-gray-200 line-clamp-1' title={deal.instantLiquidity}>
                      {deal.instantLiquidity}
                    </p>
                  </div>

                  {/* Metric 4: DhanAI Commission */}
                  <div className='p-3 rounded-xl bg-purple-950/30 border border-purple-800/50'>
                    <span className='text-[10px] text-purple-300 block font-bold uppercase tracking-wider'>
                      DhanAI Commission
                    </span>
                    <p className='mt-1 font-mono text-xs font-extrabold text-purple-300 line-clamp-1' title={deal.affiliateCommission || 'Direct / Organic'}>
                      {deal.affiliateCommission || 'Direct / Organic'}
                    </p>
                  </div>
                </div>

                {/* 4. FEATURES & TAX FOOTNOTE STRIP */}
                <div className='pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-gray-400 border-t border-slate-800/40'>
                  <div className='flex items-center gap-3 flex-wrap'>
                    {deal.features && deal.features.slice(0, 2).map((feat, idx) => (
                      <span key={idx} className='inline-flex items-center gap-1 text-gray-300'>
                        <Check className='h-3 w-3 text-emerald-400 shrink-0' />
                        <span className='line-clamp-1'>{feat}</span>
                      </span>
                    ))}
                  </div>
                  <div className='text-gray-400 italic shrink-0'>
                    Tax: {deal.taxImplication}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ================= TABLE VIEW ================= */
        <div className='rounded-2xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-sm'>
          <div className='overflow-x-auto'>
            <table className='w-full text-left text-xs text-gray-300'>
              <thead className='bg-slate-950/80 text-[10px] uppercase font-bold text-gray-400 border-b border-slate-800 tracking-wider'>
                <tr>
                  <th className='p-3.5 w-16'>Rank</th>
                  <th className='p-3.5 min-w-[220px]'>Instrument & Provider</th>
                  <th className='p-3.5'>Category</th>
                  <th className='p-3.5'>Expected Return</th>
                  <th className='p-3.5'>Min Inv.</th>
                  <th className='p-3.5 min-w-[180px]'>Liquidity Access</th>
                  <th className='p-3.5'>Commission</th>
                  <th className='p-3.5'>Status</th>
                  <th className='p-3.5 text-right'>Actions</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-slate-800/80'>
                {filteredDeals.map((deal) => {
                  const catInfo = categoryLabels[deal.category] || {
                    label: deal.category,
                    badge: 'bg-gray-800 text-gray-300 border-gray-700',
                  };
                  const isInactive = deal.isActive === false;

                  return (
                    <tr
                      key={deal.id}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        isInactive ? 'opacity-60 bg-slate-950/30' : ''
                      }`}
                    >
                      {/* Priority Rank */}
                      <td className='p-3.5 font-bold'>
                        <div className='flex items-center gap-1'>
                          <span className='font-mono font-black text-white text-xs'>
                            #{deal.priorityOrder ?? 99}
                          </span>
                          <div className='flex flex-col'>
                            <button
                              onClick={() => handleMoveOrder(deal, 'UP')}
                              className='p-0.5 text-gray-500 hover:text-purple-400'
                              title='Move Up'
                            >
                              <ArrowUp className='h-2.5 w-2.5' />
                            </button>
                            <button
                              onClick={() => handleMoveOrder(deal, 'DOWN')}
                              className='p-0.5 text-gray-500 hover:text-purple-400'
                              title='Move Down'
                            >
                              <ArrowDown className='h-2.5 w-2.5' />
                            </button>
                          </div>
                        </div>
                      </td>

                      {/* Instrument & Provider */}
                      <td className='p-3.5'>
                        <div>
                          <div className='font-black text-white text-xs'>
                            {deal.instrumentName}
                          </div>
                          <div className='text-[11px] font-semibold text-purple-300'>
                            {deal.provider}
                          </div>
                          {deal.discountText && (
                            <div className='text-[10px] text-emerald-400 font-semibold line-clamp-1 mt-0.5'>
                              ★ {deal.discountText}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Category */}
                      <td className='p-3.5'>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${catInfo.badge}`}>
                          {catInfo.label}
                        </span>
                      </td>

                      {/* Return */}
                      <td className='p-3.5'>
                        <span className='font-mono font-black text-sm text-emerald-400'>
                          {deal.expectedReturn.toFixed(2)}%
                        </span>
                        <span className='text-[10px] text-gray-400 block'>p.a.</span>
                      </td>

                      {/* Min Investment */}
                      <td className='p-3.5 font-mono font-bold text-white text-xs'>
                        {deal.minInvestment === 0 ? 'Zero Balance' : formatINR(deal.minInvestment)}
                      </td>

                      {/* Liquidity */}
                      <td className='p-3.5 text-gray-300 text-[11px]'>
                        <span className='line-clamp-2'>{deal.instantLiquidity}</span>
                      </td>

                      {/* DhanAI Commission */}
                      <td className='p-3.5 font-mono text-[11px] font-bold text-purple-300'>
                        <span className='bg-purple-950/60 border border-purple-800/60 px-2 py-0.5 rounded-md inline-block'>
                          {deal.affiliateCommission || 'Organic'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className='p-3.5'>
                        <div className='flex flex-col gap-1'>
                          {deal.isSponsored && (
                            <span className='text-[9px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 inline-flex items-center gap-0.5'>
                              <Award className='h-2.5 w-2.5' /> SPONSORED
                            </span>
                          )}
                          {isInactive ? (
                            <span className='text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-slate-800 text-gray-400 border border-slate-700'>
                              HIDDEN
                            </span>
                          ) : (
                            <span className='text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'>
                              ACTIVE
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className='p-3.5 text-right'>
                        <div className='flex items-center justify-end gap-1'>
                          <button
                            onClick={() => handleToggleActive(deal)}
                            title={!isInactive ? 'Hide deal' : 'Activate deal'}
                            className={`p-1.5 rounded-lg border text-xs ${
                              !isInactive
                                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                                : 'border-slate-800 bg-slate-900 text-gray-500'
                            }`}
                          >
                            {!isInactive ? <Eye className='h-3.5 w-3.5' /> : <EyeOff className='h-3.5 w-3.5' />}
                          </button>

                          <button
                            onClick={() => handleToggleSponsored(deal)}
                            title='Toggle Sponsorship'
                            className={`p-1.5 rounded-lg border text-xs ${
                              deal.isSponsored
                                ? 'border-amber-500/40 bg-amber-950/40 text-amber-300'
                                : 'border-slate-800 bg-slate-900 text-gray-500'
                            }`}
                          >
                            <Award className='h-3.5 w-3.5' />
                          </button>

                          {deal.sourceUrl && (
                            <a
                              href={deal.sourceUrl}
                              target='_blank'
                              rel='noreferrer'
                              title='Test Link'
                              className='p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-gray-400 hover:text-white'
                            >
                              <ExternalLink className='h-3.5 w-3.5' />
                            </a>
                          )}

                          <button
                            onClick={() => setPreviewDeal(deal)}
                            title='Preview Deal'
                            className='p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-gray-400 hover:text-purple-300'
                          >
                            <Eye className='h-3.5 w-3.5' />
                          </button>

                          <button
                            onClick={() => openEditModal(deal)}
                            title='Edit'
                            className='p-1.5 rounded-lg border border-purple-500/40 bg-purple-950/40 text-purple-300 hover:bg-purple-900/50'
                          >
                            <Edit2 className='h-3.5 w-3.5' />
                          </button>

                          {confirmDeleteDealId === deal.id ? (
                            <div className='flex items-center gap-1 bg-rose-950/80 p-0.5 px-1 rounded-lg border border-rose-500/50'>
                              <button
                                onClick={() => handleDelete(deal.id, deal.instrumentName)}
                                className='px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-700'
                              >
                                Del?
                              </button>
                              <button
                                onClick={() => setConfirmDeleteDealId(null)}
                                className='px-1 text-rose-300 hover:text-white text-[10px]'
                              >
                                &times;
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteDealId(deal.id)}
                              title='Delete'
                              className='p-1.5 rounded-lg border border-rose-500/40 bg-rose-950/40 text-rose-300 hover:bg-rose-900/50'
                            >
                              <Trash2 className='h-3.5 w-3.5' />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= MODAL 1: EDIT / CREATE DEAL ================= */}
      {isModalOpen && editingDeal && (
        <EditDealModal
          deal={editingDeal}
          onClose={() => setIsModalOpen(false)}
          onSave={async (saved) => {
            setLoading(true);
            try {
              const res = await fetch('/api/admin/emergency-deals', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(saved),
              });
              if (res.ok) {
                const refreshed = await fetch('/api/admin/emergency-deals').then((r) => r.json());
                if (refreshed.data) {
                  setDeals(refreshed.data);
                }
                showToast(`Saved ${saved.instrumentName} successfully`);
                setIsModalOpen(false);
              } else {
                const err = await res.json().catch(() => ({}));
                showToast(err.error || 'Failed to save deal');
              }
            } catch (err: any) {
              showToast(err.message || 'Error occurred while saving');
            } finally {
              setLoading(false);
            }
          }}
          loading={loading}
        />
      )}

      {/* ================= MODAL 2: CONSUMER PREVIEW ================= */}
      {previewDeal && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-md animate-in fade-in duration-200'>
          <div className='relative w-full max-w-xl bg-slate-900 rounded-3xl shadow-2xl border border-purple-800/60 p-6 space-y-5 overflow-hidden'>
            <div className='flex items-center justify-between pb-3 border-b border-slate-800'>
              <div className='flex items-center gap-2'>
                <span className='px-2.5 py-0.5 rounded-full bg-purple-950 text-purple-300 border border-purple-600/40 font-extrabold text-[10px] uppercase tracking-wider'>
                  Authentic Consumer Preview
                </span>
                <span className='text-xs text-gray-400'>Portal card at /emergency</span>
              </div>
              <button
                onClick={() => setPreviewDeal(null)}
                className='p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-slate-800 transition-colors'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {/* The Actual Consumer Card Representation */}
            <div className='rounded-2xl border border-slate-800 bg-slate-950/80 p-5 space-y-4 shadow-xl'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='flex items-center gap-2 flex-wrap'>
                    <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-800 text-purple-300 border border-slate-700'>
                      {previewDeal.provider}
                    </span>
                    {previewDeal.isSponsored && (
                      <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1'>
                        <Award className='h-3 w-3' /> TOP PARTNER PICK
                      </span>
                    )}
                  </div>
                  <h4 className='font-black text-white text-base mt-2'>
                    {previewDeal.instrumentName}
                  </h4>
                  <p className='text-xs text-gray-400 mt-0.5'>
                    {previewDeal.bestFor}
                  </p>
                </div>

                <div className='text-right shrink-0'>
                  <span className='font-mono font-black text-xl text-emerald-400'>
                    {previewDeal.expectedReturn.toFixed(2)}%
                  </span>
                  <span className='text-[10px] text-gray-400 block -mt-1'>p.a. returns</span>
                </div>
              </div>

              {previewDeal.discountText && (
                <div className='p-2 rounded-xl bg-emerald-950/40 border border-emerald-500/30 flex items-center gap-2 text-xs font-bold text-emerald-300'>
                  <Sparkles className='h-3.5 w-3.5 text-emerald-400 shrink-0' />
                  <span>{previewDeal.discountText}</span>
                </div>
              )}

              <div className='grid grid-cols-2 gap-2 text-[11px] pt-1'>
                <div className='p-2.5 rounded-xl bg-slate-900 border border-slate-800'>
                  <span className='text-gray-400 block text-[10px] font-semibold'>Liquidity Access</span>
                  <span className='font-medium text-gray-200 line-clamp-1'>
                    {previewDeal.instantLiquidity}
                  </span>
                </div>

                <div className='p-2.5 rounded-xl bg-slate-900 border border-slate-800'>
                  <span className='text-gray-400 block text-[10px] font-semibold'>Min Investment</span>
                  <span className='font-mono font-bold text-white'>
                    {previewDeal.minInvestment === 0 ? 'Zero Balance' : formatINR(previewDeal.minInvestment)}
                  </span>
                </div>
              </div>

              {previewDeal.features && previewDeal.features.length > 0 && (
                <div className='space-y-1.5 pt-1 text-xs text-gray-300'>
                  {previewDeal.features.map((feat: string, idx: number) => (
                    <div key={idx} className='flex items-start gap-2'>
                      <Check className='h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5' />
                      <span className='leading-tight'>{feat}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className='text-[10px] text-gray-400 italic pt-1'>
                Tax: {previewDeal.taxImplication}
              </div>

              <div className='pt-3 border-t border-slate-800 flex items-center justify-between gap-3'>
                <span className='text-[10px] font-semibold text-emerald-400 flex items-center gap-1'>
                  <ShieldCheck className='h-3.5 w-3.5' /> Capital Safe & Regulated
                </span>
                <span className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-purple-900/30'>
                  <span>Invest Now</span>
                  <ExternalLink className='h-3.5 w-3.5' />
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EditDealModal({
  deal,
  onClose,
  onSave,
  loading,
}: {
  deal: EmergencyDeal;
  onClose: () => void;
  onSave: (deal: EmergencyDeal) => Promise<void>;
  loading: boolean;
}) {
  const [formData, setFormData] = useState<EmergencyDeal>(deal);
  const [featuresText, setFeaturesText] = useState((deal.features || []).join('\n'));
  const [formError, setFormError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (formData.expectedReturn < 0 || formData.expectedReturn > 100) {
      setFormError('Expected return (% p.a.) must be between 0% and 100%');
      return;
    }

    if (formData.minInvestment < 0) {
      setFormError('Minimum Investment cannot be negative');
      return;
    }

    if (formData.sourceUrl?.trim() && !/^https?:\/\//i.test(formData.sourceUrl.trim())) {
      setFormError('Affiliate Target Link must begin with http:// or https://');
      return;
    }

    const updatedFeatures = featuresText
      .split('\n')
      .map((f) => f.trim())
      .filter(Boolean);

    await onSave({
      ...formData,
      features: updatedFeatures.length > 0 ? updatedFeatures : ['High capital safety'],
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/80 backdrop-blur-md animate-in fade-in duration-200'>
      <div className='relative w-full max-w-2xl bg-slate-900 rounded-3xl shadow-2xl border border-purple-800/60 p-6 max-h-[90vh] overflow-y-auto space-y-4 text-white'>
        <div className='flex items-center justify-between pb-4 border-b border-slate-800'>
          <div className='flex items-center gap-3'>
            <div className='p-2.5 rounded-xl bg-purple-950 text-purple-300 border border-purple-700/50'>
              <ShieldAlert className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-black text-white text-lg tracking-tight'>
                {deal.provider ? `Edit ${deal.instrumentName}` : 'Add New Emergency Investment Deal'}
              </h2>
              <p className='text-xs text-gray-400'>
                Configure product returns, liquidity access, partner discounts & affiliate revenue.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-slate-800 transition-colors'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='space-y-4 text-xs'>
          {formError && (
            <div className='p-3 rounded-xl bg-rose-950/50 border border-rose-800 text-rose-300 font-bold text-xs flex items-center gap-2'>
              <AlertCircle className='h-4 w-4 shrink-0 text-rose-400' />
              <span>{formError}</span>
            </div>
          )}

          {/* Row 1: Category & Provider */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-bold text-gray-300 mb-1'>Asset Class / Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white font-semibold focus:outline-none focus:border-purple-500'
              >
                <option value='LIQUID_MF'>Liquid Mutual Fund (Core 50%)</option>
                <option value='SAVINGS_ACCOUNT'>High-Yield Savings A/c (Instant 20%)</option>
                <option value='SWEEP_FD'>Sweep-in Fixed Deposit (Yield 30%)</option>
                <option value='ARBITRAGE'>Arbitrage Fund (Tax Efficient 30%)</option>
              </select>
            </div>

            <div>
              <label className='block font-bold text-gray-300 mb-1'>Provider / AMC / Bank *</label>
              <input
                type='text'
                required
                value={formData.provider}
                onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                placeholder='e.g. PPFAS Mutual Fund, IDFC FIRST Bank'
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
              />
            </div>
          </div>

          {/* Row 2: Instrument Name */}
          <div>
            <label className='block font-bold text-gray-300 mb-1'>Instrument / Plan Name *</label>
            <input
              type='text'
              required
              value={formData.instrumentName}
              onChange={(e) => setFormData({ ...formData, instrumentName: e.target.value })}
              placeholder='e.g. Parag Parikh Liquid Fund Direct-Growth'
              className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
            />
          </div>

          {/* Row 3: Expected Return, Min Investment, Priority */}
          <div className='grid grid-cols-3 gap-3'>
            <div>
              <label className='block font-bold text-gray-300 mb-1'>Return (% p.a.) *</label>
              <input
                type='number'
                step='0.01'
                required
                value={formData.expectedReturn}
                onChange={(e) => setFormData({ ...formData, expectedReturn: parseFloat(e.target.value) || 0 })}
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-emerald-400 font-mono font-bold focus:outline-none focus:border-purple-500'
              />
            </div>

            <div>
              <label className='block font-bold text-gray-300 mb-1'>Min Inv. (₹) *</label>
              <input
                type='number'
                required
                value={formData.minInvestment}
                onChange={(e) => setFormData({ ...formData, minInvestment: parseFloat(e.target.value) || 0 })}
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white font-mono focus:outline-none focus:border-purple-500'
              />
            </div>

            <div>
              <label className='block font-bold text-gray-300 mb-1'>Priority Rank *</label>
              <input
                type='number'
                required
                value={formData.priorityOrder ?? 1}
                onChange={(e) => setFormData({ ...formData, priorityOrder: parseInt(e.target.value) || 1 })}
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white font-mono focus:outline-none focus:border-purple-500'
              />
            </div>
          </div>

          {/* Row 4: Instant Liquidity & Lock-in */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-bold text-gray-300 mb-1'>Instant Liquidity Timeline *</label>
              <input
                type='text'
                required
                value={formData.instantLiquidity}
                onChange={(e) => setFormData({ ...formData, instantLiquidity: e.target.value })}
                placeholder='e.g. Instant redemption up to ₹50,000 / T+1'
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
              />
            </div>

            <div>
              <label className='block font-bold text-gray-300 mb-1'>Lock-in / Exit Load *</label>
              <input
                type='text'
                required
                value={formData.lockInPeriod}
                onChange={(e) => setFormData({ ...formData, lockInPeriod: e.target.value })}
                placeholder='e.g. 0 Days (Zero exit load after 7 days)'
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
              />
            </div>
          </div>

          {/* Row 5: Best For & Tax Implication */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-bold text-gray-300 mb-1'>Best For (User Value Proposition) *</label>
              <input
                type='text'
                required
                value={formData.bestFor}
                onChange={(e) => setFormData({ ...formData, bestFor: e.target.value })}
                placeholder='e.g. Highest safety liquid allocation with zero credit risk'
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
              />
            </div>

            <div>
              <label className='block font-bold text-gray-300 mb-1'>Tax Implication *</label>
              <input
                type='text'
                required
                value={formData.taxImplication}
                onChange={(e) => setFormData({ ...formData, taxImplication: e.target.value })}
                placeholder='e.g. Taxed at slab rates / Equity 20% STCG'
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
              />
            </div>
          </div>

          {/* Row 6: Partner Discount/Perk & Affiliate Link */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-bold text-emerald-400 mb-1'>
                Partner Perk / Promo Tag (Shown to Users)
              </label>
              <input
                type='text'
                value={formData.discountText || ''}
                onChange={(e) => setFormData({ ...formData, discountText: e.target.value })}
                placeholder='e.g. Zero exit load after 7 days • Direct 0% fee'
                className='w-full rounded-xl border border-emerald-500/30 bg-emerald-950/20 px-3 py-2.5 text-emerald-300 placeholder-gray-500 focus:outline-none focus:border-emerald-500'
              />
            </div>

            <div>
              <label className='block font-bold text-gray-300 mb-1'>
                Affiliate Target Link (URL)
              </label>
              <input
                type='url'
                value={formData.sourceUrl || ''}
                onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
                placeholder='https://partner.com/?ref=dhanai'
                className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
              />
            </div>
          </div>

          {/* Row 7: Revenue Model / Affiliate Commission */}
          <div className='p-3.5 rounded-2xl bg-purple-950/30 border border-purple-800/50 space-y-1.5'>
            <label className='block font-black text-purple-300'>
              DhanAI Revenue Model / Affiliate Commission Note (Internal Only)
            </label>
            <input
              type='text'
              value={formData.affiliateCommission || ''}
              onChange={(e) => setFormData({ ...formData, affiliateCommission: e.target.value })}
              placeholder='e.g. ₹500 CPA per funded account, 0.25% AUM trail'
              className='w-full rounded-xl border border-purple-700/60 bg-slate-950 px-3 py-2 text-white font-mono focus:outline-none focus:border-purple-400'
            />
            <p className='text-[10px] text-purple-300/80'>
              Internal revenue tracking for DhanAI monetization reports. Hidden from consumers.
            </p>
          </div>

          {/* Row 8: Features Checklist */}
          <div>
            <label className='block font-bold text-gray-300 mb-1'>
              Key Features Checklist (One per line)
            </label>
            <textarea
              rows={3}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              placeholder='Over 90% invested in Sovereign T-Bills&#10;Instant access up to ₹50,000&#10;Low expense ratio: 0.16%'
              className='w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500'
            />
          </div>

          {/* Toggles */}
          <div className='flex items-center gap-6 pt-2'>
            <label className='flex items-center gap-2.5 cursor-pointer'>
              <input
                type='checkbox'
                checked={formData.isActive !== false}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className='rounded text-purple-600 focus:ring-purple-500 h-4 w-4 bg-slate-950 border-slate-700'
              />
              <span className='font-bold text-gray-200'>Active (Visible to users)</span>
            </label>

            <label className='flex items-center gap-2.5 cursor-pointer'>
              <input
                type='checkbox'
                checked={!!formData.isSponsored}
                onChange={(e) => setFormData({ ...formData, isSponsored: e.target.checked })}
                className='rounded text-amber-500 focus:ring-amber-400 h-4 w-4 bg-slate-950 border-slate-700'
              />
              <span className='font-bold text-amber-400'>Sponsored Partner Pick</span>
            </label>
          </div>

          {/* Submit */}
          <div className='pt-4 flex items-center justify-end gap-3 border-t border-slate-800'>
            <button
              type='button'
              onClick={onClose}
              className='rounded-xl px-4 py-2 text-xs font-bold text-gray-400 hover:text-white hover:bg-slate-800 transition-colors'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={loading}
              className='inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white px-5 py-2.5 text-xs font-bold shadow-lg shadow-purple-900/30 disabled:opacity-50 transition-all'
            >
              {loading ? <Loader2 className='h-3.5 w-3.5 animate-spin' /> : <Check className='h-3.5 w-3.5' />}
              <span>Save Deal</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
