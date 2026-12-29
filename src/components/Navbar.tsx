import React, { useEffect, useState } from 'react';
import {
  CalendarClock,
  Calculator,
  TrendingDown,
  ScanLine,
  LogIn,
  LogOut,
  User as UserIcon,
  Sun,
  Moon,
  MapPin,
} from 'lucide-react';
import { BrandIcon } from './BrandIcon';
import type { User } from '@supabase/supabase-js';
import type { AppTab, Profile } from '../types';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  user: User | null;
  profile: Profile | null;
  selectedAreaName: string;
  themeLocked?: boolean;
  onOpenAuth: () => void;
  onSignOut: () => void;
  onOpenAreaPicker: () => void;
}

export const APP_TABS: {
  id: AppTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'schedule',
    label: 'Load-Shedding',
    shortLabel: 'Schedule',
    subtitle: 'Area timings & alerts',
    icon: CalendarClock,
  },
  {
    id: 'calculator',
    label: 'Bill Estimator',
    shortLabel: 'Bill Est.',
    subtitle: 'Appliances & PKR slabs',
    icon: Calculator,
  },
  {
    id: 'savings',
    label: 'Top Savings',
    shortLabel: 'Savings',
    subtitle: 'What-if cost optimizer',
    icon: TrendingDown,
  },
  {
    id: 'scanner',
    label: 'AI Bill Reader',
    shortLabel: 'Scan Bill',
    subtitle: 'Explain bill photos simply',
    icon: ScanLine,
  },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  user,
  profile,
  selectedAreaName,
  themeLocked = false,
  onOpenAuth,
  onSignOut,
  onOpenAreaPicker,
}) => {
  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Account';

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    return document.documentElement.classList.contains('dark');
  });

  useEffect(() => {
    if (themeLocked) return; // Don't overwrite outage simulation's temporary dark class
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
  }, [isDark, themeLocked]);

  return (
    <>
      {/* ===== Desktop Left Sidebar (Supabase / Stripe Console Shell) ===== */}
      <aside
        aria-label="Sidebar navigation"
        className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-slate-200/80 bg-white lg:flex"
      >
        <div className="brand-top-bar w-full" />

        {/* Brand Lockup */}
        <div className="px-5 pb-4 pt-5">
          <button
            onClick={() => onSelectTab('schedule')}
            className="group flex w-full items-center gap-3 rounded-xl text-left"
          >
            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-emerald-600 to-teal-700 text-white shadow-md shadow-emerald-600/20 ring-1 ring-white/20 transition group-hover:-rotate-3 group-hover:scale-105">
              <BrandIcon className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-lg font-extrabold tracking-tight text-slate-900">
                Bijli Buddy
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-soft-pulse" />
                Karachi Energy Console
              </div>
            </div>
          </button>
        </div>

        {/* Active Area Context Card (clickable to open area picker) */}
        <button
          type="button"
          onClick={onOpenAreaPicker}
          className="mx-4 mb-4 rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-left transition hover:border-emerald-400 hover:bg-emerald-50/60 focus-visible:ring-2 focus-visible:ring-emerald-500"
          title="Click to switch Karachi area"
        >
          <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <span>Active Area</span>
            <span className="text-emerald-600">Change</span>
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-bold text-slate-900">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <span className="truncate">{selectedAreaName}</span>
          </div>
        </button>

        {/* Navigation Links */}
        <div className="flex-1 overflow-y-auto px-3">
          <div className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Workspace
          </div>
          <nav className="space-y-1">
            {APP_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                    active
                      ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200/70'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-emerald-600" />
                  )}
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                      active
                        ? 'border-emerald-200 bg-white text-emerald-600 shadow-xs'
                        : 'border-slate-200/70 bg-slate-50 text-slate-500 group-hover:bg-white group-hover:text-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold">{tab.label}</div>
                    <div className="truncate text-[11px] font-medium text-slate-500">
                      {tab.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Theme Switch + Account Dock */}
        <div className="space-y-2.5 border-t border-slate-200/80 p-4">
          <div className="flex items-center justify-center">
            <button
              onClick={() => {
                if (!themeLocked) setIsDark((prev) => !prev);
              }}
              disabled={themeLocked}
              role="switch"
              aria-checked={themeLocked ? true : isDark}
              aria-label={
                themeLocked
                  ? 'Theme locked during outage simulation'
                  : isDark
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              title={
                themeLocked
                  ? 'Theme locked during outage simulation'
                  : isDark
                  ? 'Switch to light mode'
                  : 'Switch to dark mode'
              }
              className="flex items-center gap-2 rounded-full border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 shadow-xs hover:border-emerald-300 disabled:cursor-not-allowed disabled:opacity-55"
            >
              <Sun className={`h-4 w-4 transition ${!(themeLocked || isDark) ? 'text-amber-500' : 'text-slate-400'}`} />
              <span
                className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                  themeLocked || isDark ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    themeLocked || isDark ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </span>
              <Moon className={`h-4 w-4 transition ${themeLocked || isDark ? 'text-emerald-400' : 'text-slate-400'}`} />
            </button>
          </div>

          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/70 p-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <UserIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-slate-900">
                    {displayName}
                  </div>
                  <div className="truncate text-[10px] text-slate-500">
                    Saved to your account
                  </div>
                </div>
              </div>
              <button
                onClick={onSignOut}
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 py-2.5 text-xs font-bold text-white shadow-sm shadow-emerald-600/20 transition hover:from-emerald-700 hover:to-teal-700"
            >
              <LogIn className="h-4 w-4" />
              Login / Sign Up
            </button>
          )}
        </div>
      </aside>

      {/* ===== Mobile / Tablet Top Header ===== */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-xl lg:hidden">
        <div className="brand-top-bar w-full" />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={() => onSelectTab('schedule')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-emerald-600 to-teal-700 text-white shadow-sm">
              <BrandIcon className="h-5 w-5" />
            </div>
            <div>
              <div className="font-display text-base font-extrabold tracking-tight text-slate-900">
                Bijli Buddy
              </div>
              <div className="text-[10px] font-semibold text-emerald-700">
                {selectedAreaName}
              </div>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (!themeLocked) setIsDark((prev) => !prev);
              }}
              disabled={themeLocked}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 disabled:cursor-not-allowed disabled:opacity-55"
              aria-label={themeLocked ? 'Theme locked during outage simulation' : 'Toggle dark mode'}
              title={themeLocked ? 'Theme locked during outage simulation' : 'Toggle dark mode'}
            >
              {themeLocked || isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <button
                onClick={onSignOut}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            ) : (
              <button
                onClick={onOpenAuth}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ===== Mobile Fixed Bottom Navigation ===== */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 pt-1.5 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {APP_TABS.map((tab) => {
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
