export interface Profile {
  id: string;
  full_name: string | null;
  selected_area: string;
  monthly_budget_pkr: number;
  created_at?: string;
  updated_at?: string;
}

export interface Area {
  id: string;
  name: string;
  city: string;
  feeder_name: string | null;
  category: string | null;
}

export interface LoadSheddingSlot {
  id: string;
  area_id: string;
  day_of_week: number | null;
  start_time: string; // HH:MM:SS
  end_time: string;   // HH:MM:SS
  notes: string | null;
}

export interface Appliance {
  id: string;
  user_id?: string;
  name: string;
  category: ApplianceCategory;
  watts: number;
  quantity: number;
  hours_per_day: number;
  days_per_month: number;
  is_active: boolean;
  created_at?: string;
}

export type ApplianceCategory =
  | 'Cooling'
  | 'Kitchen'
  | 'Lighting'
  | 'Laundry'
  | 'Water & Utility'
  | 'Entertainment'
  | 'Other';

export interface OutageReminder {
  id: string;
  user_id?: string;
  area_id: string | null;
  area_name: string;
  minutes_before: number;
  enabled: boolean;
  created_at?: string;
}

export interface BillBreakdown {
  energy_charges?: string | number;
  fuel_adjustment?: string | number;
  taxes_and_surcharges?: string | number;
  fixed_charges?: string | number;
  tariff_slab?: string;
  why_high?: string[];
  tips?: string[];
  roman_urdu_summary?: string;
  is_demo?: boolean;
}

export interface BillScan {
  id: string;
  user_id?: string;
  billing_month: string | null;
  units_consumed: number | null;
  total_amount_pkr: number | null;
  due_date: string | null;
  summary_simple: string;
  raw_breakdown: BillBreakdown;
  created_at?: string;
}

export type AppTab = 'schedule' | 'calculator' | 'savings' | 'scanner';

