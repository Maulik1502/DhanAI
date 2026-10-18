'use client';

import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Lock,
  LogOut,
  KeyRound,
  Shield,
  Loader2,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

interface AdminLayoutFrameProps {
  children: React.ReactNode;
  userEmail?: string;
  isMaster?: boolean;
}

export function AdminLayoutFrame({
  children,
  userEmail,
  isMaster = false,
}: AdminLayoutFrameProps) {
  const { setAdminMode } = useAppStore();
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    setAdminMode(true);
  }, [setAdminMode]);

  const handleExitAdmin = async () => {
    setExiting(true);
    try {
      setAdminMode(false);
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout error:', e);
    } finally {
      window.location.href = '/dashboard';
    }
  };

  return (
    <div className='w-full space-y-4'>
      {/* Command Center Status Ribbon */}
      <div className='relative overflow-hidden rounded-2xl border border-purple-800/70 bg-gradient-to-r from-slate-950 via-purple-950/90 to-slate-900 p-4 sm:p-5 text-white shadow-2xl shadow-purple-950/40 backdrop-blur-xl'>
        {/* Ambient background glow accents */}
        <div className='absolute -top-12 -right-12 h-36 w-36 rounded-full bg-purple-600/15 blur-3xl pointer-events-none' />
        <div className='absolute -bottom-12 -left-12 h-36 w-36 rounded-full bg-indigo-600/15 blur-3xl pointer-events-none' />

        <div className='relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4'>
          {/* Left: Branding & Status */}
          <div className='flex items-start sm:items-center gap-3.5'>
            <div className='flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-indigo-700 text-white shadow-lg shadow-purple-600/30 border border-purple-400/30'>
              <ShieldCheck className='h-6 w-6' />
            </div>
            <div>
              <div className='flex flex-wrap items-center gap-2'>
                <span className='font-black text-base sm:text-lg tracking-tight text-white'>
                  DHANAI GOVERNANCE CONSOLE
                </span>
                <span className='inline-flex items-center gap-1 rounded-full bg-emerald-950/80 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 border border-emerald-500/40'>
                  <span className='relative flex h-2 w-2'>
                    <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75' />
                    <span className='relative inline-flex rounded-full h-2 w-2 bg-emerald-500' />
                  </span>
                  MFA VERIFIED
                </span>
                {isMaster ? (
                  <span className='inline-flex items-center gap-1 rounded-full bg-amber-950/80 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300 border border-amber-500/40'>
                    <KeyRound className='h-2.5 w-2.5' /> ROOT MASTER
                  </span>
                ) : (
                  <span className='inline-flex items-center gap-1 rounded-full bg-purple-950/80 px-2.5 py-0.5 text-[10px] font-extrabold text-purple-300 border border-purple-600/50'>
                    <Shield className='h-2.5 w-2.5' /> DELEGATED OPERATOR
                  </span>
                )}
              </div>
              <p className='text-xs text-purple-200/80 mt-0.5 flex flex-wrap items-center gap-2 font-medium'>
                <span>Elevated Session Active</span>
                <span className='text-purple-400/50'>•</span>
                <span className='text-slate-300 font-mono text-[11px]'>{userEmail}</span>
                <span className='text-purple-400/50'>•</span>
                <span className='text-emerald-400 text-[11px] font-semibold'>User Panel Isolated</span>
              </p>
            </div>
          </div>

          {/* Right: Security Information & Session Exit Action */}
          <div className='flex items-center gap-3 shrink-0 self-end sm:self-auto'>
            <div className='hidden xl:block text-right pr-2'>
              <p className='text-[10px] font-bold text-purple-300/80 uppercase tracking-wider'>
                Session Security
              </p>
              <p className='text-[11px] text-gray-400'>
                Dual-Factor Signed Token
              </p>
            </div>

            <button
              onClick={handleExitAdmin}
              disabled={exiting}
              className='inline-flex h-9 items-center gap-2 rounded-xl border border-rose-500/40 bg-gradient-to-r from-rose-950/80 to-red-950/80 px-3.5 text-xs font-bold text-rose-200 hover:from-rose-900 hover:to-red-900 hover:text-white transition-all shadow-md shadow-rose-950/30 disabled:opacity-50'
              title='Terminate elevated admin session and return to user dashboard'
            >
              {exiting ? (
                <Loader2 className='h-4 w-4 animate-spin text-rose-300' />
              ) : (
                <LogOut className='h-4 w-4 text-rose-400' />
              )}
              <span>{exiting ? 'Terminating...' : 'Exit & Lock Session'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Distinct Administrative Theme Border Frame */}
      <div className='rounded-2xl sm:rounded-3xl border border-purple-900/30 bg-purple-950/[0.03] dark:bg-slate-950/40 p-2 sm:p-4 transition-all shadow-xs'>
        {children}
      </div>
    </div>
  );
}
