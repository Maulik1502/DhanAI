'use client';

import React from 'react';
import { WealthTabsView } from '@/components/wealth/wealth-tabs-view';

const demoConsolidatedAccounts: any[] = [
  {
    id: 'w-1',
    name: 'Barclays Premier Executive Account',
    category: 'SAVINGS',
    balance: 285400,
    institution: 'Barclays Bank UK',
  },
  {
    id: 'w-2',
    name: 'HSBC Premier Investment Sweep',
    category: 'SAVINGS',
    balance: 124600,
    institution: 'HSBC Global Wealth',
  },
  {
    id: 'w-3',
    name: 'Standard Chartered Offshore Reserve',
    category: 'CASH',
    balance: 35000,
    institution: 'Standard Chartered Private Bank',
  },
  {
    id: 'w-4',
    name: 'Barclays Premier Overnight Liquidity Reserve',
    category: 'FD',
    balance: 260000,
    institution: 'Barclays Premier Liquidity',
  },
  {
    id: 'w-5',
    name: 'Vanguard FTSE All-World UCITS ETF',
    category: 'INVESTMENT',
    balance: 1420000,
    institution: 'Vanguard Asset Management',
  },
  {
    id: 'w-6',
    name: 'UK HM Treasury 4.25% Sovereign Gilts',
    category: 'INVESTMENT',
    balance: 615000,
    institution: 'HM Treasury UK Debt Management',
  },
  {
    id: 'w-7',
    name: 'Apple Inc & Microsoft Corp Direct Tech Equity',
    category: 'INVESTMENT',
    balance: 585000,
    institution: 'Global Equities Portfolio',
  },
  {
    id: 'w-8',
    name: 'Royal Mint Vaulted Sovereign Gold Bullion',
    category: 'INVESTMENT',
    balance: 200000,
    institution: 'The Royal Mint Bullion Vault',
  },
];

export function DemoWealthPage() {
  return (
    <div className='space-y-6 pb-8'>
      <WealthTabsView initialCustomAccounts={demoConsolidatedAccounts} />
    </div>
  );
}
