'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  UserCheck,
  Calendar,
  Heart,
  IndianRupee,
  Edit3,
  Sliders,
  CheckCircle2,
  Sparkles,
  Eye,
  ShieldCheck,
  ArrowRight,
  Loader2,
  KeyRound,
  Coins,
  AlertCircle,
  Shield,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { getCurrentFinancialYear } from '@/lib/calculators';
import { ProfileAvatar } from '@/components/shared/profile-avatar';
import { EditProfileForm } from '@/components/profile/edit-profile-form';
import { AdminMfaModal } from '@/components/admin/admin-mfa-modal';
import { useCredits } from '@/hooks/useCredits';

const incomeRangesMap: Record<string, string> = {
  BELOW_25K: 'Below ₹25,000',
  '25K_50K': '₹25,000 – ₹50,000',
  '50K_1L': '₹50,000 – ₹1,00,000',
  '1L_2.5L': '₹1,00,000 – ₹2,50,000',
  'ABOVE_2.5L': '₹2,50,000+',
};

const formatDependentDetails = (details?: string | null) => {
  if (!details) return null;
  return details
    .replace(/\b1 Children\b/g, '1 Child')
    .replace(/\b1 Siblings\b/g, '1 Sibling');
};

export function ProfileView({
  user,
  canAccessAdmin = false,
  isMfaSetupDone = false,
  isMasterAdmin = false,
}: {
  user: any;
  canAccessAdmin?: boolean;
  isMfaSetupDone?: boolean;
  isMasterAdmin?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isEditing, setIsEditing] = useState(false);
  const [isMfaModalOpen, setIsMfaModalOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const { credits } = useCredits();

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      const res = await fetch('/api/user', { method: 'DELETE' });
      if (res.ok) {
        await signOut({ callbackUrl: '/login' });
      } else {
        alert('Failed to erase account. Please try again.');
      }
    } catch {
      alert('Network error while erasing account.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // Automatically trigger Dual Auth modal if redirected from an unauthorized admin page attempt
  useEffect(() => {
    const mfaRequired = searchParams.get('mfa_required') === 'true';
    const mfaSetupRequired = searchParams.get('mfa_setup_required') === 'true';

    if (canAccessAdmin && (mfaRequired || mfaSetupRequired)) {
      setIsMfaModalOpen(true);
    }
  }, [canAccessAdmin, searchParams]);

  const dobFormatted = user.dateOfBirth
    ? new Date(user.dateOfBirth).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Not Specified';

  const calculateAge = (dobInput?: string | Date | null) => {
    if (!dobInput) return null;
    const dob = new Date(dobInput);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    return age > 0 ? age : null;
  };

  const calculatedAge = calculateAge(user.dateOfBirth);
  const formattedDetails = formatDependentDetails(user.dependentDetails);

  return (
    <div className='space-y-6 pb-8 max-w-4xl mx-auto'>
      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[10px] font-bold px-2.5 py-0.5 flex items-center gap-1'>
              <UserCheck className='h-3 w-3' /> ACCOUNT PROFILE & SETTINGS
            </span>
          </div>
          <h1 className='text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mt-1'>
            User Profile & Preferences
          </h1>
          <p className='text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5'>
            Manage your personal financial parameters, risk tolerance, and tax choices
          </p>
        </div>

        <button
          onClick={() => setIsEditing(!isEditing)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-md hover:shadow-lg transition-all self-start sm:self-auto ${
            isEditing
              ? 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-white'
              : 'bg-blue-600 hover:bg-blue-500 text-white'
          }`}
        >
          {isEditing ? (
            <>
              <Eye className='h-3.5 w-3.5' />
              <span>View Profile Summary</span>
            </>
          ) : (
            <>
              <Edit3 className='h-3.5 w-3.5' />
              <span>Edit Profile & Preferences</span>
            </>
          )}
        </button>
      </div>

      <div className='grid grid-cols-1 md:grid-cols-3 gap-6 items-start'>
        {/* Profile Identity Card — sticky on desktop */}
        <div className='glass-card border border-gray-200/80 dark:border-gray-800/80 shadow-xs md:col-span-1 flex flex-col items-center rounded-2xl relative overflow-hidden text-center md:sticky md:top-24'>
          {/* Top Gradient Cover Banner */}
          <div className='w-full h-24 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 relative shrink-0'>
            <div className='absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl pointer-events-none' />
            <div className='absolute left-4 top-4 text-[10px] font-bold text-white/70 uppercase tracking-widest'>DhanAI Profile</div>
          </div>

          {/* Profile Avatar overlapping banner */}
          <div className='-mt-12'>
            <ProfileAvatar src={user.avatar} fallbackInitial={(user.name || 'U').charAt(0)} size='lg' />
          </div>

          {/* User Details */}
          <div className='p-5 pt-3 space-y-4 w-full text-center'>
            <div className='space-y-1'>
              <h2 className='font-extrabold text-gray-900 dark:text-white text-lg tracking-tight'>{user.name || 'Investor'}</h2>
              <p className='text-[11px] text-gray-500 font-mono truncate'>{user.email}</p>
            </div>

            {/* Verified Badge */}
            <span className='rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-3 py-1.5 flex items-center justify-center gap-1.5 w-full'>
              <CheckCircle2 className='h-4 w-4 text-emerald-600 dark:text-emerald-400' /> Verified {user.plan} Account
            </span>

            {/* Profile Calibration Widget */}
            <div className='w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 text-left space-y-2 text-xs'>
              <div className='flex items-center justify-between'>
                <span className='text-gray-400 font-medium'>Profile Calibration</span>
                <span className='font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-[11px]'>
                  <Sparkles className='h-3 w-3' /> 100%
                </span>
              </div>
              <div className='w-full h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden'>
                <div className='h-full bg-gradient-to-r from-emerald-500 to-blue-500 w-full rounded-full' />
              </div>
            </div>

            {/* Quick Stats */}
            <div className='w-full p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 text-left space-y-1.5 text-xs'>
              <div className='flex items-center justify-between text-gray-500'>
                <span>Account Status</span>
                <span className='font-bold text-emerald-600 dark:text-emerald-400'>Active</span>
              </div>
              <div className='flex items-center justify-between text-gray-500'>
                <span>Fiscal Year</span>
                <span className='font-bold text-gray-900 dark:text-white'>FY {getCurrentFinancialYear()}</span>
              </div>
              <div className='flex items-center justify-between text-gray-500'>
                <span>Engine Target</span>
                <span className='font-bold text-gray-900 dark:text-white uppercase'>{user.primaryGoal || 'RETIREMENT'}</span>
              </div>
              <div className='flex items-center justify-between text-gray-500'>
                <span>Risk Level</span>
                <span className='font-bold text-blue-600 dark:text-blue-400'>
                  {user.riskLevel ? user.riskLevel.charAt(0) + user.riskLevel.slice(1).toLowerCase() : 'Moderate'}
                </span>
              </div>
            </div>

            {/* AI Credit Allowance & Quota Widget */}
            <div className='w-full p-4 rounded-2xl bg-gradient-to-br from-purple-50 to-indigo-50/60 dark:from-purple-950/40 dark:to-slate-900 border border-purple-200/80 dark:border-purple-800/60 text-left space-y-3 shadow-xs'>
              <div className='flex items-center justify-between'>
                <div className='flex items-center gap-2'>
                  <div className='p-1.5 rounded-lg bg-purple-600 text-white'>
                    <Coins className='h-4 w-4' />
                  </div>
                  <div>
                    <h3 className='font-bold text-gray-900 dark:text-white text-xs'>AI Credits Allowance</h3>
                    <p className='text-[10px] text-purple-600 dark:text-purple-400 font-semibold'>
                      {credits?.plan || user.plan} Membership Tier
                    </p>
                  </div>
                </div>
                <span className='font-mono font-black text-sm text-purple-700 dark:text-purple-300'>
                  {credits ? `${credits.balance} Credits` : '...'}
                </span>
              </div>

              {/* Progress Meter */}
              <div className='space-y-1'>
                <div className='w-full h-2 bg-purple-200/70 dark:bg-purple-950 rounded-full overflow-hidden'>
                  <div
                    className='h-full bg-gradient-to-r from-purple-600 to-indigo-600 rounded-full transition-all duration-300'
                    style={{
                      width: `${credits ? Math.min(100, Math.round((credits.balance / (credits.maxBalance || 1)) * 100)) : 0}%`,
                    }}
                  />
                </div>
                <div className='flex justify-between text-[10px] text-gray-400'>
                  <span>Available: {credits ? credits.balance : 0} Credits</span>
                  <span>Max allowed: {credits ? credits.maxBalance : 10}</span>
                </div>
              </div>

              {/* Schedule & Analytics */}
              <div className='p-2.5 rounded-xl bg-white/70 dark:bg-gray-800/60 border border-purple-100 dark:border-purple-900/40 text-[11px] space-y-1.5 text-gray-600 dark:text-gray-300'>
                <div className='flex items-center justify-between'>
                  <span className='text-gray-400'>Scheduled Top-Up:</span>
                  <span className='font-bold text-gray-900 dark:text-white'>
                    1st of month ({credits?.nextTopUpDate || 'Next month'})
                  </span>
                </div>
                {credits && (
                  <div className='flex items-center justify-between text-[10px] text-gray-500 dark:text-gray-400 pt-1 border-t border-gray-100 dark:border-gray-800'>
                    <span>Lifetime Granted: <strong>{credits.lifetimeEarned}</strong></span>
                    <span>Used: <strong>{credits.lifetimeUsed}</strong></span>
                  </div>
                )}
              </div>
            </div>

            {/* Admin Console Entry (Strictly ONLY shown if user is authorized Admin / Master Admin) */}
            {canAccessAdmin && (
              <div className='w-full p-4 rounded-2xl bg-purple-50/80 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800/80 text-left space-y-3 shadow-xs'>
                <div className='flex items-center justify-between'>
                  <div className='flex items-center gap-2'>
                    <div className='p-1.5 rounded-lg bg-purple-600 text-white'>
                      <ShieldCheck className='h-4 w-4' />
                    </div>
                    <div>
                      <h3 className='font-bold text-gray-900 dark:text-white text-xs'>Administrative Portal</h3>
                      <p className='text-[10px] text-gray-500 dark:text-gray-400'>
                        {isMasterAdmin ? 'Master Root Administrator' : 'Delegated Administrator'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[9px] font-bold ${
                      isMfaSetupDone
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {isMfaSetupDone ? 'DUAL AUTH ACTIVE' : 'MFA REQUIRED'}
                  </span>
                </div>

                <p className='text-[11px] text-gray-600 dark:text-gray-300 leading-snug'>
                  {isMfaSetupDone
                    ? 'Dual-Factor Authentication is active. Entering the Admin Console requires entering your 6-digit Google Authenticator verification code.'
                    : 'Mandatory Security Requirement: Dual-Factor Authentication (MFA) must be enabled before accessing administrative functions (even for Master Admin).'}
                </p>

                <button
                  type='button'
                  onClick={() => setIsMfaModalOpen(true)}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-xl text-white px-3.5 py-2.5 text-xs font-bold shadow-md transition-all active:scale-[0.98] ${
                    isMfaSetupDone
                      ? 'bg-purple-600 hover:bg-purple-500 shadow-purple-500/20'
                      : 'bg-amber-600 hover:bg-amber-500 shadow-amber-500/20'
                  }`}
                >
                  <KeyRound className='h-4 w-4' />
                  <span>
                    {isMfaSetupDone
                      ? 'Verify Dual Auth & Enter Admin'
                      : 'Enable Dual-Factor Auth to Unlock Admin'}
                  </span>
                  <ArrowRight className='h-3.5 w-3.5' />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Section: Inline Edit Form vs Read-Only View */}
        {isEditing ? (
          <EditProfileForm
            user={user}
            onCancel={() => setIsEditing(false)}
            onSuccess={() => setIsEditing(false)}
          />
        ) : (
          <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 shadow-xs space-y-6 md:col-span-2 rounded-2xl flex flex-col justify-between animate-in fade-in duration-200'>
            <div className='space-y-6'>
              <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800'>
                <h2 className='font-bold text-gray-900 dark:text-white text-base tracking-tight flex items-center gap-2'>
                  <Sliders className='h-4 w-4 text-blue-600' />
                  Financial Parameters & Settings
                </h2>
                <button
                  onClick={() => setIsEditing(true)}
                  className='text-xs font-bold text-blue-600 hover:text-blue-500 dark:text-blue-400 flex items-center gap-1'
                >
                  <Edit3 className='h-3 w-3' /> Edit
                </button>
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs'>
                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium flex items-center gap-1'>
                    <Calendar className='h-3 w-3' /> Date of Birth & Gender
                  </span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>
                    {dobFormatted} {calculatedAge ? <span className='text-xs text-gray-400 font-normal'>({calculatedAge} Yrs)</span> : null} · {user.gender ? (user.gender === 'MALE' ? 'Male' : user.gender === 'FEMALE' ? 'Female' : 'Other') : 'Not Set'}
                  </p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Occupation</span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>{user.occupation || 'Salaried Professional'}</p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium flex items-center gap-1'>
                    <Heart className='h-3 w-3' /> Marital Status
                  </span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>
                    {user.maritalStatus ? (user.maritalStatus === 'MARRIED' ? 'Married' : user.maritalStatus === 'SINGLE' ? 'Single' : 'Other') : 'Not Specified'}
                  </p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium flex items-center gap-1'>
                    <IndianRupee className='h-3 w-3' /> Monthly Income Bracket
                  </span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>
                    {user.monthlyIncomeRange ? (incomeRangesMap[user.monthlyIncomeRange] || user.monthlyIncomeRange) : 'Not Specified'}
                  </p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Financial Dependents</span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>
                    {user.dependents || 0} Dependent(s)
                    {formattedDetails && (
                      <span className='text-[10px] text-gray-400 font-normal block mt-0.5'>({formattedDetails})</span>
                    )}
                  </p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Earning Family Members</span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>{user.earningMembers || 1} Earner(s)</p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Risk Profile</span>
                  <p className='font-bold text-blue-600 dark:text-blue-400 text-sm'>
                    {user.riskLevel ? user.riskLevel.charAt(0) + user.riskLevel.slice(1).toLowerCase() + ' Profile' : 'Moderate Profile'}
                  </p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Tax Regime Preference</span>
                  <p className='font-bold text-emerald-600 dark:text-emerald-400 text-sm'>FY {getCurrentFinancialYear()} {user.taxRegime || 'NEW'} Regime</p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>City Type (HRA Category)</span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>
                    {user.cityType === 'METRO' ? 'Metro (50% Exemption)' : 'Non-Metro (40% Exemption)'}
                  </p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Active Loans / EMIs</span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm'>{user.hasActiveLoans ? 'Yes, active EMIs' : 'No active loans'}</p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Primary Focus Goal</span>
                  <p className='font-bold text-gray-900 dark:text-white text-sm uppercase'>{user.primaryGoal || 'RETIREMENT'}</p>
                </div>

                <div className='p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-1'>
                  <span className='text-gray-400 font-medium'>Subscription Tier</span>
                  <p className='font-bold text-purple-600 dark:text-purple-400 text-sm'>{user.plan} Active</p>
                </div>
              </div>
            </div>

            <div className='pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between'>
              <span className='text-xs text-gray-400'>Need to update your parameters?</span>
              <button
                onClick={() => setIsEditing(true)}
                className='inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 text-xs font-bold shadow-xs transition-all'
              >
                <Edit3 className='h-3.5 w-3.5' />
                <span>Edit Profile & Preferences</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DPDP Act 2023 Compliance & Data Protection Section */}
      <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 rounded-2xl space-y-4'>
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100 dark:border-gray-800'>
          <div className='flex items-center gap-2'>
            <Shield className='h-5 w-5 text-purple-600 dark:text-purple-400' />
            <div>
              <h3 className='font-bold text-gray-900 dark:text-white text-sm'>
                Privacy, Consent &amp; Data Rights (DPDP Act 2023)
              </h3>
              <p className='text-xs text-gray-400'>
                Your financial data ownership, statutory notices, and right to be forgotten
              </p>
            </div>
          </div>
          <div className='flex items-center gap-3 text-xs font-semibold'>
            <Link
              href='/privacy'
              className='text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1'
            >
              Privacy Policy <ExternalLink className='h-3 w-3' />
            </Link>
            <span className='text-gray-300 dark:text-gray-700'>•</span>
            <Link
              href='/terms'
              className='text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1'
            >
              Terms &amp; SEBI Disclaimer <ExternalLink className='h-3 w-3' />
            </Link>
          </div>
        </div>

        {/* Right to Erasure / Account Deletion */}
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40'>
          <div className='space-y-0.5'>
            <div className='flex items-center gap-2 text-xs font-bold text-rose-700 dark:text-rose-400'>
              <Trash2 className='h-4 w-4' /> Right to Erasure (Permanently Delete Account)
            </div>
            <p className='text-[11px] text-gray-500 dark:text-gray-400'>
              Under Section 12 of India&apos;s DPDP Act 2023, you can purge your account and permanently erase all incomes, expenses, investments, tax records, and chat history.
            </p>
          </div>

          {!showDeleteConfirm ? (
            <button
              type='button'
              onClick={() => setShowDeleteConfirm(true)}
              className='px-3.5 py-2 rounded-xl bg-white dark:bg-gray-900 border border-rose-300 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 shrink-0 transition-colors'
            >
              Request Data Erasure
            </button>
          ) : (
            <div className='flex items-center gap-2 shrink-0'>
              <button
                type='button'
                onClick={() => setShowDeleteConfirm(false)}
                className='px-3 py-1.5 rounded-lg bg-gray-200 dark:bg-gray-800 text-xs font-medium text-gray-700 dark:text-gray-300'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={isDeletingAccount}
                onClick={handleDeleteAccount}
                className='px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow-sm disabled:opacity-50'
              >
                {isDeletingAccount ? 'Erasing Data...' : 'Yes, Permanently Delete'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Admin Dual-Factor Authentication Modal */}
      {user.isAdmin && (
        <AdminMfaModal
          isOpen={isMfaModalOpen}
          onClose={() => setIsMfaModalOpen(false)}
          adminEmail={user.email}
        />
      )}
    </div>
  );
}
