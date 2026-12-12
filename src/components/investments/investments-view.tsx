'use client';

import { useState, useEffect } from 'react';
import {
  TrendingUp,
  PieChart,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  Plus,
  Zap,
  Trash2,
  Edit2,
  Landmark,
  Coins,
  ShieldCheck,
  Check,
  Info,
  UploadCloud,
  FileSpreadsheet,
  Loader2,
  AlertCircle,
  X,
} from 'lucide-react';
import { formatINR } from '@/lib/calculators';
import { StatCard } from '@/components/shared/stat-card';
import { AddInvestmentModal } from '@/components/investments/add-investment-modal';
import { ImportInvestmentsModal } from '@/components/investments/import-investments-modal';
import { SuggestedInvestments, type SuggestedInvestment } from '@/components/investments/suggested-investments';
import { AIPortfolioCheckCard } from '@/components/investments/ai-portfolio-check-card';
import type { PortfolioCheckReport } from '@/app/api/investments/ai-check/route';
import { PendingConfirmationBanner } from '@/components/finances/pending-confirmation-banner';
import type { PendingConfirmation } from '@/lib/finances/si-engine';
import { getAssetClassColor } from '@/lib/theme/portfolio-colors';

type InvestmentItem = {
  id: string;
  type: string;
  name: string;
  amount: number;
  currentValue?: number | null;
  units?: number | null;
  buyPrice?: number | null;
  schemeCode?: string | null;
  symbol?: string | null;
  startDate: Date | string;
  maturityDate?: Date | string | null;
  status: string;
  goalId?: string | null;
  isCorpus: boolean;
  note?: string | null;
};

type Props = {
  initialInvestments: InvestmentItem[];
  goals?: Array<{ id: string; name: string; emoji: string }>;
};

export function InvestmentsView({ initialInvestments, goals = [] }: Props) {
  const [investments, setInvestments] = useState<InvestmentItem[]>(initialInvestments);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [prefill, setPrefill] = useState<any>(null);
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [toast, setToast] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // AI Portfolio Check In-Place State
  const [aiReport, setAiReport] = useState<PortfolioCheckReport | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [remainingChecks, setRemainingChecks] = useState<number>(2);
  const [userPlan, setUserPlan] = useState<string>('FREE');
  const [limitModal, setLimitModal] = useState<{ message: string; resetAt: number } | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // Systematic SIP Confirmation State
  const [pendingSips, setPendingSips] = useState<PendingConfirmation[]>([]);

  const fetchPendingSips = () => {
    fetch('/api/finances/standing-instructions')
      .then((r) => r.json())
      .then((d) => {
        if (d.data?.pending && Array.isArray(d.data.pending)) {
          setPendingSips(d.data.pending);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchPendingSips();
  }, []);

  const handleSipConfirmed = () => {
    // Refresh investments and pending SIPs after confirmation
    fetch('/api/investments')
      .then((r) => r.json())
      .then((d) => {
        if (d.data?.investments) {
          setInvestments(d.data.investments);
        }
      })
      .catch(() => {});
    fetchPendingSips();
  };

  // Fetch cached AI report on load if available
  useEffect(() => {
    fetch('/api/investments/ai-check')
      .then((r) => r.json())
      .then((d) => {
        if (d.data?.report) {
          setAiReport(d.data.report);
        }
        if (d.data?.remaining !== undefined) {
          setRemainingChecks(d.data.remaining);
        }
        if (d.data?.plan) {
          setUserPlan(d.data.plan);
        }
      })
      .catch(() => {});
  }, []);

  const activeHoldings = investments.filter((i) => i.status !== 'SOLD');

  const handleRunAICheck = async () => {
    if (activeHoldings.length === 0) {
      showToast('Please add at least 1 holding before running AI Portfolio Check.');
      return;
    }

    setIsChecking(true);
    setLimitModal(null);

    try {
      const res = await fetch('/api/investments/ai-check', { method: 'POST' });
      const json = await res.json();

      if (res.status === 429) {
        setLimitModal({
          message:
            json.message ||
            'Free accounts are allowed only 2 AI Portfolio Checks per month. You have used both checks for this month.',
          resetAt: json.resetAt || Date.now() + 30 * 86400 * 1000,
        });
        return;
      }

      if (!res.ok) {
        showToast(json.error || 'Failed to complete portfolio check');
        return;
      }

      if (json.data?.report) {
        setAiReport(json.data.report);
        setRemainingChecks(json.data.remaining);
        setUserPlan(json.data.plan || 'FREE');
        showToast('AI Portfolio Diagnostics completed & saved to your account!');
      }
    } catch {
      showToast('Network error while running AI check');
    } finally {
      setIsChecking(false);
    }
  };

  const handleAddSuccess = (newInv: InvestmentItem) => {
    setInvestments((prev) => [newInv, ...prev]);
    showToast(`Added "${newInv.name}" to your portfolio!`);
    fetchPendingSips();
  };

  const handleBulkImportSuccess = (imported: InvestmentItem[]) => {
    setInvestments((prev) => [...imported, ...prev]);
    showToast(`Successfully imported ${imported.length} holding(s) into your portfolio!`);
    fetchPendingSips();
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      const res = await fetch('/api/investments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        setInvestments((prev) => prev.filter((item) => item.id !== id));
        showToast(`Removed "${name}" from portfolio`);
      } else {
        showToast('Failed to delete investment');
      }
    } catch {
      showToast('Network error while removing');
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const handleQuickAddSuggested = (sug: SuggestedInvestment) => {
    setPrefill({
      type: sug.type,
      name: sug.name,
      amount: sug.minInvestment,
      currentValue: sug.minInvestment,
    });
    setIsAddModalOpen(true);
  };

  const invested = activeHoldings.reduce((sum, item) => sum + item.amount, 0);
  const value = activeHoldings.reduce((sum, item) => sum + (item.currentValue ?? item.amount), 0);
  const totalReturn = value - invested;
  const returnPct = invested > 0 ? ((totalReturn / invested) * 100).toFixed(1) : '0';

  const equityHoldings = activeHoldings.filter((i) => i.type === 'STOCK' || i.type === 'MUTUAL_FUND' || i.type === 'ELSS');
  const debtHoldings = activeHoldings.filter((i) => i.type === 'FD' || i.type === 'PPF' || i.type === 'BOND' || i.type === 'RD');
  const goldHoldings = activeHoldings.filter((i) => i.type === 'SGB');

  const equityValue = equityHoldings.reduce((sum, i) => sum + (i.currentValue ?? i.amount), 0);
  const debtValue = debtHoldings.reduce((sum, i) => sum + (i.currentValue ?? i.amount), 0);
  const goldValue = goldHoldings.reduce((sum, i) => sum + (i.currentValue ?? i.amount), 0);
  const otherValue = value - (equityValue + debtValue + goldValue);

  const equityPct = value > 0 ? Math.round((equityValue / value) * 100) : 0;
  const debtPct = value > 0 ? Math.round((debtValue / value) * 100) : 0;
  const goldPct = value > 0 ? Math.round((goldValue / value) * 100) : 0;
  const otherPct = Math.max(0, 100 - (equityPct + debtPct + goldPct));

  const filteredHoldings = selectedType === 'ALL'
    ? activeHoldings
    : activeHoldings.filter((i) => i.type === selectedType);

  const filterTabs = [
    { key: 'ALL', label: 'All Holdings' },
    { key: 'MUTUAL_FUND', label: 'Mutual Funds' },
    { key: 'STOCK', label: 'Stocks' },
    { key: 'FD', label: 'Fixed Deposits' },
    { key: 'PPF', label: 'PPF / Govt' },
    { key: 'SGB', label: 'Gold / SGB' },
  ];

  return (
    <div className='space-y-6 pb-12'>
      {/* Toast Notification */}
      {toast && (
        <div className='fixed bottom-6 right-6 z-50 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-4 py-3 text-xs font-semibold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2'>
          <Check className='h-4 w-4 text-emerald-400 dark:text-emerald-600' />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
            <TrendingUp className='h-3 w-3' /> ASSET WEALTH ENGINE
          </span>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Investment Portfolio
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500' />
            Track current investments, upload CAS statements, and discover top-performing market instruments
          </p>
        </div>

        <div className='flex items-center gap-2.5 flex-wrap'>
          <button
            onClick={() => setIsImportModalOpen(true)}
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2.5 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-all shadow-xs'
          >
            <UploadCloud className='h-4 w-4 text-blue-600 dark:text-blue-400' />
            <span>Upload Statement</span>
          </button>

          <button
            onClick={() => {
              setPrefill(null);
              setIsAddModalOpen(true);
            }}
            className='inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-emerald-500/20 hover:bg-emerald-500 transition-all'
          >
            <Plus className='h-4 w-4' />
            <span>Add Investment</span>
          </button>

          {/* AI Portfolio Check In-Place Button */}
          <button
            onClick={handleRunAICheck}
            disabled={isChecking}
            className='inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/40 px-3.5 py-2.5 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-all shadow-xs disabled:opacity-50'
          >
            {isChecking ? (
              <Loader2 className='h-3.5 w-3.5 animate-spin text-blue-600' />
            ) : (
              <Zap className='h-3.5 w-3.5 text-amber-500' />
            )}
            <span>{isChecking ? 'Running Diagnostics...' : 'AI Portfolio Check'}</span>
          </button>
        </div>
      </div>

      {/* SYSTEMATIC SIP CONFIRMATION BANNER */}
      <PendingConfirmationBanner
        pendingList={pendingSips}
        filterType='INVESTMENT'
        onConfirmed={handleSipConfirmed}
      />

      {/* IN-PLACE AI PORTFOLIO CHECK DIAGNOSTIC REPORT */}
      {aiReport && (
        <AIPortfolioCheckCard
          report={aiReport}
          onRefresh={handleRunAICheck}
          onClose={() => setAiReport(null)}
          loading={isChecking}
          remainingChecks={remainingChecks}
          plan={userPlan}
        />
      )}

      {/* Portfolio Value Stat Cards */}
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-3'>
        <StatCard
          label='Total Invested'
          value={formatINR(invested)}
          tone='blue'
          icon={Layers}
          helper={`${activeHoldings.length} active holding(s)`}
        />
        <StatCard
          label='Current Portfolio Value'
          value={formatINR(value)}
          tone='green'
          icon={TrendingUp}
          helper='Real-time valuation'
        />
        <StatCard
          label='Total Net Returns'
          value={`${formatINR(totalReturn)} (${totalReturn >= 0 ? '+' : ''}${returnPct}%)`}
          tone={totalReturn >= 0 ? 'green' : 'red'}
          icon={totalReturn >= 0 ? ArrowUpRight : ArrowDownRight}
          helper='Combined unrealized P&L'
        />
      </div>

      {/* Asset Allocation Bar (if investments exist) */}
      {value > 0 && (
        <div className='glass-card p-5 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-3'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2'>
              <PieChart className='h-4 w-4 text-blue-600 dark:text-blue-400' />
              <h3 className='font-bold text-xs text-gray-900 dark:text-white'>Asset Allocation Diversification</h3>
            </div>
            <span className='text-[10px] text-gray-400 font-semibold'>
              Total: {formatINR(value)}
            </span>
          </div>

          {/* Stacked Percentage Bar */}
          <div className='h-3 w-full rounded-full overflow-hidden flex p-0.5 bg-gray-100 dark:bg-gray-800 border border-gray-200/60 dark:border-gray-700/60'>
            {equityPct > 0 && <div style={{ width: `${equityPct}%` }} className='h-full bg-blue-500 rounded-l-sm' title={`Equity: ${equityPct}%`} />}
            {debtPct > 0 && <div style={{ width: `${debtPct}%` }} className='h-full bg-emerald-500' title={`Debt & FD: ${debtPct}%`} />}
            {goldPct > 0 && <div style={{ width: `${goldPct}%` }} className='h-full bg-amber-500' title={`Gold: ${goldPct}%`} />}
            {otherPct > 0 && <div style={{ width: `${otherPct}%` }} className='h-full bg-purple-500 rounded-r-sm' title={`Other: ${otherPct}%`} />}
          </div>

          <div className='flex items-center justify-between text-[11px] font-bold text-gray-600 dark:text-gray-400 flex-wrap gap-2 pt-0.5'>
            <span className='flex items-center gap-1.5'>
              <span className='h-2 w-2 rounded-full bg-blue-500 inline-block' />
              Equity ({equityPct}% • {formatINR(equityValue)})
            </span>
            <span className='flex items-center gap-1.5'>
              <span className='h-2 w-2 rounded-full bg-emerald-500 inline-block' />
              Debt & FDs ({debtPct}% • {formatINR(debtValue)})
            </span>
            {goldValue > 0 && (
              <span className='flex items-center gap-1.5'>
                <span className='h-2 w-2 rounded-full bg-amber-500 inline-block' />
                Gold / SGB ({goldPct}% • {formatINR(goldValue)})
              </span>
            )}
            {otherValue > 0 && (
              <span className='flex items-center gap-1.5'>
                <span className='h-2 w-2 rounded-full bg-purple-500 inline-block' />
                Other ({otherPct}%)
              </span>
            )}
          </div>
        </div>
      )}

      {/* BEST INVESTMENTS SUGGESTIONS PANEL */}
      <SuggestedInvestments onQuickAdd={handleQuickAddSuggested} />

      {/* CURRENT HOLDINGS BREAKDOWN */}
      <div className='glass-card border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl overflow-hidden'>
        <div className='p-5 border-b border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
          <div className='flex items-center gap-2'>
            <div className='p-1.5 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400'>
              <PieChart className='h-4 w-4' />
            </div>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
                Your Investment Holdings
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                {activeHoldings.length} tracked instrument(s) in your portfolio
              </p>
            </div>
          </div>

          {/* Asset Type Filter Tabs */}
          {activeHoldings.length > 0 && (
            <div className='flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0'>
              {filterTabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setSelectedType(tab.key)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all shrink-0 ${
                    selectedType === tab.key
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Holdings List */}
        {filteredHoldings.length > 0 ? (
          <div className='divide-y divide-gray-100 dark:divide-gray-800'>
            {filteredHoldings.map((item) => {
              const itemVal = item.currentValue ?? item.amount;
              const itemReturn = itemVal - item.amount;
              const itemPct = item.amount > 0 ? ((itemReturn / item.amount) * 100).toFixed(1) : '0';
              const isPositive = itemReturn >= 0;

              return (
                <div
                  key={item.id}
                  className='p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 dark:hover:bg-gray-800/40 transition-colors'
                >
                  <div className='space-y-1 flex-1 min-w-0'>
                    <div className='flex items-center gap-2 flex-wrap'>
                      <h3 className='font-bold text-gray-900 dark:text-white text-sm sm:text-base truncate'>
                        {item.name}
                      </h3>
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${getAssetClassColor(item.type).badgeClass}`}>
                        {item.type.replaceAll('_', ' ')}
                      </span>
                      {item.isCorpus && (
                        <span className='rounded-md bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 text-[10px] font-bold text-purple-600 dark:text-purple-300'>
                          Retirement Corpus
                        </span>
                      )}
                      {item.note && /isSIP:(true|yes|1)/i.test(item.note) && (
                        <span className='rounded-md bg-violet-50 dark:bg-violet-950/60 px-2 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-300 border border-violet-200/50 dark:border-violet-900/50 flex items-center gap-1'>
                          <Sparkles className='h-3 w-3' /> Monthly SIP
                        </span>
                      )}
                    </div>
                    <p className='text-xs text-gray-500 dark:text-gray-400 flex items-center gap-3'>
                      {item.units && item.buyPrice && (
                        <span>
                          {item.units} units @ {formatINR(item.buyPrice)}
                        </span>
                      )}
                      {(item.symbol || item.schemeCode) && (
                        <span>
                          Code: <strong className='font-mono text-gray-700 dark:text-gray-300'>{item.symbol || item.schemeCode}</strong>
                        </span>
                      )}
                    </p>
                  </div>

                  <div className='flex items-center justify-between sm:justify-end gap-6 text-right shrink-0'>
                    <div>
                      <span className='text-[10px] text-gray-400 uppercase font-semibold block'>Invested</span>
                      <span className='font-mono text-xs text-gray-600 dark:text-gray-400 font-medium'>
                        {formatINR(item.amount)}
                      </span>
                    </div>

                    <div>
                      <span className='text-[10px] text-gray-400 uppercase font-semibold block'>Current Value</span>
                      <span className='font-mono font-bold text-gray-900 dark:text-white text-base'>
                        {formatINR(itemVal)}
                      </span>
                    </div>

                    <div className='min-w-[85px] text-right'>
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-0.5 text-xs font-bold font-mono ${
                          isPositive
                            ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/50'
                            : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200/50'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {itemPct}%
                      </span>
                    </div>

                    <div className='flex items-center gap-1'>
                      {confirmDeleteId === item.id ? (
                        <div className='flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/80 p-1 rounded-lg border border-rose-200 dark:border-rose-900 animate-in fade-in duration-150'>
                          <span className='text-[10px] font-bold text-rose-700 dark:text-rose-300 px-1'>Delete?</span>
                          <button
                            onClick={() => handleDelete(item.id, item.name)}
                            className='px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold hover:bg-rose-500'
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className='px-2 py-0.5 rounded-md bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-[10px] font-medium hover:bg-gray-300'
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmDeleteId(item.id)}
                          title='Remove investment'
                          className='p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all'
                        >
                          <Trash2 className='h-3.5 w-3.5' />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className='p-8 sm:p-12 text-center space-y-4'>
            <div className='mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-600 dark:text-blue-400 shadow-xs'>
              <FileSpreadsheet className='h-7 w-7' />
            </div>

            <div>
              <h3 className='font-bold text-gray-900 dark:text-white text-base sm:text-lg'>
                No investments tracked yet
              </h3>
              <p className='text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto mt-1 leading-relaxed'>
                Import your first holding by uploading your CAMS / KFintech CAS statement, Zerodha / Groww export, or add holdings manually.
              </p>
            </div>

            <div className='pt-2 flex items-center justify-center gap-3 flex-wrap'>
              <button
                onClick={() => setIsImportModalOpen(true)}
                className='inline-flex items-center gap-2 rounded-xl bg-blue-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-all'
              >
                <UploadCloud className='h-4 w-4' />
                <span>Upload Statement (Drag & Drop)</span>
              </button>

              <button
                onClick={() => {
                  setPrefill(null);
                  setIsAddModalOpen(true);
                }}
                className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-4 py-2.5 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 transition-all'
              >
                <Plus className='h-4 w-4' />
                <span>Add Holding Manually</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Investment Modal */}
      <AddInvestmentModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setPrefill(null);
        }}
        onSuccess={handleAddSuccess}
        goals={goals}
        prefill={prefill}
      />

      {/* Statement Drag & Drop Upload Modal */}
      <ImportInvestmentsModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={handleBulkImportSuccess}
      />

      {/* Free Tier Monthly Limit Reached Modal */}
      {limitModal && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-200'>
          <div className='relative w-full max-w-md bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-amber-200 dark:border-amber-900/60 p-6 space-y-4'>
            <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-2 text-amber-600 dark:text-amber-400'>
                <AlertCircle className='h-5 w-5' />
                <h3 className='font-bold text-gray-900 dark:text-white text-base'>
                  Monthly Check Limit Reached
                </h3>
              </div>
              <button
                onClick={() => setLimitModal(null)}
                className='p-1.5 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200'
              >
                <X className='h-4 w-4' />
              </button>
            </div>

            <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>
              {limitModal.message}
            </p>

            <div className='p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 text-xs font-semibold text-amber-800 dark:text-amber-300 space-y-1'>
              <div className='flex items-center justify-between'>
                <span>Plan Allowance:</span>
                <span className='font-bold'>2 Checks / Month</span>
              </div>
              <div className='flex items-center justify-between'>
                <span>Next free check available in:</span>
                <span className='font-bold'>
                  {Math.max(1, Math.ceil((limitModal.resetAt - Date.now()) / (1000 * 60 * 60 * 24)))} Days
                </span>
              </div>
            </div>

            <div className='pt-2 flex items-center justify-end gap-2.5'>
              <button
                type='button'
                onClick={() => setLimitModal(null)}
                className='rounded-xl px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              >
                Got It
              </button>
              <a
                href='/profile'
                className='rounded-xl bg-blue-600 text-white px-4 py-2 text-xs font-bold shadow-md shadow-blue-500/20 hover:bg-blue-500'
              >
                Upgrade to Pro
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
