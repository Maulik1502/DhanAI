'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { demoBankAccounts } from '@/demo/data/bank-accounts';
import { demoIncomes, demoExpenses } from '@/demo/data/finances';
import { demoInvestments } from '@/demo/data/investments';
import { demoGoals } from '@/demo/data/goals';
import { demoEmergencyFund } from '@/demo/data/emergency';
import { demoTaxProfile } from '@/demo/data/tax';
import { demoAlerts } from '@/demo/data/alerts';
import { demoUser } from '@/demo/data/user';
import { demoAIResponses } from '@/demo/data/ai-responses';

/**
 * Intercepts all browser fetch calls and internal navigation links within the demo workspace so that
 * zero requests ever hit the backend /api routes, DB, or Redis, and users are never redirected to /login.
 */
export function DemoFetchInterceptor({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  // 1. Link Navigation Interceptor: Automatically keeps internal links inside /demo/*
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleDocumentClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href) return;

      // If it's a relative internal link like /expenses, /income, /goals, /market, etc.
      // that is NOT /login, NOT /api, and NOT already /demo
      if (
        href.startsWith('/') &&
        !href.startsWith('/demo') &&
        !href.startsWith('/login') &&
        !href.startsWith('/api') &&
        !href.startsWith('/#') &&
        !href.startsWith('//')
      ) {
        e.preventDefault();
        e.stopPropagation();
        router.push('/demo' + href);
      }
    };

    document.addEventListener('click', handleDocumentClick, true);
    return () => {
      document.removeEventListener('click', handleDocumentClick, true);
    };
  }, [router]);

  // 2. Fetch and Dialog Interceptor: Serves static data in 0ms and suppresses native OS popups
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const originalFetch = window.fetch;
    const originalAlert = window.alert;
    const originalConfirm = window.confirm;

    // Suppress blocking native OS alert and confirm dialogs
    window.alert = (msg?: any) => {
      console.log('[DhanAI Demo Toast]', msg);
    };
    window.confirm = () => {
      return true;
    };

    window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      let urlStr = '';
      if (typeof input === 'string') {
        urlStr = input;
      } else if (input instanceof URL) {
        urlStr = input.toString();
      } else if (typeof input === 'object' && 'url' in input) {
        urlStr = input.url;
      }

      // Check if this is an API call intended for the DhanAI backend
      const isApiCall =
        urlStr.startsWith('/api/') ||
        urlStr.includes('/api/finances') ||
        urlStr.includes('/api/bank-accounts') ||
        urlStr.includes('/api/goals') ||
        urlStr.includes('/api/investments') ||
        urlStr.includes('/api/insurance') ||
        urlStr.includes('/api/emergency') ||
        urlStr.includes('/api/tax') ||
        urlStr.includes('/api/alerts') ||
        urlStr.includes('/api/user') ||
        urlStr.includes('/api/reports');

      if (isApiCall) {
        const createJsonResponse = (data: any, status = 200) => {
          return new Response(JSON.stringify(data), {
            status,
            headers: { 'Content-Type': 'application/json' },
          });
        };

        // 1. Bank Accounts
        if (urlStr.includes('/api/bank-accounts')) {
          return createJsonResponse({
            success: true,
            data: {
              accounts: demoBankAccounts,
              totalBalance: demoBankAccounts.reduce((sum, a) => sum + a.balance, 0),
            },
          });
        }

        // 2. Standing Instructions
        if (urlStr.includes('/api/finances/standing-instructions')) {
          if (init?.method === 'POST') {
            return createJsonResponse({
              success: true,
              data: { status: 'CONFIRMED' },
              message: 'Occurrence processed successfully in demo mode.',
            });
          }
          if (init?.method === 'DELETE') {
            return createJsonResponse({
              success: true,
              message: 'Instruction removed in demo mode.',
            });
          }
          return createJsonResponse({
            success: true,
            data: {
              instructions: [
                {
                  id: 'si-1',
                  name: 'Executive Tech Salary Direct Credit',
                  type: 'INCOME',
                  amount: 125000,
                  frequency: 'MONTHLY',
                  dueDay: 28,
                  isActive: true,
                  bankAccountId: 'bank-1',
                  bankAccount: { bankName: 'Barclays Premier' },
                },
                {
                  id: 'si-2',
                  name: 'Residential Property Mortgage EMI',
                  type: 'EXPENSE',
                  amount: 22000,
                  frequency: 'MONTHLY',
                  dueDay: 10,
                  isActive: true,
                  bankAccountId: 'bank-1',
                  bankAccount: { bankName: 'Barclays Bank' },
                },
                {
                  id: 'si-3',
                  name: 'Oxford University Trust Monthly SIP',
                  type: 'INVESTMENT',
                  amount: 8000,
                  frequency: 'MONTHLY',
                  dueDay: 5,
                  isActive: true,
                  bankAccountId: 'bank-2',
                  bankAccount: { bankName: 'HSBC Global Wealth' },
                },
              ],
              pending: [
                {
                  siId: 'si-3',
                  cycleKey: '2026-11',
                  name: 'Oxford University Trust Monthly SIP',
                  type: 'INVESTMENT',
                  amount: 8000,
                  dueDate: new Date().toISOString(),
                  bankAccountId: 'bank-2',
                  bankAccount: { bankName: 'HSBC Global Wealth' },
                },
                {
                  siId: 'si-2',
                  cycleKey: '2026-11',
                  name: 'Residential Property Mortgage EMI',
                  type: 'EXPENSE',
                  amount: 22000,
                  dueDate: new Date().toISOString(),
                  bankAccountId: 'bank-1',
                  bankAccount: { bankName: 'Barclays Bank' },
                },
              ],
              upcoming: [],
              reminderDays: 7,
            },
          });
        }

        // 3. Finances (Incomes & Expenses)
        if (urlStr.includes('/api/finances')) {
          return createJsonResponse({
            success: true,
            data: {
              incomes: demoIncomes,
              expenses: demoExpenses,
              summary: {
                monthlyIncome: 152000,
                monthlyExpenses: 88500,
                surplus: 63500,
              },
            },
          });
        }

        // 4. AI Goals Check
        if (urlStr.includes('/api/goals/ai-check')) {
          return createJsonResponse({
            success: true,
            data: {
              report: demoAIResponses.goalCheckReport,
              remaining: 5,
              limit: 10,
              plan: 'PRO',
              resetAt: Date.now() + 86400000,
            },
          });
        }

        // 5. Goals
        if (urlStr.includes('/api/goals')) {
          return createJsonResponse({
            success: true,
            data: demoGoals,
          });
        }

        // 6. AI Portfolio Check
        if (urlStr.includes('/api/investments/ai-check')) {
          return createJsonResponse({
            success: true,
            data: {
              report: demoAIResponses.portfolioCheckReport,
              remaining: 5,
              limit: 10,
              plan: 'PRO',
              resetAt: Date.now() + 86400000,
            },
          });
        }

        // 7. Investments
        if (urlStr.includes('/api/investments')) {
          return createJsonResponse({
            success: true,
            data: {
              investments: demoInvestments,
            },
          });
        }

        // 8. Insurance Co-Pilot
        if (urlStr.includes('/api/insurance/copilot')) {
          return createJsonResponse({
            success: true,
            data: {
              report: demoAIResponses.insuranceCopilotReport,
              remaining: 5,
              limit: 10,
              plan: 'PRO',
              resetAt: Date.now() + 86400000,
            },
          });
        }

        // 9. User Credits
        if (urlStr.includes('/api/user/credits')) {
          return createJsonResponse({
            success: true,
            data: {
              balance: 50,
              plan: 'PRO',
              allowance: 50,
              resetDays: 28,
            },
          });
        }

        // 10. Emergency Fund
        if (urlStr.includes('/api/emergency')) {
          return createJsonResponse({
            success: true,
            data: demoEmergencyFund,
          });
        }

        // 11. Tax Profile
        if (urlStr.includes('/api/tax')) {
          return createJsonResponse({
            success: true,
            data: demoTaxProfile,
          });
        }

        // 12. Alerts
        if (urlStr.includes('/api/alerts')) {
          return createJsonResponse({
            success: true,
            data: demoAlerts,
          });
        }

        // 13. User Profile
        if (urlStr.includes('/api/user')) {
          return createJsonResponse({
            success: true,
            data: demoUser,
          });
        }

        // Default simulated response for any mutation (POST/PUT/PATCH/DELETE)
        return createJsonResponse({
          success: true,
          simulated: true,
          message: 'Demo action simulated without database mutation.',
        });
      }

      // Allow static assets, bundles, fonts, etc. to load normally
      return originalFetch.apply(this, [input as any, init]);
    };

    return () => {
      window.fetch = originalFetch;
      window.alert = originalAlert;
      window.confirm = originalConfirm;
    };
  }, []);

  return <>{children}</>;
}
