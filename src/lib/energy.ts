import type { Appliance, ApplianceCategory } from '../types';

/**
 * Realistic Pakistani / K-Electric residential electricity slab estimator (PKR / kWh).
 * Note: Rates include approximate base slab tariff + illustrative FPA/GST/surcharges
 * so families get a very realistic monthly estimate.
 */
export interface SlabInfo {
  label: string;
  min: number;
  max: number;
  rate: number;
}

export const RESIDENTIAL_SLABS: SlabInfo[] = [
  { label: '1 – 100 units', min: 0, max: 100, rate: 16.48 },
  { label: '101 – 200 units', min: 100, max: 200, rate: 22.95 },
  { label: '201 – 300 units', min: 200, max: 300, rate: 27.14 },
  { label: '301 – 400 units', min: 300, max: 400, rate: 32.03 },
  { label: '401 – 500 units', min: 400, max: 500, rate: 35.24 },
  { label: '501 – 600 units', min: 500, max: 600, rate: 36.66 },
  { label: '601 – 700 units', min: 600, max: 700, rate: 37.80 },
  { label: 'Above 700 units', min: 700, max: Infinity, rate: 42.72 },
];

export interface BillEstimate {
  totalUnits: number;
  energyCharges: number;
  fuelAdjustment: number;
  fixedCharges: number;
  electricityDuty: number;
  gst: number;
  totalBill: number;
  effectiveRate: number;
  currentSlab: SlabInfo;
  nextSlabDropUnits: number;
  slabBreakdown: { label: string; units: number; rate: number; cost: number }[];
}

export function getApplianceMonthlyUnits(a: Appliance): number {
  if (!a.is_active) return 0;
  return (a.watts * a.quantity * a.hours_per_day * a.days_per_month) / 1000;
}

export function calculateBillFromUnits(rawUnits: number): BillEstimate {
  const totalUnits = Math.max(0, rawUnits);
  const slabBreakdown: { label: string; units: number; rate: number; cost: number }[] = [];

  let remaining = totalUnits;
  let energyCharges = 0;
  let currentSlab = RESIDENTIAL_SLABS[0];

  for (const slab of RESIDENTIAL_SLABS) {
    if (remaining <= 0) break;
    const width = slab.max === Infinity ? remaining : slab.max - slab.min;
    const unitsInSlab = Math.min(remaining, width);
    const cost = unitsInSlab * slab.rate;

    slabBreakdown.push({
      label: slab.label,
      units: Math.round(unitsInSlab * 10) / 10,
      rate: slab.rate,
      cost: Math.round(cost),
    });

    energyCharges += cost;
    remaining -= unitsInSlab;
    currentSlab = slab;
  }

  // Approximate Karachi utility add-ons for realism
  const fuelAdjustment = totalUnits * 2.85; // ~PKR 2.85/unit FPA/QTA avg
  const fixedCharges = totalUnits > 300 ? 600 : totalUnits > 200 ? 400 : totalUnits > 0 ? 200 : 0;
  const electricityDuty = energyCharges * 0.015;
  const gst = (energyCharges + fuelAdjustment + fixedCharges) * 0.17; // 17% illustrative GST
  const totalBill = energyCharges + fuelAdjustment + fixedCharges + electricityDuty + gst;

  const nextSlabDropUnits =
    currentSlab.min > 0 ? Math.max(0, Math.round((totalUnits - currentSlab.min) * 10) / 10) : 0;

  return {
    totalUnits: Math.round(totalUnits * 10) / 10,
    energyCharges: Math.round(energyCharges),
    fuelAdjustment: Math.round(fuelAdjustment),
    fixedCharges: Math.round(fixedCharges),
    electricityDuty: Math.round(electricityDuty),
    gst: Math.round(gst),
    totalBill: Math.round(totalBill),
    effectiveRate: totalUnits > 0 ? Math.round((totalBill / totalUnits) * 10) / 10 : 0,
    currentSlab,
    nextSlabDropUnits,
    slabBreakdown,
  };
}

export function calculateApplianceBill(appliances: Appliance[]): BillEstimate {
  const totalUnits = appliances.reduce((sum, a) => sum + getApplianceMonthlyUnits(a), 0);
  return calculateBillFromUnits(totalUnits);
}

export function formatPKR(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString('en-PK')}`;
}

export interface PresetAppliance {
  name: string;
  category: ApplianceCategory;
  watts: number;
  hours_per_day: number;
  quantity: number;
  days_per_month: number;
}

export const APPLIANCE_PRESETS: PresetAppliance[] = [
  { name: 'Inverter AC (1.5 Ton)', category: 'Cooling', watts: 1200, hours_per_day: 6, quantity: 1, days_per_month: 30 },
  { name: 'Non-Inverter AC (1.5 Ton)', category: 'Cooling', watts: 1850, hours_per_day: 6, quantity: 1, days_per_month: 30 },
  { name: 'Ceiling Fan', category: 'Cooling', watts: 75, hours_per_day: 12, quantity: 4, days_per_month: 30 },
  { name: 'DC Inverter Fan', category: 'Cooling', watts: 35, hours_per_day: 12, quantity: 4, days_per_month: 30 },
  { name: 'Refrigerator', category: 'Kitchen', watts: 180, hours_per_day: 16, quantity: 1, days_per_month: 30 },
  { name: 'LED Bulb (12W)', category: 'Lighting', watts: 12, hours_per_day: 7, quantity: 8, days_per_month: 30 },
  { name: 'LED TV (43")', category: 'Entertainment', watts: 80, hours_per_day: 5, quantity: 1, days_per_month: 30 },
  { name: 'Clothes Iron', category: 'Laundry', watts: 1200, hours_per_day: 0.7, quantity: 1, days_per_month: 20 },
  { name: 'Washing Machine', category: 'Laundry', watts: 500, hours_per_day: 1, quantity: 1, days_per_month: 16 },
  { name: 'Water Pump (1 HP)', category: 'Water & Utility', watts: 750, hours_per_day: 1, quantity: 1, days_per_month: 30 },
  { name: 'Microwave Oven', category: 'Kitchen', watts: 1000, hours_per_day: 0.3, quantity: 1, days_per_month: 30 },
  { name: 'Laptop + Wi-Fi Router', category: 'Entertainment', watts: 65, hours_per_day: 8, quantity: 1, days_per_month: 30 },
  { name: 'Electric Geyser', category: 'Water & Utility', watts: 2000, hours_per_day: 1.5, quantity: 1, days_per_month: 30 },
];

export const DEFAULT_DEMO_APPLIANCES: Appliance[] = [
  { id: 'demo-1', name: 'Inverter AC (1.5 Ton)', category: 'Cooling', watts: 1200, quantity: 1, hours_per_day: 6, days_per_month: 30, is_active: true },
  { id: 'demo-2', name: 'Ceiling Fan', category: 'Cooling', watts: 75, quantity: 4, hours_per_day: 12, days_per_month: 30, is_active: true },
  { id: 'demo-3', name: 'Refrigerator', category: 'Kitchen', watts: 180, quantity: 1, hours_per_day: 16, days_per_month: 30, is_active: true },
  { id: 'demo-4', name: 'LED Bulb (12W)', category: 'Lighting', watts: 12, quantity: 8, hours_per_day: 7, days_per_month: 30, is_active: true },
  { id: 'demo-5', name: 'Water Pump (1 HP)', category: 'Water & Utility', watts: 750, quantity: 1, hours_per_day: 1, days_per_month: 30, is_active: true },
  { id: 'demo-6', name: 'Clothes Iron', category: 'Laundry', watts: 1200, quantity: 1, hours_per_day: 0.7, days_per_month: 20, is_active: true },
  { id: 'demo-7', name: 'LED TV (43")', category: 'Entertainment', watts: 80, quantity: 1, hours_per_day: 5, days_per_month: 30, is_active: true },
];

export interface SavingRecommendation {
  id: string;
  title: string;
  description: string;
  impact: 'High' | 'Medium' | 'Easy Win';
  unitsSaved: number;
  pkrSaved: number;
  category: string;
  tipTag: string;
}

export function generateSavingsRecommendations(appliances: Appliance[]): SavingRecommendation[] {
  const active = appliances.filter((a) => a.is_active);
  if (active.length === 0) return [];

  const baseBill = calculateApplianceBill(active);
  const recs: SavingRecommendation[] = [];

  const estimateSavings = (unitsToSave: number) => {
    const newBill = calculateBillFromUnits(Math.max(0, baseBill.totalUnits - unitsToSave));
    return {
      unitsSaved: Math.round(unitsToSave * 10) / 10,
      pkrSaved: Math.max(0, Math.round(baseBill.totalBill - newBill.totalBill)),
    };
  };

  for (const a of active) {
    const nameLower = a.name.toLowerCase();
    const monthlyUnits = getApplianceMonthlyUnits(a);

    if (nameLower.includes('non-inverter ac') || (nameLower.includes('ac') && a.watts >= 1600)) {
      const saved = monthlyUnits * 0.35;
      const est = estimateSavings(saved);
      recs.push({
        id: `ac-inv-${a.id}`,
        title: `Upgrade ${a.name} to DC Inverter`,
        description: `Switching to a 5-star inverter AC cuts compressor energy by ~35% during Karachi summers.`,
        impact: 'High',
        ...est,
        category: 'Cooling',
        tipTag: 'Upgrade',
      });
    }

    if (nameLower.includes('ac') && a.hours_per_day >= 4) {
      const saved = monthlyUnits * 0.18;
      const est = estimateSavings(saved);
      recs.push({
        id: `ac-temp-${a.id}`,
        title: `Run ${a.name} at 26°C instead of 20°C`,
        description: `Each 1°C increase saves ~3–4% electricity. Pair with a ceiling fan for the same comfort.`,
        impact: 'High',
        ...est,
        category: 'Cooling',
        tipTag: 'No Cost',
      });

      const hourSaved = (a.watts * a.quantity * 1 * a.days_per_month) / 1000;
      const hourEst = estimateSavings(hourSaved);
      recs.push({
        id: `ac-timer-${a.id}`,
        title: `Cut 1 hour/day on ${a.name} with sleep timer`,
        description: `Set the AC timer to turn off 1 hour before waking up — the room stays cool automatically.`,
        impact: 'High',
        ...hourEst,
        category: 'Cooling',
        tipTag: 'Habit',
      });
    }

    if (nameLower.includes('fan') && !nameLower.includes('dc') && a.watts >= 60) {
      const newWatts = 35;
      const saved = ((a.watts - newWatts) * a.quantity * a.hours_per_day * a.days_per_month) / 1000;
      const est = estimateSavings(saved);
      recs.push({
        id: `fan-dc-${a.id}`,
        title: `Switch ${a.quantity} ceiling fan(s) to 35W DC inverter`,
        description: `Old fans consume ~${a.watts}W each. BLDC fans run cooler, work on UPS longer, and cut fan bills in half.`,
        impact: saved > 30 ? 'High' : 'Medium',
        ...est,
        category: 'Cooling',
        tipTag: 'Upgrade',
      });
    }

    if (nameLower.includes('geyser') && a.hours_per_day >= 0.5) {
      const saved = monthlyUnits * 0.4;
      const est = estimateSavings(saved);
      recs.push({
        id: `geyser-${a.id}`,
        title: `Turn on ${a.name} only 20 mins before use`,
        description: `Avoid keeping electric geysers on standby all day — cutting runtime by 40% saves huge peak units.`,
        impact: 'High',
        ...est,
        category: 'Water & Utility',
        tipTag: 'No Cost',
      });
    }

    if (nameLower.includes('iron') && a.days_per_month >= 10) {
      const saved = monthlyUnits * 0.3;
      const est = estimateSavings(saved);
      recs.push({
        id: `iron-${a.id}`,
        title: `Batch-iron clothes twice a week`,
        description: `Reheating a 1200W iron daily wastes energy. Ironing in batches cuts ~30% of iron consumption.`,
        impact: 'Easy Win',
        ...est,
        category: 'Laundry',
        tipTag: 'Habit',
      });
    }

    if (nameLower.includes('water pump') || nameLower.includes('motor')) {
      const saved = monthlyUnits * 0.2;
      const est = estimateSavings(saved);
      recs.push({
        id: `pump-${a.id}`,
        title: `Add an auto-cutoff float switch to ${a.name}`,
        description: `Prevents overhead tank overflow and saves ~20% pump runtime during off-peak water hours.`,
        impact: 'Medium',
        ...est,
        category: 'Water & Utility',
        tipTag: 'Smart Fix',
      });
    }

    if (nameLower.includes('fridge') || nameLower.includes('refrigerator')) {
      const saved = monthlyUnits * 0.15;
      const est = estimateSavings(saved);
      recs.push({
        id: `fridge-${a.id}`,
        title: `Clean fridge coils & set thermostat to medium`,
        description: `Dusty back coils and tight wall placement force the compressor to run 15% harder in warm kitchens.`,
        impact: 'Easy Win',
        ...est,
        category: 'Kitchen',
        tipTag: 'No Cost',
      });
    }
  }

  // Slab threshold warning bonus
  if (baseBill.nextSlabDropUnits > 0 && baseBill.nextSlabDropUnits <= 60) {
    const est = estimateSavings(baseBill.nextSlabDropUnits);
    recs.push({
      id: 'slab-drop',
      title: `Drop below ${baseBill.currentSlab.min} units slab!`,
      description: `You're only ${baseBill.nextSlabDropUnits} kWh above the lower slab boundary. Trim small loads to unlock a lower per-unit rate.`,
      impact: 'High',
      ...est,
      category: 'Tariff Tip',
      tipTag: 'Slab Bonus',
    });
  }

  // Deduplicate & sort by highest PKR saved
  return recs
    .filter((r) => r.pkrSaved > 0)
    .sort((a, b) => b.pkrSaved - a.pkrSaved)
    .slice(0, 8);
}

