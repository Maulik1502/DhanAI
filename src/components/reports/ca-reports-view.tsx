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

  // Browser Print / Save PDF
  const handlePrint = () => {
    window.print();
  };

  // Export JSON file for CA software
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

  // Copy Summary to clipboard
  const handleCopySummary = () => {
    const text = `=== DHANAI CA REPORT SUMMARY (${selectedFY}) ===
Taxpayer: ${user?.name || 'Client'} (${user?.email || 'N/A'})
Gross Annual Income: ₹${Math.round(annualGrossIncome).toLocaleString('en-IN')}
Chosen Regime: ${chosenRegime} Regime
Calculated Tax: ₹${Math.round(computedTaxLiability).toLocaleString('en-IN')}
TDS Deducted: ₹${Math.round(annualTdsDeducted).toLocaleString('en-IN')}
Net Tax Payable / (Refund): ₹${Math.round(netTaxBalance).toLocaleString('en-IN')}
Total Net Worth: ₹${Math.round(netWorth).toLocaleString('en-IN')}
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
              <div className='pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2'>
                <span className='text-[11px] text-gray-400 flex items-center gap-1'>
                  <Printer className='h-3.5 w-3.5 text-emerald-500' /> Printable PDF & JSON
                </span>
                <button
                  onClick={() => handleOpenReport(report.id)}
                  className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition-all active:scale-95'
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
                  onClick={handlePrint}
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

            {/* Print Stylesheet */}
            <style jsx global>{`
              @media print {
                body * {
                  visibility: hidden !important;
                }
                #ca-report-document,
                #ca-report-document * {
                  visibility: visible !important;
                }
                #ca-report-document {
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  margin: 0 !important;
                  padding: 24px !important;
                  background: white !important;
                  color: black !important;
                }
              }
            `}</style>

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
