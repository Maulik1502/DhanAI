import { Shield, Lock, FileText, CheckCircle2, Mail, Building, Scale, Phone } from 'lucide-react';
import { SUPPORT_CONFIG } from '@/lib/config/support';

export const metadata = {
  title: 'Privacy Policy & DPDP Notice | DhanAI',
  description: 'DhanAI Privacy Policy, DPDP Act 2023 Compliance, and Sensitive Financial Data Protection Notice',
};

export default function PrivacyPolicyPage() {
  return (
    <div className='max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-8'>
      {/* Header */}
      <div className='space-y-3 border-b border-gray-200 dark:border-gray-800 pb-6'>
        <div className='inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-200 dark:border-purple-800/60'>
          <Shield className='h-3.5 w-3.5' /> DPDP Act 2023 & IT Act Compliant
        </div>
        <h1 className='text-3xl font-black text-gray-900 dark:text-white tracking-tight'>
          Privacy Policy & Financial Data Protection Notice
        </h1>
        <p className='text-xs text-gray-500 dark:text-gray-400'>
          Last updated: October 2026 • Effective for all DhanAI users in India
        </p>
      </div>

      {/* Overview Card */}
      <div className='p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed space-y-2 text-gray-700 dark:text-gray-300'>
        <p className='font-bold text-gray-900 dark:text-white text-sm'>Commitment to Investor Privacy</p>
        <p>
          At DhanAI, we treat your financial data with bank-grade confidentiality. This policy outlines our compliance with India’s <strong>Digital Personal Data Protection (DPDP) Act, 2023</strong> and the <strong>Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</strong>.
        </p>
      </div>

      {/* Sections */}
      <div className='space-y-6 text-xs text-gray-700 dark:text-gray-300 leading-relaxed'>
        {/* Section 1 */}
        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white flex items-center gap-2'>
            <FileText className='h-4 w-4 text-purple-500' /> 1. Information We Collect
          </h2>
          <p>
            To provide personal financial modeling, scenario analysis, and tax regime comparisons, DhanAI collects the following data with your explicit consent:
          </p>
          <ul className='list-disc pl-5 space-y-1 text-gray-600 dark:text-gray-400'>
            <li><strong>Identity & Account Data:</strong> Name, email address, profile avatar (via Google OAuth / NextAuth).</li>
            <li><strong>Financial Profiles:</strong> Self-reported salary, freelance income, monthly expenses, EMIs, active loans, and tax regime preferences.</li>
            <li><strong>Goals & Networth:</strong> Retirement corpus targets, emergency fund balances, and investment amounts.</li>
            <li><strong>Partner Interaction Metadata:</strong> Timestamps and clickstream logs when you voluntarily interact with third-party loan, deposit, or insurance offers.</li>
          </ul>
        </section>

        {/* Section 2 */}
        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white flex items-center gap-2'>
            <Lock className='h-4 w-4 text-emerald-500' /> 2. Purpose of Data Processing
          </h2>
          <p>Your financial information is processed strictly for the following purposes:</p>
          <ul className='list-disc pl-5 space-y-1 text-gray-600 dark:text-gray-400'>
            <li>Computing automated cashflow health, savings rates, and tax deduction optimization under Old vs. New tax regimes.</li>
            <li>Providing contextual insights via our AI Financial Copilot.</li>
            <li>Detecting emergency reserve gaps and life/health insurance coverage shortfalls.</li>
            <li>Facilitating seamless redirection to licensed partner banks and insurers when you request partner offer eligibility.</li>
          </ul>
        </section>

        {/* Section 3 */}
        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white flex items-center gap-2'>
            <Scale className='h-4 w-4 text-blue-500' /> 3. Your Rights Under DPDP Act 2023
          </h2>
          <p>Under Indian data protection laws, you retain full ownership of your data:</p>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2'>
            <div className='p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-800/40'>
              <span className='font-bold text-gray-900 dark:text-white'>Right to Access & Portability</span>
              <p className='text-[11px] text-gray-500 mt-0.5'>View or export your full financial ledger and profile at any time.</p>
            </div>
            <div className='p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-800/40'>
              <span className='font-bold text-gray-900 dark:text-white'>Right to Rectification</span>
              <p className='text-[11px] text-gray-500 mt-0.5'>Update or correct your incomes, expenses, and personal details anytime.</p>
            </div>
            <div className='p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-800/40'>
              <span className='font-bold text-gray-900 dark:text-white'>Right to Erasure (Right to be Forgotten)</span>
              <p className='text-[11px] text-gray-500 mt-0.5'>Permanently delete your account and purge all linked records via Settings.</p>
            </div>
            <div className='p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-white/60 dark:bg-gray-800/40'>
              <span className='font-bold text-gray-900 dark:text-white'>Right to Grievance Redressal</span>
              <p className='text-[11px] text-gray-500 mt-0.5'>Direct escalation to our designated Grievance Officer within 48 hours.</p>
            </div>
          </div>
        </section>

        {/* Section 4 */}
        <section className='space-y-2'>
          <h2 className='text-base font-bold text-gray-900 dark:text-white flex items-center gap-2'>
            <Building className='h-4 w-4 text-amber-500' /> 4. Data Sharing & Third-Party Facilitation
          </h2>
          <p>
            DhanAI operates a <strong>100% Free Consumer Model</strong>. We do NOT sell your data to third-party telemarketers. When you click an external partner card (e.g. Home Loan Refinancing or High-Yield FDs), you are securely redirected to the regulated banking institution. DhanAI may receive a referral commission from the partner institution at <strong>zero fee or markup to you</strong>.
          </p>
        </section>

        {/* Section 5: Support & Grievance Contact */}
        <section className='p-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 space-y-2'>
          <h2 className='text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2'>
            <Mail className='h-4 w-4 text-purple-600 dark:text-purple-400' /> Support &amp; Data Privacy Desk
          </h2>
          <p className='text-xs text-gray-600 dark:text-gray-300'>
            Have questions about your data, need assistance, or wish to exercise your DPDP rights? Reach our team directly:
          </p>
          <div className='pt-2 text-xs text-gray-800 dark:text-gray-200 space-y-1.5'>
            <div className='flex items-center gap-1.5'>
              <Mail className='h-3.5 w-3.5 text-gray-400' />
              <strong>Email:</strong>{' '}
              <a
                href={`mailto:${SUPPORT_CONFIG.email}`}
                className='text-purple-600 dark:text-purple-400 font-semibold hover:underline'
              >
                {SUPPORT_CONFIG.email}
              </a>
            </div>
            {SUPPORT_CONFIG.phone && (
              <div className='flex items-center gap-1.5'>
                <Phone className='h-3.5 w-3.5 text-gray-400' />
                <strong>Helpline / WhatsApp:</strong> {SUPPORT_CONFIG.phone}
              </div>
            )}
            <div className='flex items-center gap-1.5 text-gray-500 dark:text-gray-400'>
              <Building className='h-3.5 w-3.5 text-gray-400' />
              <span>Location: {SUPPORT_CONFIG.location}</span>
            </div>
            <div className='text-[11px] text-gray-500 dark:text-gray-400 pt-1'>
              All privacy requests and general support tickets are acknowledged within 24 hours.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
