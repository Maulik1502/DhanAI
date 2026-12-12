'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  X,
  LayoutDashboard,
  Wallet,
  Receipt,
  ShieldAlert,
  ShieldCheck,
  Target,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  BarChart3,
  Bell,
  FileText,
  Sparkles,
  Users,
  Shield,
  Landmark,
  KeyRound,
  LogOut,
  Coins,
  DollarSign,
  Clock,
  Layers,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

const userNavItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/income', label: 'Income Sources', icon: TrendingUp },
  { href: '/expenses', label: 'Expenses & EMIs', icon: TrendingDown },
  { href: '/wealth', label: 'Banks & Networth', icon: Landmark },
  { href: '/tax', label: 'Tax Planner', icon: Receipt },
  { href: '/emergency', label: 'Emergency Fund', icon: ShieldAlert },
  { href: '/insurance', label: 'Insurance Protection', icon: ShieldCheck },
  { href: '/goals', label: 'Goals Tracker', icon: Target },
  { href: '/investments', label: 'Investments Portfolio', icon: PiggyBank },
  { href: '/corpus', label: 'Corpus Builder', icon: Wallet },
  { href: '/market', label: 'Market & News', icon: BarChart3 },
  { href: '/alerts', label: 'Alerts', icon: Bell },
  { href: '/reports', label: 'CA Reports', icon: FileText },
  { href: '/profile', label: 'Profile & Settings', icon: Users },
];

type NavItem = {
  href: string;
  label: string;
  icon: any;
  badge?: string;
};

type AdminNavSection = {
  title: string;
  items: NavItem[];
};

const adminNavSections: AdminNavSection[] = [
  {
    title: 'Overview',
    items: [
      { href: '/admin/dashboard', label: 'Admin Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Users & Access',
    items: [
      { href: '/admin/users', label: 'User Directory', icon: Users },
      { href: '/admin/credits', label: 'AI Credits & Quotas', icon: Coins },
      { href: '/admin/access', label: 'Admin Access & RBAC', icon: KeyRound },
    ],
  },
  {
    title: 'Partner Monetization',
    items: [
      { href: '/admin/insurance', label: 'Insurance Deals', icon: ShieldCheck, badge: 'M/C' },
      { href: '/admin/emergency', label: 'Emergency Reserve', icon: ShieldAlert },
      { href: '/admin/monetization', label: 'Monetization & Leads', icon: DollarSign },
    ],
  },
  {
    title: 'AI & Automation',
    items: [
      { href: '/admin/ai', label: 'AI Usage & Costs', icon: Sparkles, badge: 'Live' },
      { href: '/admin/scheduler', label: 'Scheduled Tasks', icon: Clock, badge: 'Cron' },
    ],
  },
  {
    title: 'Governance & Ops',
    items: [
      { href: '/admin/analytics', label: 'Platform Analytics', icon: BarChart3 },
      { href: '/admin/alerts', label: 'Operational Alerts', icon: Bell },
      { href: '/admin/audit', label: 'Audit Trail & Compliance', icon: Shield },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { sidebarOpen, setSidebarOpen, adminMode, setAdminMode } = useAppStore();
  const isAdminPath = pathname?.startsWith('/admin');
  const inAdminMode = isAdminPath || adminMode;

  const handleExitAdmin = async () => {
    setSidebarOpen(false);
    setAdminMode(false);
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {}
    window.location.href = '/dashboard';
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-gray-950/40 backdrop-blur-xs transition-opacity lg:hidden ${
          sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={() => setSidebarOpen(false)}
      />
      <aside
        className={`fixed left-0 top-0 z-50 h-full w-[82vw] max-w-[300px] border-r px-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-[calc(1rem+env(safe-area-inset-bottom,0px))] shadow-2xl backdrop-blur-md transition-transform duration-200 lg:sticky lg:top-20 lg:z-0 lg:h-[calc(100vh-5.5rem)] lg:w-64 lg:max-w-none lg:p-3 lg:shrink-0 lg:rounded-2xl lg:border lg:shadow-xs lg:translate-x-0 flex flex-col justify-between overflow-hidden ${
          inAdminMode
            ? 'border-purple-900/60 bg-slate-900/95 text-white shadow-purple-950/20'
            : 'border-gray-200/80 bg-white/95 dark:border-gray-800/80 dark:bg-gray-900/95 text-gray-900 dark:text-white'
        } ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Mobile Close Bar */}
        <div className='mb-2 flex items-center justify-between shrink-0 lg:hidden'>
          <div className='flex items-center gap-2'>
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-white ${
                inAdminMode ? 'bg-purple-600' : 'bg-dhan-gradient'
              }`}
            >
              <Sparkles className='h-4 w-4' />
            </div>
            <span className='font-bold text-gray-900 dark:text-white text-sm'>
              {inAdminMode ? 'Admin Portal' : 'Navigation'}
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className='inline-flex h-8 w-8 items-center justify-center rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-100 dark:border-gray-800 dark:text-gray-400 dark:hover:bg-gray-800'
          >
            <X className='h-4 w-4' />
          </button>
        </div>

        {/* Dual-Auth MFA Active Indicator */}
        {inAdminMode && (
          <div className='mb-2 px-2.5 py-1.5 rounded-xl bg-purple-950/60 border border-purple-800/50 text-[11px] font-bold text-purple-200 flex items-center justify-between shrink-0 shadow-xs'>
            <div className='flex items-center gap-1.5'>
              <ShieldCheck className='h-3.5 w-3.5 text-emerald-400 shrink-0' />
              <span className='tracking-wide uppercase text-[10px]'>Dual-Auth Active</span>
            </div>
            <div className='flex items-center gap-1.5'>
              <span className='text-[9px] font-mono font-bold text-emerald-400'>LIVE</span>
              <span className='flex h-2 w-2 relative'>
                <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75'></span>
                <span className='relative inline-flex rounded-full h-2 w-2 bg-emerald-500'></span>
              </span>
            </div>
          </div>
        )}

        {/* Scrollable Navigation Items */}
        <div className='flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar min-h-0'>
          {inAdminMode ? (
            adminNavSections.map((sec, secIdx) => (
              <div key={sec.title} className={secIdx > 0 ? 'pt-1.5' : ''}>
                <span className='text-[9px] font-black uppercase tracking-widest text-purple-400/70 px-2 pb-1 block select-none'>
                  {sec.title}
                </span>
                <div className='space-y-0.5'>
                  {sec.items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      pathname === item.href ||
                      (item.href !== '/admin/dashboard' && pathname?.startsWith(item.href));

                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSidebarOpen(false)}
                        className={`group flex items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                        }`}
                      >
                        <div className='flex items-center gap-2.5 min-w-0'>
                          <Icon
                            className={`h-3.5 w-3.5 shrink-0 transition-colors ${
                              isActive ? 'text-white' : 'text-purple-400 group-hover:text-purple-300'
                            }`}
                          />
                          <span className='truncate'>{item.label}</span>
                        </div>
                        {item.badge && (
                          <span
                            className={`shrink-0 text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-md ${
                              isActive
                                ? 'bg-purple-800 text-purple-100 border border-purple-400/40'
                                : 'bg-slate-800 text-purple-300 border border-purple-800/50 group-hover:border-purple-600/60'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            userNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== '/dashboard' && pathname?.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-500/20'
                      : 'text-gray-700 hover:bg-gray-100/80 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800/80 dark:hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-gray-400 dark:text-gray-500'
                    }`}
                  />
                  <span className='truncate'>{item.label}</span>
                </Link>
              );
            })
          )}
        </div>

        {/* Pinned Bottom Exit Session Button (Admin Only) */}
        {inAdminMode && (
          <div className='shrink-0 pt-2 border-t border-purple-900/40 mt-1'>
            <button
              type='button'
              onClick={handleExitAdmin}
              className='w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-950/70 hover:text-white transition-all text-left border border-rose-900/50 bg-rose-950/30 shadow-xs group'
            >
              <div className='flex items-center gap-2'>
                <LogOut className='h-3.5 w-3.5 shrink-0 text-rose-400 group-hover:text-rose-300' />
                <span className='truncate'>Exit Admin</span>
              </div>
              <span className='text-[9px] text-rose-400/80 font-mono uppercase font-bold px-1.5 py-0.5 rounded bg-rose-950 border border-rose-800/50'>
                Lock
              </span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
