'use client';

import React, { useState } from 'react';
import {
  demoIndices,
  demoFunds,
  demoStocks,
  demoFDRates,
  demoNews,
} from '@/demo/data/market';
import { DemoActionButton } from '../shared/DemoActionButton';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Sparkles,
  Search,
  ExternalLink,
  Building,
  Radio,
} from 'lucide-react';

export function DemoMarketPage() {
  const [activeTab, setActiveTab] = useState<'FUNDS' | 'STOCKS' | 'FD' | 'NEWS'>('FUNDS');

  return (
    <div className='space-y-6'>
      {/* Header */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-blue-950/40 via-gray-900 to-slate-900 border border-blue-500/20'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30'>
              Financial Markets
            </span>
          </div>
          <h1 className='text-xl sm:text-2xl font-black text-white mt-1'>
            Market Rates, Indices & News
          </h1>
          <p className='text-xs text-gray-300'>
            Real-time mutual fund NAVs, transatlantic equities, institutional FD tables, and curated macro news.
          </p>
        </div>
        <div className='flex items-center gap-2'>
          <span className='flex items-center gap-1.5 text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl'>
            <Radio className='h-3 w-3 animate-pulse' />
            <span>Market Open • Realtime Feed</span>
          </span>
        </div>
      </div>

      {/* Indices 5-Card Horizontal Row */}
      <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3'>
        {demoIndices.map((idx) => {
          const isUp = idx.change >= 0;
          return (
            <div
              key={idx.symbol}
              className='p-3.5 rounded-xl bg-gray-900/80 border border-white/10 space-y-1'
            >
              <p className='text-[11px] font-bold text-gray-400 truncate'>{idx.name}</p>
              <p className='font-mono font-bold text-sm sm:text-base text-white'>
                {idx.currentValue.toLocaleString()}
              </p>
              <div
                className={`flex items-center gap-1 text-[11px] font-bold ${
                  isUp ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {isUp ? <TrendingUp className='h-3 w-3' /> : <TrendingDown className='h-3 w-3' />}
                <span>
                  {isUp ? '+' : ''}
                  {idx.changePct}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Navigation Tabs */}
      <div className='flex items-center gap-2 border-b border-white/10 pb-3 text-xs'>
        {[
          { key: 'FUNDS', label: 'Top Mutual Funds' },
          { key: 'STOCKS', label: 'Key Equities' },
          { key: 'FD', label: 'Fixed Term Deposits' },
          { key: 'NEWS', label: 'Financial News Feed' },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            className={`px-3.5 py-1.5 rounded-xl font-semibold transition-all cursor-pointer ${
              activeTab === tab.key
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Mutual Funds */}
      {activeTab === 'FUNDS' && (
        <div className='rounded-2xl bg-gray-900/80 border border-white/10 p-5 space-y-4'>
          <h3 className='text-sm sm:text-base font-bold text-white'>Curated Mutual Fund NAVs</h3>
          <div className='divide-y divide-white/5'>
            {demoFunds.map((fund) => (
              <div
                key={fund.name}
                className='py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs'
              >
                <div>
                  <h4 className='font-bold text-sm text-white'>{fund.name}</h4>
                  <p className='text-[11px] text-gray-400 mt-0.5'>
                    Category: {fund.category} • Risk: {fund.risk} • Rating: {'★'.repeat(fund.rating)}
                  </p>
                </div>
                <div className='flex items-center gap-6 text-right'>
                  <div>
                    <p className='text-gray-400 text-[10px]'>Latest NAV</p>
                    <p className='font-mono font-bold text-white'>₹{fund.nav}</p>
                  </div>
                  <div>
                    <p className='text-gray-400 text-[10px]'>1Y Return</p>
                    <p className='font-mono font-bold text-emerald-400'>+{fund.oneYearReturn}%</p>
                  </div>
                  <div>
                    <p className='text-gray-400 text-[10px]'>3Y CAGR</p>
                    <p className='font-mono font-bold text-emerald-400'>+{fund.threeYearReturn}%</p>
                  </div>
                  <DemoActionButton label='Invest' variant='primary' size='sm' />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: Key Stocks */}
      {activeTab === 'STOCKS' && (
        <div className='rounded-2xl bg-gray-900/80 border border-white/10 p-5 space-y-4'>
          <h3 className='text-sm sm:text-base font-bold text-white'>Mega-Cap Equities</h3>
          <div className='divide-y divide-white/5'>
            {demoStocks.map((stock) => {
              const isUp = stock.change >= 0;
              return (
                <div
                  key={stock.ticker}
                  className='py-3.5 flex items-center justify-between gap-3 text-xs'
                >
                  <div>
                    <div className='flex items-center gap-2'>
                      <h4 className='font-bold text-sm text-white'>{stock.name}</h4>
                      <span className='font-mono text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-gray-300'>
                        {stock.ticker}
                      </span>
                    </div>
                    <p className='text-[11px] text-gray-400 mt-0.5'>
                      Volume: {stock.volume} • Market Cap: {stock.marketCap}
                    </p>
                  </div>
                  <div className='flex items-center gap-6 text-right'>
                    <div>
                      <p className='font-mono font-bold text-sm text-white'>
                        ${stock.price.toFixed(2)}
                      </p>
                      <p
                        className={`text-[10px] font-bold ${
                          isUp ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isUp ? '+' : ''}
                        {stock.changePct}%
                      </p>
                    </div>
                    <DemoActionButton label='Trade' variant='outline' size='sm' />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Fixed Deposits */}
      {activeTab === 'FD' && (
        <div className='rounded-2xl bg-gray-900/80 border border-white/10 p-5 space-y-4'>
          <h3 className='text-sm sm:text-base font-bold text-white'>Institutional Fixed Term Rates</h3>
          <div className='divide-y divide-white/5'>
            {demoFDRates.map((fd) => (
              <div
                key={fd.institution}
                className='py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs'
              >
                <div>
                  <h4 className='font-bold text-sm text-white'>{fd.institution}</h4>
                  <p className='text-[11px] text-gray-400 mt-0.5'>Tenure: {fd.duration}</p>
                  <p className='text-[10px] text-gray-400 mt-0.5'>{fd.features}</p>
                </div>
                <div className='flex items-center gap-6 text-right'>
                  <div>
                    <p className='text-gray-400 text-[10px]'>Regular Rate</p>
                    <p className='font-mono font-bold text-emerald-400 text-sm'>
                      {fd.regularRate}% p.a.
                    </p>
                  </div>
                  <div>
                    <p className='text-gray-400 text-[10px]'>Senior Rate</p>
                    <p className='font-mono font-bold text-white text-sm'>
                      {fd.seniorRate}% p.a.
                    </p>
                  </div>
                  <DemoActionButton label='Book FD' variant='primary' size='sm' />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: News Feed */}
      {activeTab === 'NEWS' && (
        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          {demoNews.map((item) => (
            <div
              key={item.id}
              className='rounded-xl bg-gray-900/80 border border-white/10 p-4 space-y-2 flex flex-col justify-between'
            >
              <div className='space-y-1.5'>
                <div className='flex items-center justify-between text-[10px] text-gray-400'>
                  <span className='font-bold text-blue-400'>{item.source}</span>
                  <span>{item.time}</span>
                </div>
                <h4 className='font-bold text-sm text-white hover:text-blue-300 cursor-pointer'>
                  {item.title}
                </h4>
                <p className='text-xs text-gray-300 leading-relaxed'>{item.snippet}</p>
              </div>
              <div className='pt-2'>
                <span className='text-[9px] font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400'>
                  {item.category}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
