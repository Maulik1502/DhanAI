'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  User,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Loader2,
  Heart,
  Wallet,
  IndianRupee,
  Building2,
  Target,
  Sliders,
  CheckCircle2,
} from 'lucide-react';
import { DatePicker } from '@/components/ui/date-picker';
import { getCurrentFinancialYear } from '@/lib/calculators';

type EditProfileModalProps = {
  isOpen: boolean;
  onClose: () => void;
  user: any;
};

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
  { value: 'BELOW_25K', label: 'Below ₹25,000', sub: 'Entry level' },
  { value: '25K_50K', label: '₹25,000 – ₹50,000', sub: 'Early career' },
  { value: '50K_1L', label: '₹50,000 – ₹1 Lakh', sub: 'Mid career' },
  { value: '1L_2.5L', label: '₹1L – ₹2.5 Lakh', sub: 'Senior professional' },
  { value: 'ABOVE_2.5L', label: '₹2.5 Lakh+', sub: 'High income' },
];

const riskProfiles = [
  {
    value: 'CONSERVATIVE',
    emoji: '🛡️',
    label: 'Conservative',
    badge: 'Low Risk',
    desc: 'Capital preservation first',
  },
  {
    value: 'MODERATE',
    emoji: '⚖️',
    label: 'Moderate',
    badge: 'Balanced',
    desc: 'Balanced risk & return',
  },
  {
    value: 'AGGRESSIVE',
    emoji: '🚀',
    label: 'Aggressive',
    badge: 'High Growth',
    desc: 'Maximum wealth growth',
  },
];

export function EditProfileModal({ isOpen, onClose, user }: EditProfileModalProps) {
  const router = useRouter();

  // Form State
  const [name, setName] = useState(user?.name || '');
  const [dateOfBirth, setDateOfBirth] = useState(
    user?.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : ''
  );
  const [gender, setGender] = useState(user?.gender || '');
  const [occupation, setOccupation] = useState(user?.occupation || '');
  const [customOccupation, setCustomOccupation] = useState('');
  const [isOtherOccupation, setIsOtherOccupation] = useState(false);

  const [monthlyIncomeRange, setMonthlyIncomeRange] = useState(user?.monthlyIncomeRange || '50K_1L');
  const [riskLevel, setRiskLevel] = useState(user?.riskLevel || 'MODERATE');
  const [taxRegime, setTaxRegime] = useState(user?.taxRegime || 'NEW');
  const [cityType, setCityType] = useState(user?.cityType || 'METRO');
  const [primaryGoal, setPrimaryGoal] = useState(user?.primaryGoal || 'RETIREMENT');
  const [hasActiveLoans, setHasActiveLoans] = useState(user?.hasActiveLoans || false);

  const [maritalStatus, setMaritalStatus] = useState(user?.maritalStatus || 'SINGLE');
  const [spouseDependent, setSpouseDependent] = useState(user?.spouseDependent || false);
  const [parentsDependent, setParentsDependent] = useState(user?.parentsDependent || false);
  const [childrenCount, setChildrenCount] = useState(user?.childrenCount || 0);
  const [siblingCount, setSiblingCount] = useState(user?.siblingCount || 0);
  const [earningMembers, setEarningMembers] = useState(user?.earningMembers || 1);

  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'personal' | 'financial' | 'family'>('personal');

  // Synchronize state when user prop changes or modal opens
  useEffect(() => {
    if (user && isOpen) {
      setName(user.name || '');
      setDateOfBirth(user.dateOfBirth ? new Date(user.dateOfBirth).toISOString().split('T')[0] : '');
      setGender(user.gender || '');

      const occ = user.occupation || '';
      if (occ && !standardOccupations.includes(occ)) {
        setIsOtherOccupation(true);
        setOccupation('Other');
        setCustomOccupation(occ);
      } else {
        setIsOtherOccupation(occ === 'Other');
        setOccupation(occ || 'Software Engineer / IT Professional');
        setCustomOccupation('');
      }

      setMonthlyIncomeRange(user.monthlyIncomeRange || '50K_1L');
      setRiskLevel(user.riskLevel || 'MODERATE');
      setTaxRegime(user.taxRegime || 'NEW');
      setCityType(user.cityType || 'METRO');
      setPrimaryGoal(user.primaryGoal || 'RETIREMENT');
      setHasActiveLoans(user.hasActiveLoans || false);

      setMaritalStatus(user.maritalStatus || 'SINGLE');
      setSpouseDependent(user.spouseDependent || false);
      setParentsDependent(user.parentsDependent || false);
      setChildrenCount(user.childrenCount || 0);
      setSiblingCount(user.siblingCount || 0);
      setEarningMembers(user.earningMembers || 1);
    }
  }, [user, isOpen]);

  // Handle marital status sync
  const handleMaritalChange = (status: string) => {
    setMaritalStatus(status);
    if (status === 'SINGLE') {
      setSpouseDependent(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);

    const finalOccupation = isOtherOccupation
      ? customOccupation.trim() || 'Other'
      : occupation;

    // Calculate total dependents and summary string
    let depCount = 0;
    const depList: string[] = [];

    if (maritalStatus === 'MARRIED' && spouseDependent) {
      depCount++;
      depList.push('Spouse');
    }
    if (parentsDependent) {
      depCount++;
      depList.push('Parents');
    }
    if (childrenCount > 0) {
      depCount += childrenCount;
      depList.push(`${childrenCount} ${childrenCount === 1 ? 'Child' : 'Children'}`);
    }
    if (siblingCount > 0) {
      depCount += siblingCount;
      depList.push(`${siblingCount} ${siblingCount === 1 ? 'Sibling' : 'Siblings'}`);
    }

    try {
      const res = await fetch('/api/user', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim() || undefined,
          dateOfBirth: dateOfBirth || undefined,
          occupation: finalOccupation,
          gender,
          maritalStatus,
          monthlyIncomeRange,
          riskLevel,
          taxRegime,
          cityType,
          primaryGoal,
          hasActiveLoans,
          earningMembers,
          dependents: depCount,
          dependentDetails: depList.join(', ') || 'None',
          spouseDependent,
          parentsDependent,
          childrenCount,
          siblingCount,
          onboarded: true,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to update profile. Please try again.');
      }

      setSuccessMsg('Profile updated successfully!');
      setTimeout(() => {
        router.refresh();
        onClose();
      }, 600);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overflow-y-auto custom-scrollbar'>
      <div className='bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-8'>
        {/* Header Banner */}
        <div className='bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-6 text-white relative'>
          <button
            onClick={onClose}
            className='absolute top-4 right-4 rounded-full p-1.5 bg-white/10 hover:bg-white/20 text-white transition-colors'
            title='Close'
          >
            <X className='h-5 w-5' />
          </button>

          <div className='flex items-center gap-2 text-xs font-semibold text-blue-200 uppercase tracking-wider mb-1'>
            <Sliders className='h-4 w-4' /> Edit Financial Parameters
          </div>
          <h2 className='text-xl sm:text-2xl font-extrabold tracking-tight'>Update Profile & Preferences</h2>
          <p className='text-xs text-blue-100/80 mt-1'>
            Modify your personal details, income bracket, family structure, and risk tolerance
          </p>
        </div>

        {/* Tab Navigation */}
        <div className='flex border-b border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 px-6 pt-3 gap-2 text-xs font-bold'>
          <button
            type='button'
            onClick={() => setActiveTab('personal')}
            className={`pb-3 px-3 flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === 'personal'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <User className='h-3.5 w-3.5' /> Personal Info
          </button>

          <button
            type='button'
            onClick={() => setActiveTab('financial')}
            className={`pb-3 px-3 flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === 'financial'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Wallet className='h-3.5 w-3.5' /> Income & Risk
          </button>

          <button
            type='button'
            onClick={() => setActiveTab('family')}
            className={`pb-3 px-3 flex items-center gap-1.5 border-b-2 transition-all ${
              activeTab === 'family'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Heart className='h-3.5 w-3.5' /> Family & Structure
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className='p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar'>
          {error && (
            <div className='p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-semibold'>
              {error}
            </div>
          )}

          {successMsg && (
            <div className='p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2'>
              <CheckCircle2 className='h-4 w-4' /> {successMsg}
            </div>
          )}

          {/* TAB 1: Personal Info */}
          {activeTab === 'personal' && (
            <div className='space-y-4'>
              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Full Name</label>
                <input
                  type='text'
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3.5 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                  placeholder='Your full name'
                  required
                />
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Date of Birth</label>
                  <DatePicker value={dateOfBirth} onChange={setDateOfBirth} placeholder='Select birth date' />
                </div>

                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                  >
                    <option value=''>Select Gender</option>
                    <option value='MALE'>Male</option>
                    <option value='FEMALE'>Female</option>
                    <option value='OTHER'>Other</option>
                  </select>
                </div>
              </div>

              <div className='space-y-1.5'>
                <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Occupation</label>
                <select
                  value={isOtherOccupation ? 'Other' : occupation}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'Other') {
                      setIsOtherOccupation(true);
                    } else {
                      setIsOtherOccupation(false);
                      setOccupation(val);
                    }
                  }}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                >
                  {standardOccupations.map((occ) => (
                    <option key={occ} value={occ}>
                      {occ}
                    </option>
                  ))}
                </select>

                {isOtherOccupation && (
                  <input
                    type='text'
                    value={customOccupation}
                    onChange={(e) => setCustomOccupation(e.target.value)}
                    placeholder='Specify your custom occupation'
                    className='w-full mt-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3.5 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none animate-in fade-in'
                  />
                )}
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2'>
                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>City Type (HRA Category)</label>
                  <select
                    value={cityType}
                    onChange={(e) => setCityType(e.target.value)}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                  >
                    <option value='METRO'>Metro City (50% HRA Exemption)</option>
                    <option value='NON_METRO'>Non-Metro (40% HRA Exemption)</option>
                  </select>
                </div>

                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Active Loans / EMIs</label>
                  <select
                    value={hasActiveLoans ? 'YES' : 'NO'}
                    onChange={(e) => setHasActiveLoans(e.target.value === 'YES')}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                  >
                    <option value='NO'>No active loans or EMIs</option>
                    <option value='YES'>Yes, I have ongoing loans / EMIs</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Income & Risk */}
          {activeTab === 'financial' && (
            <div className='space-y-5'>
              <div className='space-y-2'>
                <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Monthly Income Bracket</label>
                <div className='grid grid-cols-1 sm:grid-cols-2 gap-2.5'>
                  {incomeRanges.map((inc) => (
                    <button
                      key={inc.value}
                      type='button'
                      onClick={() => setMonthlyIncomeRange(inc.value)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        monthlyIncomeRange === inc.value
                          ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      <p className='font-bold text-xs text-gray-900 dark:text-white'>{inc.label}</p>
                      <p className='text-[10px] text-gray-500'>{inc.sub}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className='space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800'>
                <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Risk Profile</label>
                <div className='grid grid-cols-3 gap-2.5'>
                  {riskProfiles.map((rp) => (
                    <button
                      key={rp.value}
                      type='button'
                      onClick={() => setRiskLevel(rp.value)}
                      className={`p-3 rounded-xl border text-center transition-all ${
                        riskLevel === rp.value
                          ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800'
                      }`}
                    >
                      <div className='text-xl mb-1'>{rp.emoji}</div>
                      <p className='font-bold text-xs text-gray-900 dark:text-white'>{rp.label}</p>
                      <span className='text-[9px] text-gray-500 block mt-0.5'>{rp.badge}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100 dark:border-gray-800'>
                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Tax Regime Preference</label>
                  <select
                    value={taxRegime}
                    onChange={(e) => setTaxRegime(e.target.value)}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                  >
                    <option value='NEW'>New Tax Regime (Section 115BAC)</option>
                    <option value='OLD'>Old Tax Regime (With Deductions)</option>
                  </select>
                </div>

                <div className='space-y-1.5'>
                  <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Primary Focus Goal</label>
                  <select
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none uppercase'
                  >
                    <option value='RETIREMENT'>Early Retirement / FIRE</option>
                    <option value='WEALTH_CREATION'>Wealth Creation</option>
                    <option value='HOME_PURCHASE'>Buying Property / House</option>
                    <option value='CHILD_EDUCATION'>Children Education</option>
                    <option value='EMERGENCY_SECURITY'>Financial Security</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Family & Structure */}
          {activeTab === 'family' && (
            <div className='space-y-5'>
              <div className='space-y-2'>
                <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Marital Status</label>
                <div className='grid grid-cols-2 gap-3'>
                  <button
                    type='button'
                    onClick={() => handleMaritalChange('SINGLE')}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      maritalStatus === 'SINGLE'
                        ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span className='font-bold text-xs text-gray-900 dark:text-white'>Single</span>
                  </button>

                  <button
                    type='button'
                    onClick={() => handleMaritalChange('MARRIED')}
                    className={`p-3 rounded-xl border text-center transition-all ${
                      maritalStatus === 'MARRIED'
                        ? 'border-blue-500 bg-blue-500/10 ring-2 ring-blue-500/20'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 hover:bg-gray-100 dark:hover:bg-gray-800'
                    }`}
                  >
                    <span className='font-bold text-xs text-gray-900 dark:text-white'>Married</span>
                  </button>
                </div>
              </div>

              <div className='space-y-3 pt-2 border-t border-gray-100 dark:border-gray-800'>
                <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Financial Dependents</label>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs'>
                  {maritalStatus === 'MARRIED' && (
                    <label className='p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'>
                      <span className='font-medium text-gray-900 dark:text-white'>Spouse Dependent</span>
                      <input
                        type='checkbox'
                        checked={spouseDependent}
                        onChange={(e) => setSpouseDependent(e.target.checked)}
                        className='h-4 w-4 rounded-md text-blue-600 focus:ring-blue-500'
                      />
                    </label>
                  )}

                  <label className='p-3 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/40 flex items-center justify-between cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-all'>
                    <span className='font-medium text-gray-900 dark:text-white'>Parents Dependent</span>
                    <input
                      type='checkbox'
                      checked={parentsDependent}
                      onChange={(e) => setParentsDependent(e.target.checked)}
                      className='h-4 w-4 rounded-md text-blue-600 focus:ring-blue-500'
                    />
                  </label>
                </div>

                <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2'>
                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Children Count</label>
                    <input
                      type='number'
                      min='0'
                      max='10'
                      value={childrenCount}
                      onChange={(e) => setChildrenCount(parseInt(e.target.value) || 0)}
                      className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3.5 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                    />
                  </div>

                  <div className='space-y-1.5'>
                    <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Dependent Siblings</label>
                    <input
                      type='number'
                      min='0'
                      max='10'
                      value={siblingCount}
                      onChange={(e) => setSiblingCount(parseInt(e.target.value) || 0)}
                      className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3.5 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                    />
                  </div>
                </div>
              </div>

              <div className='space-y-1.5 pt-2 border-t border-gray-100 dark:border-gray-800'>
                <label className='text-xs font-bold text-gray-700 dark:text-gray-300'>Earning Family Members</label>
                <input
                  type='number'
                  min='1'
                  max='10'
                  value={earningMembers}
                  onChange={(e) => setEarningMembers(parseInt(e.target.value) || 1)}
                  className='w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3.5 py-2 text-xs font-semibold text-gray-900 dark:text-white focus:border-blue-500 focus:outline-none'
                />
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className='pt-4 border-t border-gray-200 dark:border-gray-800 flex items-center justify-between'>
            <button
              type='button'
              onClick={onClose}
              className='px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors'
            >
              Cancel
            </button>

            <button
              type='submit'
              disabled={loading}
              className='inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-bold shadow-md hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 transition-all'
            >
              {loading ? (
                <>
                  <Loader2 className='h-4 w-4 animate-spin' />
                  Saving...
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
