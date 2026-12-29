# Bijli Buddy — Design Document

> **Event:** CodeStorm — Hack Day Karachi  
> **Track:** Task 5 of 6 — *Power at Home*  
> **Goal:** Help Karachi families save time and money by planning around load-shedding, estimating monthly bills, finding the highest-impact savings, and explaining real bill photos simply with Gemini AI.

---

## 1. Problem & Solution

| Problem | Bijli Buddy Solution |
| --- | --- |
| Families cannot plan daily routines around unpredictable load-shedding. | Area-wise Karachi schedule with live status, countdown timer, 24-hour timeline, and outage reminders. |
| High electricity bills are hard to estimate before the bill arrives. | Interactive appliance bill estimator with tiered PKR slabs, FPA/GST estimates, and budget tracking. |
| Households don't know which changes actually cut the bill the most. | Ranked, personalized savings recommendations with interactive *"what-if"* toggles and slab-drop alerts. |
| Printed electricity bills are cluttered and confusing. | Bonus Gemini AI bill photo reader that explains charges in simple English and Roman Urdu. |

---

## 2. Information Architecture (4 Tabs)

1. **Load-Shedding (`ScheduleView`)** — Default landing tab. Works **without login** (public read from Supabase).
   - Live status hero card (`Power On` / `Outage Starting Soon` / `Scheduled Outage`)
   - 24-hour visual outage timeline bar with live current-time marker
   - Searchable Karachi area picker (feeder name + loss category badge)
   - Per-slot outage cards with `Now` / `Next` highlights
   - Outage reminders panel (15 / 30 / 60 min before) with browser notification + test alert
2. **Bill Estimator (`CalculatorView`)** — Guest preview mode uses a realistic sample Karachi home; logged-in users sync to Supabase.
   - 3 KPI cards: Estimated Monthly Bill, Monthly Units & Slab, Monthly Budget Progress
   - Ranked appliance cards with active toggle, live `Hours/day` & `Quantity` sliders
   - Quick-add Pakistani household presets + custom appliance form
   - Full itemized breakdown (energy charges, FPA, fixed charges, duty/GST) + slab bar chart
3. **Top Savings (`SavingsView`)**
   - Savings simulator hero comparing *Current Est.* vs *New Est.*
   - Dynamic **Slab Drop Unlocked** highlight when toggles cross a lower slab boundary
   - Ranked recommendation cards sorted by monthly PKR saved (`High`, `Medium`, `Easy Win`)
4. **AI Bill Reader (`BillScannerView`)**
   - Image upload dropzone with live preview
   - Optional session-only Gemini API key input (or `VITE_GEMINI_API_KEY` env var)
   - Built-in **Demo Mode** (`Try Sample K-Electric Bill`) so the feature is always demo-ready
   - Simple English summary, Roman Urdu summary, itemized breakdown, tips, and saved scan history

---

## 3. System Architecture

```mermaid
flowchart LR
  User["Karachi Family (Browser)"] --> UI["Bijli Buddy Web App\n(React 19 + Vite + Tailwind v4)"]
  UI -->|"Public Read (anon)"| SupaPub["Supabase Postgres\nareas & load_shedding_schedules"]
  UI -->|"Auth + RLS (user_id)"| SupaPriv["Supabase Auth & Postgres\nprofiles, appliances,\noutage_reminders, bill_scans"]
  UI -->|"Optional Bill Photo\n(REST API)"| Gemini["Google Gemini API\n(gemini-3.8-flash)"]
  UI -->|"Outage Alerts"| Notif["Browser Notification API"]
```

---

## 4. Visual Design System

### Color Palette
| Role | Token / Hex | Usage |
| --- | --- | --- |
| Primary Brand | Emerald `600` (`#059669`) → Teal `700` (`#0f766e`) | Brand logo, active CTAs, positive states, bill hero |
| Accent / Energy | Amber `300–500` (`#fcd34d` / `#f59e0b`) | Lightning bolt icon, reminder highlights, "Outage Soon" state |
| Outage / Alert | Rose `500–600` (`#f43f5e` / `#e11d48`) | Active outage banner, timeline blocks, over-budget state |
| Background | `#f6f8f7` (soft warm-cool neutral) | Page canvas |
| Surface | `#ffffff` with `border-slate-200` | Cards, panels, modals |
| Text Primary / Muted | Slate `900` / Slate `500` | Headings, body copy, metadata |

### Typography
- **Display / Headings:** `Bricolage Grotesque` (weights 600–800, tight `-0.02em` tracking)
- **Body / UI:** `Inter` (weights 400–800, `tabular-nums` for PKR/kWh/timers)

### Design Direction (Figma-Inspired Studio Desk + Pastel Energy Blocks)
- **Light Mode:** Clean warm-white studio desk (`#fafafa`) with `28px` drafting grid, crisp dark ink typography (`#111827`), and signature Figma pastel energy blocks — Amber (`#fff3c4`), Lime (`#dff9be`), and Lavender (`#ece4ff`).
- **Dark Mode:** Deep studio charcoal canvas (`#111312` / `#181b1a`) with translucent pastel-bordered dark energy tiles and animated spectrum accent bar (`#a259ff → #1abcfe → #0acf83 → #f59e0b → #ff7262`).
- **Layout Shell:** Fixed `256px` left sidebar console on desktop (`lg+`) with active area context pill, workspace nav with subtitles, docked theme toggle & account card; compact top header + fixed bottom nav bar on mobile.
- **Custom Brand Mark:** Geometric Home + Energy Spark SVG (`src/components/BrandIcon.tsx`) in a violet → emerald → teal gradient badge, matching the browser favicon.
- **Motion & Hovers:** Slow `12s` spectrum bar shimmer, `-2px` smooth card-lift hover, subtle `scale(0.98)` tactile button press, `fade-up` tab transitions, and `prefers-reduced-motion` support.

### Component Patterns
- **Cards:** `rounded-2xl`, subtle `shadow-sm`, crisp `1px` border (`border-slate-200`).
- **Hero Banners:** Dark-to-brand gradients with subtle translucent stat pills and soft blur glow orbs.
- **Responsive Navigation:** Single-row segmented tab bar on desktop (`md+`); fixed 4-column compact tab strip under header on mobile.
- **Status Feedback:** Pulsing live indicator dot for power status, inline toast confirmations, clear empty states, and loading spinners.

---

## 5. Supabase Database Schema

All tables live in `public` with **Row Level Security (RLS)** enabled:

| Table | Access | Key Columns |
| --- | --- | --- |
| `areas` | Public `SELECT` (`anon`, `authenticated`) | `id`, `name`, `city`, `feeder_name`, `category` |
| `load_shedding_schedules` | Public `SELECT` (`anon`, `authenticated`) | `id`, `area_id`, `day_of_week`, `start_time`, `end_time`, `notes` |
| `profiles` | Owner `SELECT` / `UPDATE` (`auth.uid() = id`) | `id`, `full_name`, `selected_area`, `monthly_budget_pkr` |
| `appliances` | Owner full CRUD (`auth.uid() = user_id`) | `id`, `user_id`, `name`, `category`, `watts`, `quantity`, `hours_per_day`, `days_per_month`, `is_active` |
| `outage_reminders` | Owner full CRUD (`auth.uid() = user_id`) | `id`, `user_id`, `area_id`, `area_name`, `minutes_before`, `enabled` |
| `bill_scans` | Owner `SELECT` / `INSERT` / `DELETE` (`auth.uid() = user_id`) | `id`, `user_id`, `billing_month`, `units_consumed`, `total_amount_pkr`, `due_date`, `summary_simple`, `raw_breakdown` |

*Note:* A Postgres trigger automatically creates a `profiles` row whenever a new user signs up via `auth.users`.

---

## 6. Core Logic Summary

- **Power Status Engine (`src/lib/schedule.ts`):** Compares local time against today's sorted outage slots to classify state as `off` (currently inside a slot), `soon` (≤ 60 min until next slot), or `on` (> 60 min away), returning countdown duration.
- **Bill Estimator (`src/lib/energy.ts`):**
  $$\text{Monthly kWh} = \frac{\text{Watts} \times \text{Qty} \times \text{Hours/Day} \times \text{Days/Month}}{1000}$$
  Applies progressive residential slab tiers (`1–100` up to `700+` units) plus illustrative FPA, fixed charges, electricity duty, and GST.
- **Savings Ranker (`src/lib/energy.ts`):** Evaluates appliance-specific rules (AC inverter upgrade, 26°C habit, sleep timer, DC ceiling fans, geyser runtime, batch ironing, pump auto-cutoff, fridge coils, slab drop) and recalculates bill delta so savings reflect real slab reductions.
- **Gemini Bill Reader (`src/lib/gemini.ts`):** Encodes uploaded photo to Base64, sends a structured JSON prompt to `gemini-3.8-flash`, parses response, and gracefully falls back to a clearly labeled Demo Mode if no API key is set.

---

## 7. Security & Privacy

- Only the **Supabase publishable/anon key** is used client-side; all user tables enforce strict RLS (`auth.uid() = user_id`).
- No public write access exists on `areas` or `load_shedding_schedules`.
- `.env.local` is excluded from Git via `.gitignore`.
- Optional Gemini API keys entered in the UI are stored strictly in `sessionStorage` for the current browser tab.

