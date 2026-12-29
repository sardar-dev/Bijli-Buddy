import React, { useEffect, useState, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import { AlertCircle, Zap } from 'lucide-react';
import { supabase } from './lib/supabase';
import { DEFAULT_DEMO_APPLIANCES } from './lib/energy';
import type {
  AppTab,
  Area,
  Appliance,
  BillScan,
  LoadSheddingSlot,
  OutageReminder,
  Profile,
} from './types';
import { Navbar, APP_TABS } from './components/Navbar';
import { AuthModal } from './components/AuthModal';
import { ScheduleView } from './components/ScheduleView';
import { CalculatorView } from './components/CalculatorView';
import { SavingsView } from './components/SavingsView';
import { BillScannerView } from './components/BillScannerView';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('schedule');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Auth & profile
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);

  // Public data (loads without login)
  const [areas, setAreas] = useState<Area[]>([]);
  const [schedules, setSchedules] = useState<LoadSheddingSlot[]>([]);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  const [selectedAreaName, setSelectedAreaName] = useState<string>(() => {
    try {
      return localStorage.getItem('bijli_buddy_selected_area') || 'Gulshan-e-Iqbal';
    } catch {
      return 'Gulshan-e-Iqbal';
    }
  });
  const [globalError, setGlobalError] = useState<string | null>(null);

  // User data (synced to Supabase when logged in; demo/local fallback when guest)
  const [appliances, setAppliances] = useState<Appliance[]>(DEFAULT_DEMO_APPLIANCES);
  const [reminders, setReminders] = useState<OutageReminder[]>([]);
  const [billScans, setBillScans] = useState<BillScan[]>([]);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(15000);
  const [outageThemeLocked, setOutageThemeLocked] = useState(false);
  const updateTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const showError = useCallback((msg: string) => {
    setGlobalError(msg);
    setTimeout(() => {
      setGlobalError((curr) => (curr === msg ? null : curr));
    }, 6000);
  }, []);

  // Clean up any pending debounced timers on unmount
  useEffect(() => {
    const timers = updateTimersRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  // Load public Karachi areas & load-shedding schedules
  const loadPublicSchedule = useCallback(async () => {
    setLoadingSchedule(true);
    setGlobalError(null);
    try {
      const [areasRes, slotsRes] = await Promise.all([
        supabase.from('areas').select('id, name, city, feeder_name, category').order('name'),
        supabase
          .from('load_shedding_schedules')
          .select('id, area_id, day_of_week, start_time, end_time, notes')
          .order('start_time'),
      ]);

      if (areasRes.error) throw areasRes.error;
      if (slotsRes.error) throw slotsRes.error;

      const loadedAreas = (areasRes.data || []) as Area[];
      setAreas(loadedAreas);
      setSchedules((slotsRes.data || []) as LoadSheddingSlot[]);

      if (loadedAreas.length > 0) {
        setSelectedAreaName((prev) =>
          loadedAreas.some((a) => a.name === prev) ? prev : loadedAreas[0].name
        );
      }
    } catch (err: unknown) {
      console.error('Failed to load schedule:', err);
      const msg = err instanceof Error ? err.message : 'Unable to fetch schedule from Supabase.';
      setGlobalError(msg);
    } finally {
      setLoadingSchedule(false);
    }
  }, []);

  // Load logged-in user's private data from Supabase
  const loadUserData = useCallback(async (currentUser: User) => {
    try {
      const [profileRes, appRes, remRes, scanRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', currentUser.id).maybeSingle(),
        supabase
          .from('appliances')
          .select('*')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('outage_reminders')
          .select('*')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('bill_scans')
          .select('*')
          .eq('user_id', currentUser.id)
          .order('created_at', { ascending: false }),
      ]);

      if (profileRes.data) {
        const p = profileRes.data as Profile;
        setProfile(p);
        if (p.selected_area) setSelectedAreaName(p.selected_area);
        if (p.monthly_budget_pkr) setMonthlyBudget(p.monthly_budget_pkr);
      }

      if (appRes.data) {
        const userApps = appRes.data as Appliance[];
        // If brand new user has zero appliances, start them with empty list (they can quick-add)
        setAppliances(userApps);
      }

      if (remRes.data) setReminders(remRes.data as OutageReminder[]);
      if (scanRes.data) setBillScans(scanRes.data as BillScan[]);
    } catch (err) {
      console.error('Failed to load user data:', err);
    }
  }, []);

  // Init schedule + auth listener
  useEffect(() => {
    loadPublicSchedule();

    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user ?? null;
      setUser(u);
      if (u) loadUserData(u);
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        loadUserData(u);
      } else {
        setProfile(null);
        setReminders([]);
        setBillScans([]);
        setMonthlyBudget(15000);
        setAppliances(DEFAULT_DEMO_APPLIANCES);
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, [loadPublicSchedule, loadUserData]);

  // Handlers
  const handleSelectArea = async (areaName: string) => {
    setSelectedAreaName(areaName);
    try {
      localStorage.setItem('bijli_buddy_selected_area', areaName);
    } catch {
      // ignore storage errors
    }
    if (user) {
      setProfile((prev) => (prev ? { ...prev, selected_area: areaName } : prev));
      const { error } = await supabase
        .from('profiles')
        .update({ selected_area: areaName, updated_at: new Date().toISOString() })
        .eq('id', user.id);
      if (error) showError(`Could not save area preference: ${error.message}`);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  // Reminders CRUD
  const handleAddReminder = async (area: Area, minutesBefore: number) => {
    if (!user) return;
    const existing = reminders.find(
      (r) => r.area_id === area.id || r.area_name === area.name
    );

    if (existing) {
      const { data, error } = await supabase
        .from('outage_reminders')
        .update({ minutes_before: minutesBefore, enabled: true })
        .eq('id', existing.id)
        .select()
        .single();
      if (error) {
        showError(`Could not update reminder: ${error.message}`);
        return;
      }
      if (data) {
        setReminders((prev) => prev.map((r) => (r.id === existing.id ? (data as OutageReminder) : r)));
      }
      return;
    }

    const { data, error } = await supabase
      .from('outage_reminders')
      .insert({
        user_id: user.id,
        area_id: area.id,
        area_name: area.name,
        minutes_before: minutesBefore,
        enabled: true,
      })
      .select()
      .single();

    if (error) {
      showError(`Could not save reminder: ${error.message}`);
      return;
    }
    if (data) {
      setReminders((prev) => [data as OutageReminder, ...prev]);
    }
  };

  const handleToggleReminder = async (reminder: OutageReminder) => {
    if (!user) return;
    const nextEnabled = !reminder.enabled;
    setReminders((prev) =>
      prev.map((r) => (r.id === reminder.id ? { ...r, enabled: nextEnabled } : r))
    );
    const { error } = await supabase
      .from('outage_reminders')
      .update({ enabled: nextEnabled })
      .eq('id', reminder.id);
    if (error) showError(`Could not toggle reminder: ${error.message}`);
  };

  const handleDeleteReminder = async (id: string) => {
    if (!user) return;
    setReminders((prev) => prev.filter((r) => r.id !== id));
    const { error } = await supabase.from('outage_reminders').delete().eq('id', id);
    if (error) showError(`Could not delete reminder: ${error.message}`);
  };

  // Appliances CRUD
  const handleAddAppliance = async (item: Omit<Appliance, 'id'>) => {
    if (!user) {
      setAppliances((prev) => [{ ...item, id: `local-${Date.now()}-${Math.random()}` }, ...prev]);
      return;
    }

    const { data, error } = await supabase
      .from('appliances')
      .insert({
        user_id: user.id,
        name: item.name,
        category: item.category,
        watts: item.watts,
        quantity: item.quantity,
        hours_per_day: item.hours_per_day,
        days_per_month: item.days_per_month,
        is_active: item.is_active,
      })
      .select()
      .single();

    if (error) {
      showError(`Could not add appliance: ${error.message}`);
      return;
    }
    if (data) {
      setAppliances((prev) => [data as Appliance, ...prev]);
    }
  };

  // Debounced DB update prevents request floods while dragging sliders
  const handleUpdateAppliance = async (item: Appliance) => {
    setAppliances((prev) => prev.map((a) => (a.id === item.id ? item : a)));
    if (!user || item.id.startsWith('local-') || item.id.startsWith('demo-')) return;

    if (updateTimersRef.current[item.id]) {
      clearTimeout(updateTimersRef.current[item.id]);
    }

    updateTimersRef.current[item.id] = setTimeout(async () => {
      const { error } = await supabase
        .from('appliances')
        .update({
          quantity: item.quantity,
          hours_per_day: item.hours_per_day,
          days_per_month: item.days_per_month,
          is_active: item.is_active,
        })
        .eq('id', item.id);
      if (error) showError(`Could not save appliance update: ${error.message}`);
      delete updateTimersRef.current[item.id];
    }, 300);
  };

  const handleDeleteAppliance = async (id: string) => {
    if (updateTimersRef.current[id]) {
      clearTimeout(updateTimersRef.current[id]);
      delete updateTimersRef.current[id];
    }
    setAppliances((prev) => prev.filter((a) => a.id !== id));
    if (!user || id.startsWith('local-') || id.startsWith('demo-')) return;

    const { error } = await supabase.from('appliances').delete().eq('id', id);
    if (error) showError(`Could not delete appliance: ${error.message}`);
  };

  const handleUpdateBudget = async (budget: number) => {
    setMonthlyBudget(budget);
    if (user) {
      setProfile((prev) => (prev ? { ...prev, monthly_budget_pkr: budget } : prev));
      const { error } = await supabase
        .from('profiles')
        .update({ monthly_budget_pkr: budget, updated_at: new Date().toISOString() })
        .eq('id', user.id);
      if (error) showError(`Could not save budget: ${error.message}`);
    }
  };

  // Bill Scans CRUD
  const handleSaveScan = async (scan: Omit<BillScan, 'id' | 'created_at'>) => {
    if (!user) return;
    const { data, error } = await supabase
      .from('bill_scans')
      .insert({
        user_id: user.id,
        billing_month: scan.billing_month,
        units_consumed: scan.units_consumed,
        total_amount_pkr: scan.total_amount_pkr,
        due_date: scan.due_date,
        summary_simple: scan.summary_simple,
        raw_breakdown: scan.raw_breakdown,
      })
      .select()
      .single();

    if (error) {
      showError(`Could not save bill scan: ${error.message}`);
      return;
    }
    if (data) {
      setBillScans((prev) => [data as BillScan, ...prev]);
    }
  };

  const handleDeleteScan = async (id: string) => {
    if (!user) return;
    setBillScans((prev) => prev.filter((s) => s.id !== id));
    const { error } = await supabase.from('bill_scans').delete().eq('id', id);
    if (error) showError(`Could not delete bill scan: ${error.message}`);
  };

  const currentTabMeta = APP_TABS.find((t) => t.id === activeTab) ?? APP_TABS[0];

  const handleOpenAreaPicker = () => {
    setActiveTab('schedule');
    setTimeout(() => {
      const el = document.getElementById('karachi-area-search');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
    }, 80);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        profile={profile}
        selectedAreaName={selectedAreaName}
        themeLocked={activeTab === 'schedule' && outageThemeLocked}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleSignOut}
        onOpenAreaPicker={handleOpenAreaPicker}
      />

      {/* Desktop Content Wrapper (offset for fixed left sidebar) */}
      <div className="flex flex-1 flex-col lg:pl-64">
        {/* Sleek Desktop Workspace Header Bar */}
        <div className="sticky top-0 z-30 hidden items-center justify-between border-b border-slate-200/70 bg-white/80 px-8 py-3.5 backdrop-blur-xl lg:flex">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Bijli Buddy / {currentTabMeta.label}
            </div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              {currentTabMeta.subtitle}
            </h2>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-soft-pulse" />
              {areas.length > 0 ? `${areas.length} areas · sample schedule` : 'Connecting...'}
            </span>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pb-10">
          {globalError && (
            <div className="animate-fade-up mb-5 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50/95 px-4 py-3 text-sm font-medium text-rose-800 shadow-sm">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{globalError}</span>
            </div>
          )}

          <div key={activeTab} className="animate-fade-up">
            {activeTab === 'schedule' && (
              <ScheduleView
                areas={areas}
                schedules={schedules}
                loadingSchedule={loadingSchedule}
                selectedAreaName={selectedAreaName}
                onSelectArea={handleSelectArea}
                reminders={reminders}
                isLoggedIn={Boolean(user)}
                onOpenAuth={() => setAuthModalOpen(true)}
                onAddReminder={handleAddReminder}
                onToggleReminder={handleToggleReminder}
                onDeleteReminder={handleDeleteReminder}
                onOutageThemeChange={setOutageThemeLocked}
              />
            )}

            {activeTab === 'calculator' && (
              <CalculatorView
                appliances={appliances}
                monthlyBudget={monthlyBudget}
                isLoggedIn={Boolean(user)}
                onOpenAuth={() => setAuthModalOpen(true)}
                onAddAppliance={handleAddAppliance}
                onUpdateAppliance={handleUpdateAppliance}
                onDeleteAppliance={handleDeleteAppliance}
                onUpdateBudget={handleUpdateBudget}
                onLoadSampleHome={() => setAppliances(DEFAULT_DEMO_APPLIANCES)}
                onGoToSavings={() => setActiveTab('savings')}
              />
            )}

            {activeTab === 'savings' && (
              <SavingsView
                appliances={appliances}
                onGoToCalculator={() => setActiveTab('calculator')}
                onLoadSampleHome={() => setAppliances(DEFAULT_DEMO_APPLIANCES)}
              />
            )}

            {activeTab === 'scanner' && (
              <BillScannerView
                billScans={billScans}
                isLoggedIn={Boolean(user)}
                onOpenAuth={() => setAuthModalOpen(true)}
                onSaveScan={handleSaveScan}
                onDeleteScan={handleDeleteScan}
              />
            )}
          </div>
        </main>

        <footer className="hidden border-t border-slate-200/70 bg-white/70 py-4 text-xs text-slate-500 backdrop-blur lg:block">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between px-8">
            <div className="flex items-center gap-1.5 font-semibold text-slate-700">
              <Zap className="h-3.5 w-3.5 text-emerald-600" fill="currentColor" />
              Bijli Buddy · CodeStorm Hack Day Karachi
            </div>
            <div>Task 5 of 6: Power at Home · Supabase &amp; Google Gemini 3.8 Flash</div>
          </div>
        </footer>
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          // onAuthStateChange listener automatically hydrates user data
        }}
      />
    </div>
  );
}

export default App;

