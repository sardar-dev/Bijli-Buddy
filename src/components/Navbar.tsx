import React from 'react';
import {
  Zap,
  CalendarClock,
  Calculator,
  TrendingDown,
  ScanLine,
  LogIn,
  LogOut,
  User as UserIcon,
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

const TABS: { id: AppTab; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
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

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => onSelectTab('schedule')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-sm">
            <Zap className="h-5 w-5 text-amber-300" fill="currentColor" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                Bijli Buddy
              </span>
              <span className="hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 sm:inline-block">
                Karachi
              </span>
            </div>
            <p className="hidden text-xs text-slate-500 sm:block">
              Power at home · Save time & money
            </p>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 md:flex">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-white text-emerald-700 shadow-sm ring-1 ring-slate-200/70'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Auth */}
        <div className="flex items-center gap-2">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm sm:flex">
                <UserIcon className="h-4 w-4 text-emerald-600" />
                <span className="max-w-[130px] truncate font-medium text-slate-700">
                  {displayName}
                </span>
              </div>
              <button
                onClick={onSignOut}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 sm:text-sm"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <LogIn className="h-4 w-4" />
              <span>Login / Sign Up</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <nav className="grid grid-cols-4 border-t border-slate-100 bg-white px-2 py-1.5 md:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-[11px] font-semibold transition ${
                active ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};

