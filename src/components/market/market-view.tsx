'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  TrendingUp,
  Sparkles,
  Layers,
  Building2,
  Landmark,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Search,
  Filter,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  ChevronRight,
  Zap,
  Info,
  BadgePercent,
  PlusCircle,
} from 'lucide-react';
import { formatINR, getCurrentFinancialYear } from '@/lib/calculators';
import { ScoreBadge } from '@/components/market/score-badge';
import { FinancialNewsFeed } from '@/components/market/financial-news-feed';
import type {
  MarketIndex,
  MutualFundDetail,
  StockFundamentalDetail,
  FixedIncomeDetail,
} from '@/lib/market/market-service';

type Props = {
  initialIndices: MarketIndex[];
  initialSession: {
    isOpen: boolean;
    statusText: string;
    badge: 'LIVE' | 'CLOSED';
    nextSessionText: string;
    asOfDateStr: string;
  };
  initialMutualFunds: MutualFundDetail[];
  initialStocks: StockFundamentalDetail[];
  initialFixedIncome: FixedIncomeDetail[];
};

export function MarketView({
  initialIndices,
  initialSession,
  initialMutualFunds,
  initialStocks,
  initialFixedIncome,
}: Props) {
  const [indices, setIndices] = useState<MarketIndex[]>(initialIndices);
  const [session, setSession] = useState(initialSession);
  const [mutualFunds] = useState<MutualFundDetail[]>(initialMutualFunds);
  const [stocks] = useState<StockFundamentalDetail[]>(initialStocks);
  const [fixedIncome] = useState<FixedIncomeDetail[]>(initialFixedIncome);

  const [activeTab, setActiveTab] = useState<'ALL' | 'MF' | 'STOCKS' | 'FD' | 'NEWS'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [mfCategory, setMfCategory] = useState<string>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>(
    indices[0]?.lastFetchedDisplay || new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
  );

  // 15-second cooldown timer countdown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRefreshRates = async () => {
    if (isRefreshing || cooldown > 0) return;
    setIsRefreshing(true);
    setCooldown(15); // Start 15s throttle countdown to protect backend & APIs
    try {
      const res = await fetch('/api/market?refresh=true');
      if (res.ok) {
        const json = await res.json();
        if (json.data?.indices) setIndices(json.data.indices);
        if (json.data?.session) setSession(json.data.session);
        if (json.data?.lastFetchedDisplay) {
          setLastRefreshedAt(json.data.lastFetchedDisplay);
        } else {
          const now = new Date();
          const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
          setLastRefreshedAt(`Today, ${timeStr} IST`);
        }
      }
    } catch {}
    setIsRefreshing(false);
  };

  // Filtered Mutual Funds
  const filteredFunds = useMemo(() => {
    return mutualFunds.filter((fund) => {
      const matchesCat = mfCategory === 'ALL' || fund.category === mfCategory;
      const matchesSearch =
        fund.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        fund.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        fund.code.includes(searchQuery);
      return matchesCat && matchesSearch;
    });
  }, [mutualFunds, mfCategory, searchQuery]);

  // Filtered Stocks
  const filteredStocks = useMemo(() => {
    return stocks.filter((stock) => {
      return (
        stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stock.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stock.sector.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [stocks, searchQuery]);

  // Filtered Fixed Income
  const filteredFixedIncome = useMemo(() => {
    return fixedIncome.filter((item) => {
      return (
        item.provider.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.product.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase())
      );
    });
  }, [fixedIncome, searchQuery]);

  return (
    <div className='space-y-6 pb-12'>
      {/* Header Banner */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2 mb-1'>
            <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2.5 py-0.5 inline-flex items-center gap-1'>
              <BarChart3 className='h-3 w-3' /> MARKET INTELLIGENCE
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-1 ${
                session.isOpen
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${session.isOpen ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
              {session.statusText}
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
            Market & Instrument Scanner
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500 shrink-0' />
            Live benchmarks, fund fundamentals, fixed deposit rates & regulatory alerts
          </p>
        </div>

        <div className='flex flex-col items-start sm:items-end gap-1 shrink-0 self-start sm:self-auto'>
          <button
            onClick={handleRefreshRates}
            disabled={isRefreshing || cooldown > 0}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold shadow-xs transition-all ${
              cooldown > 0
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 cursor-not-allowed'
                : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
            title={cooldown > 0 ? `Rate limited to protect server. Wait ${cooldown}s` : 'Refresh live market rates'}
          >
            {isRefreshing ? (
              <RefreshCw className='h-3.5 w-3.5 text-blue-600 dark:text-blue-400 animate-spin' />
            ) : cooldown > 0 ? (
              <CheckCircle2 className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
            ) : (
              <RefreshCw className='h-3.5 w-3.5 text-blue-600 dark:text-blue-400' />
            )}
            <span>
              {isRefreshing
                ? 'Syncing...'
                : cooldown > 0
                ? `Updated (${cooldown}s cooldown)`
                : 'Refresh Rates'}
            </span>
          </button>
          <span className='text-[10px] text-gray-400 font-mono'>
            Redis Single-Flight Cache · 15s Throttle
          </span>
        </div>
      </div>

      {/* Live Market Benchmark Indices Grid */}
      <div className='space-y-2'>
        <div className='flex items-center justify-between'>
          <h2 className='text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1.5'>
            <TrendingUp className='h-3.5 w-3.5 text-blue-500' /> Benchmark Indices & Commodoties
          </h2>
          <span className='text-[10px] text-gray-400 font-mono'>
            Global & Domestic feeds · Last synced: {lastRefreshedAt}
          </span>
        </div>

        <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3'>
          {indices.map((idx) => {
            const isNifty50 = idx.symbol === 'NIFTY 50';
            return (
              <div
                key={idx.symbol}
                className={`glass-card p-3.5 border transition-all rounded-2xl flex flex-col justify-between space-y-2.5 ${
                  isNifty50
                    ? 'border-blue-300/80 dark:border-blue-700/80 bg-blue-50/20 dark:bg-blue-950/20 shadow-xs'
                    : 'border-gray-200/80 dark:border-gray-800/80 hover:border-blue-200'
                }`}
              >
                <div>
                  <div className='flex items-center justify-between gap-1'>
                    <span className='text-[10px] font-bold text-gray-500 dark:text-gray-400 uppercase truncate'>
                      {idx.symbol}
                    </span>
                    <span
                      className={`text-[10px] font-bold flex items-center shrink-0 ${
                        idx.isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {idx.isPositive ? (
                        <ArrowUpRight className='h-3 w-3' />
                      ) : (
                        <ArrowDownRight className='h-3 w-3' />
                      )}
                      {idx.changePct > 0 ? `+${idx.changePct}%` : `${idx.changePct}%`}
                    </span>
                  </div>

                  <div className='flex items-baseline gap-1 mt-0.5'>
                    <p className='font-mono font-extrabold text-gray-900 dark:text-white text-base sm:text-lg tracking-tight'>
                      {idx.symbol.includes('GOLD')
                        ? `₹${idx.value.toLocaleString('en-IN')}`
                        : idx.symbol.includes('USD')
                        ? `₹${idx.value.toFixed(2)}`
                        : idx.symbol.includes('G-SEC')
                        ? `${idx.value.toFixed(2)}%`
                        : idx.value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    {idx.symbol.includes('GOLD') && (
                      <span className='text-[10px] font-sans font-bold text-amber-600 dark:text-amber-400'>
                        / 10g
                      </span>
                    )}
                  </div>

                  <div className='flex items-center gap-1.5 text-[10px] text-gray-400 mt-0.5 font-mono flex-wrap'>
                    <span>
                      {idx.symbol.includes('GOLD')
                        ? `${idx.changePoints >= 0 ? '+₹' : '-₹'}${Math.abs(idx.changePoints).toLocaleString('en-IN')} / 10g`
                        : idx.symbol.includes('USD')
                        ? `${idx.changePoints >= 0 ? '+₹' : '-₹'}${Math.abs(idx.changePoints).toFixed(2)}`
                        : idx.symbol.includes('G-SEC')
                        ? `${idx.changePoints >= 0 ? '+' : ''}${idx.changePoints.toFixed(2)}%`
                        : `${idx.changePoints > 0 ? '+' : ''}${idx.changePoints.toFixed(1)} pts`}
                    </span>
                    {idx.pe && <span>· P/E {idx.pe}</span>}
                    {idx.symbol.includes('GOLD') && (
                      <span className='text-[9px] font-sans font-semibold text-amber-500'>· 999 Spot</span>
                    )}
                  </div>
                </div>

                {/* Last fetched date & time in small for info (Requested by user) */}
                <div className='pt-1.5 border-t border-gray-100 dark:border-gray-800/60'>
                  <div className='flex items-center gap-1 text-[9px] text-gray-400 font-medium leading-tight'>
                    <Clock className='h-2.5 w-2.5 text-gray-400 shrink-0' />
                    <span className='truncate' title={idx.lastFetchedDisplay}>
                      {idx.lastFetchedDisplay}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* DhanAI Market Pulse & Takeaway Banner */}
      <div className='glass-card p-4 sm:p-5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-blue-50/60 via-indigo-50/40 to-purple-50/30 dark:from-blue-950/30 dark:via-indigo-950/20 dark:to-purple-950/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4'>
        <div className='space-y-1 max-w-3xl'>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-indigo-600 text-white text-[9px] font-extrabold px-2 py-0.5 uppercase tracking-wide flex items-center gap-1'>
              <Sparkles className='h-2.5 w-2.5' /> DhanAI Market Pulse
            </span>
            <span className='text-xs font-bold text-gray-900 dark:text-white'>
              Valuation Stance: Nifty 50 P/E at 22.4 (Fair Value Band)
            </span>
          </div>
          <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>
            Domestic retail SIP inflows continue to provide strong structural support (&gt;₹21,200 Cr/month).
            <strong> Recommended Client Action:</strong> Continue systematic monthly SIPs without timing the market; deploy tactical surplus in Flexi-Cap or Multi-Asset Allocation funds.
          </p>
        </div>

        <Link
          href='/goals'
          className='inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-3.5 py-2 text-xs font-bold shadow-md shadow-indigo-500/20 hover:bg-indigo-500 transition-all shrink-0'
        >
          <span>Align with Goals</span>
          <ChevronRight className='h-3.5 w-3.5' />
        </Link>
      </div>

      {/* Interactive Tabs & Search Filter */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 dark:border-gray-800 pb-3'>
        {/* Navigation Tabs */}
        <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar'>
          {[
            { id: 'ALL', label: 'All Instruments' },
            { id: 'MF', label: `Mutual Funds (${mutualFunds.length})` },
            { id: 'STOCKS', label: `Stock Fundamentals (${stocks.length})` },
            { id: 'FD', label: `Fixed Income & FDs (${fixedIncome.length})` },
            { id: 'NEWS', label: 'Market News' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className='relative w-full sm:w-64'>
          <Search className='absolute left-3 top-2.5 h-3.5 w-3.5 text-gray-400' />
          <input
            type='text'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Search fund, stock, FD...'
            className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 pl-9 pr-3 py-1.5 text-xs text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:border-blue-500'
          />
        </div>
      </div>

      {/* Tab: Mutual Funds */}
      {(activeTab === 'ALL' || activeTab === 'MF') && (
        <section className='glass-card p-5 sm:p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4 rounded-2xl'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 gap-3'>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight flex items-center gap-2'>
                <Layers className='h-4 w-4 text-blue-600' /> Top Rated Mutual Funds
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Direct growth schemes scanned for lowest expense ratio, rolling CAGR & tracking accuracy
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className='flex items-center gap-1.5 overflow-x-auto no-scrollbar'>
              {['ALL', 'Index', 'Flexi Cap', 'ELSS Tax Saver', 'Small Cap', 'Liquid & Debt'].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setMfCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-all ${
                    mfCategory === cat
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-blue-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className='space-y-3'>
            {filteredFunds.map((fund) => (
              <div
                key={fund.code}
                className='flex flex-col lg:flex-row lg:items-center justify-between rounded-2xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 p-4 gap-4 transition-all hover:border-blue-200 hover:shadow-xs'
              >
                {/* Left Info */}
                <div className='space-y-1.5 flex-1 min-w-0'>
                  <div className='flex items-center gap-2 flex-wrap'>
                    <span className='font-bold text-gray-900 dark:text-white text-sm sm:text-base'>
                      {fund.name}
                    </span>
                    <span className='rounded-md bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 text-[10px] font-bold text-blue-600 dark:text-blue-400 border border-blue-200/50'>
                      {fund.category}
                    </span>
                    <span className='rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:text-gray-400'>
                      Risk: {fund.riskGrade}
                    </span>
                  </div>

                  <p className='text-xs text-gray-500 dark:text-gray-400 leading-snug'>
                    {fund.highlight}
                  </p>

                  <div className='flex items-center gap-4 text-[11px] text-gray-500 dark:text-gray-400 flex-wrap pt-1'>
                    <span>
                      NAV: <strong className='font-mono text-gray-900 dark:text-white'>₹{fund.nav.toFixed(2)}</strong>
                    </span>
                    <span>
                      Direct TER: <strong className='font-mono text-gray-900 dark:text-white'>{fund.ter}%</strong>
                    </span>
                    <span>
                      AUM: <strong className='font-mono text-gray-900 dark:text-white'>₹{fund.aumCrores.toLocaleString('en-IN')} Cr</strong>
                    </span>
                    <span>
                      Min SIP: <strong className='font-mono text-emerald-600 dark:text-emerald-400'>₹{fund.minSip}</strong>
                    </span>
                  </div>
                </div>

                {/* Returns Grid & Action */}
                <div className='flex items-center justify-between sm:justify-end gap-5 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0'>
                  {/* Returns breakdown */}
                  <div className='grid grid-cols-3 gap-3 text-center'>
                    <div className='p-2 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 min-w-16'>
                      <span className='text-[9px] text-gray-400 uppercase font-bold block'>1Y Return</span>
                      <span className='font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400'>
                        +{fund.cagr1Y}%
                      </span>
                    </div>
                    <div className='p-2 rounded-xl bg-blue-50/50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40 min-w-16'>
                      <span className='text-[9px] text-blue-600 dark:text-blue-400 uppercase font-bold block'>3Y CAGR</span>
                      <span className='font-mono font-bold text-xs text-blue-700 dark:text-blue-300'>
                        +{fund.cagr3Y}%
                      </span>
                    </div>
                    <div className='p-2 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 min-w-16'>
                      <span className='text-[9px] text-gray-400 uppercase font-bold block'>5Y CAGR</span>
                      <span className='font-mono font-bold text-xs text-gray-700 dark:text-gray-300'>
                        +{fund.cagr5Y}%
                      </span>
                    </div>
                  </div>

                  <div className='flex flex-col items-end gap-1.5'>
                    <ScoreBadge score={fund.score} />
                    <Link
                      href='/investments'
                      className='inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline'
                    >
                      <PlusCircle className='h-3 w-3' />
                      <span>Start SIP</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab: Stock Fundamentals */}
      {(activeTab === 'ALL' || activeTab === 'STOCKS') && (
        <section className='glass-card p-5 sm:p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4 rounded-2xl'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight flex items-center gap-2'>
                <Building2 className='h-4 w-4 text-emerald-600' /> Fundamental Equity Ratings (NSE Scanned)
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Balance sheet health, Return on Equity (ROE), P/E valuation, and debt coverage
              </p>
            </div>
            <span className='text-xs text-gray-400 font-mono'>Top Quality Largecaps</span>
          </div>

          <div className='space-y-3'>
            {filteredStocks.map((stock) => (
              <div
                key={stock.symbol}
                className='flex flex-col lg:flex-row lg:items-center justify-between rounded-2xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 p-4 gap-4 transition-all hover:border-emerald-200 hover:shadow-xs'
              >
                <div className='space-y-1.5 flex-1 min-w-0'>
                  <div className='flex items-center gap-2 flex-wrap'>
                    <span className='font-extrabold text-gray-900 dark:text-white text-base'>
                      {stock.symbol}
                    </span>
                    <span className='text-xs text-gray-500'>({stock.name})</span>
                    <span className='rounded-md bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-semibold text-gray-600 dark:text-gray-300'>
                      {stock.sector}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        stock.valuationStance === 'Undervalued'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
                      }`}
                    >
                      {stock.valuationStance}
                    </span>
                  </div>

                  <p className='text-xs text-gray-500 dark:text-gray-400 leading-snug'>
                    {stock.thesis}
                  </p>

                  <div className='flex items-center gap-4 text-[11px] text-gray-500 dark:text-gray-400 flex-wrap pt-1'>
                    <span>
                      Market Cap: <strong className='text-gray-900 dark:text-white'>{stock.marketCapDisplay}</strong>
                    </span>
                    <span>
                      ROE: <strong className='font-mono text-emerald-600 dark:text-emerald-400'>{stock.roe}%</strong>
                    </span>
                    <span>
                      Debt/Equity: <strong className='font-mono text-gray-900 dark:text-white'>{stock.debtToEquity}</strong>
                    </span>
                    <span>
                      Div Yield: <strong className='font-mono text-gray-900 dark:text-white'>{stock.dividendYield}%</strong>
                    </span>
                  </div>
                </div>

                <div className='flex items-center justify-between sm:justify-end gap-5 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0'>
                  {/* Valuation details */}
                  <div className='text-right'>
                    <div className='flex items-center gap-1.5 justify-end'>
                      <p className='font-mono font-extrabold text-base sm:text-lg text-gray-900 dark:text-white'>
                        ₹{stock.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </p>
                      <span
                        className={`text-xs font-bold ${
                          stock.changePct1D >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {stock.changePct1D >= 0 ? `+${stock.changePct1D}%` : `${stock.changePct1D}%`}
                      </span>
                    </div>
                    <div className='text-[10px] text-gray-400 font-mono'>
                      P/E: <strong>{stock.pe}</strong> · Sector P/E: <strong>{stock.sectorPe}</strong>
                    </div>
                  </div>

                  <ScoreBadge score={stock.score} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab: Fixed Income & Guaranteed Return Options */}
      {(activeTab === 'ALL' || activeTab === 'FD') && (
        <section className='glass-card p-5 sm:p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-4 rounded-2xl'>
          <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
            <div>
              <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight flex items-center gap-2'>
                <Landmark className='h-4 w-4 text-amber-600' /> Fixed Income, FDs & Sovereign Bonds
              </h2>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Capital protection instruments with senior citizen interest rates & DICGC insurance
              </p>
            </div>
            <span className='text-xs text-emerald-600 dark:text-emerald-400 font-bold'>
              Up to 8.50% p.a.
            </span>
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
            {filteredFixedIncome.map((item) => (
              <div
                key={item.id}
                className='p-5 rounded-2xl border border-gray-100 dark:border-gray-800 bg-white/70 dark:bg-gray-800/40 space-y-3 hover:border-amber-300 transition-all flex flex-col justify-between'
              >
                <div>
                  <div className='flex items-center justify-between gap-2 mb-1.5'>
                    <span className='text-[10px] font-extrabold uppercase text-amber-700 dark:text-amber-400'>
                      {item.provider}
                    </span>
                    <span className='rounded-md bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 text-[9px] font-bold text-amber-700 dark:text-amber-300 border border-amber-200/50'>
                      {item.category}
                    </span>
                  </div>

                  <h3 className='font-bold text-gray-900 dark:text-white text-sm line-clamp-1'>
                    {item.product}
                  </h3>

                  <p className='text-[11px] text-gray-500 dark:text-gray-400 mt-1'>
                    Tenure: <strong className='text-gray-800 dark:text-gray-200'>{item.tenure}</strong> · {item.compounding}
                  </p>

                  <div className='p-2 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 mt-3 space-y-1 text-[11px]'>
                    <div className='flex items-center justify-between'>
                      <span className='text-gray-500'>Regular Rate:</span>
                      <strong className='font-mono text-gray-900 dark:text-white font-extrabold text-sm'>
                        {item.regularRate}% p.a.
                      </strong>
                    </div>
                    {item.seniorRate !== item.regularRate && (
                      <div className='flex items-center justify-between text-emerald-600 dark:text-emerald-400'>
                        <span className='font-medium'>Senior Citizen Rate:</span>
                        <strong className='font-mono font-extrabold text-sm'>
                          {item.seniorRate}% p.a.
                        </strong>
                      </div>
                    )}
                  </div>
                </div>

                <div className='pt-2 border-t border-gray-100 dark:border-gray-800 text-[10px] text-gray-500 space-y-1'>
                  <div className='flex items-center gap-1 text-gray-600 dark:text-gray-300'>
                    <ShieldCheck className='h-3 w-3 text-emerald-500 shrink-0' />
                    <span>{item.safetyRating}</span>
                  </div>
                  <div className='text-amber-600 dark:text-amber-400 font-medium'>
                    {item.realReturnVsInflation}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab: Market & Regulatory News */}
      {(activeTab === 'ALL' || activeTab === 'NEWS') && (
        <section className='space-y-4'>
          <FinancialNewsFeed />
        </section>
      )}
    </div>
  );
}
