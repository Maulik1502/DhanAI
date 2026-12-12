'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  TrendingUp, Plus, Calendar, ArrowUpRight, Sparkles, Wallet,
  PieChart, Receipt, Landmark, CreditCard, Clock,
} from 'lucide-react';
import { formatINR, toMonthly, getCurrentFinancialYear } from '@/lib/calculators';
import { StatCard } from '@/components/shared/stat-card';
import { AddIncomeModal } from '@/components/finances/add-income-modal';
import { EditDeleteActions } from '@/components/finances/edit-delete-actions';
import { PendingConfirmationBanner } from '@/components/finances/pending-confirmation-banner';
import { StandingInstructionsList } from '@/components/finances/standing-instructions-list';
import type { StandingInstruction, PendingConfirmation } from '@/lib/finances/si-engine';

const typeColors: Record<string, { bg: string; text: string; bar: string }> = {
  SALARY:        { bg: 'bg-emerald-50 dark:bg-emerald-950/60', text: 'text-emerald-700 dark:text-emerald-300', bar: 'bg-emerald-500' },
  FREELANCE:     { bg: 'bg-blue-50 dark:bg-blue-950/60',      text: 'text-blue-700 dark:text-blue-300',      bar: 'bg-blue-500'    },
  BUSINESS:      { bg: 'bg-purple-50 dark:bg-purple-950/60',  text: 'text-purple-700 dark:text-purple-300',  bar: 'bg-purple-500'  },
  RENTAL:        { bg: 'bg-amber-50 dark:bg-amber-950/60',    text: 'text-amber-700 dark:text-amber-300',    bar: 'bg-amber-500'   },
  DIVIDEND:      { bg: 'bg-teal-50 dark:bg-teal-950/60',      text: 'text-teal-700 dark:text-teal-300',      bar: 'bg-teal-500'    },
  CAPITAL_GAINS: { bg: 'bg-indigo-50 dark:bg-indigo-950/60',  text: 'text-indigo-700 dark:text-indigo-300',  bar: 'bg-indigo-500'  },
  OTHER:         { bg: 'bg-gray-50 dark:bg-gray-800',         text: 'text-gray-700 dark:text-gray-300',      bar: 'bg-gray-500'    },
};

const ordinal = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export function IncomeView({ initialIncomes }: { initialIncomes: any[] }) {
  const router = useRouter();
  const [incomes, setIncomes] = useState(initialIncomes);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'REALIZED' | 'SI'>('REALIZED');
  const [siData, setSiData] = useState<{
    instructions: StandingInstruction[];
    pending: PendingConfirmation[];
  }>({ instructions: [], pending: [] });
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);

  const fetchSiData = async () => {
    try {
      const res = await fetch('/api/finances/standing-instructions');
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setSiData({
            instructions: json.data.instructions || [],
            pending: json.data.pending || [],
          });
        }
      }
    } catch {}
  };

  const fetchBankAccounts = async () => {
    try {
      const res = await fetch('/api/bank-accounts');
      if (res.ok) {
        const json = await res.json();
        setBankAccounts(json.data?.accounts || []);
      }
    } catch {}
  };

  useEffect(() => {
    fetchSiData();
    fetchBankAccounts();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'si') {
        setActiveTab('SI');
      }
    }
  }, []);

  const refreshData = async () => {
    try {
      const res = await fetch('/api/finances');
      if (res.ok) {
        const json = await res.json();
        const list = json.data?.incomes ?? json.incomes;
        if (Array.isArray(list)) setIncomes(list);
      }
    } catch {}
    fetchSiData();
    router.refresh();
  };

  const handleDelete = (id: string) => {
    setIncomes((prev) => prev.filter((item) => item.id !== id));
    router.refresh();
  };

  const totalGross = incomes.reduce((sum, i) => sum + toMonthly(i.amount, i.frequency), 0);
  const totalTds   = incomes.reduce((sum, i) => sum + toMonthly(i.tdsDeducted ?? 0, i.frequency), 0);
  const netInHand  = totalGross - totalTds;
  const annualGross = totalGross * 12;
  const annualTdsCredit = totalTds * 12;

  return (
    <div className='space-y-6 pb-8'>

      {/* ── Header ── */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
            <TrendingUp className='h-3 w-3' /> INCOME & TDS MANAGER
          </span>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            Income Streams & TDS Credits
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            Track gross inflows, TDS already deducted, net take-home pay & Form 26AS credits
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className='inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-xs font-bold shadow-md shadow-emerald-500/20 hover:bg-emerald-500 transition-all self-start sm:self-auto'
        >
          <Plus className='h-4 w-4' /> Add Income Source
        </button>
      </div>

      {/* ── Pending SI Confirmations Banner ── */}
      <PendingConfirmationBanner
        pendingList={siData.pending}
        onConfirmed={refreshData}
        filterType='INCOME'
      />

      {/* ── 4 StatCards ── */}
      <div className='grid grid-cols-2 lg:grid-cols-4 gap-4'>
        <StatCard label='Gross Monthly Inflow' value={formatINR(totalGross)}     tone='green'  icon={TrendingUp} helper={`${incomes.length} stream(s)`} />
        <StatCard label='Net Monthly Take-Home' value={formatINR(netInHand)}     tone='blue'   icon={Wallet}     helper='Post TDS credited to bank' />
        <StatCard label='Monthly TDS Withheld'  value={formatINR(totalTds)}      tone='amber'  icon={Receipt}    helper='Credit against Advance Tax' />
        <StatCard label='Projected Gross Annual' value={formatINR(annualGross)}  tone='purple' icon={Landmark}   helper={`FY ${getCurrentFinancialYear()}`} />
      </div>

      {/* ── TDS Credit Banner ── */}
      {annualTdsCredit > 0 && (
        <div className='glass-card p-4 border border-amber-200/80 dark:border-amber-900/60 bg-gradient-to-r from-amber-50/60 via-white to-orange-50/30 dark:from-gray-900 dark:to-amber-950/20 rounded-2xl shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3'>
          <div className='flex items-start gap-3'>
            <div className='p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5'>
              <Receipt className='h-5 w-5' />
            </div>
            <div>
              <h3 className='font-extrabold text-gray-900 dark:text-white text-sm tracking-tight flex items-center gap-2'>
                Form 26AS / AIS TDS Credit
                <span className='rounded-full bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[10px] font-bold px-2 py-0.5'>FY {getCurrentFinancialYear()}</span>
              </h3>
              <p className='text-xs text-gray-600 dark:text-gray-300 mt-0.5'>
                Total annual TDS credit of <strong className='font-mono text-amber-600 dark:text-amber-400'>{formatINR(annualTdsCredit)}</strong> will offset your Advance Tax liability — verify against Form 26AS quarterly.
              </p>
            </div>
          </div>
          <div className='shrink-0 text-right self-start sm:self-auto'>
            <span className='text-[10px] text-gray-400 uppercase font-bold block'>Annual TDS Credit</span>
            <span className='font-mono font-extrabold text-lg text-amber-600 dark:text-amber-400'>{formatINR(annualTdsCredit)}</span>
          </div>
        </div>
      )}

      {/* ── Breakdown Bar ── */}
      {incomes.length > 0 && totalGross > 0 && (
        <div className='glass-card p-5 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-3 rounded-2xl'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-300'>
              <PieChart className='h-4 w-4 text-emerald-600' /> Income Stream Breakdown
            </div>
            <span className='text-[11px] text-gray-400 font-mono'>100% Gross Inflow</span>
          </div>
          <div className='w-full h-3 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden flex'>
            {incomes.map((item) => {
              const pct = (toMonthly(item.amount, item.frequency) / totalGross) * 100;
              return (
                <div key={item.id} style={{ width: `${pct}%` }}
                  className={`h-full ${typeColors[item.type]?.bar ?? 'bg-gray-400'} border-r border-white dark:border-gray-900 last:border-r-0 transition-all duration-300`}
                  title={`${item.name}: ${Math.round(pct)}%`}
                />
              );
            })}
          </div>
          <div className='flex flex-wrap gap-3 pt-1'>
            {incomes.map((item) => {
              const pct = Math.round((toMonthly(item.amount, item.frequency) / totalGross) * 100);
              return (
                <div key={item.id} className='flex items-center gap-1.5 text-[11px] font-medium'>
                  <span className={`h-2 w-2 rounded-full ${typeColors[item.type]?.bar ?? 'bg-gray-400'}`} />
                  <span className='font-bold text-gray-900 dark:text-white'>{item.name}</span>
                  <span className='text-gray-400 font-mono'>({pct}%)</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Main Tab Switcher ── */}
      <div className='flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 pb-2'>
        <button
          onClick={() => setActiveTab('REALIZED')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'REALIZED'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          Realized Inflow Register ({incomes.length})
        </button>
        <button
          onClick={() => setActiveTab('SI')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            activeTab === 'SI'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
          }`}
        >
          <Clock className='h-3.5 w-3.5' />
          <span>Standing Instructions (SI)</span>
          <span className='px-1.5 py-0.2 rounded-md text-[10px] bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold'>
            {siData.instructions.filter((i) => i.type === 'INCOME').length}
          </span>
        </button>
      </div>

      {activeTab === 'SI' ? (
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4 rounded-2xl'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <div className='flex items-center gap-2'>
              <div className='p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
                <Clock className='h-4 w-4' />
              </div>
              <div>
                <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
                  Income Standing Instructions (SI)
                </h2>
                <p className='text-xs text-gray-500 dark:text-gray-400'>
                  Scheduled recurring income mandates. Confirmed occurrences post to your main ledger.
                </p>
              </div>
            </div>
          </div>
          <StandingInstructionsList
            instructions={siData.instructions}
            type='INCOME'
            onUpdated={refreshData}
            bankAccounts={bankAccounts}
          />
        </div>
      ) : (
        /* ── Main Income List ── */
        <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4 rounded-2xl'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <div className='flex items-center gap-2'>
              <div className='p-2 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'>
                <ArrowUpRight className='h-4 w-4' />
              </div>
              <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>Verified Inflow & TDS Register</h2>
            </div>
            <span className='rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'>
              {incomes.length} Active Streams
            </span>
          </div>

        <div className='space-y-3'>
          {incomes.length === 0 ? (
            <div className='p-8 text-center border border-dashed border-gray-200 dark:border-gray-800 rounded-xl text-gray-400 text-xs'>
              No income streams yet. Click "+ Add Income Source" to get started.
            </div>
          ) : (
            incomes.map((item) => {
              const color    = typeColors[item.type] ?? typeColors.OTHER;
              const grossMo  = toMonthly(item.amount, item.frequency);
              const tdsMo    = toMonthly(item.tdsDeducted ?? 0, item.frequency);
              const netMo    = grossMo - tdsMo;
              const hasTds   = (item.tdsDeducted ?? 0) > 0;

              return (
                <div
                  key={item.id}
                  className='group rounded-xl border border-gray-100 bg-white/60 p-4 transition-all hover:border-emerald-200 hover:shadow-xs dark:border-gray-800 dark:bg-gray-800/40'
                >
                  <div className='flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3'>

                    {/* Left: name + badges */}
                    <div className='space-y-1.5'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='font-bold text-gray-900 dark:text-white text-sm sm:text-base'>{item.name}</span>
                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase border border-transparent ${color.bg} ${color.text}`}>
                          {item.type}
                        </span>
                        {hasTds && (
                          <span className='rounded-md bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300 border border-amber-200/50 flex items-center gap-1'>
                            <Receipt className='h-3 w-3' />
                            TDS Deducted{item.tdsSection ? ` — Sec ${item.tdsSection}` : ''}
                          </span>
                        )}
                      </div>

                      <div className='flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400'>
                        <span className='flex items-center gap-1'>
                          <Calendar className='h-3 w-3' /> {item.frequency.charAt(0) + item.frequency.slice(1).toLowerCase()}
                        </span>
                        {item.creditDay && (
                          <span className='flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold'>
                            <CreditCard className='h-3 w-3' /> Credited on {ordinal(item.creditDay)}
                          </span>
                        )}
                        {hasTds && (
                          <span className='text-amber-600 dark:text-amber-400 font-mono font-semibold'>
                            TDS: -{formatINR(item.tdsDeducted)} ({item.frequency.toLowerCase()})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: amounts + actions */}
                    <div className='flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-gray-800'>
                      <div className='text-right'>
                        <div className='flex items-baseline gap-1'>
                          <span className='font-mono font-bold text-emerald-600 dark:text-emerald-400 text-lg'>
                            +{formatINR(item.amount)}
                          </span>
                          {hasTds && <span className='text-[10px] text-gray-400'>Gross</span>}
                        </div>
                        {hasTds && (
                          <p className='text-[11px] text-blue-600 dark:text-blue-400 font-mono font-bold'>
                            In-Hand: {formatINR(item.frequency === 'MONTHLY' ? netMo : (item.amount - (item.tdsDeducted ?? 0)))}
                          </p>
                        )}
                      </div>
                      <EditDeleteActions
                        id={item.id}
                        kind='income'
                        item={item}
                        onSuccess={refreshData}
                        onDelete={handleDelete}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
      )}

      <AddIncomeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSuccess={refreshData} />
    </div>
  );
}
