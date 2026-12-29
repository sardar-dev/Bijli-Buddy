import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  TrendingDown,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Leaf,
  PiggyBank,
  Zap,
} from 'lucide-react';
import type { Appliance } from '../types';
import {
  calculateApplianceBill,
  calculateBillFromUnits,
  formatPKR,
  generateSavingsRecommendations,
} from '../lib/energy';

interface SavingsViewProps {
  appliances: Appliance[];
  onGoToCalculator: () => void;
  onLoadSampleHome: () => void;
}

function useAnimatedNumber(target: number, duration = 480): number {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      prevRef.current = target;
      setDisplay(target);
      return;
    }

    const from = prevRef.current;
    const delta = target - from;
    if (delta === 0) return;

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + delta * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return display;
}

export const SavingsView: React.FC<SavingsViewProps> = ({
  appliances,
  onGoToCalculator,
  onLoadSampleHome,
}) => {
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

  const baseBill = useMemo(() => calculateApplianceBill(appliances), [appliances]);
  const recommendations = useMemo(
    () => generateSavingsRecommendations(appliances),
    [appliances]
  );

  const hasAppliances = appliances.some((a) => a.is_active) && baseBill.totalBill > 0;

  const toggleRec = (id: string) => {
    setAppliedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedUnitsSaved = useMemo(() => {
    const raw = recommendations
      .filter((r) => appliedIds.includes(r.id) && r.id !== 'slab-drop')
      .reduce((sum, r) => sum + r.unitsSaved, 0);
    return Math.min(baseBill.totalUnits * 0.65, raw);
  }, [recommendations, appliedIds, baseBill.totalUnits]);

  const projectedBill = useMemo(() => {
    const newUnits = Math.max(0, baseBill.totalUnits - selectedUnitsSaved);
    return calculateBillFromUnits(newUnits);
  }, [baseBill.totalUnits, selectedUnitsSaved]);

  const totalSavedPKR = Math.max(0, baseBill.totalBill - projectedBill.totalBill);
  const potentialMaxPKR = useMemo(() => {
    const allUnits = Math.min(
      baseBill.totalUnits * 0.65,
      recommendations
        .filter((r) => r.id !== 'slab-drop')
        .reduce((sum, r) => sum + r.unitsSaved, 0)
    );
    const minBill = calculateBillFromUnits(Math.max(0, baseBill.totalUnits - allUnits));
    return Math.max(0, baseBill.totalBill - minBill.totalBill);
  }, [recommendations, baseBill]);

  const animatedHeadlinePKR = useAnimatedNumber(
    appliedIds.length > 0 ? totalSavedPKR : potentialMaxPKR
  );
  const animatedAnnualPKR = useAnimatedNumber(totalSavedPKR * 12);
  const animatedProjectedPKR = useAnimatedNumber(
    appliedIds.length > 0 ? projectedBill.totalBill : baseBill.totalBill
  );

  const droppedSlab =
    appliedIds.length > 0 && projectedBill.currentSlab.min < baseBill.currentSlab.min;

  const newBarPct =
    baseBill.totalBill > 0
      ? Math.max(12, Math.round((projectedBill.totalBill / baseBill.totalBill) * 100))
      : 100;

  const impactColor = (impact: 'High' | 'Medium' | 'Easy Win') => {
    if (impact === 'High') return 'bg-emerald-100 text-emerald-800';
    if (impact === 'Medium') return 'bg-amber-100 text-amber-800';
    return 'bg-sky-100 text-sky-800';
  };

  // Empty state — NEVER show Rs. 0 values
  if (!hasAppliances) {
    return (
      <div className="space-y-4">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-6 text-white shadow-sm sm:p-8">
          <div className="bg-hero-pattern pointer-events-none absolute inset-0" />
          <Zap
            className="pointer-events-none absolute -bottom-8 -right-6 h-48 w-48 -rotate-12 text-white/[0.06]"
            fill="currentColor"
          />
          <div className="relative max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur">
              <PiggyBank className="h-3.5 w-3.5 text-amber-300" />
              Smart Savings Simulator
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Find out how much you can save
            </h1>
            <p className="mt-2 text-sm text-emerald-100 sm:text-base">
              Add your home appliances — or load a realistic Karachi home preview — to discover the exact changes that cut your electricity bill the most.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={onLoadSampleHome}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-emerald-900 shadow-sm hover:bg-emerald-50"
              >
                <Sparkles className="h-4 w-4 text-emerald-600" />
                Load Sample Karachi Home
              </button>
              <button
                onClick={onGoToCalculator}
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20"
              >
                Open Bill Estimator <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-xs text-emerald-100/80">
              Sample preview is not saved to Supabase.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <Leaf className="mx-auto mb-2.5 h-9 w-9 text-emerald-500" />
          <p className="text-base font-bold text-slate-900">
            No appliance data yet
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Once your AC, ceiling fans, fridge, or water pump are added, Bijli Buddy will rank your highest-impact savings with live before &amp; after bill bars.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Savings Hero with Before/After Visual Bars */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-5 text-white shadow-sm sm:p-7">
        <div className="bg-hero-pattern pointer-events-none absolute inset-0" />
        <Zap
          className="pointer-events-none absolute -bottom-8 -right-6 h-48 w-48 -rotate-12 text-white/[0.06]"
          fill="currentColor"
        />
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-amber-300/15 blur-2xl" />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur">
              <PiggyBank className="h-3.5 w-3.5 text-amber-300" />
              Smart Savings Simulator
            </div>
            <h1 className="tabular-nums text-2xl font-extrabold tracking-tight sm:text-4xl">
              {appliedIds.length > 0
                ? `Save ${formatPKR(animatedHeadlinePKR)} / month`
                : `You could save up to ${formatPKR(animatedHeadlinePKR)} / month`}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-emerald-100 sm:text-base">
              {appliedIds.length > 0
                ? `That's ${formatPKR(animatedAnnualPKR)} saved per year (${selectedUnitsSaved.toFixed(
                    1
                  )} fewer units/month)!`
                : 'Check off any changes below to compare your before & after bill live.'}
            </p>
            {droppedSlab && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950">
                <Sparkles className="h-3.5 w-3.5" />
                Slab Drop Unlocked: {baseBill.currentSlab.label} → {projectedBill.currentSlab.label}
              </div>
            )}
          </div>

          {/* Before / After Comparison Bars */}
          <div className="space-y-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur lg:col-span-5">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-white/85">
                <span>Current Est.</span>
                <span className="tabular-nums font-bold text-white">
                  {formatPKR(baseBill.totalBill)}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
                <div className="h-full w-full rounded-full bg-white/60 transition-all duration-500" />
              </div>
            </div>
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-emerald-100">
                <span>After Changes</span>
                <span className="tabular-nums font-extrabold text-lime-200">
                  {formatPKR(animatedProjectedPKR)}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  style={{ width: `${appliedIds.length > 0 ? newBarPct : 100}%` }}
                  className="h-full rounded-full bg-gradient-to-r from-lime-300 to-emerald-400 transition-all duration-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ranked Cards */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Ranked Money-Saving Changes</h2>
            <p className="text-sm text-slate-500">
              Sorted from biggest monthly PKR savings to easiest quick wins.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAppliedIds(recommendations.map((r) => r.id))}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              Try All
            </button>
            {appliedIds.length > 0 && (
              <button
                onClick={() => setAppliedIds([])}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {recommendations.map((rec, idx) => {
            const checked = appliedIds.includes(rec.id);
            return (
              <button
                key={rec.id}
                onClick={() => toggleRec(rec.id)}
                className={`card-lift group flex h-full flex-col justify-between rounded-2xl border p-5 text-left shadow-sm ${
                  checked
                    ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                    : 'border-slate-200 bg-white hover:border-emerald-300'
                }`}
              >
                <div>
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                        {idx + 1}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${impactColor(
                          rec.impact
                        )}`}
                      >
                        {rec.impact}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {rec.tipTag}
                      </span>
                    </div>
                    <CheckCircle2
                      className={`h-5 w-5 shrink-0 transition ${
                        checked
                          ? 'text-emerald-600'
                          : 'text-slate-300 group-hover:text-emerald-400'
                      }`}
                    />
                  </div>

                  <h3 className="text-base font-bold text-slate-900">{rec.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600">{rec.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="tabular-nums inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-700">
                    <TrendingDown className="h-4 w-4" />
                    Save ~{formatPKR(rec.pkrSaved)}/mo
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-slate-500">
                    −{rec.unitsSaved} kWh/mo
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
