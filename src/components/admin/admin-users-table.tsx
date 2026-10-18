'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Users,
  ShieldCheck,
  UserCheck,
  KeyRound,
  Eye,
  X,
  Copy,
  Check,
  Calendar,
  Briefcase,
  MapPin,
  Target,
  CreditCard,
  FileText,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

export interface AdminUserData {
  id: string;
  name: string | null;
  email: string;
  plan: string;
  riskLevel: string;
  onboarded: boolean;
  isAdminPanelUser: boolean;
  createdAt: string | Date;
  age?: number | null;
  occupation?: string | null;
  cityType?: string | null;
  hasActiveLoans?: boolean;
  primaryGoal?: string | null;
  monthlyIncomeRange?: string | null;
  dependents?: number;
  taxRegime?: string;
  roleBadgeText: string;
  isMaster: boolean;
  hasAdminPanel: boolean;
}

interface AdminUsersTableProps {
  users: AdminUserData[];
}

export function AdminUsersTable({ users }: AdminUsersTableProps) {
  const [selectedUser, setSelectedUser] = useState<AdminUserData | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <>
      <div className='overflow-x-auto'>
        <table className='w-full text-left text-xs'>
          <thead className='bg-gray-50 dark:bg-gray-800/60 text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold border-b border-gray-100 dark:border-gray-800'>
            <tr>
              <th className='px-6 py-3.5'>User</th>
              <th className='px-6 py-3.5'>Email</th>
              <th className='px-6 py-3.5'>Role</th>
              <th className='px-6 py-3.5'>Plan</th>
              <th className='px-6 py-3.5'>Risk Level</th>
              <th className='px-6 py-3.5'>Onboarded</th>
              <th className='px-6 py-3.5 text-right'>Action</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-gray-100 dark:divide-gray-800 text-gray-800 dark:text-gray-200 font-medium'>
            {users.length === 0 ? (
              <tr>
                <td colSpan={7} className='text-center py-12 text-gray-400'>
                  No platform users found matching your search.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr
                  key={u.id}
                  onClick={() => setSelectedUser(u)}
                  className='hover:bg-purple-50/40 dark:hover:bg-purple-950/20 transition-colors cursor-pointer group'
                >
                  <td className='px-6 py-4 font-bold flex items-center gap-2.5'>
                    <div className='flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-bold text-xs shrink-0'>
                      {(u.name || 'U').charAt(0)}
                    </div>
                    <span className='group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors'>
                      {u.name || 'Investor'}
                    </span>
                  </td>
                  <td className='px-6 py-4 font-mono text-gray-600 dark:text-gray-400'>
                    {u.email}
                  </td>
                  <td className='px-6 py-4'>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        u.isMaster
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          : u.hasAdminPanel
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {u.roleBadgeText}
                    </span>
                  </td>
                  <td className='px-6 py-4'>
                    <span className='rounded-md bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 px-2 py-0.5 text-[10px] font-bold'>
                      {u.plan}
                    </span>
                  </td>
                  <td className='px-6 py-4 text-gray-600 dark:text-gray-400'>
                    {u.riskLevel}
                  </td>
                  <td className='px-6 py-4'>
                    {u.onboarded ? (
                      <span className='text-emerald-600 dark:text-emerald-400 font-bold text-[11px] flex items-center gap-1'>
                        <UserCheck className='h-3.5 w-3.5' /> Yes
                      </span>
                    ) : (
                      <span className='text-amber-600 dark:text-amber-400 font-bold text-[11px]'>
                        Pending
                      </span>
                    )}
                  </td>
                  <td className='px-6 py-4 text-right'>
                    <button
                      type='button'
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedUser(u);
                      }}
                      className='inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-purple-100 dark:bg-gray-800 dark:hover:bg-purple-950 text-gray-600 hover:text-purple-700 dark:text-gray-300 dark:hover:text-purple-300 transition-colors text-xs font-semibold'
                      title='Inspect User Profile'
                    >
                      <Eye className='h-3.5 w-3.5' />
                      <span>Details</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* User Details Slide-over / Modal */}
      {selectedUser && (
        <div className='fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-950/70 backdrop-blur-xs animate-in fade-in duration-200'>
          <div className='relative w-full max-w-xl bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-200 dark:border-gray-800 p-6 sm:p-7 max-h-[90vh] overflow-y-auto space-y-6'>
            {/* Header */}
            <div className='flex items-start justify-between pb-4 border-b border-gray-100 dark:border-gray-800'>
              <div className='flex items-center gap-3'>
                <div className='h-12 w-12 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white flex items-center justify-center font-extrabold text-lg shadow-md shadow-purple-500/20'>
                  {(selectedUser.name || 'U').charAt(0)}
                </div>
                <div>
                  <div className='flex items-center gap-2'>
                    <h3 className='font-bold text-gray-900 dark:text-white text-lg tracking-tight'>
                      {selectedUser.name || 'Anonymous Investor'}
                    </h3>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        selectedUser.isMaster
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-200 dark:border-amber-800'
                          : selectedUser.hasAdminPanel
                          ? 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {selectedUser.roleBadgeText}
                    </span>
                  </div>
                  <p className='text-xs font-mono text-gray-500 dark:text-gray-400 mt-0.5'>
                    {selectedUser.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className='p-1.5 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors'
              >
                <X className='h-5 w-5' />
              </button>
            </div>

            {/* Quick Identifier Box */}
            <div className='p-3 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs font-mono'>
              <span className='text-gray-500'>ID: {selectedUser.id}</span>
              <button
                onClick={() => handleCopyId(selectedUser.id)}
                className='inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 hover:underline font-semibold'
              >
                {copiedId ? <Check className='h-3.5 w-3.5 text-emerald-500' /> : <Copy className='h-3.5 w-3.5' />}
                <span>{copiedId ? 'Copied' : 'Copy ID'}</span>
              </button>
            </div>

            {/* Overview Grid */}
            <div className='grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs'>
              <div className='p-3 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                <p className='text-gray-400 font-medium text-[10px] uppercase'>Subscription Plan</p>
                <p className='font-bold text-blue-600 dark:text-blue-400 mt-0.5'>{selectedUser.plan}</p>
              </div>
              <div className='p-3 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                <p className='text-gray-400 font-medium text-[10px] uppercase'>Risk Appetite</p>
                <p className='font-bold text-gray-900 dark:text-white mt-0.5'>{selectedUser.riskLevel}</p>
              </div>
              <div className='p-3 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                <p className='text-gray-400 font-medium text-[10px] uppercase'>Tax Regime</p>
                <p className='font-bold text-gray-900 dark:text-white mt-0.5'>{selectedUser.taxRegime || 'NEW'}</p>
              </div>
              <div className='p-3 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                <p className='text-gray-400 font-medium text-[10px] uppercase'>Onboarding Status</p>
                <p className={`font-bold mt-0.5 ${selectedUser.onboarded ? 'text-emerald-600' : 'text-amber-500'}`}>
                  {selectedUser.onboarded ? 'Completed' : 'Pending'}
                </p>
              </div>
              <div className='p-3 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                <p className='text-gray-400 font-medium text-[10px] uppercase'>City Classification</p>
                <p className='font-bold text-gray-900 dark:text-white mt-0.5'>{selectedUser.cityType || 'NON_METRO'}</p>
              </div>
              <div className='p-3 rounded-xl bg-gray-50/70 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800'>
                <p className='text-gray-400 font-medium text-[10px] uppercase'>Registered Date</p>
                <p className='font-bold text-gray-900 dark:text-white mt-0.5'>
                  {new Date(selectedUser.createdAt).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>

            {/* Financial Profile Details */}
            <div className='space-y-2.5 text-xs'>
              <h4 className='font-bold text-gray-900 dark:text-white uppercase tracking-wider text-[11px]'>
                Investor Profile Parameters
              </h4>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-2 text-gray-700 dark:text-gray-300'>
                <div className='flex items-center gap-2 p-2.5 rounded-xl border border-gray-100 dark:border-gray-800'>
                  <Briefcase className='h-4 w-4 text-purple-500' />
                  <span>Occupation: <strong>{selectedUser.occupation || 'Unspecified'}</strong></span>
                </div>
                <div className='flex items-center gap-2 p-2.5 rounded-xl border border-gray-100 dark:border-gray-800'>
                  <Target className='h-4 w-4 text-blue-500' />
                  <span>Primary Goal: <strong>{selectedUser.primaryGoal || 'RETIREMENT'}</strong></span>
                </div>
                <div className='flex items-center gap-2 p-2.5 rounded-xl border border-gray-100 dark:border-gray-800'>
                  <CreditCard className='h-4 w-4 text-rose-500' />
                  <span>Active Loans: <strong>{selectedUser.hasActiveLoans ? 'Yes' : 'None'}</strong></span>
                </div>
                <div className='flex items-center gap-2 p-2.5 rounded-xl border border-gray-100 dark:border-gray-800'>
                  <Users className='h-4 w-4 text-emerald-500' />
                  <span>Dependents: <strong>{selectedUser.dependents ?? 0} members</strong></span>
                </div>
              </div>
            </div>

            {/* Quick Actions Footer */}
            <div className='pt-2 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3'>
              <div className='flex items-center gap-2'>
                <Link
                  href={`/admin/audit?q=${encodeURIComponent(selectedUser.email)}`}
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 text-xs font-semibold text-gray-700 dark:text-gray-300 transition-colors'
                >
                  <FileText className='h-3.5 w-3.5 text-purple-500' />
                  <span>View User Audit Logs</span>
                </Link>
                <Link
                  href='/admin/access'
                  className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-xs transition-colors'
                >
                  <KeyRound className='h-3.5 w-3.5' />
                  <span>Admin Access Rights</span>
                </Link>
              </div>
              <button
                type='button'
                onClick={() => setSelectedUser(null)}
                className='px-4 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300 transition-colors'
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
