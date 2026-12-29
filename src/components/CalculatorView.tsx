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
} from 'lucide-react';
import type { Appliance, ApplianceCategory } from '../types';
import {
  APPLIANCE_PRESETS,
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

  const estimate = useMemo(() => calculateApplianceBill(appliances), [appliances]);

  const rankedAppliances = useMemo(() => {
    return [...appliances]
      .map((a) => ({ appliance: a, units: getApplianceMonthlyUnits(a) }))
      .sort((a, b) => b.units - a.units);
  }, [appliances]);

  const overBudget = estimate.totalBill > monthlyBudget && monthlyBudget > 0;
  const budgetPct = monthlyBudget > 0 ? Math.min(100, (estimate.totalBill / monthlyBudget) * 100) : 0;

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
    <div className="space-y-6">
      {/* Guest Banner */}
      {!isLoggedIn && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <div className="text-sm font-bold text-emerald-950">
                Preview mode — sample Karachi home loaded
              </div>
              <p className="text-xs text-emerald-800">
                Try editing appliances right away! Sign in to save your home setup to Supabase.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenAuth}
            className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
          >
            Login to Save
          </button>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-emerald-600 to-teal-700 p-5 text-white shadow-lg shadow-emerald-900/10 sm:col-span-2 lg:col-span-1">
          <div className="bg-hero-pattern pointer-events-none absolute inset-0" />
          <div className="relative flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-emerald-100">
            <span>Estimated Monthly Bill</span>
            <Zap className="h-4 w-4 text-amber-300" fill="currentColor" />
          </div>
          <div className="relative tabular-nums mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            {formatPKR(estimate.totalBill)}
          </div>
          <div className="relative mt-1.5 text-xs text-emerald-100/90">
            Includes est. FPA, GST, duty &amp; fixed charges
          </div>
        </div>

        <div className="pastel-lime card-lift rounded-2xl border p-5 shadow-sm">
          <div className="pastel-label flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-lime-900/75">
            <span>Monthly Units &amp; Slab</span>
            <Gauge className="h-4 w-4 text-emerald-700" />
          </div>
          <div className="pastel-value tabular-nums mt-2 font-display text-3xl font-extrabold text-slate-900">
            {estimate.totalUnits} <span className="text-base font-semibold opacity-70">kWh</span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-700">
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-800">
              {estimate.currentSlab.label}
            </span>
            <span className="tabular-nums font-medium">~Rs. {estimate.effectiveRate}/unit</span>
          </div>
        </div>

        <div className="pastel-lavender card-lift rounded-2xl border p-5 shadow-sm">
          <div className="pastel-label flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-violet-900/75">
            <span>Monthly Budget</span>
            {!editingBudget ? (
              <button
                onClick={() => {
                  setBudgetDraft(monthlyBudget);
                  setEditingBudget(true);
                }}
                className="text-emerald-700 hover:underline"
              >
                Edit
              </button>
            ) : (
              <button
                onClick={saveBudget}
                className="inline-flex items-center gap-1 font-bold text-emerald-700"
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
              className="mt-2 w-full rounded-lg border border-emerald-400 px-2.5 py-1.5 text-xl font-bold outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          ) : (
            <div className="mt-2 font-display text-3xl font-extrabold text-slate-900">
              {formatPKR(monthlyBudget)}
            </div>
          )}

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              style={{ width: `${budgetPct}%` }}
              className={`h-full rounded-full transition-all ${
                overBudget ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
            />
          </div>
          <div className="mt-1.5 text-xs font-medium">
            {overBudget ? (
              <span className="inline-flex items-center gap-1 text-rose-600">
                <AlertCircle className="h-3.5 w-3.5" />
                {formatPKR(estimate.totalBill - monthlyBudget)} over budget
              </span>
            ) : (
              <span className="text-emerald-700">
                {formatPKR(Math.max(0, monthlyBudget - estimate.totalBill))} remaining under budget
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Appliance List */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Your Home Appliances</h2>
                <p className="text-sm text-slate-500">
                  Adjust hours/day or toggle appliances to preview live bill changes.
                </p>
              </div>
              <button
                onClick={onGoToSavings}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-200"
              >
                <Flame className="h-3.5 w-3.5 text-amber-600" />
                See Top Savings
              </button>
            </div>

            {rankedAppliances.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <SlidersHorizontal className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                <p className="font-semibold text-slate-700">No appliances added yet</p>
                <p className="mt-1 text-sm text-slate-500">
                  Use the quick presets on the right to build your home bill estimate.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {rankedAppliances.map(({ appliance: a, units }) => {
                  const share =
                    estimate.totalUnits > 0 ? Math.round((units / estimate.totalUnits) * 100) : 0;
                  return (
                    <div
                      key={a.id}
                      className={`rounded-xl border p-4 transition ${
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
                              <span className="font-bold text-slate-900">{a.name}</span>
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
                            <div className="text-sm font-bold text-slate-900">
                              {units.toFixed(1)} kWh
                            </div>
                            <div className="text-[11px] font-medium text-emerald-700">
                              {share}% of usage
                            </div>
                          </div>
                          <button
                            onClick={() => onDeleteAppliance(a.id)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="Remove appliance"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2">
                        <div>
                          <div className="mb-1 flex justify-between text-xs text-slate-600">
                            <span>Hours / day</span>
                            <span className="font-bold text-slate-900">{a.hours_per_day} hrs</span>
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
                            <span className="font-bold text-slate-900">{a.quantity}</span>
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
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <h3 className="mb-3 text-base font-bold text-slate-900">
              How Your Bill Adds Up
            </h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-700">
                <span>Base energy charges ({estimate.totalUnits} kWh across slabs)</span>
                <span className="font-semibold">{formatPKR(estimate.energyCharges)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Est. Fuel Price Adjustment (FPA/QTA)</span>
                <span className="font-semibold">{formatPKR(estimate.fuelAdjustment)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Fixed charges</span>
                <span className="font-semibold">{formatPKR(estimate.fixedCharges)}</span>
              </div>
              <div className="flex justify-between text-slate-700">
                <span>Electricity duty & GST (17% illustrative)</span>
                <span className="font-semibold">
                  {formatPKR(estimate.electricityDuty + estimate.gst)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900">
                <span>Estimated Total</span>
                <span className="text-emerald-700">{formatPKR(estimate.totalBill)}</span>
              </div>
            </div>

            {estimate.slabBreakdown.length > 0 && (
              <div className="mt-5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Slab Breakdown
                </div>
                <div className="space-y-2">
                  {estimate.slabBreakdown.map((slab) => (
                    <div key={slab.label} className="flex items-center gap-3 text-xs">
                      <span className="w-28 shrink-0 font-medium text-slate-600">
                        {slab.label}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          style={{
                            width: `${Math.min(100, (slab.units / estimate.totalUnits) * 100)}%`,
                          }}
                          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600"
                        />
                      </div>
                      <span className="w-20 shrink-0 text-right font-bold text-slate-800">
                        {formatPKR(slab.cost)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Quick Presets + Add Custom */}
        <div className="space-y-6 lg:col-span-5">
          {/* Quick Presets */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="mb-1 text-base font-bold text-slate-900">Quick Add Common Items</h3>
            <p className="mb-3 text-xs text-slate-500">
              Tap to add realistic Pakistani household appliances.
            </p>
            <div className="flex flex-wrap gap-2">
              {APPLIANCE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  disabled={adding}
                  onClick={() => handleQuickAdd(preset)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Add Form */}
          <form
            onSubmit={handleAddCustom}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h3 className="mb-3 text-base font-bold text-slate-900">Add Custom Appliance</h3>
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
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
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

