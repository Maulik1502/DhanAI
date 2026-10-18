'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, Sparkles, Building, CreditCard, TrendingUp, Shield, FileCheck } from 'lucide-react';

interface PartnerModule {
  key: string;
  label: string;
  category: string;
  partnerName: string | null;
  partnerUrl: string | null;
  badgeText: string | null;
  bannerHeadline: string | null;
  bannerSubtext: string | null;
  description?: string;
}

interface PartnerOfferCardProps {
  moduleKey: 'LOAN_REFINANCING' | 'CREDIT_CARDS' | 'HIGH_YIELD_FD' | 'INSURANCE_DEALS' | 'CA_TAX_MARKETPLACE';
  userFinancialContext?: Record<string, any>;
  customHeadline?: string;
  customSubtext?: string;
  className?: string;
}

export function PartnerOfferCard({
  moduleKey,
  userFinancialContext,
  customHeadline,
  customSubtext,
  className = '',
}: PartnerOfferCardProps) {
  const [activeModule, setActiveModule] = useState<PartnerModule | null>(null);
  const [isClicking, setIsClicking] = useState(false);

  useEffect(() => {
    let isMounted = true;
    fetch('/api/user/monetization/active')
      .then((res) => res.json())
      .then((res) => {
        if (isMounted && res.success && Array.isArray(res.data?.modules)) {
          const match = res.data.modules.find((m: PartnerModule) => m.key === moduleKey);
          if (match) {
            setActiveModule(match);
          }
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, [moduleKey]);

  // CRITICAL REQUIREMENT: If disabled, under user milestone threshold, or not in canary cohort, render NOTHING!
  if (!activeModule) {
    return null;
  }

  const handleClick = async () => {
    if (isClicking) return;
    setIsClicking(true);

    try {
      const res = await fetch('/api/user/monetization/track-click', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          moduleKey: activeModule.key,
          productName: customHeadline || activeModule.bannerHeadline || activeModule.label,
          userFinancialContext,
        }),
      });

      const data = await res.json();
      const redirectUrl = data?.data?.redirectUrl || activeModule.partnerUrl || '/dashboard';
      window.open(redirectUrl, '_blank', 'noopener,noreferrer');
    } catch {
      if (activeModule.partnerUrl) {
        window.open(activeModule.partnerUrl, '_blank', 'noopener,noreferrer');
      }
    } finally {
      setIsClicking(false);
    }
  };

  const getCategoryIcon = () => {
    switch (activeModule.category) {
      case 'LENDING':
        return <Building className='h-4 w-4 text-amber-500' />;
      case 'CARDS':
        return <CreditCard className='h-4 w-4 text-indigo-500' />;
      case 'DEPOSITS':
        return <TrendingUp className='h-4 w-4 text-emerald-500' />;
      case 'INSURANCE':
        return <Shield className='h-4 w-4 text-blue-500' />;
      case 'TAX':
        return <FileCheck className='h-4 w-4 text-purple-500' />;
      default:
        return <Sparkles className='h-4 w-4 text-purple-500' />;
    }
  };

  return (
    <div
      className={`rounded-2xl border border-purple-200 dark:border-purple-900/50 bg-gradient-to-br from-purple-50/50 via-white to-indigo-50/40 dark:from-slate-900 dark:via-purple-950/20 dark:to-slate-900 p-5 shadow-sm transition-all hover:shadow-md ${className}`}
    >
      <div className='flex items-center justify-between gap-2 mb-2'>
        <div className='flex items-center gap-1.5'>
          {getCategoryIcon()}
          <span className='px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60'>
            {activeModule.badgeText || 'Special Partner Benefit'}
          </span>
        </div>
        {activeModule.partnerName && (
          <span className='text-[11px] text-gray-500 dark:text-gray-400 font-medium'>
            Partnered with <strong className='text-gray-700 dark:text-gray-300'>{activeModule.partnerName}</strong>
          </span>
        )}
      </div>

      <h4 className='text-base font-bold text-gray-900 dark:text-white mt-2'>
        {customHeadline || activeModule.bannerHeadline || activeModule.label}
      </h4>

      <p className='text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed'>
        {customSubtext || activeModule.bannerSubtext || activeModule.description}
      </p>

      <div className='mt-4 pt-3 border-t border-purple-100 dark:border-purple-950 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
        <div className='text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1'>
          <Sparkles className='h-3.5 w-3.5' /> ₹0 Platform Fee • 100% Free for DhanAI Users
        </div>

        <button
          onClick={handleClick}
          disabled={isClicking}
          className='inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white text-xs font-bold shadow-md shadow-purple-600/20 transition-all'
        >
          {isClicking ? 'Opening...' : 'Check Eligibility & Details'}
          <ExternalLink className='h-3.5 w-3.5' />
        </button>
      </div>

      <div className='mt-2.5 pt-2 border-t border-purple-100/60 dark:border-purple-950/60 text-[10px] text-gray-400 dark:text-gray-500 leading-tight'>
        Regulatory Notice: DhanAI is a technology facilitator. Loan and insurance facilities are approved and underwritten solely by RBI/IRDAI-regulated partner institutions. Zero platform fee charged to users.
      </div>
    </div>
  );
}
