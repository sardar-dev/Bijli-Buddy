import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Zap,
  Flame,
  Gauge,
  AlertCircle,
  Sparkles,
  Check,
  Loader2,
  SlidersHorizontal,
  Snowflake,
  Utensils,
  Lightbulb,
  Home,
} from 'lucide-react';
import type { Appliance, ApplianceCategory } from '../types';
import {
  APPLIANCE_PRESETS,
  RESIDENTIAL_SLABS,
  calculateApplianceBill,
  formatPKR,
  getApplianceMonthlyUnits,
} from '../lib/energy';

interface CalculatorViewProps {
  appliances: Appliance[];
  monthlyBudget: number;
  isLoggedIn: boolean;
  onOpenAuth: () => void;
  onAddAppliance: (item: Omit<Appliance, 'id'>) => Promise<void>;
  onUpdateAppliance: (item: Appliance) => Promise<void>;
  onDeleteAppliance: (id: string) => Promise<void>;
  onUpdateBudget: (budget: number) => Promise<void>;
  onLoadSampleHome: () => void;
  onGoToSavings: () => void;
}

const CATEGORIES: ApplianceCategory[] = [
  'Cooling',
  'Kitchen',
  'Lighting',
  'Laundry',
  'Water & Utility',
  'Entertainment',
  'Other',
];

export const CalculatorView: React.FC<CalculatorViewProps> = ({
  appliances,
  monthlyBudget,
  isLoggedIn,
  onOpenAuth,
  onAddAppliance,
  onUpdateAppliance,
  onDeleteAppliance,
  onUpdateBudget,
  onLoadSampleHome,
  onGoToSavings,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ApplianceCategory>('Cooling');
  const [watts, setWatts] = useState(100);
  const [quantity, setQuantity] = useState(1);
  const [hours, setHours] = useState(4);
  const [days, setDays] = useState(30);
  const [adding, setAdding] = useState(false);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetDraft, setBudgetDraft] = useState(monthlyBudget);

  const hasSamplePreview = appliances.some((a) => a.id.startsWith('demo-'));
  const estimate = useMemo(() => calculateApplianceBill(appliances), [appliances]);

  const rankedAppliances = useMemo(() => {
    return [...appliances]
      .map((a) => ({ appliance: a, units: getApplianceMonthlyUnits(a) }))
      .sort((a, b) => b.units - a.units);
  }, [appliances]);

  // Next slab progress calculation
  const nextSlabInfo = useMemo(() => {
    const idx = RESIDENTIAL_SLABS.findIndex((s) => s.label === estimate.currentSlab.label);
    const current = estimate.currentSlab;
    if (current.max === Infinity || idx === -1) {
      return { progress: 100, unitsLeft: 0, isMax: true, nextLabel: 'Top Slab' };
    }
    const span = current.max - current.min;
    const progress = Math.min(100, Math.max(0, ((estimate.totalUnits - current.min) / span) * 100));
    const unitsLeft = Math.max(0, Math.round((current.max - estimate.totalUnits) * 10) / 10);
    const nextLabel = RESIDENTIAL_SLABS[idx + 1]?.label ?? 'Next slab';
    return { progress, unitsLeft, isMax: false, nextLabel };
  }, [estimate]);

  // Circular budget ring math
  const overBudget = estimate.totalBill > monthlyBudget && monthlyBudget > 0;
  const budgetPct =
    monthlyBudget > 0 ? Math.min(100, Math.round((estimate.totalBill / monthlyBudget) * 100)) : 0;
  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (budgetPct / 100) * ringCirc;

  // Grouped Quick Add Presets
  const groupedPresets = useMemo(
    () => [
      {
        title: 'Cooling',
        icon: Snowflake,
        tone: 'text-sky-600 bg-sky-100',
        items: APPLIANCE_PRESETS.filter((p) => p.category === 'Cooling'),
      },
      {
        title: 'Kitchen',
        icon: Utensils,
        tone: 'text-amber-600 bg-amber-100',
        items: APPLIANCE_PRESETS.filter((p) => p.category === 'Kitchen'),
      },
      {
        title: 'Other',
        icon: Lightbulb,
        tone: 'text-emerald-600 bg-emerald-100',
        items: APPLIANCE_PRESETS.filter(
          (p) => p.category !== 'Cooling' && p.category !== 'Kitchen'
        ),
      },
    ],
    []
  );

  const handleAddCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      await onAddAppliance({
        name: name.trim(),
        category,
        watts: Math.max(1, Number(watts) || 100),
        quantity: Math.max(1, Number(quantity) || 1),
        hours_per_day: Math.min(24, Math.max(0.1, Number(hours) || 1)),
        days_per_month: Math.min(31, Math.max(1, Number(days) || 30)),
        is_active: true,
      });
      setName('');
    } finally {
      setAdding(false);
    }
  };

  const handleQuickAdd = async (preset: (typeof APPLIANCE_PRESETS)[number]) => {
    setAdding(true);
    try {
      await onAddAppliance({ ...preset, is_active: true });
    } finally {
      setAdding(false);
    }
  };

  const saveBudget = async () => {
    setEditingBudget(false);
    const val = Math.max(1000, Number(budgetDraft) || 15000);
    await onUpdateBudget(val);
  };

  return (
    <div className="space-y-4">
      {/* Preview Mode Banner */}
      {hasSamplePreview && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <div className="text-sm font-bold text-emerald-950">
                Sample Karachi Home preview loaded
              </div>
              <p className="text-xs text-emerald-800">
                Preview data is NOT saved to your account. Add your own appliances to save them in Supabase.
              </p>
            </div>
          </div>
          {!isLoggedIn && (
            <button
              onClick={onOpenAuth}
              className="shrink-0 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
            >
              Login to Save
            </button>
          )}
        </div>
      )}

      {/* KPI Row: Green Bill Card + White/Dark Units & Budget Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {/* Green Bill Card */}
        <div className="relative overflow-hidden rounded-2xl border border-emerald-600/20 bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-5 text-white shadow-sm sm:col-span-2 lg:col-span-1">
          <div className="bg-hero-pattern pointer-events-none absolute inset-0" />
          <div className="relative flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-emerald-100">
            <span>Estimated Monthly Bill</span>
            <Zap className="h-4 w-4 text-lime-300" fill="currentColor" />
          </div>
          <div className="relative tabular-nums mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {formatPKR(estimate.totalBill)}
          </div>
          <div className="relative mt-1.5 text-xs text-emerald-100/90">
            Includes est. FPA, GST, duty &amp; fixed charges
          </div>
        </div>

        {/* White/Dark Units & Slab Card with Slab Progress Bar */}
        <div className="hover-card rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Monthly Units &amp; Slab
            </span>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
              <Gauge className="h-4 w-4" />
            </div>
          </div>
          <div className="tabular-nums mt-1.5 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            {estimate.totalUnits} <span className="text-sm font-semibold text-slate-500">kWh</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-800">
              {estimate.currentSlab.label}
            </span>
            <span className="tabular-nums">~Rs. {estimate.effectiveRate}/unit</span>
          </div>
          {/* Slab progress bar */}
          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                style={{ width: `${nextSlabInfo.progress}%` }}
                className={`h-full rounded-full transition-all duration-300 ${
                  nextSlabInfo.isMax
                    ? 'bg-rose-500'
                    : nextSlabInfo.progress >= 80
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
            </div>
            <div className="mt-1 text-[11px] font-medium text-slate-500">
              {nextSlabInfo.isMax
                ? 'Currently in the highest residential slab'
                : `${nextSlabInfo.unitsLeft} units left before ${nextSlabInfo.nextLabel}`}
            </div>
          </div>
        </div>

        {/* White/Dark Budget Card with Circular Progress Ring */}
        <div className="hover-card flex items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Monthly Budget
              </span>
              {!editingBudget ? (
                <button
                  onClick={() => {
                    setBudgetDraft(monthlyBudget);
                    setEditingBudget(true);
                  }}
                  className="text-xs font-bold text-emerald-700 hover:underline"
                >
                  Edit
                </button>
              ) : (
                <button
                  onClick={saveBudget}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700"
                >
                  <Check className="h-3.5 w-3.5" /> Save
                </button>
              )}
            </div>

            {editingBudget ? (
              <input
                type="number"
                value={budgetDraft}
                onChange={(e) => setBudgetDraft(Number(e.target.value))}
                className="mt-2 w-full rounded-lg border border-emerald-400 px-2.5 py-1.5 text-lg font-bold outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
            ) : (
              <div className="tabular-nums mt-1.5 font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {formatPKR(monthlyBudget)}
              </div>
            )}

            <div className="mt-1.5 text-xs font-medium">
              {overBudget ? (
                <span className="inline-flex items-center gap-1 text-rose-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  {formatPKR(estimate.totalBill - monthlyBudget)} over budget
                </span>
              ) : (
                <span className="text-emerald-700">
                  {formatPKR(Math.max(0, monthlyBudget - estimate.totalBill))} remaining
                </span>
              )}
            </div>
          </div>

          {/* Circular Progress Ring */}
          <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                className="text-slate-100"
              />
              <circle
                cx="32"
                cy="32"
                r={ringRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
                className={`transition-all duration-500 ${
                  overBudget ? 'text-rose-500' : 'text-emerald-500'
                }`}
              />
            </svg>
            <span
              className={`tabular-nums absolute text-xs font-extrabold ${
                overBudget ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {budgetPct}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Appliance List + Breakdown */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Your Home Appliances</h2>
                <p className="text-xs text-slate-500">
                  Adjust hours or quantity to preview live bill changes.
                </p>
              </div>
              <button
                onClick={onGoToSavings}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-200"
              >
                <Flame className="h-3.5 w-3.5 text-amber-600" />
                See Top Savings
              </button>
            </div>

            {rankedAppliances.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <Home className="h-6 w-6" />
                </div>
                <p className="font-bold text-slate-900">No appliances added yet</p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                  Start with a realistic preview or pick items from Quick Add on the right.
                </p>
                <button
                  onClick={onLoadSampleHome}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Load Sample Karachi Home
                </button>
                <p className="mt-2 text-[11px] text-slate-400">
                  Preview only — not saved to your account.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {rankedAppliances.map(({ appliance: a, units }) => {
                  const share =
                    estimate.totalUnits > 0 ? Math.round((units / estimate.totalUnits) * 100) : 0;
                  return (
                    <div
                      key={a.id}
                      className={`hover-card rounded-xl border p-3.5 transition ${
                        a.is_active
                          ? 'border-slate-200 bg-white'
                          : 'border-slate-100 bg-slate-50 opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={a.is_active}
                            onChange={() =>
                              onUpdateAppliance({ ...a, is_active: !a.is_active })
                            }
                            className="mt-1 h-4 w-4 rounded accent-emerald-600"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{a.name}</span>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                {a.category}
                              </span>
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {a.watts}W × {a.quantity} · {a.days_per_month} days/mo
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="tabular-nums text-sm font-bold text-slate-900">
                              {units.toFixed(1)} kWh
                            </div>
                            <div className="text-[11px] font-semibold text-emerald-700">
                              {share}% share
                            </div>
                          </div>
                          <button
                            onClick={() => onDeleteAppliance(a.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Remove appliance"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-2.5 sm:grid-cols-2">
                        <div>
                          <div className="mb-1 flex justify-between text-xs text-slate-600">
                            <span>Hours / day</span>
                            <span className="tabular-nums font-bold text-slate-900">
                              {a.hours_per_day} hrs
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.1}
                            max={24}
                            step={0.1}
                            value={a.hours_per_day}
                            onChange={(e) =>
                              onUpdateAppliance({
                                ...a,
                                hours_per_day: Number(e.target.value),
                              })
                            }
                            className="w-full"
                          />
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between text-xs text-slate-600">
                            <span>Quantity</span>
                            <span className="tabular-nums font-bold text-slate-900">
                              {a.quantity}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={15}
                            step={1}
                            value={a.quantity}
                            onChange={(e) =>
                              onUpdateAppliance({
                                ...a,
                                quantity: Number(e.target.value),
                              })
                            }
                            className="w-full"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Bill Breakdown */}
          {estimate.totalUnits > 0 && (
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-base font-bold text-slate-900">How Your Bill Adds Up</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-700">
                  <span>Base energy ({estimate.totalUnits} kWh across slabs)</span>
                  <span className="tabular-nums font-semibold">
                    {formatPKR(estimate.energyCharges)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Est. Fuel Price Adjustment (FPA/QTA)</span>
                  <span className="tabular-nums font-semibold">
                    {formatPKR(estimate.fuelAdjustment)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Fixed charges</span>
                  <span className="tabular-nums font-semibold">
                    {formatPKR(estimate.fixedCharges)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>Electricity duty &amp; GST (17% illustrative)</span>
                  <span className="tabular-nums font-semibold">
                    {formatPKR(estimate.electricityDuty + estimate.gst)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
                  <span>Estimated Total</span>
                  <span className="tabular-nums text-emerald-700">
                    {formatPKR(estimate.totalBill)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Grouped Quick Add + Custom Form */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <h3 className="text-base font-bold text-slate-900">Quick Add Appliances</h3>
            <p className="mb-4 text-xs text-slate-500">
              Tap any chip to add common Pakistani home items.
            </p>

            <div className="space-y-4">
              {groupedPresets.map((group) => {
                const Icon = group.icon;
                return (
                  <div key={group.title}>
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-md ${group.tone}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      {group.title}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((preset) => (
                        <button
                          key={preset.name}
                          disabled={adding}
                          onClick={() => handleQuickAdd(preset)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                        >
                          <Plus className="h-3 w-3 shrink-0" />
                          <span>{preset.name}</span>
                          <span className="rounded bg-white px-1 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                            {preset.watts}W
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom Add Form */}
          <form
            onSubmit={handleAddCustom}
            className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm"
          >
            <div className="mb-3 flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">Add Custom Appliance</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Appliance Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Air Cooler, Deep Freezer"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ApplianceCategory)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Power (Watts)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={watts}
                    onChange={(e) => setWatts(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Hrs/Day</label>
                  <input
                    type="number"
                    min={0.1}
                    max={24}
                    step={0.1}
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Days/Mo</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={adding}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
              >
                {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Add Appliance
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
