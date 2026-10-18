'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Zap,
  Landmark,
  Rocket,
  ShieldAlert,
  Check,
  Heart,
  Users,
  Wallet,
  IndianRupee,
  Building2,
  Target,
  CreditCard,
  PartyPopper,
  Clock,
} from 'lucide-react';
import { getCurrentFinancialYear } from '@/lib/calculators';
import { DatePicker } from '@/components/ui/date-picker';

// ---------------------------------------------------------------------------
// Step definitions
// ---------------------------------------------------------------------------
const steps = [
  { step: 1, name: 'Welcome',    desc: 'What DhanAI does',       icon: Sparkles   },
  { step: 2, name: 'About You',  desc: 'Personal details',       icon: User       },
  { step: 3, name: 'Finances',   desc: 'Income & preferences',   icon: Wallet     },
  { step: 4, name: 'Family',     desc: 'Dependents & earners',   icon: Heart      },
  { step: 5, name: 'Compliance', desc: 'SEBI & terms',           icon: ShieldCheck},
  { step: 6, name: 'Launch!',    desc: 'Enter dashboard',        icon: Rocket     },
];

const TOTAL_STEPS = steps.length;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const standardOccupations = [
  'Software Engineer / IT Professional',
  'Salaried Corporate Employee',
  'Business Owner / Entrepreneur',
  'Banking & Financial Services',
  'Freelancer / Self-Employed',
  'Government / PSU Employee',
  'Medical Professional (Doctor / Healthcare)',
  'Chartered Accountant / Finance Expert',
  'Lawyer / Legal Practitioner',
  'Marketing / Sales Professional',
  'Teacher / Professor / Educator',
  'Civil Services / IAS / IPS',
  'Armed Forces / Defence',
  'Architect / Interior Designer',
  'Real Estate Professional',
  'Consultant / Strategy Advisor',
  'Artist / Content Creator / Media',
  'Merchant Navy / Aviation',
  'Agriculture / Farming / Agrotech',
  'Tradesperson / Technician',
  'Retired Professional',
  'Student',
  'Homemaker',
  'Other',
];

const incomeRanges = [
  { value: 'BELOW_25K',  label: 'Below ₹25,000',       sub: 'Entry level'        },
  { value: '25K_50K',    label: '₹25K – ₹50K',         sub: 'Early career'       },
  { value: '50K_1L',     label: '₹50K – ₹1 Lakh',      sub: 'Mid career'         },
  { value: '1L_2.5L',    label: '₹1L – ₹2.5 Lakh',     sub: 'Senior professional'},
  { value: 'ABOVE_2.5L', label: '₹2.5 Lakh+',          sub: 'High income'        },
];

const riskProfiles = [
  {
    value: 'CONSERVATIVE',
    emoji: '🛡️',
    label: 'Conservative',
    badge: 'Low Risk',
    desc: 'I prefer safety over returns. I\'d rather earn less but never lose my capital.',
  },
  {
    value: 'MODERATE',
    emoji: '⚖️',
    label: 'Moderate',
    badge: 'Balanced',
    desc: 'I\'m okay with some market ups & downs for better long-term returns.',
  },
  {
    value: 'AGGRESSIVE',
    emoji: '🚀',
    label: 'Aggressive',
    badge: 'High Growth',
    desc: 'I want maximum wealth growth and can handle short-term market swings.',
  },
];

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export function InteractiveOnboarding({ user }: { user: any }) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [loading, setLoading] = useState(false);

  // Refs
  const nameInputRef  = useRef<HTMLInputElement>(null);
  const stepContainerRef = useRef<HTMLDivElement>(null);

  // Step 2 — About You  (Marital Status moved to Step 4)
  const [name,        setName]        = useState(user.name || '');
  const [dateOfBirth, setDateOfBirth] = useState(
    user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : ''
  );
  const [gender,      setGender]      = useState(user.gender     || '');
  const [occupation,  setOccupation]  = useState(user.occupation || '');

  // Step 3 — Finances
  const [monthlyIncomeRange, setMonthlyIncomeRange] = useState(user.monthlyIncomeRange || '');
  const [riskLevel,  setRiskLevel]  = useState(user.riskLevel  || 'MODERATE');
  const [taxRegime,  setTaxRegime]  = useState(user.taxRegime  || 'NEW');
  const [cityType,   setCityType]   = useState(user.cityType   || 'METRO');       // ← default METRO
  const [primaryGoal,setPrimaryGoal]= useState(user.primaryGoal|| 'RETIREMENT');
  const [hasActiveLoans, setHasActiveLoans] = useState(user.hasActiveLoans ?? false);

  // Step 4 — Family  (Marital Status lives here now)
  const [maritalStatus,    setMaritalStatus]    = useState(user.maritalStatus    || '');
  const [earningMembers,   setEarningMembers]   = useState(user.earningMembers   ?? 1);
  const [spouseDependent,  setSpouseDependent]  = useState(user.spouseDependent  ?? false);
  const [parentsDependent, setParentsDependent] = useState(user.parentsDependent ?? false);
  const [childrenCount,    setChildrenCount]    = useState(user.childrenCount    ?? 0);
  const [siblingCount,     setSiblingCount]     = useState(user.siblingCount     ?? 0);

  // Step 5 — Compliance
  const [agreedTerms,      setAgreedTerms]      = useState(false);
  const [acknowledgedSebi, setAcknowledgedSebi] = useState(false);

  // Validation errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // ---------------------------------------------------------------------------
  // Step transition effects
  // ---------------------------------------------------------------------------
  useEffect(() => {
    stepContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (currentStep === 2) {
      const timer = setTimeout(() => nameInputRef.current?.focus({ preventScroll: true }), 200);
      return () => clearTimeout(timer);
    }
  }, [currentStep]);

  // Bidirectional sync between Marital Status & Spouse Dependent
  useEffect(() => {
    if (spouseDependent && maritalStatus !== 'MARRIED') {
      setMaritalStatus('MARRIED');
    } else if (maritalStatus === 'SINGLE' && spouseDependent) {
      setSpouseDependent(false);
    }
  }, [spouseDependent, maritalStatus]);

  // ---------------------------------------------------------------------------
  // Navigation helpers
  // ---------------------------------------------------------------------------
  const goNext = () => {
    if (!validateStep(currentStep)) return;
    setDirection('forward');
    setCurrentStep((p) => Math.min(TOTAL_STEPS, p + 1));
  };

  const goBack = () => {
    setDirection('back');
    setCurrentStep((p) => Math.max(1, p - 1));
  };

  // Only allow navigating to already-completed steps
  const goToStep = (step: number) => {
    if (step < currentStep) {
      setDirection('back');
      setCurrentStep(step);
    }
  };

  // ---------------------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------------------
  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 2) {
      if (!name.trim())   newErrors.name = 'Please enter your full name';
      if (!dateOfBirth) {
        newErrors.dob = 'Date of birth is required';
      } else {
        const dob   = new Date(dateOfBirth);
        const today = new Date();
        if (dob > today) newErrors.dob = 'Date of birth cannot be in the future';
        const age = today.getFullYear() - dob.getFullYear();
        if (age < 14)    newErrors.dob = 'You must be at least 14 years old';
      }
      if (!gender) newErrors.gender = 'Please select your gender';
    }

    if (step === 3) {
      if (!monthlyIncomeRange) newErrors.income = 'Please select your monthly income range';
    }

    if (step === 5) {
      if (!agreedTerms)      newErrors.terms = 'You must agree to the Terms of Service';
      if (!acknowledgedSebi) newErrors.sebi  = 'You must acknowledge the SEBI disclaimer';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ---------------------------------------------------------------------------
  // Submit
  // ---------------------------------------------------------------------------
  const handleFinishOnboarding = async () => {
    if (!agreedTerms || !acknowledgedSebi) return;

    const depCount = (spouseDependent ? 1 : 0) + (parentsDependent ? 1 : 0) + childrenCount + siblingCount;
    const depList: string[] = [];
    if (spouseDependent)  depList.push('Spouse');
    if (parentsDependent) depList.push('Parents');
    if (childrenCount > 0) depList.push(`${childrenCount} Children`);
    if (siblingCount  > 0) depList.push(`${siblingCount} Siblings`);

    setLoading(true);
    try {
      await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name:               name.trim()          || undefined,
          dateOfBirth:        dateOfBirth           || undefined,
          occupation:         occupation.trim()     || undefined,
          gender,
          maritalStatus:      maritalStatus         || undefined,
          monthlyIncomeRange: monthlyIncomeRange    || undefined,
          riskLevel,
          taxRegime,
          cityType,
          primaryGoal,
          hasActiveLoans,
          earningMembers,
          dependents:         depCount,
          dependentDetails:   depList.join(', ')    || 'None',
          spouseDependent,
          parentsDependent,
          childrenCount,
          siblingCount,
          onboarded:          true,
        }),
      });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Derived helpers
  // ---------------------------------------------------------------------------
  const slideClass =
    direction === 'forward'
      ? 'animate-in fade-in slide-in-from-right-4 duration-300'
      : 'animate-in fade-in slide-in-from-left-4 duration-300';

  const progressPct = Math.round(((currentStep - 1) / (TOTAL_STEPS - 1)) * 100);

  const isContinueDisabled = (): boolean => {
    if (currentStep === 2) return !name.trim() || !dateOfBirth || !gender;
    if (currentStep === 3) return !monthlyIncomeRange;
    if (currentStep === 5) return !agreedTerms || !acknowledgedSebi;
    return false;
  };

  const riskProfileLabel = (val: string) => {
    const p = riskProfiles.find((r) => r.value === val);
    return p ? `${p.label} Profile` : val;
  };

  // ---------------------------------------------------------------------------
  // Render helpers
  // ---------------------------------------------------------------------------
  const FieldError = ({ field }: { field: string }) =>
    errors[field] ? (
      <p className='text-[11px] text-red-500 font-medium mt-1'>{errors[field]}</p>
    ) : null;

  const SelectCard = ({
    selected, onClick, children, className = '',
  }: {
    selected: boolean; onClick: () => void; children: React.ReactNode; className?: string;
  }) => (
    <div
      onClick={onClick}
      className={`rounded-xl border text-left cursor-pointer transition-all ${
        selected
          ? 'border-blue-500 bg-blue-500/5 dark:bg-blue-950/20 ring-2 ring-blue-500/15 shadow-sm'
          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 hover:border-gray-300 dark:hover:border-gray-700'
      } ${className}`}
    >
      {children}
    </div>
  );

  const ToggleCard = ({
    selected, onClick, emoji, label,
  }: {
    selected: boolean; onClick: () => void; emoji: string; label: string;
  }) => (
    <div
      onClick={onClick}
      className={`relative p-2.5 sm:p-3 rounded-xl border text-center text-xs font-bold cursor-pointer transition-all ${
        selected
          ? 'border-blue-500/60 bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400'
          : 'border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400 hover:border-gray-200'
      }`}
    >
      {selected && (
        <div className='absolute -top-1.5 -right-1.5 h-4 w-4 bg-blue-500 rounded-full flex items-center justify-center animate-in zoom-in duration-200'>
          <Check className='h-2.5 w-2.5 text-white' />
        </div>
      )}
      <span className='text-base'>{emoji}</span>
      <span className='block mt-0.5'>{label}</span>
    </div>
  );

  // =========================================================================
  // RENDER
  // =========================================================================
  return (
    <div className='w-full max-w-5xl mx-auto my-auto py-1 sm:py-2'>
      <div className='glass-card p-4 sm:p-6 border border-blue-200/80 dark:border-blue-900/60 bg-white/95 dark:bg-gray-900/95 shadow-2xl rounded-3xl backdrop-blur-xl space-y-3.5 sm:space-y-4 relative'>

        {/* Background glows */}
        <div className='absolute -right-20 -top-20 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none' />
        <div className='absolute -left-20 -bottom-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none' />

        {/* ---- Header ---- */}
        <div className='text-center space-y-1 relative z-10'>
          <div className='inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/80 dark:to-purple-950/80 border border-blue-200/80 dark:border-blue-800/80 px-3.5 py-0.5 text-[10px] sm:text-xs font-extrabold text-blue-700 dark:text-blue-300 shadow-xs'>
            <Sparkles className='h-3 w-3 text-blue-500 animate-pulse' />
            <span>DHANAI ONBOARDING</span>
          </div>
          <h1 className='text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight'>
            {currentStep === 1
              ? `Welcome${name ? `, ${name.split(' ')[0]}` : ''}!`
              : currentStep === 6
              ? 'You\'re All Set! 🎉'
              : 'Setup Your Workspace'}
          </h1>
        </div>

        {/* ---- Progress Bar ---- */}
        <div className='relative z-10 space-y-1'>
          <div className='flex items-center justify-between text-[10px] sm:text-xs font-bold text-gray-400'>
            <span>Step {currentStep} of {TOTAL_STEPS}</span>
            <span>{progressPct}% Complete</span>
          </div>
          <div className='w-full h-1 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden'>
            <div
              className='h-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full transition-all duration-500 ease-out'
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* ---- Stepper Pills ---- */}
        <div className='grid grid-cols-3 sm:grid-cols-6 gap-1.5 sm:gap-2 relative z-10'>
          {steps.map((item) => {
            const Icon    = item.icon;
            const isActive = currentStep === item.step;
            const isDone   = currentStep >  item.step;
            const isFuture = currentStep <  item.step;
            return (
              <div
                key={item.step}
                onClick={() => goToStep(item.step)}
                className={`p-1.5 sm:p-2 rounded-xl border transition-all text-center ${
                  isActive
                    ? 'border-blue-500 bg-blue-500/10 shadow-sm ring-1 ring-blue-500/20 cursor-pointer'
                    : isDone
                    ? 'border-emerald-300 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 cursor-not-allowed'  /* future: readable but inactive */
                }`}
              >
                <div className='flex items-center justify-center mb-0.5'>
                  {isDone ? (
                    <CheckCircle2 className='h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-500' />
                  ) : (
                    <Icon className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${isActive ? 'text-blue-600' : isFuture ? 'text-gray-400 dark:text-gray-500' : 'text-gray-400'}`} />
                  )}
                </div>
                <h3 className={`font-bold text-[9px] sm:text-[10px] md:text-xs leading-tight ${
                  isActive ? 'text-gray-900 dark:text-white'
                  : isDone  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-gray-500 dark:text-gray-400'
                }`}>{item.name}</h3>
              </div>
            );
          })}
        </div>

        {/* ---- Step Content ---- */}
        <div ref={stepContainerRef} className='relative z-10'>

          {/* ================================================================ */}
          {/* STEP 1 — Welcome & Product Tour                                  */}
          {/* ================================================================ */}
          {currentStep === 1 && (
            <div className={`space-y-4 sm:space-y-5 ${slideClass}`}>
              {/* Intro */}
              <div className='text-center space-y-1'>
                <h2 className='font-extrabold text-gray-900 dark:text-white text-base sm:text-lg'>
                  Here&apos;s what DhanAI will do for you
                </h2>
                <p className='text-xs text-gray-500'>
                  Your autonomous financial co-pilot — powered by Indian tax rules &amp; SEBI guidelines
                </p>
                <div className='inline-flex items-center gap-1.5 text-[10px] sm:text-xs text-gray-400 bg-gray-100 dark:bg-gray-800 rounded-full px-3 py-1 mt-1'>
                  <Clock className='h-3 w-3' />
                  <span>Setup takes about 2 minutes</span>
                </div>
              </div>

              {/* Feature cards */}
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-3.5'>
                {[
                  {
                    icon: Zap,
                    title: 'Autonomous Money Engine',
                    desc: `Auto-calculates monthly surplus, 6-month emergency reserves, and FY ${getCurrentFinancialYear()} tax optimizations.`,
                    border: 'border-blue-100 dark:border-blue-900/40',
                    bg: 'bg-blue-50/40 dark:bg-blue-950/20',
                    iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                  },
                  {
                    icon: Landmark,
                    title: 'Multi-Account Networth Tracker',
                    desc: 'Tracks total wealth across savings accounts, FDs, mutual funds, and credit cards in one view.',
                    border: 'border-emerald-100 dark:border-emerald-900/40',
                    bg: 'bg-emerald-50/40 dark:bg-emerald-950/20',
                    iconBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                  },
                  {
                    icon: TrendingUp,
                    title: 'Reverse Goal SIP Engine',
                    desc: 'Computes exact monthly SIP needed to hit your ₹1 Crore+ retirement and housing targets.',
                    border: 'border-purple-100 dark:border-purple-900/40',
                    bg: 'bg-purple-50/40 dark:bg-purple-950/20',
                    iconBg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
                  },
                ].map((card, i) => {
                  const CardIcon = card.icon;
                  return (
                    <div
                      key={i}
                      className={`p-4 sm:p-5 rounded-2xl border ${card.border} ${card.bg} space-y-2 hover:shadow-md transition-all flex flex-col items-center text-center`}
                      style={{ animationDelay: `${i * 100}ms` }}
                    >
                      <div className={`p-2 rounded-xl ${card.iconBg} w-fit`}>
                        <CardIcon className='h-5 w-5' />
                      </div>
                      <h3 className='font-bold text-gray-900 dark:text-white text-xs sm:text-sm leading-snug'>{card.title}</h3>
                      <p className='text-[11px] sm:text-xs text-gray-600 dark:text-gray-300 leading-relaxed'>{card.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 2 — About You                                               */}
          {/* ================================================================ */}
          {currentStep === 2 && (
            <div className={`space-y-4 max-w-xl mx-auto ${slideClass}`}>
              <div className='text-center space-y-0.5'>
                <h2 className='font-extrabold text-gray-900 dark:text-white text-base sm:text-lg'>About You</h2>
                <p className='text-xs text-gray-500'>Basic details to personalize your financial workspace</p>
              </div>

              <div className='space-y-3.5'>
                {/* Full Name */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                    Full Name <span className='text-red-400'>*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    type='text'
                    value={name}
                    onChange={(e) => { setName(e.target.value); setErrors((p) => ({ ...p, name: '' })); }}
                    placeholder='e.g., Maulik Shah'
                    className={`w-full rounded-xl border ${errors.name ? 'border-red-400 focus:border-red-500' : 'border-gray-200 dark:border-gray-700 focus:border-blue-500'} bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 dark:text-white focus:outline-none transition-colors`}
                  />
                  <FieldError field='name' />
                </div>

                {/* DOB + Gender */}
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3.5'>
                  <div>
                    <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                      Date of Birth <span className='text-red-400'>*</span>
                    </label>
                    <DatePicker
                      value={dateOfBirth}
                      onChange={(iso) => { setDateOfBirth(iso); setErrors((p) => ({ ...p, dob: '' })); }}
                      placeholder='Select your date of birth'
                      maxDate={new Date()}
                      minDate={new Date(new Date().getFullYear() - 100, 0, 1)}
                      hasError={!!errors.dob}
                    />
                    <FieldError field='dob' />
                  </div>

                  <div>
                    <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                      Gender <span className='text-red-400'>*</span>
                    </label>
                    <div className='grid grid-cols-3 gap-1.5'>
                      {[
                        { value: 'MALE',   label: '👨 Male'   },
                        { value: 'FEMALE', label: '👩 Female' },
                        { value: 'OTHER',  label: '🧑 Other'  },
                      ].map((g) => (
                        <div
                          key={g.value}
                          onClick={() => { setGender(g.value); setErrors((p) => ({ ...p, gender: '' })); }}
                          className={`p-2 rounded-xl border text-center text-[10px] sm:text-xs font-bold cursor-pointer transition-all ${
                            gender === g.value
                              ? 'border-blue-500/60 bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400'
                              : `${errors.gender ? 'border-red-300' : 'border-gray-100 dark:border-gray-800'} bg-gray-50/50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400 hover:border-gray-200`
                          }`}
                        >
                          {g.label}
                        </div>
                      ))}
                    </div>
                    <FieldError field='gender' />
                  </div>
                </div>

                {/* Occupation */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                    Occupation <span className='text-gray-400 font-normal'>(optional)</span>
                  </label>
                  <input
                    type='text'
                    list='occupations'
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    placeholder='e.g., Software Engineer, Business Owner…'
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3.5 py-2.5 text-xs sm:text-sm text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                  />
                  <datalist id='occupations'>
                    {standardOccupations.map((occ) => <option key={occ} value={occ} />)}
                  </datalist>
                  <p className='text-[10px] text-gray-400 mt-1'>Used to tailor HRA, professional tax, and 80C recommendations.</p>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 3 — Financial Preferences                                   */}
          {/* ================================================================ */}
          {currentStep === 3 && (
            <div className={`space-y-4 max-w-3xl mx-auto ${slideClass}`}>
              <div className='text-center space-y-0.5'>
                <h2 className='font-extrabold text-gray-900 dark:text-white text-base sm:text-lg'>Financial Preferences</h2>
                <p className='text-xs text-gray-500'>Personalises your tax, investment &amp; budgeting advice</p>
              </div>

              <div className='space-y-4'>
                {/* Monthly Income Range — REQUIRED */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>
                    <IndianRupee className='h-3.5 w-3.5 inline-block mr-1' />
                    Monthly Income (Take-home) <span className='text-red-400'>*</span>
                  </label>
                  <div className='grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2'>
                    {incomeRanges.map((r) => (
                      <div
                        key={r.value}
                        onClick={() => { setMonthlyIncomeRange(r.value); setErrors((p) => ({ ...p, income: '' })); }}
                        className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all flex flex-col gap-0.5 ${
                          monthlyIncomeRange === r.value
                            ? 'border-blue-500 bg-blue-500/5 dark:bg-blue-950/20 ring-2 ring-blue-500/15'
                            : `${errors.income ? 'border-red-300' : 'border-gray-200 dark:border-gray-800'} bg-gray-50/50 dark:bg-gray-800/40 hover:border-gray-300`
                        }`}
                      >
                        <span className={`text-xs font-bold block ${monthlyIncomeRange === r.value ? 'text-blue-600 dark:text-blue-400' : 'text-gray-800 dark:text-gray-200'}`}>
                          {r.label}
                        </span>
                        <span className='text-[10px] text-gray-400 block'>{r.sub}</span>
                      </div>
                    ))}
                  </div>
                  <FieldError field='income' />
                </div>

                {/* Risk Profile */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>
                    Investment Risk Profile
                  </label>
                  <div className='grid grid-cols-1 sm:grid-cols-3 gap-2.5'>
                    {riskProfiles.map((r) => (
                      <SelectCard key={r.value} selected={riskLevel === r.value} onClick={() => setRiskLevel(r.value)} className='p-3 flex flex-col justify-between min-h-[95px]'>
                        <div className='flex items-center gap-1.5 mb-1'>
                          <span className='text-base'>{r.emoji}</span>
                          <span className='font-bold text-xs text-gray-900 dark:text-white'>{r.label}</span>
                          <span className={`ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            r.value === 'CONSERVATIVE' ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                            : r.value === 'MODERATE'   ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                            : 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                          }`}>{r.badge}</span>
                        </div>
                        <p className='text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 leading-normal'>{r.desc}</p>
                        {riskLevel === r.value && (
                          <div className='mt-1.5 flex items-center gap-1 text-blue-500'>
                            <Check className='h-3 w-3' />
                            <span className='text-[10px] font-bold'>Selected</span>
                          </div>
                        )}
                      </SelectCard>
                    ))}
                  </div>
                </div>

                {/* Tax Regime */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>
                    Tax Regime for FY {getCurrentFinancialYear()}
                  </label>
                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
                    <SelectCard selected={taxRegime === 'NEW'} onClick={() => setTaxRegime('NEW')} className='p-3'>
                      <div className='flex items-center justify-between mb-1'>
                        <span className='font-bold text-xs text-gray-900 dark:text-white'>New Regime</span>
                        <span className='text-[9px] bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 font-bold px-1.5 py-0.5 rounded-full'>Default</span>
                      </div>
                      <p className='text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 leading-normal'>
                        Lower tax slabs + ₹75,000 standard deduction. No 80C/80D investment deductions.
                      </p>
                    </SelectCard>
                    <SelectCard selected={taxRegime === 'OLD'} onClick={() => setTaxRegime('OLD')} className='p-3'>
                      <div className='flex items-center justify-between mb-1'>
                        <span className='font-bold text-xs text-gray-900 dark:text-white'>Old Regime</span>
                        <span className='text-[9px] bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 font-bold px-1.5 py-0.5 rounded-full'>80C/80D</span>
                      </div>
                      <p className='text-[10px] sm:text-[11px] text-gray-500 dark:text-gray-400 leading-normal'>
                        Better if you invest in PPF, ELSS, NPS, pay Home Loan interest, or claim HRA.
                      </p>
                    </SelectCard>
                  </div>
                  <p className='text-[10px] sm:text-[11px] text-gray-400 mt-1.5 italic'>
                    💡 Not sure? Pick New Regime — DhanAI will compare both and highlight the better option.
                  </p>
                </div>

                {/* City + Primary Goal + Active Loans */}
                <div className='grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-gray-100 dark:border-gray-800/80 pt-3.5'>
                  <div>
                    <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                      <Building2 className='h-3 w-3 inline-block mr-1' />City Type
                    </label>
                    <select
                      value={cityType}
                      onChange={(e) => setCityType(e.target.value)}
                      className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                    >
                      <option value='METRO'>Metro City (Mumbai, Delhi, Bengaluru…)</option>
                      <option value='NON_METRO'>Non-Metro City</option>
                    </select>
                    <p className='text-[10px] text-gray-400 mt-1'>Affects HRA exemption calculation.</p>
                  </div>

                  <div>
                    <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                      <Target className='h-3 w-3 inline-block mr-1' />Primary Goal
                    </label>
                    <select
                      value={primaryGoal}
                      onChange={(e) => setPrimaryGoal(e.target.value)}
                      className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                    >
                      <option value='RETIREMENT'>🏖️ Retirement Planning</option>
                      <option value='HOME'>🏠 Dream Home Purchase</option>
                      <option value='EMERGENCY'>🛡️ Build Emergency Fund</option>
                      <option value='DEBT'>💳 Become Debt Free</option>
                    </select>
                  </div>

                  <div>
                    <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                      <CreditCard className='h-3 w-3 inline-block mr-1' />Active Loans?
                    </label>
                    <div className='grid grid-cols-2 gap-2'>
                      {[
                        { val: false, label: '✅ No' },
                        { val: true,  label: '🏦 Yes' },
                      ].map((opt) => (
                        <div
                          key={String(opt.val)}
                          onClick={() => setHasActiveLoans(opt.val)}
                          className={`p-2 rounded-xl border text-center text-xs font-bold cursor-pointer transition-all ${
                            hasActiveLoans === opt.val
                              ? 'border-blue-500/60 bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400'
                              : 'border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-gray-500 hover:border-gray-200'
                          }`}
                        >
                          {opt.label}
                        </div>
                      ))}
                    </div>
                    <p className='text-[10px] text-gray-400 mt-1'>Home, car or personal loan EMIs.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 4 — Family Structure  (Marital Status moved here)           */}
          {/* ================================================================ */}
          {currentStep === 4 && (
            <div className={`space-y-4 max-w-xl mx-auto ${slideClass}`}>
              <div className='text-center space-y-0.5'>
                <h2 className='font-extrabold text-gray-900 dark:text-white text-base sm:text-lg'>Family Structure</h2>
                <p className='text-xs text-gray-500'>Helps calculate insurance cover, 80D deductions &amp; emergency fund size</p>
              </div>

              <div className='space-y-4'>
                {/* Marital Status — moved from Step 2 */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>
                    Marital Status <span className='text-gray-400 font-normal'>(optional)</span>
                  </label>
                  <div className='grid grid-cols-3 gap-2'>
                    {[
                      { value: 'SINGLE',  label: '🙋 Single'  },
                      { value: 'MARRIED', label: '💍 Married' },
                      { value: 'OTHER',   label: '🤝 Other'   },
                    ].map((m) => (
                      <div
                        key={m.value}
                        onClick={() => {
                          setMaritalStatus(m.value);
                          if (m.value === 'SINGLE') {
                            setSpouseDependent(false);
                          }
                        }}
                        className={`p-2 rounded-xl border text-center text-xs font-bold cursor-pointer transition-all ${
                          maritalStatus === m.value
                            ? 'border-blue-500/60 bg-blue-50/50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400'
                            : 'border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-gray-600 dark:text-gray-400 hover:border-gray-200'
                        }`}
                      >
                        {m.label}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Earning Members */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1'>
                    <Users className='h-3.5 w-3.5 inline-block mr-1' />Earning Family Members
                  </label>
                  <select
                    value={earningMembers}
                    onChange={(e) => setEarningMembers(Number(e.target.value))}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-3 py-2 text-xs font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                  >
                    <option value={1}>1 — Only I earn</option>
                    <option value={2}>2 — Dual income household</option>
                    <option value={3}>3 — Three earners</option>
                    <option value={4}>4+ — Joint family earners</option>
                  </select>
                  <p className='text-[10px] text-gray-400 mt-1'>Multi-earner households can keep a smaller emergency fund (3–4 months vs 6 months).</p>
                </div>

                {/* Dependents */}
                <div>
                  <label className='block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5'>
                    Who depends on your income?
                  </label>
                  <div className='grid grid-cols-2 sm:grid-cols-4 gap-2'>
                    <ToggleCard
                      selected={spouseDependent}
                      onClick={() => {
                        const nextSpouse = !spouseDependent;
                        setSpouseDependent(nextSpouse);
                        if (nextSpouse) {
                          setMaritalStatus('MARRIED');
                        }
                      }}
                      emoji='💑'
                      label='Spouse'
                    />
                    <ToggleCard selected={parentsDependent} onClick={() => setParentsDependent(!parentsDependent)} emoji='👴👵' label='Parents' />
                    <div>
                      <label className='block text-[10px] font-semibold text-gray-500 mb-0.5'>Children</label>
                      <select
                        value={childrenCount}
                        onChange={(e) => setChildrenCount(Number(e.target.value))}
                        className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2 py-1.5 text-xs font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                      >
                        <option value={0}>None</option>
                        <option value={1}>1 Child</option>
                        <option value={2}>2 Children</option>
                        <option value={3}>3+ Children</option>
                      </select>
                    </div>
                    <div>
                      <label className='block text-[10px] font-semibold text-gray-500 mb-0.5'>Siblings</label>
                      <select
                        value={siblingCount}
                        onChange={(e) => setSiblingCount(Number(e.target.value))}
                        className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 px-2 py-1.5 text-xs font-bold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                      >
                        <option value={0}>None</option>
                        <option value={1}>1</option>
                        <option value={2}>2</option>
                        <option value={3}>3+</option>
                      </select>
                    </div>
                  </div>
                  <p className='text-[10px] text-gray-400 mt-1.5'>
                    This step is optional — you can update these details from your profile anytime.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 5 — SEBI & Terms                                            */}
          {/* ================================================================ */}
          {currentStep === 5 && (
            <div className={`space-y-4 max-w-3xl mx-auto ${slideClass}`}>
              <div className='text-center space-y-0.5'>
                <h2 className='font-extrabold text-gray-900 dark:text-white text-base sm:text-lg'>
                  Terms &amp; SEBI Disclaimer
                </h2>
                <p className='text-xs text-gray-500'>Please review the following before accessing your workspace</p>
              </div>

              {/* SEBI Notice */}
              <div className='p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 space-y-2 text-xs relative overflow-hidden'>
                <div className='absolute right-4 top-2 text-amber-500/10 font-black text-3xl select-none pointer-events-none font-mono'>SEBI</div>
                <div className='flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold'>
                  <ShieldAlert className='h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0' />
                  <span>Regulatory Notice — SEBI Educational Disclaimer</span>
                </div>
                <p className='text-gray-700 dark:text-gray-300 leading-relaxed text-[11px] font-medium'>
                  DhanAI is an <strong>automated financial planning calculator</strong>. It is not a SEBI-registered Investment Advisor (RIA) and does not provide personalised investment advice. All recommendations are generated algorithmically for educational purposes only.
                </p>
                <div className='pt-2 border-t border-amber-200/50 dark:border-amber-900/40 text-[10px] text-amber-800/80 dark:text-amber-400/80 leading-relaxed'>
                  ⚠️ <strong>Market Risk Warning:</strong> Investments in securities are subject to market risks. Past performance is not indicative of future returns. Please read all scheme-related documents carefully before investing.
                </div>
              </div>

              {/* Terms summary */}
              <div className='p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 text-xs space-y-1 max-h-24 overflow-y-auto'>
                <h4 className='font-bold text-gray-900 dark:text-white'>Terms of Service &amp; Privacy Policy</h4>
                <p className='text-gray-600 dark:text-gray-300 text-[11px] leading-relaxed'>
                  By accessing DhanAI you agree that all financial projections, FY {getCurrentFinancialYear()} tax estimates, SIP calculations, and goal plans shown in the platform are based solely on the data you provide. DhanAI does not store raw bank credentials. All data is encrypted at rest using 256-bit AES standards and in transit using TLS 1.3.
                </p>
              </div>

              {/* Consent checkboxes */}
              <div className='space-y-2.5 pt-1'>
                <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border ${errors.terms ? 'border-red-300' : 'border-gray-200 dark:border-gray-700'} bg-white dark:bg-gray-800 cursor-pointer hover:border-blue-400 transition-all`}>
                  <input
                    type='checkbox'
                    checked={agreedTerms}
                    onChange={(e) => { setAgreedTerms(e.target.checked); setErrors((p) => ({ ...p, terms: '' })); }}
                    className='h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-0.5 shrink-0'
                  />
                  <span className='text-xs font-medium text-gray-800 dark:text-gray-200'>
                    I have read and agree to the <strong>DhanAI Terms of Service</strong> and <strong>Privacy Policy</strong>.
                  </span>
                </label>
                <FieldError field='terms' />

                <label className={`flex items-start gap-2.5 p-2.5 rounded-xl border ${errors.sebi ? 'border-red-300' : 'border-gray-200 dark:border-gray-700'} bg-white dark:bg-gray-800 cursor-pointer hover:border-blue-400 transition-all`}>
                  <input
                    type='checkbox'
                    checked={acknowledgedSebi}
                    onChange={(e) => { setAcknowledgedSebi(e.target.checked); setErrors((p) => ({ ...p, sebi: '' })); }}
                    className='h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-0.5 shrink-0'
                  />
                  <span className='text-xs font-medium text-gray-800 dark:text-gray-200'>
                    I acknowledge the <strong>SEBI Educational Disclaimer</strong> and understand that DhanAI outputs are automated calculations, not personalised investment advice.
                  </span>
                </label>
                <FieldError field='sebi' />
              </div>
            </div>
          )}

          {/* ================================================================ */}
          {/* STEP 6 — Launch!                                                 */}
          {/* ================================================================ */}
          {currentStep === 6 && (
            <div className={`space-y-4 text-center max-w-lg mx-auto py-2 ${slideClass}`}>
              <div className='mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400 ring-4 ring-emerald-500/20 animate-in zoom-in duration-500'>
                <PartyPopper className='h-8 w-8' />
              </div>

              <div className='space-y-1'>
                <h2 className='font-extrabold text-gray-900 dark:text-white text-xl tracking-tight'>
                  Welcome aboard{name ? `, ${name.split(' ')[0]}` : ''}! 🎉
                </h2>
                <p className='text-xs text-gray-500 dark:text-gray-400'>
                  Your personalised financial workspace is ready. Here&apos;s a summary of what we captured.
                </p>
              </div>

              {/* Config summary */}
              <div className='p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-blue-50/50 dark:from-emerald-950/30 dark:to-blue-950/20 border border-emerald-200/60 dark:border-emerald-900/50 text-xs text-left space-y-2.5'>
                <h4 className='font-bold text-gray-900 dark:text-white text-xs sm:text-sm mb-1'>Your Configuration</h4>
                <div className='grid grid-cols-2 gap-2'>
                  {name && (
                    <div className='flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium'>
                      <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                      <span>{name}</span>
                    </div>
                  )}
                  {gender && (
                    <div className='flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium'>
                      <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                      <span>{gender === 'MALE' ? 'Male' : gender === 'FEMALE' ? 'Female' : 'Other'}</span>
                    </div>
                  )}
                  <div className='flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium'>
                    <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                    <span>{riskProfileLabel(riskLevel)}</span>
                  </div>
                  <div className='flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium'>
                    <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                    <span>{taxRegime === 'NEW' ? 'New Tax Regime' : 'Old Tax Regime'}</span>
                  </div>
                  {monthlyIncomeRange && (
                    <div className='flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium'>
                      <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                      <span>{incomeRanges.find((r) => r.value === monthlyIncomeRange)?.label}</span>
                    </div>
                  )}
                  <div className='flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium'>
                    <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                    <span>{cityType === 'METRO' ? 'Metro City' : 'Non-Metro'}</span>
                  </div>
                  <div className='flex items-center gap-2 text-gray-700 dark:text-gray-300 font-medium col-span-2'>
                    <Check className='h-3.5 w-3.5 text-emerald-500 shrink-0' />
                    <span>
                      {(spouseDependent ? 1 : 0) + (parentsDependent ? 1 : 0) + childrenCount + siblingCount} dependent{((spouseDependent ? 1 : 0) + (parentsDependent ? 1 : 0) + childrenCount + siblingCount) !== 1 ? 's' : ''}, {earningMembers} earner{earningMembers !== 1 ? 's' : ''}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>{/* end step content */}

        {/* ================================================================== */}
        {/* Footer Navigation                                                   */}
        {/* ================================================================== */}
        <div className='pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between relative z-10'>
          <button
            onClick={goBack}
            disabled={currentStep === 1 || loading}
            className='inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-800 px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-30 transition-all'
          >
            <ArrowLeft className='h-3.5 w-3.5' />
            <span>Back</span>
          </button>

          {currentStep < TOTAL_STEPS ? (
            <button
              onClick={goNext}
              disabled={isContinueDisabled()}
              className='inline-flex items-center gap-2 rounded-xl bg-dhan-gradient px-5 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:opacity-95 disabled:opacity-40 transition-all'
            >
              <span>Continue</span>
              <ArrowRight className='h-4 w-4' />
            </button>
          ) : (
            <button
              onClick={handleFinishOnboarding}
              disabled={loading}
              className='inline-flex items-center gap-2 rounded-xl bg-emerald-600 text-white px-6 py-2.5 text-xs font-extrabold shadow-lg shadow-emerald-500/25 hover:bg-emerald-500 disabled:opacity-50 transition-all'
            >
              {loading ? (
                <>
                  <Loader2 className='h-4 w-4 animate-spin' />
                  <span>Launching…</span>
                </>
              ) : (
                <>
                  <Rocket className='h-4 w-4' />
                  <span>Launch DhanAI Workspace</span>
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
