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
  Crown,
} from 'lucide-react';
import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { getCurrentFinancialYear } from '@/lib/calculators';
import { ProfileAvatar } from '@/components/shared/profile-avatar';
import { EditProfileForm } from '@/components/profile/edit-profile-form';
import { AdminMfaModal } from '@/components/admin/admin-mfa-modal';
import { useCredits } from '@/hooks/useCredits';
import { PLAN_THEMES, getPlanTheme, normalizePlanTier, type PlanTier } from '@/lib/theme/plan-themes';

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
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isResettingData, setIsResettingData] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [planToast, setPlanToast] = useState<string | null>(null);
  const { credits } = useCredits();

  const currentPlan = credits?.plan || user.plan || 'PRO';
  const normalizedCurrentPlan = normalizePlanTier(currentPlan);
  const activePlanTheme = getPlanTheme(currentPlan);

  const handleResetFinancialData = async () => {
    setIsResettingData(true);
    setDeleteError(null);
    try {
      const res = await fetch('/api/user/reset-data', { method: 'POST' });
      if (res.ok) {
        setShowResetConfirm(false);
        setPlanToast('All financial data cleared. You are starting fresh!');
        setTimeout(() => setPlanToast(null), 3500);
        router.refresh();
      } else {
        setDeleteError('Failed to clear financial data. Please try again.');
      }
    } catch {
      setDeleteError('Network error while clearing financial data.');
    } finally {
      setIsResettingData(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await fetch('/api/user', { method: 'DELETE' });
      if (res.ok) {
        await signOut({ callbackUrl: '/login' });
      } else {
        setDeleteError('Failed to erase account. Please try again.');
      }
    } catch {
      setDeleteError('Network error while erasing account.');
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
        <div className='glass-card border border-slate-200/90 dark:border-slate-800/90 shadow-xs md:col-span-1 flex flex-col items-center rounded-2xl relative overflow-hidden text-center md:sticky md:top-24'>
          {/* Plan-Aware Gradient Cover Banner */}
          <div className={`w-full h-24 bg-gradient-to-r ${activePlanTheme.gradientClass} relative shrink-0`}>
            <div className='absolute inset-0 bg-black/10 pointer-events-none' />
            <div className='absolute left-4 top-3.5 text-[11px] font-semibold text-white/85 tracking-wide'>
              DhanAI Profile
            </div>
          </div>

          {/* Profile Avatar overlapping banner */}
          <div className='-mt-12 relative z-10'>
            <ProfileAvatar src={user.avatar} fallbackInitial={(user.name || 'U').charAt(0)} size='lg' />
          </div>

          {/* User Details */}
          <div className='p-5 pt-3 space-y-4 w-full text-center'>
            <div className='space-y-1'>
              <h2 className='font-bold text-slate-900 dark:text-white text-lg tracking-tight'>{user.name || 'Investor'}</h2>
              <p className='text-xs text-slate-500 dark:text-slate-400 font-mono truncate'>{user.email}</p>
            </div>

            {/* Verified Badge */}
            <span className={`rounded-xl text-xs font-semibold px-3 py-2 flex items-center justify-center gap-1.5 w-full border transition-colors ${activePlanTheme.badgeClass}`}>
              <CheckCircle2 className={`h-4 w-4 shrink-0 ${activePlanTheme.accentTextClass}`} />
              <span className='truncate'>Verified {activePlanTheme.displayName}</span>
            </span>

            {/* Profile Calibration Widget */}
            <div className='w-full p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-left space-y-2 text-xs'>
              <div className='flex items-center justify-between'>
                <span className='text-slate-600 dark:text-slate-400 font-medium'>Profile Calibration</span>
                <span className='font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-xs font-mono tabular-nums'>
                  <Sparkles className='h-3 w-3' /> 100%
                </span>
              </div>
              <div className='w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden'>
                <div className='h-full bg-gradient-to-r from-emerald-500 to-blue-500 w-full rounded-full' />
              </div>
            </div>

            {/* Quick Stats */}
            <div className='w-full px-3.5 py-1 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 text-left divide-y divide-slate-200/60 dark:divide-slate-800/80 text-xs'>
              <div className='flex items-center justify-between py-2.5 gap-3'>
                <span className='text-slate-500 dark:text-slate-400 shrink-0'>Account Status</span>
                <span className='font-semibold text-emerald-600 dark:text-emerald-400'>Active</span>
              </div>
              <div className='flex items-center justify-between py-2.5 gap-3'>
                <span className='text-slate-500 dark:text-slate-400 shrink-0'>Fiscal Year</span>
                <span className='font-semibold font-mono text-slate-900 dark:text-white tabular-nums'>FY {getCurrentFinancialYear()}</span>
              </div>
              <div className='flex items-center justify-between py-2.5 gap-3'>
                <span className='text-slate-500 dark:text-slate-400 shrink-0'>Primary Goal</span>
                <span className='font-semibold text-slate-900 dark:text-white truncate max-w-[165px] text-right' title={user.primaryGoal || 'Retirement'}>
                  {user.primaryGoal || 'Retirement'}
                </span>
              </div>
              <div className='flex items-center justify-between py-2.5 gap-3'>
                <span className='text-slate-500 dark:text-slate-400 shrink-0'>Risk Level</span>
                <span className='font-semibold text-blue-600 dark:text-blue-400'>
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
          <div className='glass-card p-5 sm:p-6 border border-slate-200/90 dark:border-slate-800/90 shadow-xs space-y-6 md:col-span-2 rounded-2xl flex flex-col justify-between animate-in fade-in duration-200'>
            <div className='space-y-6'>
              <div className='flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800'>
                <h2 className='font-bold text-slate-900 dark:text-white text-base tracking-tight flex items-center gap-2'>
                  <Sliders className='h-4 w-4 text-blue-600 dark:text-blue-400' />
                  Financial Parameters &amp; Settings
                </h2>
                <button
                  type='button'
                  onClick={() => setIsEditing(true)}
                  className='text-xs font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors'
                >
                  <Edit3 className='h-3.5 w-3.5' /> Edit
                </button>
              </div>

              {/* Group 1: Personal & Household */}
              <div className='space-y-2'>
                <h3 className='text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5'>
                  <UserCheck className='h-3.5 w-3.5 text-slate-400' /> Personal &amp; Household
                </h3>
                <div className='rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 divide-y divide-slate-200/60 dark:divide-slate-800/80 text-xs sm:text-[13px]'>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0'>
                      <Calendar className='h-3.5 w-3.5' /> Date of Birth &amp; Gender
                    </span>
                    <span className='font-semibold text-slate-900 dark:text-white text-right'>
                      {dobFormatted} {calculatedAge ? <span className='text-xs text-slate-500 font-normal'>({calculatedAge} Yrs)</span> : null} · {user.gender ? (user.gender === 'MALE' ? 'Male' : user.gender === 'FEMALE' ? 'Female' : 'Other') : 'Not Set'}
                    </span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Occupation</span>
                    <span className='font-semibold text-slate-900 dark:text-white text-right truncate'>{user.occupation || 'Salaried Professional'}</span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 flex items-center gap-1.5 shrink-0'>
                      <Heart className='h-3.5 w-3.5' /> Marital Status
                    </span>
                    <span className='font-semibold text-slate-900 dark:text-white text-right'>
                      {user.maritalStatus ? (user.maritalStatus === 'MARRIED' ? 'Married' : user.maritalStatus === 'SINGLE' ? 'Single' : 'Other') : 'Not Specified'}
                    </span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Household Dependents</span>
                    <span className='font-semibold text-slate-900 dark:text-white text-right'>
                      {user.dependents || 0} Dependent(s) · {user.earningMembers || 1} Earner(s)
                      {formattedDetails && (
                        <span className='text-[11px] text-slate-500 dark:text-slate-400 font-normal block mt-0.5'>({formattedDetails})</span>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Group 2: Income & Tax Profile */}
              <div className='space-y-2'>
                <h3 className='text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5'>
                  <IndianRupee className='h-3.5 w-3.5 text-slate-400' /> Income &amp; Tax Profile
                </h3>
                <div className='rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 divide-y divide-slate-200/60 dark:divide-slate-800/80 text-xs sm:text-[13px]'>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Monthly Income Bracket</span>
                    <span className='font-semibold font-mono text-slate-900 dark:text-white text-right'>
                      {user.monthlyIncomeRange ? (incomeRangesMap[user.monthlyIncomeRange] || user.monthlyIncomeRange) : 'Not Specified'}
                    </span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Tax Regime Preference</span>
                    <span className='font-semibold text-emerald-600 dark:text-emerald-400 text-right'>
                      FY {getCurrentFinancialYear()} {user.taxRegime || 'NEW'} Regime
                    </span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>City Type (HRA)</span>
                    <span className='font-semibold text-slate-900 dark:text-white text-right'>
                      {user.cityType === 'METRO' ? 'Metro (50% Exemption)' : 'Non-Metro (40% Exemption)'}
                    </span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Active Loans / EMIs</span>
                    <span className='font-semibold text-slate-900 dark:text-white text-right'>
                      {user.hasActiveLoans ? 'Yes, active EMIs' : 'No active loans'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Group 3: Wealth & Plan Settings */}
              <div className='space-y-2'>
                <h3 className='text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5'>
                  <ShieldCheck className='h-3.5 w-3.5 text-slate-400' /> Wealth &amp; Membership Settings
                </h3>
                <div className='rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 px-4 divide-y divide-slate-200/60 dark:divide-slate-800/80 text-xs sm:text-[13px]'>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Risk Profile</span>
                    <span className='font-semibold text-blue-600 dark:text-blue-400 text-right'>
                      {user.riskLevel ? user.riskLevel.charAt(0) + user.riskLevel.slice(1).toLowerCase() + ' Profile' : 'Moderate Profile'}
                    </span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Primary Focus Goal</span>
                    <span className='font-semibold text-slate-900 dark:text-white text-right truncate max-w-[240px]' title={user.primaryGoal || 'Retirement'}>
                      {user.primaryGoal || 'Retirement'}
                    </span>
                  </div>
                  <div className='py-3 flex items-center justify-between gap-4'>
                    <span className='text-slate-500 dark:text-slate-400 shrink-0'>Subscription Tier</span>
                    <span className={`font-semibold text-right ${activePlanTheme.accentTextClass}`}>
                      {activePlanTheme.displayName} Active
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className='pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
              <span className='text-xs text-slate-500 dark:text-slate-400'>Need to update your financial parameters?</span>
              <button
                type='button'
                onClick={() => setIsEditing(true)}
                className='w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 text-xs font-semibold shadow-xs transition-colors active:scale-[0.98]'
              >
                <Edit3 className='h-3.5 w-3.5' />
                <span>Edit Profile &amp; Preferences</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Floating Plan Update Toast */}
      {planToast && (
        <div className='fixed bottom-6 right-6 z-50 rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-gray-900 px-5 py-3.5 text-xs font-bold shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 border border-gray-700 dark:border-gray-200'>
          <Sparkles className='h-4 w-4 text-amber-400 dark:text-amber-600' />
          <span>{planToast}</span>
        </div>
      )}

      {/* Multi-Tier Plan & Subscription Showcase */}
      <div className='glass-card p-6 border border-gray-200/80 dark:border-gray-800/80 rounded-2xl space-y-4'>
        <div className='flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800 flex-wrap gap-2'>
          <div className='flex items-center gap-2'>
            <Crown className='h-5 w-5 text-amber-500' />
            <div>
              <h3 className='font-bold text-gray-900 dark:text-white text-base tracking-tight'>
                DhanAI Membership &amp; Intelligent Tiers
              </h3>
              <p className='text-xs text-gray-500 dark:text-gray-400'>
                Multi-tier wealth capabilities tailored for Starter, Professional, and Sovereign Family Offices
              </p>
            </div>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold border ${activePlanTheme.badgeClass}`}>
            Active: {activePlanTheme.displayName}
          </span>
        </div>

        <div className='grid grid-cols-1 md:grid-cols-3 gap-4 pt-2'>
          {(['FREE', 'PRO', 'ELITE'] as PlanTier[]).map((tierKey) => {
            const tier = PLAN_THEMES[tierKey];
            const isCurrent = normalizedCurrentPlan === tierKey;
            return (
              <div
                key={tierKey}
                className={`relative rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                  isCurrent
                    ? `${tier.cardBorderClass} ${tier.cardBgClass} ring-2 ring-blue-500/30 shadow-md`
                    : 'border-gray-200/80 dark:border-gray-800/80 bg-white/50 dark:bg-gray-900/50 hover:border-gray-300 dark:hover:border-gray-700'
                }`}
              >
                {isCurrent && (
                  <span className='absolute -top-2.5 right-4 rounded-full bg-blue-600 text-white text-[10px] font-extrabold px-2.5 py-0.5 shadow-xs'>
                    CURRENT ACTIVE PLAN
                  </span>
                )}
                <div>
                  <div className='flex items-center justify-between gap-2'>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${tier.badgeClass}`}>
                      {tier.shortLabel} TIER
                    </span>
                    <span className='text-[10px] font-mono text-gray-500 dark:text-gray-400 font-semibold'>
                      {tier.creditQuota}
                    </span>
                  </div>

                  <h4 className='font-extrabold text-base text-gray-900 dark:text-white mt-2'>
                    {tier.displayName}
                  </h4>
                  <p className='text-xs text-gray-500 dark:text-gray-400 mt-1 min-h-[36px]'>
                    {tier.tagline}
                  </p>

                  <ul className='mt-4 space-y-2 border-t border-gray-100 dark:border-gray-800/80 pt-3'>
                    {tier.features.map((feat, idx) => (
                      <li key={idx} className='text-xs text-gray-600 dark:text-gray-300 flex items-start gap-1.5'>
                        <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${tier.accentTextClass}`} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className='mt-6 pt-3 border-t border-gray-100 dark:border-gray-800/60'>
                  {isCurrent ? (
                    <div className='w-full text-center py-2 rounded-xl text-xs font-bold text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800'>
                      Current Tier
                    </div>
                  ) : (
                    <button
                      type='button'
                      onClick={() => {
                        setPlanToast(`Plan change requested for ${tier.displayName}. Tier preference updated!`);
                        setTimeout(() => setPlanToast(null), 3500);
                      }}
                      className={`w-full py-2 rounded-xl text-xs font-bold transition-all ${tier.buttonClass}`}
                    >
                      Select {tier.shortLabel}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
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

        {/* Clear Financial Data (Start Fresh without deleting account) */}
        <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40'>
          <div className='space-y-0.5'>
            <div className='flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300'>
              <AlertCircle className='h-4 w-4' /> Clear Financial Data (Start Fresh)
            </div>
            <p className='text-[11px] text-slate-600 dark:text-slate-400'>
              Erase all incomes, expenses, bank balances, investments, goals, insurance, tax records, and chat history while keeping your login account intact.
            </p>
          </div>

          {!showResetConfirm ? (
            <button
              type='button'
              onClick={() => setShowResetConfirm(true)}
              className='w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-white dark:bg-gray-900 border border-amber-300 dark:border-amber-800 text-xs font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 shrink-0 transition-colors'
            >
              Clear Data &amp; Start Fresh
            </button>
          ) : (
            <div className='flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto'>
              <button
                type='button'
                onClick={() => setShowResetConfirm(false)}
                className='px-3 py-1.5 rounded-lg bg-gray-200 dark:bg-gray-800 text-xs font-medium text-gray-700 dark:text-gray-300'
              >
                Cancel
              </button>
              <button
                type='button'
                disabled={isResettingData}
                onClick={handleResetFinancialData}
                className='px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-xs font-bold text-white shadow-sm disabled:opacity-50'
              >
                {isResettingData ? 'Clearing...' : 'Yes, Clear All Data'}
              </button>
            </div>
          )}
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
              className='w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-white dark:bg-gray-900 border border-rose-300 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 shrink-0 transition-colors'
            >
              Request Data Erasure
            </button>
          ) : (
            <div className='flex items-center justify-end gap-2 shrink-0 w-full sm:w-auto'>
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
        {deleteError && (
          <p className='text-xs text-rose-600 dark:text-rose-400 font-semibold px-1'>{deleteError}</p>
        )}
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
