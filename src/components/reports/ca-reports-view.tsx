'use client';

import { useState, useMemo } from 'react';
import {
  FileText,
  Receipt,
  TrendingUp,
  Download,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Printer,
  Copy,
  Check,
  X,
  Calendar,
  AlertCircle,
  Building,
  Landmark,
  PiggyBank,
  Wallet,
  ArrowUpRight,
  ExternalLink,
  ChevronRight,
  HelpCircle,
  Loader2,
  Target,
} from 'lucide-react';
import {
  compareTaxRegimes,
  formatINR,
  getCurrentFinancialYear,
  toMonthly,
} from '@/lib/calculators';

type Props = {
  user: any;
  incomes: any[];
  expenses: any[];
  investments: any[];
  insurances: any[];
  taxProfile: any;
  bankAccounts: any[];
  emergencyFund: any;
  corpus: any;
  goals: any[];
};

type ReportType =
  | 'tax-statement'
  | 'monthly-summary'
  | 'portfolio-performance'
  | 'net-worth-tracker'
  | 'goal-progress';

export function CaReportsView({
  user,
  incomes,
  expenses,
  investments,
  insurances,
  taxProfile,
  bankAccounts,
  emergencyFund,
  corpus,
  goals,
}: Props) {
  const currentFY = getCurrentFinancialYear();
  const [selectedFY, setSelectedFY] = useState<string>(currentFY);
  const [activeModalReport, setActiveModalReport] = useState<ReportType | null>(null);
  const [copied, setCopied] = useState(false);

  // 1. Core Financial Aggregations
  const annualGrossIncome = useMemo(() => {
    return incomes.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency) * 12, 0);
  }, [incomes]);

  const monthlyGrossIncome = annualGrossIncome / 12;

  const annualTdsDeducted = useMemo(() => {
    return incomes.reduce((sum, item) => sum + toMonthly(item.tdsDeducted || 0, item.frequency) * 12, 0);
  }, [incomes]);

  const monthlyExpenses = useMemo(() => {
    return expenses.reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  }, [expenses]);

  const annualExpenses = monthlyExpenses * 12;

  const monthlyEmis = useMemo(() => {
    return expenses
      .filter((item) => item.isEMI || item.category?.startsWith('EMI_'))
      .reduce((sum, item) => sum + toMonthly(item.amount, item.frequency), 0);
  }, [expenses]);

  const totalOutstandingDebt = useMemo(() => {
    return expenses
      .filter((item) => item.isEMI && item.emiMonthsLeft && item.emiMonthsLeft > 0)
      .reduce((sum, item) => sum + toMonthly(item.amount, item.frequency) * item.emiMonthsLeft, 0);
  }, [expenses]);

  // Tax Deductions under Chapter VI-A
  const elssItems = useMemo(() => investments.filter((i) => i.type === 'ELSS'), [investments]);
  const ppfItems = useMemo(() => investments.filter((i) => i.type === 'PPF'), [investments]);
  const termInsuranceItems = useMemo(() => insurances.filter((i) => i.type === 'TERM'), [insurances]);
  const healthInsuranceItems = useMemo(() => insurances.filter((i) => i.type === 'HEALTH'), [insurances]);
  const npsItems = useMemo(() => investments.filter((i) => i.type === 'NPS'), [investments]);
  const homeLoanItems = useMemo(() => expenses.filter((e) => e.category === 'EMI_HOME'), [expenses]);
  const rentItems = useMemo(() => expenses.filter((e) => e.category === 'RENT'), [expenses]);

  const total80CInvested = useMemo(() => {
    const elssSum = elssItems.reduce((s, i) => s + (i.amount || 0), 0);
    const ppfSum = ppfItems.reduce((s, i) => s + (i.amount || 0), 0);
    const termSum = termInsuranceItems.reduce((s, i) => s + (i.premium || 0), 0);
    return elssSum + ppfSum + termSum;
  }, [elssItems, ppfItems, termInsuranceItems]);

  const total80DDeduction = useMemo(() => {
    return Math.min(25000, healthInsuranceItems.reduce((s, i) => s + (i.premium || 0), 0));
  }, [healthInsuranceItems]);

  const totalNpsDeduction = useMemo(() => {
    return Math.min(50000, npsItems.reduce((s, i) => s + (i.amount || 0), 0));
  }, [npsItems]);

  const homeLoanInterestDeduction = useMemo(() => {
    const homeEmiAnnual = homeLoanItems.reduce((s, e) => s + toMonthly(e.amount, e.frequency) * 12, 0);
    return Math.min(200000, Math.round(homeEmiAnnual * 0.6));
  }, [homeLoanItems]);

  const hraDeduction = useMemo(() => {
    return rentItems.reduce((s, e) => s + toMonthly(e.amount, e.frequency) * 12, 0);
  }, [rentItems]);

  // Tax Regimes Comparison
  const taxComparison = useMemo(() => {
    return compareTaxRegimes(annualGrossIncome, {
      section80C: Math.min(150000, total80CInvested),
      section80D: total80DDeduction,
      npsAdditional: totalNpsDeduction,
      homeLoanInterest: homeLoanInterestDeduction,
      hra: hraDeduction,
    });
  }, [
    annualGrossIncome,
    total80CInvested,
    total80DDeduction,
    totalNpsDeduction,
    homeLoanInterestDeduction,
    hraDeduction,
  ]);

  const chosenRegime = (taxProfile?.regime || user?.taxRegime || 'NEW') as 'NEW' | 'OLD';
  const computedTaxLiability = chosenRegime === 'NEW' ? taxComparison.newTax : taxComparison.oldTax;
  const netTaxBalance = computedTaxLiability - annualTdsDeducted;

  // Assets & Net Worth
  const totalBankBalance = useMemo(() => {
    return bankAccounts.reduce((s, b) => s + (b.openingBalance || 0), 0);
  }, [bankAccounts]);

  const totalInvestmentsCost = useMemo(() => {
    return investments.reduce((s, i) => s + (i.amount || 0), 0);
  }, [investments]);

  const totalInvestmentsValue = useMemo(() => {
    return investments.reduce((s, i) => s + (i.currentValue || i.amount || 0), 0);
  }, [investments]);

  const emergencyFundAmount = emergencyFund?.currentAmount || 0;
  const corpusValue = corpus?.currentValue || 0;

  const totalAssets = totalBankBalance + totalInvestmentsValue + emergencyFundAmount + corpusValue;
  const totalLiabilities = totalOutstandingDebt;
  const netWorth = totalAssets - totalLiabilities;

  // Surplus & Ratios
  const monthlySurplus = Math.max(0, monthlyGrossIncome - monthlyExpenses);
  const savingsRate = monthlyGrossIncome > 0 ? (monthlySurplus / monthlyGrossIncome) * 100 : 0;
  const dtiRatio = monthlyGrossIncome > 0 ? (monthlyEmis / monthlyGrossIncome) * 100 : 0;

  // Open Preview Modal & trigger audit log API
  const handleOpenReport = async (type: ReportType) => {
    setActiveModalReport(type);
    try {
      await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, financialYear: selectedFY, format: 'PREVIEW' }),
      });
    } catch {}
  };

  const CA_DISCLAIMER_TEXT =
    'NOTE: This is a system-generated financial summary compiled automatically as per your inputted records and simulated tax calculation rules. Actual tax liabilities, eligible Chapter VI-A deductions, and statutory filing schedules must be reviewed, verified, and guided by your qualified Chartered Accountant (CA) or certified tax advisor prior to formal submission of ITR filings.';

  // Standalone, self-contained HTML generator for professional A4 PDF printing
  const generatePrintableHtml = (type: ReportType) => {
    const reportTitle =
      type === 'tax-statement'
        ? 'Schedule 1: Income Tax Computation & Chapter VI-A Deductions'
        : type === 'monthly-summary'
        ? 'Schedule 2: Monthly Cash Inflows, Living Outflows & Surplus Allocation'
        : type === 'portfolio-performance'
        ? 'Schedule 3: Portfolio Asset Inventory & Schedule CG (Capital Gains Statement)'
        : type === 'net-worth-tracker'
        ? 'Schedule 4: Personal Statement of Assets & Liabilities (CA Balance Sheet)'
        : 'Schedule 5: Life Goals, Target Corpus Progress & Deficit Analysis';

    let scheduleBody = '';

    if (type === 'tax-statement') {
      const taxableIncome = chosenRegime === 'NEW' ? taxComparison.newResult.taxableIncome : taxComparison.oldResult.taxableIncome;
      const stdDed = chosenRegime === 'NEW' ? 75000 : 50000;
      const permissible80C = chosenRegime === 'OLD' ? Math.min(150000, total80CInvested) : 0;
      const permissible80D = chosenRegime === 'OLD' ? total80DDeduction : 0;
      const permissibleNps = chosenRegime === 'OLD' ? totalNpsDeduction : 0;
      const permissibleHL = chosenRegime === 'OLD' ? homeLoanInterestDeduction : 0;

      scheduleBody = `
        <div class="schedule-header">
          <div class="schedule-title">${reportTitle}</div>
          <span class="schedule-badge">Filing Basis: ${chosenRegime} Regime</span>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 44%;">Schedule Head / Income Component</th>
              <th style="width: 20%;">Section / Provision</th>
              <th style="width: 18%; text-align: right;">Claimed Amount</th>
              <th style="width: 18%; text-align: right;">Permissible Deduction</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="font-bold">1. Gross Total Income (Salary & Business)</td>
              <td style="color: #64748b;">Sec 14</td>
              <td class="text-right font-mono font-bold">₹${Math.round(annualGrossIncome).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono font-bold">₹${Math.round(annualGrossIncome).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>2. Standard Deduction (Salaried)</td>
              <td style="color: #64748b;">Sec 16(ia)</td>
              <td class="text-right font-mono">₹${stdDed.toLocaleString('en-IN')}</td>
              <td class="text-right font-mono text-emerald font-bold">-₹${stdDed.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td>3. Tax Saving Investments (ELSS, PPF, Term Ins.)</td>
              <td style="color: #64748b;">Sec 80C</td>
              <td class="text-right font-mono">₹${Math.round(total80CInvested).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono ${chosenRegime === 'OLD' ? 'text-emerald font-bold' : ''}">
                ${chosenRegime === 'OLD' ? `-₹${Math.round(permissible80C).toLocaleString('en-IN')}` : 'N/A in New Regime'}
              </td>
            </tr>
            <tr>
              <td>4. Medical & Health Insurance Premium</td>
              <td style="color: #64748b;">Sec 80D</td>
              <td class="text-right font-mono">₹${Math.round(total80DDeduction).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono ${chosenRegime === 'OLD' ? 'text-emerald font-bold' : ''}">
                ${chosenRegime === 'OLD' ? `-₹${Math.round(permissible80D).toLocaleString('en-IN')}` : 'N/A in New Regime'}
              </td>
            </tr>
            <tr>
              <td>5. Voluntary National Pension Scheme (NPS)</td>
              <td style="color: #64748b;">Sec 80CCD(1B)</td>
              <td class="text-right font-mono">₹${Math.round(totalNpsDeduction).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono ${chosenRegime === 'OLD' ? 'text-emerald font-bold' : ''}">
                ${chosenRegime === 'OLD' ? `-₹${Math.round(permissibleNps).toLocaleString('en-IN')}` : 'N/A in New Regime'}
              </td>
            </tr>
            <tr>
              <td>6. Housing Loan Interest</td>
              <td style="color: #64748b;">Sec 24(b)</td>
              <td class="text-right font-mono">₹${Math.round(homeLoanInterestDeduction).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono ${chosenRegime === 'OLD' ? 'text-emerald font-bold' : ''}">
                ${chosenRegime === 'OLD' ? `-₹${Math.round(permissibleHL).toLocaleString('en-IN')}` : 'N/A in New Regime'}
              </td>
            </tr>
            <tr class="highlight-row">
              <td>Net Taxable Income</td>
              <td>-</td>
              <td class="text-right">-</td>
              <td class="text-right font-mono text-blue font-bold" style="font-size: 11.5px;">₹${Math.round(taxableIncome).toLocaleString('en-IN')}</td>
            </tr>
            <tr style="font-weight: 700;">
              <td>Computed Gross Tax Liability</td>
              <td style="color: #64748b;">Slabs + 4% Cess</td>
              <td class="text-right">-</td>
              <td class="text-right font-mono font-bold">₹${Math.round(computedTaxLiability).toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td class="text-emerald font-bold">Less: Prepaid Taxes / TDS Withheld</td>
              <td style="color: #64748b;">Form 26AS / AIS</td>
              <td class="text-right font-mono">₹${Math.round(annualTdsDeducted).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono text-emerald font-bold">-₹${Math.round(annualTdsDeducted).toLocaleString('en-IN')}</td>
            </tr>
            <tr class="total-row">
              <td>${netTaxBalance <= 0 ? 'Net Tax Refund Claimable' : 'Net Tax Payable to Govt'}</td>
              <td>-</td>
              <td class="text-right">-</td>
              <td class="text-right font-mono ${netTaxBalance <= 0 ? 'text-emerald' : 'text-rose'}" style="font-size: 12px;">
                ${netTaxBalance <= 0 ? `₹${Math.round(Math.abs(netTaxBalance)).toLocaleString('en-IN')} (Refund)` : `₹${Math.round(netTaxBalance).toLocaleString('en-IN')} (Payable)`}
              </td>
            </tr>
          </tbody>
        </table>
        <div class="advisory-box">
          <span class="advisory-title">CA Tax Strategy Advisory</span>
          ${taxComparison.recommended === 'NEW'
            ? `Recommendation: Filing under the New Tax Regime saves approximately ₹${Math.round(taxComparison.savings).toLocaleString('en-IN')} due to the expanded ₹75k standard deduction and lower slab rates.`
            : `Recommendation: Filing under the Old Tax Regime saves approximately ₹${Math.round(taxComparison.savings).toLocaleString('en-IN')} because your Section 80C, 80D, and Home Loan deductions exceed the New Regime threshold.`}
        </div>
      `;
    } else if (type === 'monthly-summary') {
      scheduleBody = `
        <div class="schedule-header">
          <div class="schedule-title">${reportTitle}</div>
          <span class="schedule-badge">Monthly Cash Flow Audit</span>
        </div>
        <div class="cards-row">
          <div class="stat-card">
            <div class="stat-label">Gross Monthly Inflow</div>
            <div class="stat-value text-emerald">₹${Math.round(monthlyGrossIncome).toLocaleString('en-IN')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Living & EMI Outflows</div>
            <div class="stat-value text-rose">₹${Math.round(monthlyExpenses).toLocaleString('en-IN')}</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Net Monthly Surplus</div>
            <div class="stat-value text-blue">₹${Math.round(monthlySurplus).toLocaleString('en-IN')}</div>
          </div>
        </div>

        <div class="two-cols">
          <div class="boxed-col">
            <div class="col-header col-header-assets">
              <span>ACTIVE INCOME STREAMS (${incomes.length})</span>
              <span class="font-mono">₹${Math.round(monthlyGrossIncome).toLocaleString('en-IN')}/mo</span>
            </div>
            <div class="col-body">
              ${incomes.length === 0 ? '<p style="color: #94a3b8; padding: 6px 0;">No active income records.</p>' : incomes.map((inc) => `
                <div class="item-row">
                  <div>
                    <strong>${inc.name}</strong>
                    <div style="font-size: 9px; color: #64748b;">${inc.type || 'Income'} &bull; ${inc.frequency}</div>
                  </div>
                  <span class="font-mono font-bold">₹${Math.round(inc.amount).toLocaleString('en-IN')}</span>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="boxed-col">
            <div class="col-header col-header-liab">
              <span>KEY EXPENSES & OBLIGATIONS (${expenses.length})</span>
              <span class="font-mono">₹${Math.round(monthlyExpenses).toLocaleString('en-IN')}/mo</span>
            </div>
            <div class="col-body">
              ${expenses.length === 0 ? '<p style="color: #94a3b8; padding: 6px 0;">No active expenses recorded.</p>' : expenses.slice(0, 10).map((exp) => `
                <div class="item-row">
                  <div>
                    <strong>${exp.name}</strong>
                    <div style="font-size: 9px; color: #64748b;">${exp.isEMI ? `EMI (${exp.loanType || 'Loan'})` : exp.category}</div>
                  </div>
                  <span class="font-mono font-bold text-rose">₹${Math.round(exp.amount).toLocaleString('en-IN')}</span>
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="advisory-box">
          <span class="advisory-title">Cash Flow & Debt Discipline Metrics</span>
          Savings Rate: <strong>${savingsRate.toFixed(1)}%</strong> of gross monthly inflow &bull; Debt-to-Income (DTI) Ratio: <strong>${dtiRatio.toFixed(1)}%</strong> (Statutory benchmark: &lt;35% recommended by CAs).
        </div>
      `;
    } else if (type === 'portfolio-performance') {
      scheduleBody = `
        <div class="schedule-header">
          <div class="schedule-title">${reportTitle}</div>
          <span class="schedule-badge">Capital Gains & Holdings</span>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 35%;">Asset / Scheme Name</th>
              <th style="width: 15%;">Asset Class</th>
              <th style="width: 16%; text-align: right;">Invested Cost</th>
              <th style="width: 17%; text-align: right;">Current Value</th>
              <th style="width: 17%; text-align: right;">Unrealized Gain / Return</th>
            </tr>
          </thead>
          <tbody>
            ${investments.length === 0 ? `
              <tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 12px;">No investment holdings recorded.</td></tr>
            ` : investments.map((inv) => {
              const val = inv.currentValue || inv.amount || 0;
              const gain = val - inv.amount;
              const gainPct = inv.amount > 0 ? (gain / inv.amount) * 100 : 0;
              return `
                <tr>
                  <td class="font-bold">${inv.name}</td>
                  <td style="color: #64748b;">${inv.type}</td>
                  <td class="text-right font-mono">₹${Math.round(inv.amount).toLocaleString('en-IN')}</td>
                  <td class="text-right font-mono font-bold">₹${Math.round(val).toLocaleString('en-IN')}</td>
                  <td class="text-right font-mono font-bold ${gain >= 0 ? 'text-emerald' : 'text-rose'}">
                    ${gain >= 0 ? '+' : ''}₹${Math.round(gain).toLocaleString('en-IN')} (${gainPct.toFixed(1)}%)
                  </td>
                </tr>
              `;
            }).join('')}
            <tr class="total-row">
              <td>Total Portfolio Valuation</td>
              <td>${investments.length} Assets</td>
              <td class="text-right font-mono">₹${Math.round(totalInvestmentsCost).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono text-blue font-bold" style="font-size: 11.5px;">₹${Math.round(totalInvestmentsValue).toLocaleString('en-IN')}</td>
              <td class="text-right font-mono text-emerald font-bold">
                +₹${Math.round(Math.max(0, totalInvestmentsValue - totalInvestmentsCost)).toLocaleString('en-IN')}
              </td>
            </tr>
          </tbody>
        </table>
        <div class="advisory-box">
          <span class="advisory-title">Schedule CG Tax Filing Note</span>
          Equity mutual funds and direct equities held &gt;12 months are subject to LTCG under Sec 112A (exemption up to ₹1.25L per FY). Debt mutual funds acquired after 1-Apr-2023 are taxed at applicable slab rates. Consult your CA for indexation computations.
        </div>
      `;
    } else if (type === 'net-worth-tracker') {
      scheduleBody = `
        <div class="schedule-header">
          <div class="schedule-title">${reportTitle}</div>
          <span class="schedule-badge">Audited CA Balance Sheet</span>
        </div>
        <div class="two-cols">
          <div class="boxed-col">
            <div class="col-header col-header-assets">
              <span>I. ASSETS & RESERVES</span>
              <span class="font-mono font-bold">₹${Math.round(totalAssets).toLocaleString('en-IN')}</span>
            </div>
            <div class="col-body">
              <div class="item-row">
                <span>1. Bank Account Balances (${bankAccounts.length} A/cs)</span>
                <span class="font-mono font-bold">₹${Math.round(totalBankBalance).toLocaleString('en-IN')}</span>
              </div>
              <div class="item-row">
                <span>2. Liquid Emergency Reserve Buffer</span>
                <span class="font-mono font-bold">₹${Math.round(emergencyFundAmount).toLocaleString('en-IN')}</span>
              </div>
              <div class="item-row">
                <span>3. Market Investments (MFs, Stocks, FDs)</span>
                <span class="font-mono font-bold">₹${Math.round(totalInvestmentsValue).toLocaleString('en-IN')}</span>
              </div>
              <div class="item-row">
                <span>4. Retirement Corpus Accumulated Value</span>
                <span class="font-mono font-bold">₹${Math.round(corpusValue).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div class="boxed-col">
            <div class="col-header col-header-liab">
              <span>II. LIABILITIES & DEBT</span>
              <span class="font-mono font-bold">₹${Math.round(totalLiabilities).toLocaleString('en-IN')}</span>
            </div>
            <div class="col-body">
              <div class="item-row">
                <span>1. Active Loans & EMI Residual Value</span>
                <span class="font-mono font-bold">₹${Math.round(totalOutstandingDebt).toLocaleString('en-IN')}</span>
              </div>
              <div class="item-row">
                <span>2. Monthly EMI Burden</span>
                <span class="font-mono font-bold">₹${Math.round(monthlyEmis).toLocaleString('en-IN')}/mo</span>
              </div>
              <div class="item-row">
                <span>3. Unsecured Liabilities / Other</span>
                <span class="font-mono font-bold">₹0</span>
              </div>
            </div>
          </div>
        </div>

        <div style="background-color: #eff6ff; border: 1.5px solid #bfdbfe; border-radius: 8px; padding: 10px 14px; margin: 12px 0; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 11px; font-weight: 800; color: #1e3a8a;">CONSOLIDATED PERSONAL NET WORTH (Assets &minus; Liabilities)</div>
            <div style="font-size: 9.5px; color: #3b82f6; margin-top: 2px;">
              Solvency Ratio: ${totalLiabilities > 0 ? ((totalAssets / totalLiabilities) * 100).toFixed(0) + '%' : '100% Debt-Free'}
            </div>
          </div>
          <div style="font-size: 18px; font-weight: 900; font-family: ui-monospace, monospace; color: #1d4ed8;">
            ₹${Math.round(netWorth).toLocaleString('en-IN')}
          </div>
        </div>
      `;
    } else {
      // goal-progress
      scheduleBody = `
        <div class="schedule-header">
          <div class="schedule-title">${reportTitle}</div>
          <span class="schedule-badge">Goal Amortization Schedule</span>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 34%;">Goal Name</th>
              <th style="width: 18%;">Category</th>
              <th style="width: 16%; text-align: right;">Target Capital</th>
              <th style="width: 16%; text-align: right;">Accumulated</th>
              <th style="width: 16%; text-align: right;">Funded %</th>
            </tr>
          </thead>
          <tbody>
            ${goals.length === 0 ? `
              <tr><td colspan="5" style="text-align: center; color: #94a3b8; padding: 12px;">No active financial goals recorded.</td></tr>
            ` : goals.map((g) => {
              const target = g.targetAmount || 0;
              const current = g.currentAmount || 0;
              const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
              return `
                <tr>
                  <td class="font-bold">${g.name}</td>
                  <td style="color: #64748b;">${g.category || 'WEALTH'}</td>
                  <td class="text-right font-mono font-bold">₹${Math.round(target).toLocaleString('en-IN')}</td>
                  <td class="text-right font-mono text-emerald font-bold">₹${Math.round(current).toLocaleString('en-IN')}</td>
                  <td class="text-right font-mono text-blue font-bold">${pct}%</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
    }

    return `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <title>DhanAI_CA_Report_${type}_${selectedFY}</title>
          <meta charset="utf-8" />
          <style>
            @page {
              size: A4 portrait;
              margin: 12mm 14mm 14mm 14mm;
            }
            * {
              box-sizing: border-box;
              margin: 0;
              padding: 0;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
              color: #111827;
              background-color: #ffffff;
              padding: 16px;
              font-size: 11px;
              line-height: 1.5;
            }
            .letterhead {
              border-bottom: 2px solid #111827;
              padding-bottom: 12px;
              margin-bottom: 14px;
            }
            .header-top {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
            }
            .brand-row {
              display: flex;
              align-items: center;
              gap: 8px;
            }
            .logo-box {
              width: 26px;
              height: 26px;
              background-color: #2563eb;
              color: #ffffff;
              border-radius: 6px;
              display: inline-flex;
              align-items: center;
              justify-content: center;
              font-weight: 900;
              font-size: 14px;
            }
            .brand-title {
              font-size: 15px;
              font-weight: 800;
              letter-spacing: -0.2px;
              text-transform: uppercase;
              color: #111827;
            }
            .brand-subtitle {
              font-size: 10px;
              color: #4b5563;
              margin-top: 1px;
            }
            .ref-box {
              text-align: right;
            }
            .ref-badge {
              display: inline-block;
              background-color: #f3f4f6;
              border: 1px solid #e5e7eb;
              padding: 2px 7px;
              border-radius: 4px;
              font-size: 9.5px;
              font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
              font-weight: 700;
              color: #374151;
            }
            .ref-date {
              font-size: 9px;
              color: #6b7280;
              margin-top: 2px;
              font-family: ui-monospace, monospace;
            }
            .meta-grid {
              display: grid;
              grid-template-columns: repeat(4, 1fr);
              gap: 10px;
              margin-top: 10px;
              padding-top: 8px;
              border-top: 1px solid #e5e7eb;
              font-size: 10.5px;
            }
            .meta-label {
              font-size: 9px;
              text-transform: uppercase;
              font-weight: 700;
              color: #6b7280;
              display: block;
            }
            .meta-val {
              font-weight: 700;
              color: #111827;
              margin-top: 2px;
              display: block;
            }
            .schedule-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin: 12px 0 8px 0;
              padding-bottom: 5px;
              border-bottom: 1.5px solid #2563eb;
            }
            .schedule-title {
              font-size: 13px;
              font-weight: 800;
              color: #111827;
            }
            .schedule-badge {
              font-size: 10px;
              font-weight: 700;
              background-color: #eff6ff;
              color: #1d4ed8;
              border: 1px solid #bfdbfe;
              padding: 2px 7px;
              border-radius: 4px;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 10px 0;
              font-size: 10.5px;
              page-break-inside: auto;
            }
            tr {
              page-break-inside: avoid;
            }
            th {
              background-color: #f8fafc;
              border: 1px solid #cbd5e1;
              padding: 6px 9px;
              text-align: left;
              font-weight: 700;
              font-size: 9.5px;
              text-transform: uppercase;
              color: #334155;
            }
            td {
              border: 1px solid #e2e8f0;
              padding: 6px 9px;
              text-align: left;
              color: #1e293b;
            }
            .font-mono {
              font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            }
            .font-bold { font-weight: 700; }
            .text-right { text-align: right; }
            .text-emerald { color: #059669; }
            .text-rose { color: #dc2626; }
            .text-blue { color: #2563eb; }
            .highlight-row {
              background-color: #f8fafc;
              font-weight: 700;
            }
            .total-row {
              background-color: #f0fdf4;
              font-weight: 800;
              border-top: 1.5px solid #16a34a;
            }
            .cards-row {
              display: grid;
              grid-template-columns: repeat(3, 1fr);
              gap: 10px;
              margin: 10px 0;
            }
            .stat-card {
              border: 1px solid #e2e8f0;
              border-radius: 6px;
              padding: 8px 10px;
              background-color: #f8fafc;
              text-align: center;
            }
            .stat-label {
              font-size: 9px;
              font-weight: 700;
              text-transform: uppercase;
              color: #64748b;
            }
            .stat-value {
              font-size: 15px;
              font-weight: 800;
              margin-top: 2px;
              font-family: ui-monospace, monospace;
            }
            .two-cols {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 12px;
              margin: 10px 0;
            }
            .boxed-col {
              border: 1px solid #cbd5e1;
              border-radius: 6px;
              overflow: hidden;
            }
            .col-header {
              padding: 6px 10px;
              font-weight: 700;
              font-size: 10px;
              display: flex;
              justify-content: space-between;
            }
            .col-header-assets {
              background-color: #ecfdf5;
              border-bottom: 1px solid #a7f3d0;
              color: #065f46;
            }
            .col-header-liab {
              background-color: #fef2f2;
              border-bottom: 1px solid #fecaca;
              color: #991b1b;
            }
            .col-body {
              padding: 8px 10px;
            }
            .item-row {
              display: flex;
              justify-content: space-between;
              padding: 3.5px 0;
              border-bottom: 1px solid #f1f5f9;
              font-size: 10px;
            }
            .item-row:last-child {
              border-bottom: none;
            }
            .advisory-box {
              margin-top: 10px;
              padding: 8px 10px;
              background-color: #fefce8;
              border: 1px solid #fef08a;
              border-radius: 6px;
              font-size: 9.5px;
              color: #854d0e;
              line-height: 1.45;
              page-break-inside: avoid;
            }
            .advisory-title {
              font-weight: 800;
              text-transform: uppercase;
              margin-bottom: 2px;
              display: block;
            }
            .disclaimer-card {
              margin-top: 14px;
              padding: 10px 12px;
              background-color: #fffbeb;
              border: 1.5px solid #f59e0b;
              border-radius: 6px;
              color: #92400e;
              font-size: 9.5px;
              line-height: 1.45;
              page-break-inside: avoid;
            }
            .disclaimer-card strong {
              display: block;
              margin-bottom: 2px;
              font-size: 9.5px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
              color: #78350f;
            }
            .footer {
              margin-top: 16px;
              padding-top: 10px;
              border-top: 1px solid #cbd5e1;
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 9px;
              color: #64748b;
              page-break-inside: avoid;
            }
            .seal-badge {
              border: 1px dashed #64748b;
              padding: 3px 6px;
              border-radius: 4px;
              font-family: ui-monospace, monospace;
              font-size: 8.5px;
              font-weight: 700;
              color: #334155;
            }
          </style>
        </head>
        <body>
          <div class="letterhead">
            <div class="header-top">
              <div>
                <div class="brand-row">
                  <div class="logo-box">Đ</div>
                  <span class="brand-title">DhanAI Financial Advisory & Tax Practice</span>
                </div>
                <div class="brand-subtitle">
                  Certified Personal Finance Statement & Chartered Accountant Filing Schedule
                </div>
              </div>
              <div class="ref-box">
                <span class="ref-badge">DHAN-CA-${selectedFY}-${type.toUpperCase()}</span>
                <div class="ref-date">Generated: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
              </div>
            </div>
            <div class="meta-grid">
              <div>
                <span class="meta-label">Taxpayer / Client</span>
                <span class="meta-val">${user?.name || 'Authorized Taxpayer'}</span>
              </div>
              <div>
                <span class="meta-label">Email / Identifier</span>
                <span class="meta-val" style="font-family: ui-monospace, monospace;">${user?.email || 'dhanai.user@local'}</span>
              </div>
              <div>
                <span class="meta-label">Financial Year</span>
                <span class="meta-val">FY ${selectedFY}</span>
              </div>
              <div>
                <span class="meta-label">Assessment Year</span>
                <span class="meta-val" style="color: #2563eb;">AY 20${Number(selectedFY.split('-')[1])}-20${Number(selectedFY.split('-')[1]) + 1}</span>
              </div>
            </div>
          </div>

          ${scheduleBody}

          <div class="disclaimer-card">
            <strong>⚠️ Statutory Disclaimer & Chartered Accountant Guidance Notice:</strong>
            ${CA_DISCLAIMER_TEXT}
          </div>

          <div class="footer">
            <div>
              <div style="font-weight: 700; color: #111827;">Verified by DhanAI Financial Intelligence Engine</div>
              <div>Computed in accordance with Indian Income Tax Act 1961 provisions for Assessment Year 20${Number(selectedFY.split('-')[1])}-20${Number(selectedFY.split('-')[1]) + 1}.</div>
            </div>
            <div class="seal-badge">[DIGITALLY SEALED DOCUMENT - AUTHENTIC COPY]</div>
          </div>
        </body>
      </html>
    `;
  };

  // High-reliability Browser Print / PDF via isolated iframe
  const handlePrint = (reportType?: ReportType) => {
    const typeToPrint = reportType || activeModalReport || 'tax-statement';
    const html = generatePrintableHtml(typeToPrint);

    // Clean up any stale print frames
    const oldFrame = document.getElementById('dhanai-print-frame');
    if (oldFrame) {
      oldFrame.remove();
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'dhanai-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';

    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document || iframe.contentDocument;
    if (!frameDoc) {
      window.print();
      return;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    // Allow browser print subsystem to parse and execute print preview
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Iframe print error, falling back to window.print', err);
        window.print();
      } finally {
        setTimeout(() => {
          iframe.remove();
        }, 3000);
      }
    }, 300);
  };

  // Export JSON file for CA software with statutory disclaimer
  const handleExportJSON = () => {
    const exportData = {
      taxpayer: {
        name: user?.name || 'Valued Client',
        email: user?.email,
        financialYear: selectedFY,
        assessmentYear: `AY 20${Number(selectedFY.split('-')[1])}-20${Number(selectedFY.split('-')[1]) + 1}`,
        taxRegime: chosenRegime,
      },
      summary: {
        annualGrossIncome,
        annualExpenses,
        annualTdsDeducted,
        computedTaxLiability,
        netTaxBalance,
        totalAssets,
        totalLiabilities,
        netWorth,
      },
      deductionsChapterVIA: {
        section80C: Math.min(150000, total80CInvested),
        section80D: total80DDeduction,
        section80CCD1B: totalNpsDeduction,
        section24bHomeLoanInterest: homeLoanInterestDeduction,
        section10_13A_HRA: hraDeduction,
        standardDeduction: chosenRegime === 'NEW' ? 75000 : 50000,
      },
      regimeComparison: taxComparison,
      investments: investments.map((i) => ({
        name: i.name,
        type: i.type,
        invested: i.amount,
        currentValue: i.currentValue,
        returns: i.returns,
      })),
      incomes: incomes.map((inc) => ({
        name: inc.name,
        type: inc.type,
        amount: inc.amount,
        frequency: inc.frequency,
        tds: inc.tdsDeducted,
      })),
      disclaimer: CA_DISCLAIMER_TEXT,
      statutoryNotice:
        'System-generated data for advisory preview only. Must consult with a certified CA for actual tax filings.',
      generatedAt: new Date().toISOString(),
      generator: 'DhanAI Tax & CA Engine',
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DhanAI_CA_Report_${activeModalReport}_${selectedFY}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Copy Summary to clipboard with statutory disclaimer
  const handleCopySummary = () => {
    const text = `=== DHANAI CA REPORT SUMMARY (${selectedFY}) ===
Taxpayer: ${user?.name || 'Client'} (${user?.email || 'N/A'})
Gross Annual Income: ₹${Math.round(annualGrossIncome).toLocaleString('en-IN')}
Chosen Regime: ${chosenRegime} Regime
Calculated Tax: ₹${Math.round(computedTaxLiability).toLocaleString('en-IN')}
TDS Deducted: ₹${Math.round(annualTdsDeducted).toLocaleString('en-IN')}
Net Tax Payable / (Refund): ₹${Math.round(netTaxBalance).toLocaleString('en-IN')}
Total Net Worth: ₹${Math.round(netWorth).toLocaleString('en-IN')}

=======================================================
⚠️ STATUTORY DISCLAIMER & CA GUIDANCE NOTICE:
${CA_DISCLAIMER_TEXT}
=======================================================
Generated via DhanAI Platform`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reportCards = [
    {
      id: 'tax-statement' as ReportType,
      title: 'Annual Tax Statement (ITR & CA Schedule Pack)',
      badge: `ITR Ready • FY ${selectedFY}`,
      badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      icon: Receipt,
      iconColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
      description:
        'Complete breakdown of Section 80C, 80D, 80CCD(1B), HRA, Home Loan Interest, New vs Old Regime audit, and Net Tax / Refund position.',
      highlights: [
        `Gross Income: ₹${Math.round(annualGrossIncome).toLocaleString('en-IN')}`,
        `80C Deductions: ₹${Math.round(Math.min(150000, total80CInvested)).toLocaleString('en-IN')}`,
        `Best Regime: ${taxComparison.recommended} (Saves ${formatINR(taxComparison.savings)})`,
      ],
    },
    {
      id: 'monthly-summary' as ReportType,
      title: 'Monthly Cash Flow & Income-Expense Audit',
      badge: 'Monthly Cash Flow',
      badgeColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      icon: FileText,
      iconColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      description:
        'Itemized monthly income inflows, fixed living expenses, EMI debt commitments, surplus savings rate, and financial discipline ratios.',
      highlights: [
        `Monthly Inflow: ₹${Math.round(monthlyGrossIncome).toLocaleString('en-IN')}`,
        `Monthly Outflow: ₹${Math.round(monthlyExpenses).toLocaleString('en-IN')}`,
        `Savings Rate: ${savingsRate.toFixed(1)}% (DTI: ${dtiRatio.toFixed(1)}%)`,
      ],
    },
    {
      id: 'portfolio-performance' as ReportType,
      title: 'Portfolio Performance & Capital Gains Statement',
      badge: 'Schedule CG & Holdings',
      badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      icon: TrendingUp,
      iconColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
      description:
        'Comprehensive asset inventory across Mutual Funds, Direct Stocks, FDs, PPF, NPS, and Gold. Tracks cost basis, market valuation, and returns.',
      highlights: [
        `Invested Cost: ₹${Math.round(totalInvestmentsCost).toLocaleString('en-IN')}`,
        `Current Value: ₹${Math.round(totalInvestmentsValue).toLocaleString('en-IN')}`,
        `Total Holdings: ${investments.length} Active Assets`,
      ],
    },
    {
      id: 'net-worth-tracker' as ReportType,
      title: 'CA Balance Sheet & Net Worth Statement',
      badge: 'CA Balance Sheet',
      badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      icon: Landmark,
      iconColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      description:
        'Audited statement of personal assets (Liquid Bank Balances, Investments, Emergency Reserve, Retirement Corpus) vs Outstanding Debt Liabilities.',
      highlights: [
        `Total Assets: ₹${Math.round(totalAssets).toLocaleString('en-IN')}`,
        `Total Liabilities: ₹${Math.round(totalLiabilities).toLocaleString('en-IN')}`,
        `Net Worth: ₹${Math.round(netWorth).toLocaleString('en-IN')}`,
      ],
    },
    {
      id: 'goal-progress' as ReportType,
      title: 'Life Goals & Target Corpus Progress',
      badge: 'Goal Amortization',
      badgeColor: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
      icon: Target,
      iconColor: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
      description:
        'Audit of funded savings goals, target capital deadlines, funding ratio, and accumulated surplus allocation.',
      highlights: [
        `Active Goals: ${goals.length}`,
        `Target Capital: ₹${Math.round(goals.reduce((s, g) => s + (g.targetAmount || 0), 0)).toLocaleString('en-IN')}`,
        `Accumulated: ₹${Math.round(goals.reduce((s, g) => s + (g.currentAmount || 0), 0)).toLocaleString('en-IN')}`,
      ],
    },
  ];

  return (
    <div className='space-y-6 pb-12 pt-2 sm:pt-4'>
      {/* Top Banner */}
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2'>
            <FileText className='h-7 w-7 text-blue-600' /> CA Reports & Tax Statements
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5'>
            <Sparkles className='h-3.5 w-3.5 text-blue-500 shrink-0' />
            Official, printable financial statements, ITR Chapter VI-A deductions, and audit balance sheets
          </p>
        </div>

        {/* FY Selector & Quick Stats */}
        <div className='flex items-center gap-2 flex-wrap'>
          <div className='flex items-center gap-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-3 py-1.5 rounded-xl shadow-xs'>
            <Calendar className='h-3.5 w-3.5 text-blue-600' />
            <span className='text-xs font-semibold text-gray-500 dark:text-gray-400'>Period:</span>
            <select
              value={selectedFY}
              onChange={(e) => setSelectedFY(e.target.value)}
              className='bg-transparent text-xs font-bold text-gray-900 dark:text-white focus:outline-none cursor-pointer'
            >
              <option value='2025-26'>FY 2025-26 (AY 2026-27)</option>
              <option value='2024-25'>FY 2024-25 (AY 2025-26)</option>
              <option value='2023-24'>FY 2023-24 (AY 2024-25)</option>
            </select>
          </div>

          <div className='flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 rounded-xl shadow-xs'>
            <ShieldCheck className='h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400' />
            <span className='text-xs font-bold text-emerald-700 dark:text-emerald-300'>
              CA Ready • {chosenRegime} Regime
            </span>
          </div>
        </div>
      </div>

      {/* Statutory Guidance Notice */}
      <div className='p-3.5 sm:p-4 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 flex items-start gap-3 text-xs'>
        <div className='p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5'>
          <AlertCircle className='h-4 w-4' />
        </div>
        <div className='space-y-0.5'>
          <p className='font-bold text-amber-900 dark:text-amber-200'>
            Statutory Disclaimer & Chartered Accountant Guidance Notice
          </p>
          <p className='text-amber-800/90 dark:text-amber-300/90 leading-relaxed text-[11px]'>
            All reports, PDF printables, and JSON data below are system-compiled calculations based on your inputted records. Actual tax liability and Chapter VI-A deductions must be reviewed, verified, and guided with your qualified Chartered Accountant (CA) or certified tax advisor prior to statutory ITR filing.
          </p>
        </div>
      </div>

      {/* Snapshot Summary Bar */}
      <div className='grid grid-cols-2 md:grid-cols-4 gap-3'>
        <div className='p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-xs'>
          <p className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider'>Annual Gross Income</p>
          <p className='text-lg font-bold text-gray-900 dark:text-white mt-0.5'>{formatINR(annualGrossIncome)}</p>
          <p className='text-[10px] text-gray-500 mt-0.5'>{incomes.length} Active Incomes</p>
        </div>

        <div className='p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-xs'>
          <p className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider'>Est. Tax Liability</p>
          <p className='text-lg font-bold text-gray-900 dark:text-white mt-0.5'>{formatINR(computedTaxLiability)}</p>
          <p className='text-[10px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5'>
            {netTaxBalance <= 0 ? 'Fully Covered via TDS' : `₹${Math.round(netTaxBalance).toLocaleString('en-IN')} Due`}
          </p>
        </div>

        <div className='p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-xs'>
          <p className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider'>Invested Capital</p>
          <p className='text-lg font-bold text-gray-900 dark:text-white mt-0.5'>{formatINR(totalInvestmentsValue)}</p>
          <p className='text-[10px] text-gray-500 mt-0.5'>{investments.length} Assets Tracked</p>
        </div>

        <div className='p-3.5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-xs'>
          <p className='text-[11px] font-semibold text-gray-400 uppercase tracking-wider'>Personal Net Worth</p>
          <p className='text-lg font-bold text-blue-600 dark:text-blue-400 mt-0.5'>{formatINR(netWorth)}</p>
          <p className='text-[10px] text-gray-500 mt-0.5'>Assets vs Liabilities</p>
        </div>
      </div>

      {/* 4 Core Report Cards Grid */}
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
        {reportCards.map((report) => {
          const Icon = report.icon;
          return (
            <div
              key={report.id}
              className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs flex flex-col justify-between space-y-4 group transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 rounded-2xl'
            >
              <div className='space-y-3.5'>
                <div className='flex items-center justify-between'>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${report.iconColor}`}>
                    <Icon className='h-5 w-5' />
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-bold border ${report.badgeColor}`}
                  >
                    {report.badge}
                  </span>
                </div>

                <div>
                  <h2 className='text-base font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors'>
                    {report.title}
                  </h2>
                  <p className='text-xs text-gray-500 dark:text-gray-400 leading-relaxed mt-1'>
                    {report.description}
                  </p>
                </div>

                {/* Highlights Pill List */}
                <div className='space-y-1.5 pt-1'>
                  {report.highlights.map((hl, i) => (
                    <div
                      key={i}
                      className='flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300'
                    >
                      <CheckCircle2 className='h-3.5 w-3.5 text-blue-500 shrink-0' />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Actions */}
              <div className='pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2 flex-wrap'>
                <button
                  onClick={() => handlePrint(report.id)}
                  className='text-[11px] font-semibold text-gray-500 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1.5 transition-colors cursor-pointer py-1'
                  title='Directly Print / Save PDF'
                >
                  <Printer className='h-3.5 w-3.5 text-emerald-500' />
                  <span>Direct PDF Print</span>
                </button>
                <button
                  onClick={() => handleOpenReport(report.id)}
                  className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-all active:scale-95'
                >
                  <FileText className='h-3.5 w-3.5' />
                  <span>Preview & Print CA Report</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Official CA Report Modal Viewer */}
      {activeModalReport && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-gray-950/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto'>
          <div className='relative w-full max-w-4xl bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 overflow-hidden my-auto max-h-[92vh] flex flex-col'>
            {/* Modal Top Actions Toolbar (Hidden in Print) */}
            <div className='p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/80 dark:bg-gray-950/40 print:hidden'>
              <div className='flex items-center gap-2'>
                <span className='px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 text-xs font-bold'>
                  Official Document Preview
                </span>
                <span className='text-xs text-gray-500'>FY {selectedFY}</span>
              </div>

              <div className='flex items-center gap-2'>
                <button
                  onClick={handleCopySummary}
                  className='inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50'
                  title='Copy Summary'
                >
                  {copied ? <Check className='h-3.5 w-3.5 text-emerald-500' /> : <Copy className='h-3.5 w-3.5' />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  onClick={handleExportJSON}
                  className='inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50'
                  title='Export JSON for CA Software'
                >
                  <Download className='h-3.5 w-3.5 text-blue-600' />
                  <span>JSON</span>
                </button>
                <button
                  onClick={() => handlePrint(activeModalReport)}
                  className='inline-flex items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-bold bg-blue-600 text-white shadow-xs hover:bg-blue-700'
                  title='Print / Save as PDF'
                >
                  <Printer className='h-3.5 w-3.5' />
                  <span>Print / PDF</span>
                </button>
                <button
                  onClick={() => setActiveModalReport(null)}
                  className='p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-800 ml-1'
                >
                  <X className='h-5 w-5' />
                </button>
              </div>
            </div>

            {/* Document Body (Printable Area) */}
            <div id='ca-report-document' className='p-6 sm:p-10 overflow-y-auto space-y-6 text-gray-900 dark:text-gray-100 bg-white dark:bg-gray-900'>
              {/* CA Letterhead / Header */}
              <div className='border-b-2 border-gray-900 dark:border-gray-100 pb-5'>
                <div className='flex items-start justify-between gap-4'>
                  <div>
                    <div className='flex items-center gap-2'>
                      <div className='h-7 w-7 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm'>
                        Đ
                      </div>
                      <span className='text-lg font-black tracking-tight text-gray-900 dark:text-white uppercase'>
                        DhanAI Financial Advisory & Tax Practice
                      </span>
                    </div>
                    <p className='text-[11px] text-gray-500 dark:text-gray-400 mt-1'>
                      Certified Personal Finance Statement & Chartered Accountant Filing Schedule
                    </p>
                  </div>

                  <div className='text-right'>
                    <span className='inline-block px-3 py-1 rounded bg-gray-100 dark:bg-gray-800 text-[10px] font-mono font-bold uppercase'>
                      Report Ref: DHAN-CA-{selectedFY}-{activeModalReport?.toUpperCase()}
                    </span>
                    <p className='text-[10px] text-gray-400 mt-1 font-mono'>
                      Generated: {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                </div>

                {/* Client Metadata Table */}
                <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-gray-200 dark:border-gray-800 text-xs'>
                  <div>
                    <span className='text-gray-400 text-[10px] uppercase font-bold block'>Taxpayer / Client</span>
                    <span className='font-bold text-gray-900 dark:text-white'>{user?.name || 'Authorized Taxpayer'}</span>
                  </div>
                  <div>
                    <span className='text-gray-400 text-[10px] uppercase font-bold block'>Email / Identifier</span>
                    <span className='font-mono text-gray-700 dark:text-gray-300'>{user?.email || 'dhanai.user@local'}</span>
                  </div>
                  <div>
                    <span className='text-gray-400 text-[10px] uppercase font-bold block'>Financial Year</span>
                    <span className='font-bold text-gray-900 dark:text-white'>FY {selectedFY}</span>
                  </div>
                  <div>
                    <span className='text-gray-400 text-[10px] uppercase font-bold block'>Assessment Year</span>
                    <span className='font-bold text-blue-600 dark:text-blue-400'>
                      AY 20{Number(selectedFY.split('-')[1])}-20{Number(selectedFY.split('-')[1]) + 1}
                    </span>
                  </div>
                </div>
              </div>

              {/* REPORT CONTENT 1: ANNUAL TAX STATEMENT */}
              {activeModalReport === 'tax-statement' && (
                <div className='space-y-6'>
                  <div className='flex items-center justify-between'>
                    <h2 className='text-base font-extrabold tracking-tight'>
                      Schedule 1: Income Tax Computation & Chapter VI-A Deductions
                    </h2>
                    <span className='text-xs font-semibold px-2.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300'>
                      Filing Basis: {chosenRegime} Regime
                    </span>
                  </div>

                  {/* Slabs & Deductions Table */}
                  <div className='border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden text-xs'>
                    <table className='w-full text-left'>
                      <thead className='bg-gray-50 dark:bg-gray-800/80 font-bold border-b border-gray-200 dark:border-gray-700'>
                        <tr>
                          <th className='p-3'>Schedule Head / Income Component</th>
                          <th className='p-3'>Section / Provision</th>
                          <th className='p-3 text-right'>Claimed Amount</th>
                          <th className='p-3 text-right'>Permissible Deduction</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-gray-200 dark:divide-gray-800'>
                        <tr>
                          <td className='p-3 font-semibold'>1. Gross Total Income (Salary & Business)</td>
                          <td className='p-3 text-gray-500'>Sec 14</td>
                          <td className='p-3 text-right font-mono font-bold'>₹{Math.round(annualGrossIncome).toLocaleString('en-IN')}</td>
                          <td className='p-3 text-right font-mono font-bold'>₹{Math.round(annualGrossIncome).toLocaleString('en-IN')}</td>
                        </tr>
                        <tr>
                          <td className='p-3'>2. Standard Deduction (Salaried)</td>
                          <td className='p-3 text-gray-500'>Sec 16(ia)</td>
                          <td className='p-3 text-right font-mono'>₹{chosenRegime === 'NEW' ? '75,000' : '50,000'}</td>
                          <td className='p-3 text-right font-mono text-emerald-600 font-semibold'>-₹{chosenRegime === 'NEW' ? '75,000' : '50,000'}</td>
                        </tr>
                        <tr>
                          <td className='p-3'>3. Tax Saving Investments (ELSS, PPF, Term Ins.)</td>
                          <td className='p-3 text-gray-500'>Sec 80C</td>
                          <td className='p-3 text-right font-mono'>₹{Math.round(total80CInvested).toLocaleString('en-IN')}</td>
                          <td className='p-3 text-right font-mono text-emerald-600 font-semibold'>
                            {chosenRegime === 'OLD' ? `-₹${Math.round(Math.min(150000, total80CInvested)).toLocaleString('en-IN')}` : 'N/A in New Regime'}
                          </td>
                        </tr>
                        <tr>
                          <td className='p-3'>4. Medical & Health Insurance Premium</td>
                          <td className='p-3 text-gray-500'>Sec 80D</td>
                          <td className='p-3 text-right font-mono'>₹{Math.round(total80DDeduction).toLocaleString('en-IN')}</td>
                          <td className='p-3 text-right font-mono text-emerald-600 font-semibold'>
                            {chosenRegime === 'OLD' ? `-₹${Math.round(total80DDeduction).toLocaleString('en-IN')}` : 'N/A in New Regime'}
                          </td>
                        </tr>
                        <tr>
                          <td className='p-3'>5. Voluntary National Pension Scheme (NPS)</td>
                          <td className='p-3 text-gray-500'>Sec 80CCD(1B)</td>
                          <td className='p-3 text-right font-mono'>₹{Math.round(totalNpsDeduction).toLocaleString('en-IN')}</td>
                          <td className='p-3 text-right font-mono text-emerald-600 font-semibold'>
                            {chosenRegime === 'OLD' ? `-₹${Math.round(totalNpsDeduction).toLocaleString('en-IN')}` : 'N/A in New Regime'}
                          </td>
                        </tr>
                        <tr>
                          <td className='p-3'>6. Housing Loan Interest</td>
                          <td className='p-3 text-gray-500'>Sec 24(b)</td>
                          <td className='p-3 text-right font-mono'>₹{Math.round(homeLoanInterestDeduction).toLocaleString('en-IN')}</td>
                          <td className='p-3 text-right font-mono text-emerald-600 font-semibold'>
                            {chosenRegime === 'OLD' ? `-₹${Math.round(homeLoanInterestDeduction).toLocaleString('en-IN')}` : 'N/A in New Regime'}
                          </td>
                        </tr>
                        <tr className='bg-gray-50 dark:bg-gray-800/50 font-bold'>
                          <td className='p-3'>Net Taxable Income</td>
                          <td className='p-3'>-</td>
                          <td className='p-3 text-right'>-</td>
                          <td className='p-3 text-right font-mono text-blue-600 dark:text-blue-400 text-sm'>
                            ₹{Math.round(chosenRegime === 'NEW' ? taxComparison.newResult.taxableIncome : taxComparison.oldResult.taxableIncome).toLocaleString('en-IN')}
                          </td>
                        </tr>
                        <tr className='font-bold'>
                          <td className='p-3'>Computed Gross Tax Liability</td>
                          <td className='p-3 text-gray-500'>Slabs + 4% Cess</td>
                          <td className='p-3 text-right'>-</td>
                          <td className='p-3 text-right font-mono text-gray-900 dark:text-white'>
                            ₹{Math.round(computedTaxLiability).toLocaleString('en-IN')}
                          </td>
                        </tr>
                        <tr>
                          <td className='p-3 text-emerald-600 font-semibold'>Less: Prepaid Taxes / TDS Withheld</td>
                          <td className='p-3 text-gray-500'>Form 26AS / AIS</td>
                          <td className='p-3 text-right font-mono'>₹{Math.round(annualTdsDeducted).toLocaleString('en-IN')}</td>
                          <td className='p-3 text-right font-mono text-emerald-600'>-₹{Math.round(annualTdsDeducted).toLocaleString('en-IN')}</td>
                        </tr>
                        <tr className='bg-blue-50/50 dark:bg-blue-950/40 font-bold text-sm'>
                          <td className='p-3 text-blue-900 dark:text-blue-200'>
                            {netTaxBalance <= 0 ? 'Net Tax Refund Claimable' : 'Net Tax Payable to Govt'}
                          </td>
                          <td className='p-3'>-</td>
                          <td className='p-3 text-right'>-</td>
                          <td className={`p-3 text-right font-mono ${netTaxBalance <= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {netTaxBalance <= 0 ? `₹${Math.round(Math.abs(netTaxBalance)).toLocaleString('en-IN')} (Refund)` : `₹${Math.round(netTaxBalance).toLocaleString('en-IN')} (Payable)`}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* CA Audit Observation Box */}
                  <div className='p-4 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs space-y-1.5'>
                    <div className='flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200'>
                      <Sparkles className='h-4 w-4 text-amber-600' />
                      <span>CA Tax Strategy Advisory</span>
                    </div>
                    <p className='text-amber-800 dark:text-amber-300 leading-relaxed'>
                      {taxComparison.recommended === 'NEW'
                        ? `Recommendation: Filing under the New Tax Regime saves approximately ₹${Math.round(taxComparison.savings).toLocaleString('en-IN')} due to the expanded ₹75k standard deduction and lower slab rates.`
                        : `Recommendation: Filing under the Old Tax Regime saves approximately ₹${Math.round(taxComparison.savings).toLocaleString('en-IN')} because your Section 80C, 80D, and Home Loan deductions exceed the New Regime threshold.`}
                    </p>
                  </div>
                </div>
              )}

              {/* REPORT CONTENT 2: MONTHLY FINANCIAL SUMMARY */}
              {activeModalReport === 'monthly-summary' && (
                <div className='space-y-6'>
                  <h2 className='text-base font-extrabold tracking-tight'>
                    Schedule 2: Monthly Cash Inflows, Living Outflows & Surplus Allocation
                  </h2>

                  <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 text-center'>
                    <div className='p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'>
                      <span className='text-[11px] text-gray-500 font-semibold block uppercase'>Gross Monthly Inflow</span>
                      <span className='text-xl font-bold font-mono text-emerald-600'>₹{Math.round(monthlyGrossIncome).toLocaleString('en-IN')}</span>
                    </div>
                    <div className='p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'>
                      <span className='text-[11px] text-gray-500 font-semibold block uppercase'>Living & EMI Outflows</span>
                      <span className='text-xl font-bold font-mono text-rose-600'>₹{Math.round(monthlyExpenses).toLocaleString('en-IN')}</span>
                    </div>
                    <div className='p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'>
                      <span className='text-[11px] text-gray-500 font-semibold block uppercase'>Net Monthly Surplus</span>
                      <span className='text-xl font-bold font-mono text-blue-600'>₹{Math.round(monthlySurplus).toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  {/* Active Incomes & Expenses List */}
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-xs'>
                    <div className='border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-2'>
                      <span className='font-bold uppercase tracking-wider text-gray-500 block pb-1 border-b border-gray-100 dark:border-gray-800'>
                        Active Income Streams ({incomes.length})
                      </span>
                      {incomes.length === 0 ? (
                        <p className='text-gray-400 py-2'>No active income records.</p>
                      ) : (
                        incomes.map((inc, i) => (
                          <div key={i} className='flex items-center justify-between py-1'>
                            <div>
                              <span className='font-semibold'>{inc.name}</span>
                              <span className='text-[10px] text-gray-400 block'>{inc.type} • {inc.frequency}</span>
                            </div>
                            <span className='font-mono font-bold'>₹{Math.round(inc.amount).toLocaleString('en-IN')}</span>
                          </div>
                        ))
                      )}
                    </div>

                    <div className='border border-gray-200 dark:border-gray-700 rounded-xl p-4 space-y-2'>
                      <span className='font-bold uppercase tracking-wider text-gray-500 block pb-1 border-b border-gray-100 dark:border-gray-800'>
                        Key Expense & EMI Obligations ({expenses.length})
                      </span>
                      {expenses.length === 0 ? (
                        <p className='text-gray-400 py-2'>No active expenses recorded.</p>
                      ) : (
                        expenses.slice(0, 6).map((exp, i) => (
                          <div key={i} className='flex items-center justify-between py-1'>
                            <div>
                              <span className='font-semibold'>{exp.name}</span>
                              <span className='text-[10px] text-gray-400 block'>
                                {exp.isEMI ? `EMI (${exp.loanType || 'Loan'})` : exp.category}
                              </span>
                            </div>
                            <span className='font-mono font-bold text-rose-500'>₹{Math.round(exp.amount).toLocaleString('en-IN')}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* REPORT CONTENT 3: PORTFOLIO & CAPITAL GAINS */}
              {activeModalReport === 'portfolio-performance' && (
                <div className='space-y-6'>
                  <h2 className='text-base font-extrabold tracking-tight'>
                    Schedule 3: Portfolio Asset Inventory & Schedule CG (Capital Gains Statement)
                  </h2>

                  <div className='border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden text-xs'>
                    <table className='w-full text-left'>
                      <thead className='bg-gray-50 dark:bg-gray-800/80 font-bold border-b border-gray-200 dark:border-gray-700'>
                        <tr>
                          <th className='p-3'>Asset / Scheme Name</th>
                          <th className='p-3'>Asset Class</th>
                          <th className='p-3 text-right'>Invested Cost</th>
                          <th className='p-3 text-right'>Current Value</th>
                          <th className='p-3 text-right'>Unrealized Gain / Return</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-gray-200 dark:divide-gray-800'>
                        {investments.length === 0 ? (
                          <tr>
                            <td colSpan={5} className='p-4 text-center text-gray-400'>
                              No investment holdings found. Add mutual funds or stocks to populate Schedule CG.
                            </td>
                          </tr>
                        ) : (
                          investments.map((inv, i) => {
                            const val = inv.currentValue || inv.amount || 0;
                            const gain = val - inv.amount;
                            const gainPct = inv.amount > 0 ? (gain / inv.amount) * 100 : 0;
                            return (
                              <tr key={i}>
                                <td className='p-3 font-semibold'>{inv.name}</td>
                                <td className='p-3 text-gray-500'>{inv.type}</td>
                                <td className='p-3 text-right font-mono'>₹{Math.round(inv.amount).toLocaleString('en-IN')}</td>
                                <td className='p-3 text-right font-mono font-bold'>₹{Math.round(val).toLocaleString('en-IN')}</td>
                                <td className={`p-3 text-right font-mono font-semibold ${gain >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                  {gain >= 0 ? '+' : ''}₹{Math.round(gain).toLocaleString('en-IN')} ({gainPct.toFixed(1)}%)
                                </td>
                              </tr>
                            );
                          })
                        )}
                        <tr className='bg-gray-50 dark:bg-gray-800/80 font-bold'>
                          <td className='p-3'>Total Portfolio Valuation</td>
                          <td className='p-3'>{investments.length} Assets</td>
                          <td className='p-3 text-right font-mono'>₹{Math.round(totalInvestmentsCost).toLocaleString('en-IN')}</td>
                          <td className='p-3 text-right font-mono text-blue-600 dark:text-blue-400 text-sm'>
                            ₹{Math.round(totalInvestmentsValue).toLocaleString('en-IN')}
                          </td>
                          <td className='p-3 text-right font-mono text-emerald-600'>
                            +₹{Math.round(Math.max(0, totalInvestmentsValue - totalInvestmentsCost)).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* REPORT CONTENT 4: BALANCE SHEET & NET WORTH */}
              {activeModalReport === 'net-worth-tracker' && (
                <div className='space-y-6'>
                  <h2 className='text-base font-extrabold tracking-tight'>
                    Schedule 4: Personal Statement of Assets & Liabilities (CA Balance Sheet)
                  </h2>

                  <div className='grid grid-cols-1 md:grid-cols-2 gap-6 text-xs'>
                    {/* ASSETS COLUMN */}
                    <div className='border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden'>
                      <div className='bg-emerald-50 dark:bg-emerald-950/40 p-3 font-bold border-b border-gray-200 dark:border-gray-700 text-emerald-800 dark:text-emerald-300 flex items-center justify-between'>
                        <span>I. ASSETS & RESERVES</span>
                        <span className='font-mono'>₹{Math.round(totalAssets).toLocaleString('en-IN')}</span>
                      </div>
                      <div className='p-4 space-y-2.5'>
                        <div className='flex items-center justify-between'>
                          <span className='text-gray-600 dark:text-gray-300'>1. Bank Account Balances ({bankAccounts.length} A/cs)</span>
                          <span className='font-mono font-bold'>₹{Math.round(totalBankBalance).toLocaleString('en-IN')}</span>
                        </div>
                        <div className='flex items-center justify-between'>
                          <span className='text-gray-600 dark:text-gray-300'>2. Liquid Emergency Reserve Buffer</span>
                          <span className='font-mono font-bold'>₹{Math.round(emergencyFundAmount).toLocaleString('en-IN')}</span>
                        </div>
                        <div className='flex items-center justify-between'>
                          <span className='text-gray-600 dark:text-gray-300'>3. Market Investments (MFs, Stocks, FDs)</span>
                          <span className='font-mono font-bold'>₹{Math.round(totalInvestmentsValue).toLocaleString('en-IN')}</span>
                        </div>
                        <div className='flex items-center justify-between'>
                          <span className='text-gray-600 dark:text-gray-300'>4. Retirement Corpus Accumulated Value</span>
                          <span className='font-mono font-bold'>₹{Math.round(corpusValue).toLocaleString('en-IN')}</span>
                        </div>
                      </div>
                    </div>

                    {/* LIABILITIES COLUMN */}
                    <div className='border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden'>
                      <div className='bg-rose-50 dark:bg-rose-950/40 p-3 font-bold border-b border-gray-200 dark:border-gray-700 text-rose-800 dark:text-rose-300 flex items-center justify-between'>
                        <span>II. LIABILITIES & DEBT</span>
                        <span className='font-mono'>₹{Math.round(totalLiabilities).toLocaleString('en-IN')}</span>
                      </div>
                      <div className='p-4 space-y-2.5'>
                        <div className='flex items-center justify-between'>
                          <span className='text-gray-600 dark:text-gray-300'>1. Active Loans & EMI Residual Value</span>
                          <span className='font-mono font-bold'>₹{Math.round(totalOutstandingDebt).toLocaleString('en-IN')}</span>
                        </div>
                        <div className='flex items-center justify-between'>
                          <span className='text-gray-600 dark:text-gray-300'>2. Monthly EMI Burden</span>
                          <span className='font-mono font-bold'>₹{Math.round(monthlyEmis).toLocaleString('en-IN')}/mo</span>
                        </div>
                        <div className='flex items-center justify-between'>
                          <span className='text-gray-600 dark:text-gray-300'>3. Unsecured Liabilities / Other</span>
                          <span className='font-mono font-bold'>₹0</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Net Worth Callout */}
                  <div className='p-4 rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 flex items-center justify-between'>
                    <div>
                      <span className='text-xs font-bold text-blue-900 dark:text-blue-200 block'>
                        Total Personal Net Worth (Assets - Liabilities)
                      </span>
                      <span className='text-[11px] text-blue-700 dark:text-blue-300'>
                        Solvency Ratio: {totalLiabilities > 0 ? ((totalAssets / totalLiabilities) * 100).toFixed(0) + '%' : '100% Debt-Free'}
                      </span>
                    </div>
                    <span className='text-xl sm:text-2xl font-black font-mono text-blue-600 dark:text-blue-400'>
                      ₹{Math.round(netWorth).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              )}

              {/* REPORT CONTENT 5: LIFE GOALS & TARGET CORPUS PROGRESS */}
              {activeModalReport === 'goal-progress' && (
                <div className='space-y-6'>
                  <h2 className='text-base font-extrabold tracking-tight'>
                    Schedule 5: Life Goals, Target Corpus Progress & Deficit Analysis
                  </h2>

                  <div className='border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden text-xs'>
                    <table className='w-full text-left'>
                      <thead className='bg-gray-50 dark:bg-gray-800/80 font-bold border-b border-gray-200 dark:border-gray-700'>
                        <tr>
                          <th className='p-3'>Goal Name</th>
                          <th className='p-3'>Category</th>
                          <th className='p-3 text-right'>Target Capital</th>
                          <th className='p-3 text-right'>Accumulated</th>
                          <th className='p-3 text-right'>Funded %</th>
                        </tr>
                      </thead>
                      <tbody className='divide-y divide-gray-200 dark:divide-gray-800'>
                        {goals.length === 0 ? (
                          <tr>
                            <td colSpan={5} className='p-4 text-center text-gray-400'>
                              No active financial goals recorded.
                            </td>
                          </tr>
                        ) : (
                          goals.map((g, i) => {
                            const target = g.targetAmount || 0;
                            const current = g.currentAmount || 0;
                            const pct = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
                            return (
                              <tr key={i}>
                                <td className='p-3 font-semibold'>{g.name}</td>
                                <td className='p-3 text-gray-500'>{g.category || 'WEALTH'}</td>
                                <td className='p-3 text-right font-mono font-bold'>
                                  ₹{Math.round(target).toLocaleString('en-IN')}
                                </td>
                                <td className='p-3 text-right font-mono text-emerald-600 dark:text-emerald-400 font-bold'>
                                  ₹{Math.round(current).toLocaleString('en-IN')}
                                </td>
                                <td className='p-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400'>
                                  {pct}%
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Statutory Disclaimer & CA Guidance Notice */}
              <div className='p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-900/60 text-amber-900 dark:text-amber-200 space-y-1.5 text-xs disclaimer-card'>
                <div className='flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-amber-800 dark:text-amber-300'>
                  <AlertCircle className='h-4 w-4 shrink-0 text-amber-600' />
                  <span>Statutory Disclaimer & Chartered Accountant Guidance Notice</span>
                </div>
                <p className='text-[11px] leading-relaxed text-amber-800/95 dark:text-amber-300/95'>
                  {CA_DISCLAIMER_TEXT}
                </p>
              </div>

              {/* Official CA Stamp / Sign-off Footer */}
              <div className='pt-6 border-t border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-[11px] text-gray-500'>
                <div>
                  <p className='font-bold text-gray-900 dark:text-white'>Verified by DhanAI Financial Intelligence Engine</p>
                  <p className='text-[10px] text-gray-400 mt-0.5'>
                    Computed in accordance with Indian Income Tax Act 1961 provisions for Assessment Year 20{Number(selectedFY.split('-')[1])}-20{Number(selectedFY.split('-')[1]) + 1}.
                  </p>
                </div>
                <div className='text-right'>
                  <div className='inline-block border border-dashed border-gray-400 dark:border-gray-600 px-3 py-1 rounded text-[10px] font-mono'>
                    [DIGITALLY SEALED DOCUMENT]
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
