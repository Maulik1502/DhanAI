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
  DollarSign,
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
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import { type EmergencyDeal } from '@/lib/market/emergency-deals';

type Props = {
  initialDeals: EmergencyDeal[];
};

export function AdminEmergencyManager({ initialDeals }: Props) {
  const [deals, setDeals] = useState<EmergencyDeal[]>(initialDeals);
  const [editingDeal, setEditingDeal] = useState<EmergencyDeal | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewDeal, setPreviewDeal] = useState<EmergencyDeal | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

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
        showToast(`${deal.instrumentName} is now ${updated.isActive ? 'Active (Visible)' : 'Hidden from users'}`);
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
        showToast(`Priority order updated to ${newOrder}`);
      }
    } catch {}
  };

  // Delete a deal
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove "${name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/emergency-deals?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setDeals((prev) => prev.filter((d) => d.id !== id));
        showToast(`Deleted ${name}`);
      } else {
        showToast('Failed to delete deal');
      }
    } catch {
      showToast('Network error while deleting');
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

  const categoryLabels: Record<string, { label: string; icon: any; color: string }> = {
    LIQUID_MF: { label: 'Liquid Mutual Fund', icon: TrendingUp, color: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300' },
    SAVINGS_ACCOUNT: { label: 'High-Yield Savings', icon: Landmark, color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
    SWEEP_FD: { label: 'Sweep-in Fixed Deposit', icon: PiggyBank, color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
    ARBITRAGE: { label: 'Arbitrage Fund (Tax Efficient)', icon: Layers, color: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' },
  };

  return (
    <div className='space-y-6 pb-12'>
      {/* Toast Notification */}
      {toast && (
        <div className='fixed bottom-6 right-6 z-50 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-4 py-3 text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2'>
          <Check className='h-4 w-4 text-emerald-400' />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
              <ShieldAlert className='h-3 w-3' /> REVENUE & MONETIZATION ENGINE
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Emergency Reserve Partner Deals
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1'>
            Control investment products shown on `/emergency`, set priority ranking, customize partner perks & track affiliate commissions.
          </p>
        </div>

        <div className='flex items-center gap-2.5'>
          <a
            href='/api/admin/emergency-deals/export'
            download
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all'
            title='Export Emergency Deals as CSV'
          >
            <Download className='h-3.5 w-3.5 text-blue-600' />
            <span>Export CSV</span>
          </a>

          <button
            onClick={handleRefreshMarket}
            disabled={refreshing}
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all disabled:opacity-50'
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Sync Market Deals'}</span>
          </button>

          <button
            onClick={() => openEditModal()}
            className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all'
          >
            <Plus className='h-4 w-4' />
            <span>Add Investment Deal</span>
          </button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-4'>
        <div className='glass-card p-4 rounded-2xl border border-gray-200/80 dark:border-gray-800/80 shadow-xs'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-gray-400'>Total Deals</span>
          <p className='text-2xl font-extrabold text-gray-900 dark:text-white mt-1'>{deals.length}</p>
          <span className='text-[10px] text-gray-500'>Across 4 asset classes</span>
        </div>

        <div className='glass-card p-4 rounded-2xl border border-emerald-200/60 dark:border-emerald-950/60 shadow-xs bg-emerald-50/20 dark:bg-emerald-950/10'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400'>Active (Shown)</span>
          <p className='text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1'>{activeCount}</p>
          <span className='text-[10px] text-gray-500'>Live on Emergency page</span>
        </div>

        <div className='glass-card p-4 rounded-2xl border border-blue-200/60 dark:border-blue-950/60 shadow-xs bg-blue-50/20 dark:bg-blue-950/10'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400'>Featured Sponsors</span>
          <p className='text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1'>{sponsoredCount}</p>
          <span className='text-[10px] text-gray-500'>Pinned with partner badge</span>
        </div>

        <div className='glass-card p-4 rounded-2xl border border-purple-200/60 dark:border-purple-950/60 shadow-xs bg-purple-50/20 dark:bg-purple-950/10'>
          <span className='text-[10px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400'>Monetized Deals</span>
          <p className='text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1'>{affiliateDealsCount}</p>
          <span className='text-[10px] text-gray-500'>Carrying DhanAI affiliate code</span>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className='flex items-center gap-2 overflow-x-auto pb-1 border-b border-gray-100 dark:border-gray-800'>
        {['ALL', 'LIQUID_MF', 'SAVINGS_ACCOUNT', 'SWEEP_FD', 'ARBITRAGE'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              selectedCategory === cat
                ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {cat === 'ALL' ? 'All Instruments' : categoryLabels[cat]?.label || cat}
          </button>
        ))}
      </div>

      {/* Deals List */}
      <div className='space-y-3'>
        {filteredDeals.length === 0 ? (
          <div className='p-8 rounded-2xl border border-gray-200 dark:border-gray-800 text-center text-gray-400 text-xs'>
            No deals found in this category. Click &quot;Add Investment Deal&quot; or &quot;Sync Market Deals&quot; to populate.
          </div>
        ) : (
          filteredDeals.map((deal) => {
            const catInfo = categoryLabels[deal.category] || { label: deal.category, color: 'bg-gray-100 text-gray-800' };
            return (
              <div
                key={deal.id}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  deal.isActive === false
                    ? 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/30 opacity-60'
                    : deal.isSponsored
                    ? 'border-blue-300 dark:border-blue-900/80 bg-blue-50/20 dark:bg-blue-950/10 shadow-xs'
                    : 'border-gray-200/80 dark:border-gray-800/80 bg-white dark:bg-gray-900 shadow-xs'
                }`}
              >
                <div className='flex flex-col lg:flex-row lg:items-center justify-between gap-4'>
                  {/* Left: Priority + Basic Info */}
                  <div className='flex items-start gap-3.5 flex-1 min-w-0'>
                    {/* Priority Reordering Controls */}
                    <div className='flex flex-col items-center justify-center p-1.5 rounded-xl bg-gray-100 dark:bg-gray-800/80 shrink-0'>
                      <button
                        onClick={() => handleMoveOrder(deal, 'UP')}
                        title='Move Up (Higher Priority)'
                        className='p-1 text-gray-500 hover:text-blue-600 transition-all'
                      >
                        <ArrowUp className='h-3 w-3' />
                      </button>
                      <span className='font-mono text-[10px] font-extrabold text-gray-700 dark:text-gray-300'>
                        #{deal.priorityOrder ?? 99}
                      </span>
                      <button
                        onClick={() => handleMoveOrder(deal, 'DOWN')}
                        title='Move Down (Lower Priority)'
                        className='p-1 text-gray-500 hover:text-blue-600 transition-all'
                      >
                        <ArrowDown className='h-3 w-3' />
                      </button>
                    </div>

                    <div className='space-y-1 min-w-0 flex-1'>
                      <div className='flex items-center gap-2 flex-wrap'>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${catInfo.color}`}>
                          {catInfo.label}
                        </span>
                        {deal.isSponsored && (
                          <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1'>
                            <Award className='h-3 w-3' /> SPONSORED PARTNER
                          </span>
                        )}
                        {deal.isActive === false ? (
                          <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-200 dark:bg-gray-800 text-gray-600 dark:text-gray-400'>
                            HIDDEN FROM USERS
                          </span>
                        ) : (
                          <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'>
                            ACTIVE
                          </span>
                        )}
                      </div>

                      <div className='flex items-baseline gap-2 flex-wrap'>
                        <h3 className='font-extrabold text-sm sm:text-base text-gray-900 dark:text-white tracking-tight'>
                          {deal.instrumentName}
                        </h3>
                        <span className='text-xs font-semibold text-gray-500'>by {deal.provider}</span>
                      </div>

                      <p className='text-xs text-gray-500 dark:text-gray-400 line-clamp-1'>
                        {deal.bestFor} • Liquidity: <span className='text-gray-700 dark:text-gray-300 font-medium'>{deal.instantLiquidity}</span>
                      </p>

                      {/* Promo discount badge */}
                      {deal.discountText && (
                        <div className='inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-1 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-lg border border-emerald-200/60 dark:border-emerald-900/60'>
                          <Sparkles className='h-3 w-3' />
                          <span>{deal.discountText}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Middle: Financial Performance & Commission info */}
                  <div className='grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0 py-2 sm:py-0 border-y sm:border-y-0 border-gray-100 dark:border-gray-800'>
                    <div>
                      <span className='text-[10px] text-gray-400 block font-semibold'>Expected Return</span>
                      <span className='font-mono font-extrabold text-base text-emerald-600 dark:text-emerald-400'>
                        {deal.expectedReturn.toFixed(2)}% <span className='text-[10px] font-normal text-gray-400'>p.a.</span>
                      </span>
                    </div>

                    <div>
                      <span className='text-[10px] text-gray-400 block font-semibold'>Min Investment</span>
                      <span className='font-mono font-bold text-xs text-gray-900 dark:text-white'>
                        {formatINR(deal.minInvestment)}
                      </span>
                    </div>

                    <div className='col-span-2 sm:col-span-1'>
                      <span className='text-[10px] text-purple-600 dark:text-purple-400 block font-bold'>DhanAI Commission</span>
                      <span className='font-mono text-xs font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 px-2 py-0.5 rounded-md inline-block'>
                        {deal.affiliateCommission || 'Direct / Organic'}
                      </span>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className='flex items-center gap-2 self-end lg:self-center shrink-0'>
                    {/* Toggle Active Switch */}
                    <button
                      onClick={() => handleToggleActive(deal)}
                      title={deal.isActive !== false ? 'Hide from users' : 'Show to users'}
                      className={`p-2 rounded-xl border text-xs font-semibold transition-all ${
                        deal.isActive !== false
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : 'border-gray-200 bg-gray-100 text-gray-500 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      {deal.isActive !== false ? <Eye className='h-4 w-4' /> : <EyeOff className='h-4 w-4' />}
                    </button>

                    {/* Toggle Sponsored */}
                    <button
                      onClick={() => handleToggleSponsored(deal)}
                      title={deal.isSponsored ? 'Remove Sponsored Tag' : 'Mark as Sponsored Partner'}
                      className={`p-2 rounded-xl border text-xs font-semibold transition-all ${
                        deal.isSponsored
                          ? 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300'
                          : 'border-gray-200 bg-white text-gray-400 hover:text-amber-500 dark:border-gray-700 dark:bg-gray-800'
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
                        title='Test Partner Link'
                        className='p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-blue-600 transition-all'
                      >
                        <ExternalLink className='h-4 w-4' />
                      </a>
                    )}

                    {/* Live Consumer Preview */}
                    <button
                      onClick={() => setPreviewDeal(deal)}
                      title='Preview Deal as Investor'
                      className='p-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-purple-600 transition-all'
                    >
                      <Eye className='h-4 w-4' />
                    </button>

                    {/* Edit */}
                    <button
                      onClick={() => openEditModal(deal)}
                      className='p-2 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 hover:bg-blue-100 transition-all'
                    >
                      <Edit2 className='h-4 w-4' />
                    </button>

                    {/* Delete */}
                    <button
                      onClick={() => handleDelete(deal.id, deal.instrumentName)}
                      className='p-2 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 hover:bg-rose-100 transition-all'
                    >
                      <Trash2 className='h-4 w-4' />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit / Create Deal Modal */}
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
                alert(err.error || 'Failed to save deal');
              }
            } catch (err: any) {
              alert(err.message || 'Error occurred');
            } finally {
              setLoading(false);
            }
          }}
          loading={loading}
        />
      )}

      {/* Consumer Deal Preview Modal */}
      {previewDeal && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/70 backdrop-blur-xs animate-in fade-in duration-200'>
          <div className='relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 p-6 space-y-5 overflow-hidden'>
            <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2'>
                <span className='px-2.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-[10px] uppercase'>
                  Live Consumer Preview
                </span>
                <span className='text-xs text-gray-400'>Emergency Fund Deal Card</span>
              </div>
              <button
                onClick={() => setPreviewDeal(null)}
                className='p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {/* The Actual Consumer Card Representation */}
            <div className='p-5 rounded-2xl border-2 border-blue-500/30 bg-gradient-to-br from-white via-blue-50/20 to-white dark:from-gray-900 dark:via-blue-950/20 dark:to-gray-900 shadow-xl space-y-4'>
              <div className='flex items-start justify-between gap-3'>
                <div>
                  <div className='flex items-center gap-2'>
                    <h4 className='font-black text-gray-900 dark:text-white text-base'>
                      {previewDeal.instrumentName}
                    </h4>
                    {previewDeal.isSponsored && (
                      <span className='px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-extrabold text-[9px] border border-amber-300/40'>
                        FEATURED PARTNER
                      </span>
                    )}
                  </div>
                  <p className='text-xs text-gray-500 dark:text-gray-400 mt-0.5'>
                    Provider: <strong className='text-gray-800 dark:text-gray-200'>{previewDeal.provider}</strong> • Rating: <strong className='text-emerald-600'>{previewDeal.rating || 4.8} / 5</strong>
                  </p>
                </div>
                <span className='px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold shrink-0'>
                  {previewDeal.category}
                </span>
              </div>

              <div className='grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-xs'>
                <div>
                  <p className='text-[10px] text-gray-400 uppercase font-bold'>Indicative Returns</p>
                  <p className='font-black text-base text-emerald-600 dark:text-emerald-400 font-mono'>
                    {typeof previewDeal.expectedReturn === 'number' ? `${previewDeal.expectedReturn}% p.a.` : previewDeal.expectedReturn}
                  </p>
                </div>
                <div>
                  <p className='text-[10px] text-gray-400 uppercase font-bold'>Liquidity Speed</p>
                  <p className='font-black text-xs text-blue-600 dark:text-blue-400 mt-1'>
                    {previewDeal.instantLiquidity}
                  </p>
                </div>
              </div>

              <div className='flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1'>
                <span>Min Investment: <strong className='text-gray-800 dark:text-gray-200 font-mono'>{formatINR(previewDeal.minInvestment)}</strong></span>
                <span>Lock-in: <strong className='text-gray-800 dark:text-gray-200'>{previewDeal.lockInPeriod || 'Nil'}</strong></span>
              </div>

              {previewDeal.discountText && (
                <div className='flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold'>
                  <Percent className='h-4 w-4 shrink-0 text-emerald-600' />
                  <span>Promo Benefit: {previewDeal.discountText}</span>
                </div>
              )}

              {previewDeal.features && previewDeal.features.length > 0 && (
                <div className='space-y-1.5 text-xs text-gray-600 dark:text-gray-300'>
                  <p className='text-[10px] uppercase font-bold text-gray-400'>Key Highlights</p>
                  <ul className='space-y-1'>
                    {previewDeal.features.map((f: string, i: number) => (
                      <li key={i} className='flex items-center gap-1.5 text-[11px]'>
                        <Check className='h-3 w-3 text-emerald-500 shrink-0' />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className='pt-2 flex items-center justify-between'>
                <span className='text-[10px] text-gray-400 font-mono'>Affiliate Link: Active</span>
                <span className='inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs shadow-md shadow-blue-500/20'>
                  <span>Deploy to Emergency Fund</span>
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
  const [featuresText, setFeaturesText] = useState(deal.features.join('\n'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-200'>
      <div className='relative w-full max-w-2xl bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-800 p-6 max-h-[90vh] overflow-y-auto'>
        <div className='flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2'>
            <div className='p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400'>
              <ShieldAlert className='h-5 w-5' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-lg'>
                {deal.provider ? `Edit ${deal.instrumentName}` : 'Add New Emergency Investment Deal'}
              </h2>
              <p className='text-xs text-gray-500'>
                Configure product details, returns, partner discounts, and affiliate commission.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
          >
            <X className='h-5 w-5' />
          </button>
        </div>

        <form onSubmit={handleSubmit} className='mt-5 space-y-4 text-xs'>
          {/* Row 1: Category & Provider */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Asset Class / Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white font-semibold'
              >
                <option value='LIQUID_MF'>Liquid Mutual Fund (Core 50%)</option>
                <option value='SAVINGS_ACCOUNT'>High-Yield Savings A/c (Instant 20%)</option>
                <option value='SWEEP_FD'>Sweep-in Fixed Deposit (Yield 30%)</option>
                <option value='ARBITRAGE'>Arbitrage Fund (Tax Efficient 30%)</option>
              </select>
            </div>

            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Provider / AMC / Bank</label>
              <input
                type='text'
                required
                value={formData.provider}
                onChange={(e) => setFormData({ ...formData, provider: e.target.value })}
                placeholder='e.g. PPFAS Mutual Fund, IDFC FIRST Bank'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
              />
            </div>
          </div>

          {/* Row 2: Instrument Name */}
          <div>
            <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Instrument / Plan Name</label>
            <input
              type='text'
              required
              value={formData.instrumentName}
              onChange={(e) => setFormData({ ...formData, instrumentName: e.target.value })}
              placeholder='e.g. Parag Parikh Liquid Fund Direct-Growth'
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
            />
          </div>

          {/* Row 3: Expected Return, Min Investment, Priority */}
          <div className='grid grid-cols-3 gap-3'>
            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Expected Return (% p.a.)</label>
              <input
                type='number'
                step='0.01'
                required
                value={formData.expectedReturn}
                onChange={(e) => setFormData({ ...formData, expectedReturn: parseFloat(e.target.value) || 0 })}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white font-mono font-bold'
              />
            </div>

            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Min Investment (₹)</label>
              <input
                type='number'
                required
                value={formData.minInvestment}
                onChange={(e) => setFormData({ ...formData, minInvestment: parseFloat(e.target.value) || 0 })}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white font-mono'
              />
            </div>

            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Priority Rank (1=Top)</label>
              <input
                type='number'
                required
                value={formData.priorityOrder ?? 1}
                onChange={(e) => setFormData({ ...formData, priorityOrder: parseInt(e.target.value) || 1 })}
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white font-mono'
              />
            </div>
          </div>

          {/* Row 4: Instant Liquidity & Lock-in */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Instant Liquidity Timeline</label>
              <input
                type='text'
                required
                value={formData.instantLiquidity}
                onChange={(e) => setFormData({ ...formData, instantLiquidity: e.target.value })}
                placeholder='e.g. Instant redemption up to ₹50,000 / T+1'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
              />
            </div>

            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Lock-in / Exit Load</label>
              <input
                type='text'
                required
                value={formData.lockInPeriod}
                onChange={(e) => setFormData({ ...formData, lockInPeriod: e.target.value })}
                placeholder='e.g. 0 Days (Zero exit load after 7 days)'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
              />
            </div>
          </div>

          {/* Row 5: Best For & Tax Implication */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Best For (User Value Proposition)</label>
              <input
                type='text'
                required
                value={formData.bestFor}
                onChange={(e) => setFormData({ ...formData, bestFor: e.target.value })}
                placeholder='e.g. Highest safety liquid allocation with zero credit risk'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
              />
            </div>

            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>Tax Implication</label>
              <input
                type='text'
                required
                value={formData.taxImplication}
                onChange={(e) => setFormData({ ...formData, taxImplication: e.target.value })}
                placeholder='e.g. Taxed at slab rates / Equity 20% STCG'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
              />
            </div>
          </div>

          {/* Row 6: Partner Discount/Perk & Affiliate Link */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
            <div>
              <label className='block font-semibold text-emerald-700 dark:text-emerald-400 mb-1'>
                Partner Perk / Discount Tag (Shown to Users)
              </label>
              <input
                type='text'
                value={formData.discountText || ''}
                onChange={(e) => setFormData({ ...formData, discountText: e.target.value })}
                placeholder='e.g. Zero exit load after 7 days • Direct 0% fee'
                className='w-full rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/20 px-3 py-2 text-gray-900 dark:text-white'
              />
            </div>

            <div>
              <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                Affiliate Referral Link (Target URL)
              </label>
              <input
                type='url'
                value={formData.sourceUrl || ''}
                onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
                placeholder='https://partner.com/?ref=dhanai'
                className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
              />
            </div>
          </div>

          {/* Row 7: Revenue Model / Affiliate Commission */}
          <div className='p-3 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40'>
            <label className='block font-bold text-purple-800 dark:text-purple-300 mb-1'>
              DhanAI Revenue Model / Affiliate Commission Note (Internal Only)
            </label>
            <input
              type='text'
              value={formData.affiliateCommission || ''}
              onChange={(e) => setFormData({ ...formData, affiliateCommission: e.target.value })}
              placeholder='e.g. ₹500 CPA per funded account, 0.25% AUM trail'
              className='w-full rounded-xl border border-purple-300 dark:border-purple-800 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-white font-medium'
            />
            <p className='text-[10px] text-purple-600 dark:text-purple-400 mt-1'>
              This is DhanAI&apos;s internal income tracking. It will NOT be shown to end users on the frontend.
            </p>
          </div>

          {/* Row 8: Features Checklist */}
          <div>
            <label className='block font-semibold text-gray-700 dark:text-gray-300 mb-1'>
              Key Features Checklist (One per line)
            </label>
            <textarea
              rows={3}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-gray-900 dark:text-white'
            />
          </div>

          {/* Toggles */}
          <div className='flex items-center gap-6 pt-2'>
            <label className='flex items-center gap-2 cursor-pointer'>
              <input
                type='checkbox'
                checked={formData.isActive !== false}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className='rounded text-blue-600 h-4 w-4'
              />
              <span className='font-bold text-gray-800 dark:text-gray-200'>Active (Visible to users)</span>
            </label>

            <label className='flex items-center gap-2 cursor-pointer'>
              <input
                type='checkbox'
                checked={!!formData.isSponsored}
                onChange={(e) => setFormData({ ...formData, isSponsored: e.target.checked })}
                className='rounded text-amber-500 h-4 w-4'
              />
              <span className='font-bold text-amber-700 dark:text-amber-400'>Sponsored Partner Pick</span>
            </label>
          </div>

          {/* Submit */}
          <div className='pt-4 flex items-center justify-end gap-2.5 border-t border-gray-100 dark:border-gray-800'>
            <button
              type='button'
              onClick={onClose}
              className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
            >
              Cancel
            </button>
            <button
              type='submit'
              disabled={loading}
              className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 text-white px-5 py-2 text-xs font-bold hover:bg-blue-500 disabled:opacity-50 shadow-md shadow-blue-500/20'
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
