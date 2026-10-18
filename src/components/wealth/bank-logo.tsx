'use client';

import { useState } from 'react';

export const BANK_DOMAINS: Record<string, string> = {
  'HDFC Bank': 'hdfcbank.com',
  'HDFC': 'hdfcbank.com',
  'SBI': 'sbi.co.in',
  'State Bank of India': 'sbi.co.in',
  'ICICI Bank': 'icicibank.com',
  'ICICI': 'icicibank.com',
  'Axis Bank': 'axisbank.com',
  'Axis': 'axisbank.com',
  'Kotak Mahindra': 'kotak.com',
  'Kotak Mahindra Bank': 'kotak.com',
  'Kotak': 'kotak.com',
  'Bank of Baroda': 'bankofbaroda.in',
  'BOB': 'bankofbaroda.in',
  'PNB': 'pnbindia.in',
  'Punjab National Bank': 'pnbindia.in',
  'YES Bank': 'yesbank.in',
  'Canara Bank': 'canarabank.com',
  'Union Bank': 'unionbankofindia.co.in',
  'Union Bank of India': 'unionbankofindia.co.in',
  'IndusInd Bank': 'indusind.com',
  'IDFC First Bank': 'idfcfirstbank.com',
  'IDFC': 'idfcfirstbank.com',
  'AU Small Finance Bank': 'aubank.in',
  'AU Bank': 'aubank.in',
  'Federal Bank': 'federalbank.co.in',
  'Bandhan Bank': 'bandhanbank.com',
  'Bank of India': 'bankofindia.co.in',
  'Central Bank of India': 'centralbankofindia.co.in',
  'Indian Bank': 'indianbank.in',
  'IDBI Bank': 'idbibank.in',
  'Standard Chartered': 'sc.com',
  'Citibank': 'citi.com',
  'HSBC': 'hsbc.co.in',
  'RBL Bank': 'rblbank.com',
};

export const BANK_ABBR: Record<string, string> = {
  'HDFC Bank': 'HDFC',
  'SBI': 'SBI',
  'ICICI Bank': 'ICICI',
  'Axis Bank': 'AXIS',
  'Kotak Mahindra': 'KOTAK',
  'Bank of Baroda': 'BOB',
  'PNB': 'PNB',
  'YES Bank': 'YES',
  'Canara Bank': 'CAN',
  'Union Bank': 'UBI',
  'IndusInd Bank': 'INDUS',
  'IDFC First Bank': 'IDFC',
  'AU Small Finance Bank': 'AU',
  'Federal Bank': 'FED',
};

export function getBankDomain(bankName: string): string | null {
  if (!bankName) return null;
  const trimmed = bankName.trim();
  if (BANK_DOMAINS[trimmed]) return BANK_DOMAINS[trimmed];

  // Partial search
  const lower = trimmed.toLowerCase();
  for (const [key, domain] of Object.entries(BANK_DOMAINS)) {
    if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return domain;
    }
  }

  // Generic domain guess
  const clean = lower.replace(/bank/g, '').replace(/[^a-z0-9]/g, '');
  if (clean) return `${clean}bank.com`;
  return null;
}

type BankLogoProps = {
  bankName: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

export function BankLogo({ bankName, size = 'md', className = '' }: BankLogoProps) {
  const domain = getBankDomain(bankName);
  const [useGoogleFallback, setUseGoogleFallback] = useState(false);
  const [hasError, setHasError] = useState(false);

  const sizeClasses = {
    sm: 'h-6 w-6 text-[9px] rounded-lg',
    md: 'h-11 w-11 text-[11px] rounded-xl',
    lg: 'h-14 w-14 text-xs rounded-2xl',
  }[size];

  const imgSize = {
    sm: 18,
    md: 30,
    lg: 40,
  }[size];

  const abbr =
    BANK_ABBR[bankName] ??
    (bankName
      ?.split(' ')
      .map((w) => w[0])
      .join('')
      .slice(0, 4)
      .toUpperCase() || 'BANK');

  if (!domain || hasError) {
    return (
      <div
        className={`flex items-center justify-center shrink-0 font-extrabold bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-xs ${sizeClasses} ${className}`}
        title={bankName}
      >
        <span>{abbr}</span>
      </div>
    );
  }

  const primaryUrl = `https://logo.clearbit.com/${domain}`;
  const fallbackUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
  const currentSrc = useGoogleFallback ? fallbackUrl : primaryUrl;

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-xs overflow-hidden p-1.5 ${sizeClasses} ${className}`}
      title={bankName}
    >
      <img
        src={currentSrc}
        alt={`${bankName} logo`}
        width={imgSize}
        height={imgSize}
        className='object-contain max-h-full max-w-full'
        loading='lazy'
        onError={() => {
          if (!useGoogleFallback) {
            // First fallback to Google favicons
            setUseGoogleFallback(true);
          } else {
            // If Google favicons also fails, fallback to styled initials
            setHasError(true);
          }
        }}
      />
    </div>
  );
}
