import { Scale, AlertCircle, ShieldCheck, DollarSign, ExternalLink } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service & Regulatory Disclaimers | DhanAI',
  description: 'DhanAI Terms of Service, SEBI Educational Disclaimers, and RBI/IRDAI Platform Facilitator Notices',
};

export default function TermsOfServicePage() {
  return (
    <div className='max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-8'>
      {/* Header */}
      <div className='space-y-3 border-b border-gray-200 dark:border-gray-800 pb-6'>
        <div className='inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-200 dark:border-blue-800/60'>
          <Scale className='h-3.5 w-3.5' /> Terms of Service & Regulatory Disclaimers
        </div>
        <h1 className='text-3xl font-black text-gray-900 dark:text-white tracking-tight'>
          Terms of Use & Statutory Disclaimers
        </h1>
        <p className='text-xs text-gray-500 dark:text-gray-400'>
          Applicable to all registered users, trial members, and visitors of DhanAI
        </p>
      </div>

      {/* SEBI Educational Notice Banner */}
      <div className='p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-900 dark:text-amber-200 leading-relaxed space-y-2'>
        <div className='flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300 text-sm'>
          <AlertCircle className='h-4 w-4 shrink-0' />
          <span>SEBI Regulatory Notice — Educational Technology Platform</span>
        </div>
        <p>
          DhanAI is an <strong>educational financial planning technology tool</strong> and algorithmic calculator. DhanAI is <strong>NOT a SEBI-registered Investment Adviser (RIA) or Research Analyst (RA)</strong>. All outputs, simulations, asset allocation ratios, and AI Copilot responses are for general financial modeling and computational illustration only. They do NOT constitute an offer, recommendation, or endorsement to buy or sell securities.
        </p>
      </div>

      {/* Terms Content */}
      <div className='space-y-6 text-xs text-gray-700 dark:text-gray-300 leading-relaxed'>
        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white'>1. Nature of the Service</h2>
          <p>
            DhanAI provides intuitive web-based dashboards for tracking personal incomes, expenses, EMIs, tax regimes, and emergency funds. The platform operates on user-supplied inputs and publicly available tax rules (e.g. Union Budget 2024 revised income tax slabs).
          </p>
        </section>

        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white'>2. 100% Free Consumer Tier & Partner Facilitation</h2>
          <p>
            The consumer edition of DhanAI is provided at <strong>₹0 platform fee</strong>. We do not charge subscription fees or paywalls. DhanAI may feature vetted third-party products (e.g., Home Loan Refinancing, DICGC-Insured Fixed Deposits, Credit Cards, or Insurance Deals).
          </p>
          <ul className='list-disc pl-5 space-y-1 text-gray-600 dark:text-gray-400'>
            <li><strong>Lending Service Provider (LSP) Notice (RBI):</strong> DhanAI acts purely as an educational discovery facilitator. Loan underwriting, interest rates, eligibility criteria, and disbursements are decided exclusively by RBI-regulated banking partners.</li>
            <li><strong>Insurance Solicitation Notice (IRDAI):</strong> Insurance is the subject matter of solicitation. Policy quotes and issuances are administered by IRDAI-registered partners.</li>
            <li><strong>Zero Cost to Consumer:</strong> DhanAI receives affiliate bounties from partners; users pay no markup or commission fees.</li>
          </ul>
        </section>

        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white'>3. Limitation of Liability</h2>
          <p>
            DhanAI and its operators shall not be held liable for investment losses, capital appreciation fluctuations, loan approval outcomes, or tax reassessments resulting from user interpretation of platform simulations. Users are advised to verify returns and tax filings with their personal Chartered Accountant (CA) or certified financial planner.
          </p>
        </section>

        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white'>4. Governing Law & Dispute Resolution</h2>
          <p>
            These Terms of Service are governed by and construed in accordance with the laws of the Republic of India. Any disputes arising out of or related to these terms shall be subject to the exclusive jurisdiction of the courts in Mumbai, Maharashtra.
          </p>
        </section>
      </div>
    </div>
  );
}
