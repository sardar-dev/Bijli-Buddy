import React, { useMemo, useState } from 'react';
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
}

export const SavingsView: React.FC<SavingsViewProps> = ({
  appliances,
  onGoToCalculator,
}) => {
  const [appliedIds, setAppliedIds] = useState<string[]>([]);

  const baseBill = useMemo(() => calculateApplianceBill(appliances), [appliances]);
  const recommendations = useMemo(
    () => generateSavingsRecommendations(appliances),
    [appliances]
  );

  const toggleRec = (id: string) => {
    setAppliedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectedUnitsSaved = useMemo(() => {
    const raw = recommendations
      .filter((r) => appliedIds.includes(r.id) && r.id !== 'slab-drop')
      .reduce((sum, r) => sum + r.unitsSaved, 0);
    // Avoid unrealistic over-subtraction when stacking overlapping tips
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

  const droppedSlab =
    appliedIds.length > 0 && projectedBill.currentSlab.min < baseBill.currentSlab.min;

  const impactColor = (impact: 'High' | 'Medium' | 'Easy Win') => {
    if (impact === 'High') return 'bg-emerald-100 text-emerald-800';
    if (impact === 'Medium') return 'bg-amber-100 text-amber-800';
    return 'bg-sky-100 text-sky-800';
  };

  return (
    <div className="space-y-6">
      {/* Savings Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-700 via-teal-700 to-slate-900 p-6 text-white shadow-lg sm:p-7">
        <div className="bg-hero-pattern pointer-events-none absolute inset-0" />
        <Zap
          className="pointer-events-none absolute -bottom-8 -right-6 h-48 w-48 -rotate-12 text-white/[0.06]"
          fill="currentColor"
        />
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-amber-300/15 blur-2xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur">
              <PiggyBank className="h-3.5 w-3.5 text-amber-300" />
              Smart Savings Simulator
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {appliedIds.length > 0
                ? `Save ${formatPKR(totalSavedPKR)} / month`
                : `You could save up to ${formatPKR(potentialMaxPKR)} / month`}
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-emerald-100 sm:text-base">
              {appliedIds.length > 0
                ? `That's ${formatPKR(totalSavedPKR * 12)} saved per year (${selectedUnitsSaved.toFixed(
                    1
                  )} fewer units/month)!`
                : 'Check off any changes below to preview how much lower your monthly bill and tariff slab can drop.'}
            </p>
            {droppedSlab && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950">
                <Sparkles className="h-3.5 w-3.5" />
                Slab Drop Unlocked: {baseBill.currentSlab.label} → {projectedBill.currentSlab.label}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 items-center gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
            <div className="rounded-xl border border-white/15 bg-white/15 px-3.5 py-3 backdrop-blur sm:px-4">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-white/75 sm:text-[11px]">
                Current Est.
              </div>
              <div className="tabular-nums mt-0.5 text-lg font-bold sm:text-xl">
                {formatPKR(baseBill.totalBill)}
              </div>
            </div>
            <ArrowRight className="hidden h-5 w-5 text-white/60 sm:block" />
            <div className="rounded-xl bg-emerald-400/25 px-3.5 py-3 ring-1 ring-emerald-300/40 backdrop-blur sm:px-4">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-100 sm:text-[11px]">
                New Est.
              </div>
              <div className="tabular-nums mt-0.5 text-lg font-extrabold text-white sm:text-xl">
                {formatPKR(appliedIds.length > 0 ? projectedBill.totalBill : baseBill.totalBill)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {recommendations.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Leaf className="mx-auto mb-3 h-10 w-10 text-emerald-500" />
          <h2 className="text-lg font-bold text-slate-900">
            Add appliances to unlock personalized savings
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Once you list your AC, fans, fridge, iron, or water pump, Bijli Buddy will rank the exact changes that save you the most money.
          </p>
          <button
            onClick={onGoToCalculator}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
          >
            Go to Bill Estimator <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Ranked Money-Saving Changes
              </h2>
              <p className="text-sm text-slate-500">
                Sorted from biggest monthly PKR savings to easiest quick wins.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAppliedIds(recommendations.map((r) => r.id))}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
              >
                Try All
              </button>
              {appliedIds.length > 0 && (
                <button
                  onClick={() => setAppliedIds([])}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {recommendations.map((rec, idx) => {
              const checked = appliedIds.includes(rec.id);
              return (
                <button
                  key={rec.id}
                  onClick={() => toggleRec(rec.id)}
                  className={`card-lift group flex h-full flex-col justify-between rounded-2xl border p-5 text-left shadow-sm transition ${
                    checked
                      ? 'border-emerald-500 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-md'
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
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-700">
                      <TrendingDown className="h-4 w-4" />
                      Save ~{formatPKR(rec.pkrSaved)}/mo
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      −{rec.unitsSaved} kWh/mo
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

