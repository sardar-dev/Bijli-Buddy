import React, { useEffect, useState } from 'react';
import {
  Zap,
  CalendarClock,
  Calculator,
  TrendingDown,
  ScanLine,
  LogIn,
  LogOut,
  User as UserIcon,
  Sun,
  Moon,
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import type { AppTab, Profile } from '../types';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User | null;
  profile: Profile | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

const TABS: {
  id: AppTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'schedule', label: 'Load-Shedding', shortLabel: 'Schedule', icon: CalendarClock },
  { id: 'calculator', label: 'Bill Estimator', shortLabel: 'Bill Est.', icon: Calculator },
  { id: 'savings', label: 'Top Savings', shortLabel: 'Savings', icon: TrendingDown },
  { id: 'scanner', label: 'AI Bill Reader', shortLabel: 'Scan Bill', icon: ScanLine },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  user,
  profile,
  onOpenAuth,
  onSignOut,
}) => {
  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Account';

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('bijli_buddy_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75">
        <div className="brand-top-bar w-full" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            onClick={() => onSelectTab('schedule')}
            className="group flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-600 to-slate-900 text-white shadow-md shadow-emerald-600/25 ring-1 ring-emerald-400/30 transition group-hover:-rotate-3 group-hover:scale-105">
              <Zap className="h-5 w-5 text-lime-300" fill="currentColor" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                  Bijli Buddy
                </span>
                <span className="hidden items-center gap-1 rounded-full bg-emerald-100/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-soft-pulse" />
                  KHI Live
                </span>
              </div>
              <p className="hidden truncate text-[11px] font-medium text-slate-500 sm:block">
                Power at home · Save time &amp; money
              </p>
            </div>
          </button>

          {/* Desktop Segmented Nav */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 rounded-2xl border border-slate-200/80 bg-slate-100/80 p-1 md:flex"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all ${
                    active
                      ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-emerald-600' : ''}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Theme Toggle + Auth */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setIsDark((prev) => !prev)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            {user ? (
              <>
                <div className="hidden items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-sm sm:flex">
                  <UserIcon className="h-4 w-4 text-emerald-600" />
                  <span className="max-w-[120px] truncate font-semibold text-emerald-900">
                    {displayName}
                  </span>
                </div>
                <button
                  onClick={onSignOut}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:text-sm"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </>
            ) : (
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:from-emerald-700 hover:to-teal-700 sm:px-4 sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>Login</span>
                <span className="hidden sm:inline">/ Sign Up</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 pt-1.5 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-xl md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-bold transition-all ${
                  active
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/60'
                    : 'text-slate-500 active:scale-95'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-emerald-600' : ''}`} />
                <span className="truncate">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
