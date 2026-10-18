'use client';

import { Sparkles, TrendingUp, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

type Account = {
  id: string;
  accountAlias: string;
  bankName: string;
  balance: number;
};

type Props = {
  accounts: Account[];
  monthlyExpenses: number;
};

type Suggestion = {
  icon: React.ReactNode;
  tone: 'green' | 'amber' | 'blue' | 'red';
  title: string;
  body: string;
  action?: string;
};

function formatINR(n: number) {
  return '₹' + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}

export function BalanceAdvisor({ accounts, monthlyExpenses }: Props) {
  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const emergencyNeeded = monthlyExpenses * 6;
  const suggestions: Suggestion[] = [];

  if (monthlyExpenses === 0) {
    suggestions.push({
      icon: <Info className='h-4 w-4' />,
      tone: 'blue',
      title: 'Add your expenses',
      body: 'Add monthly expenses to get personalised balance advice and investment suggestions.',
    });
  } else if (totalBalance <= 0) {
    suggestions.push({
      icon: <AlertTriangle className='h-4 w-4' />,
      tone: 'red',
      title: 'Add your current balance',
      body: 'Enter your current balance in each bank account to unlock personalised suggestions.',
    });
  } else {
    const months = totalBalance / monthlyExpenses;

    if (months < 1) {
      suggestions.push({
        icon: <AlertTriangle className='h-4 w-4' />,
        tone: 'red',
        title: 'Critical: Low Liquid Buffer',
        body: `Your total balance covers less than 1 month of expenses. Pause all investments and focus on rebuilding cash buffer to at least ${formatINR(monthlyExpenses * 3)}.`,
        action: 'Pause SIPs temporarily',
      });
    } else if (months < 3) {
      suggestions.push({
        icon: <AlertTriangle className='h-4 w-4' />,
        tone: 'amber',
        title: 'Build Emergency Buffer First',
        body: `You have ${months.toFixed(1)} months of expenses covered. Ideal is 6 months. Top up savings by ${formatINR(emergencyNeeded - totalBalance)} before increasing investments.`,
        action: 'Start Liquid Fund SIP',
      });
    } else if (months >= 3 && months < 6) {
      suggestions.push({
        icon: <CheckCircle2 className='h-4 w-4' />,
        tone: 'blue',
        title: 'Good Buffer — Start Investing',
        body: `You have ${months.toFixed(1)} months of expenses covered. Emergency fund is healthy — consider starting a monthly SIP of ${formatINR(monthlyExpenses * 0.3)} in index funds.`,
        action: 'Start Index Fund SIP',
      });
    } else if (months >= 6 && months < 12) {
      suggestions.push({
        icon: <CheckCircle2 className='h-4 w-4' />,
        tone: 'green',
        title: 'Strong Emergency Fund',
        body: `${months.toFixed(0)} months of expenses covered. Your safety net is solid. Any idle surplus above ${formatINR(emergencyNeeded)} could earn better returns in a Liquid Mutual Fund (7–8% vs Savings 2.7%).`,
        action: 'Move surplus to Liquid MF',
      });
      const surplus = totalBalance - emergencyNeeded;
      if (surplus > 10000) {
        suggestions.push({
          icon: <TrendingUp className='h-4 w-4' />,
          tone: 'green',
          title: `Sweep ${formatINR(surplus)} to Higher Returns`,
          body: `Idle ${formatINR(surplus)} in savings earns ~2.7%. A Fixed Deposit at 7.1% would earn ${formatINR(surplus * 0.071 / 12)}/month more. Or a Liquid Mutual Fund at ~7.5%.`,
          action: 'Open an FD / Liquid MF',
        });
      }
    } else {
      const surplus = totalBalance - emergencyNeeded;
      suggestions.push({
        icon: <TrendingUp className='h-4 w-4' />,
        tone: 'green',
        title: `${months.toFixed(0)} Months of Cover — Deploy Surplus`,
        body: `You have ${formatINR(surplus)} idle beyond the 6-month buffer. At current savings rate, you lose ${formatINR(surplus * 0.044 / 12)}/month versus a diversified portfolio.`,
        action: 'Review investment allocation',
      });
      suggestions.push({
        icon: <TrendingUp className='h-4 w-4' />,
        tone: 'blue',
        title: 'Consider FD Sweep or Debt Mutual Fund',
        body: `SBI/HDFC FD @ 7.1% p.a. on ${formatINR(surplus)} would generate ${formatINR(surplus * 0.071)} annually. Alternatively, Mirae Asset Savings Fund has delivered ~7.5% with daily liquidity.`,
        action: 'Compare FD rates',
      });
    }
  }

  const toneStyles = {
    green: { wrap: 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/20', icon: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400', title: 'text-emerald-800 dark:text-emerald-200', action: 'text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950' },
    amber: { wrap: 'border-amber-200 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/20', icon: 'bg-amber-500/10 text-amber-600 dark:text-amber-400', title: 'text-amber-800 dark:text-amber-200', action: 'text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-950' },
    blue:  { wrap: 'border-blue-200 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/20', icon: 'bg-blue-500/10 text-blue-600 dark:text-blue-400', title: 'text-blue-800 dark:text-blue-200', action: 'text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-950' },
    red:   { wrap: 'border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/20', icon: 'bg-rose-500/10 text-rose-600 dark:text-rose-400', title: 'text-rose-800 dark:text-rose-200', action: 'text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950' },
  };

  return (
    <div className='glass-card p-5 border border-gray-200/80 dark:border-gray-800/80 shadow-xs rounded-2xl space-y-4'>
      <div className='flex items-center gap-2 pb-1'>
        <div className='p-2 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400'>
          <Sparkles className='h-4 w-4' />
        </div>
        <div>
          <h3 className='font-bold text-gray-900 dark:text-white text-sm tracking-tight'>AI Balance Advisor</h3>
          <p className='text-[11px] text-gray-400'>Personalised suggestions based on your liquid balance</p>
        </div>
      </div>

      <div className='space-y-3'>
        {suggestions.map((s, i) => {
          const st = toneStyles[s.tone];
          return (
            <div key={i} className={`p-4 rounded-xl border ${st.wrap} flex gap-3`}>
              <div className={`p-2 rounded-lg shrink-0 mt-0.5 ${st.icon}`}>{s.icon}</div>
              <div className='flex-1 min-w-0'>
                <p className={`text-xs font-bold mb-0.5 ${st.title}`}>{s.title}</p>
                <p className='text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>{s.body}</p>
                {s.action && (
                  <span className={`inline-flex mt-2 px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-default ${st.action}`}>
                    → {s.action}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
