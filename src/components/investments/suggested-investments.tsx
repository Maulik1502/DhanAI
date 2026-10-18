'use client';

import { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  Landmark,
  ShieldCheck,
  Coins,
  ArrowUpRight,
  Plus,
  Award,
  Check,
  Flame,
  Info,
} from 'lucide-react';

export type SuggestedInvestment = {
  id: string;
  category: 'EQUITY_MF' | 'FD' | 'TAX_SAVER' | 'GOLD_HEDGE';
  name: string;
  provider: string;
  expectedReturn: string; // e.g. '18.5% 3Y CAGR', '7.50% p.a.'
  risk: 'Low' | 'Moderate' | 'High';
  type: 'MUTUAL_FUND' | 'FD' | 'ELSS' | 'SGB' | 'PPF';
  minInvestment: number;
  highlight: string;
  bestFor: string;
  rating: number;
  isTopPick?: boolean;
};

const SUGGESTIONS: SuggestedInvestment[] = [
  // --- High Growth Mutual Funds ---
  {
    id: 'sug-ppfas',
    category: 'EQUITY_MF',
    name: 'Parag Parikh Flexi Cap Fund Direct-Growth',
    provider: 'PPFAS Mutual Fund',
    expectedReturn: '18.2% 3Y CAGR',
    risk: 'Moderate',
    type: 'MUTUAL_FUND',
    minInvestment: 1000,
    highlight: 'Top quartile multicap with international diversification (Alphabet/Microsoft)',
    bestFor: 'Long-term core wealth compounder (5+ years horizon)',
    rating: 4.9,
    isTopPick: true,
  },
  {
    id: 'sug-nifty50',
    category: 'EQUITY_MF',
    name: 'UTI Nifty 50 Index Fund Direct-Growth',
    provider: 'UTI Mutual Fund',
    expectedReturn: '14.2% 3Y CAGR',
    risk: 'Moderate',
    type: 'MUTUAL_FUND',
    minInvestment: 500,
    highlight: 'Ultra-low tracking error & 0.18% expense ratio for pure blue-chip Indian growth',
    bestFor: 'Passive compounding in India’s top 50 giants',
    rating: 4.8,
    isTopPick: false,
  },
  {
    id: 'sug-nippon-small',
    category: 'EQUITY_MF',
    name: 'Nippon India Small Cap Fund Direct-Growth',
    provider: 'Nippon India MF',
    expectedReturn: '26.8% 3Y CAGR',
    risk: 'High',
    type: 'MUTUAL_FUND',
    minInvestment: 500,
    highlight: 'India’s largest small cap fund with unmatched alpha generation track record',
    bestFor: 'Aggressive growth with 7+ year horizon',
    rating: 4.8,
    isTopPick: true,
  },

  // --- High-Yield FDs ---
  {
    id: 'sug-idfc-fd',
    category: 'FD',
    name: 'IDFC FIRST Bank Fixed Deposit',
    provider: 'IDFC FIRST Bank',
    expectedReturn: '7.50% p.a.',
    risk: 'Low',
    type: 'FD',
    minInvestment: 10000,
    highlight: 'Up to 8.00% for senior citizens • Monthly or quarterly interest compounding',
    bestFor: 'Capital safety with highest guaranteed banking rate',
    rating: 4.9,
    isTopPick: true,
  },
  {
    id: 'sug-kotak-fd',
    category: 'FD',
    name: 'Kotak Mahindra Bank FD (390 Days)',
    provider: 'Kotak Mahindra Bank',
    expectedReturn: '7.20% p.a.',
    risk: 'Low',
    type: 'FD',
    minInvestment: 5000,
    highlight: 'Tier-1 safety with 7.70% for senior citizens & instant liquidity options',
    bestFor: '1-to-2 year short-term parking',
    rating: 4.7,
    isTopPick: false,
  },
  {
    id: 'sug-hdfc-fd',
    category: 'FD',
    name: 'HDFC Bank Multi-Currency Fixed Deposit',
    provider: 'HDFC Bank',
    expectedReturn: '7.10% p.a.',
    risk: 'Low',
    type: 'FD',
    minInvestment: 10000,
    highlight: 'India’s largest private bank with DICGC insurance and flexible auto-renewals',
    bestFor: 'Institutional safety and loan-against-FD',
    rating: 4.8,
    isTopPick: false,
  },

  // --- Tax Savers (ELSS & PPF) ---
  {
    id: 'sug-mirae-elss',
    category: 'TAX_SAVER',
    name: 'Mirae Asset ELSS Tax Saver Direct-Growth',
    provider: 'Mirae Asset Mutual Fund',
    expectedReturn: '16.5% 3Y CAGR',
    risk: 'Moderate',
    type: 'ELSS',
    minInvestment: 500,
    highlight: 'Save tax up to ₹46,800 under Section 80C • Shortest lock-in of just 3 years',
    bestFor: 'Old Tax Regime earners maximizing 80C deductions',
    rating: 4.8,
    isTopPick: true,
  },
  {
    id: 'sug-ppf',
    category: 'TAX_SAVER',
    name: 'Public Provident Fund (PPF)',
    provider: 'Government of India',
    expectedReturn: '7.10% Tax-Free',
    risk: 'Low',
    type: 'PPF',
    minInvestment: 500,
    highlight: 'EEE (Exempt-Exempt-Exempt) tax status: 100% tax-free interest and maturity',
    bestFor: 'Zero risk, sovereign guaranteed 15-year wealth creation',
    rating: 4.9,
    isTopPick: false,
  },

  // --- Gold & Hedging ---
  {
    id: 'sug-sgb',
    category: 'GOLD_HEDGE',
    name: 'RBI Sovereign Gold Bond (SGB)',
    provider: 'Reserve Bank of India',
    expectedReturn: '2.5% p.a. + Gold Appreciation',
    risk: 'Low',
    type: 'SGB',
    minInvestment: 6500,
    highlight: '2.5% annual interest paid semi-annually + ZERO capital gains tax at 8-year maturity',
    bestFor: 'Portfolio inflation hedge with sovereign safety',
    rating: 4.9,
    isTopPick: true,
  },
];

type Props = {
  onQuickAdd: (item: SuggestedInvestment) => void;
};

export function SuggestedInvestments({ onQuickAdd }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const filtered = selectedCategory === 'ALL'
    ? SUGGESTIONS
    : SUGGESTIONS.filter((s) => s.category === selectedCategory);

  const categoryTabs = [
    { key: 'ALL', label: 'All Top Picks' },
    { key: 'EQUITY_MF', label: '🚀 Equity & Index Funds' },
    { key: 'FD', label: '🏦 High-Yield FDs' },
    { key: 'TAX_SAVER', label: '⚖️ Tax Savers (80C)' },
    { key: 'GOLD_HEDGE', label: '🪙 Gold & Hedging' },
  ];

  return (
    <div className='glass-card p-6 sm:p-7 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-5 rounded-2xl'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2'>
        <div>
          <div className='flex items-center gap-2'>
            <div className='p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400'>
              <Sparkles className='h-5 w-5' />
            </div>
            <h2 className='text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
              Smart Investment Recommendations
            </h2>
          </div>
          <p className='text-xs text-gray-500 dark:text-gray-400 mt-1'>
            Curated market-leading instruments across equity growth, bank FDs, tax savers, and gold.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className='flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-gray-100 dark:border-gray-800'>
        {categoryTabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedCategory(tab.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
              selectedCategory === tab.key
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid of Suggestions */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'>
        {filtered.map((item) => (
          <div
            key={item.id}
            className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
              item.isTopPick
                ? 'border-blue-300 dark:border-blue-900/80 bg-blue-50/20 dark:bg-blue-950/10 shadow-xs'
                : 'border-gray-200/80 dark:border-gray-800/80 bg-white dark:bg-gray-900 shadow-xs'
            }`}
          >
            <div className='space-y-2.5'>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'>
                  {item.provider}
                </span>
                {item.isTopPick && (
                  <span className='text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 flex items-center gap-1'>
                    <Award className='h-3 w-3' /> TOP PICK
                  </span>
                )}
              </div>

              <div>
                <h3 className='font-bold text-sm text-gray-900 dark:text-white tracking-tight line-clamp-1'>
                  {item.name}
                </h3>
                <p className='text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2'>
                  {item.highlight}
                </p>
              </div>

              <div className='p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 flex items-center justify-between text-xs'>
                <span className='text-[11px] text-emerald-800 dark:text-emerald-300 font-medium'>
                  Returns / Yield:
                </span>
                <span className='font-mono font-extrabold text-emerald-600 dark:text-emerald-400'>
                  {item.expectedReturn}
                </span>
              </div>

              <div className='flex items-center justify-between text-[11px] text-gray-500 pt-1'>
                <span>Risk: <strong className='text-gray-800 dark:text-gray-200'>{item.risk}</strong></span>
                <span>Best for: <strong className='text-gray-800 dark:text-gray-200 truncate max-w-[120px] inline-block align-bottom'>{item.bestFor.split('(')[0]}</strong></span>
              </div>
            </div>

            <div className='pt-3 mt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2'>
              <span className='text-[10px] text-gray-400'>
                Min: ₹{item.minInvestment.toLocaleString('en-IN')}
              </span>
              <button
                onClick={() => onQuickAdd(item)}
                className='inline-flex items-center gap-1 rounded-xl bg-blue-600 text-white px-3 py-1.5 text-xs font-bold shadow-xs hover:bg-blue-500 transition-all'
              >
                <Plus className='h-3.5 w-3.5' />
                <span>Add to Portfolio</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
