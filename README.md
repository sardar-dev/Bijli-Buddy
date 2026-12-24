# Bijli Buddy ⚡

> **CodeStorm — Hack Day Karachi** | Task 5 of 6: *Power at Home*

A smart home energy helper that helps Karachi families plan around load-shedding, estimate monthly electricity bills from home appliances, discover the highest-impact savings, and explain real bill photos simply with Google Gemini.

## Features
- **Load-Shedding Schedule & Reminders** — Live Karachi area schedules (public read from Supabase), current power status & countdown timer, 24-hour outage timeline, and per-user reminders (with browser notifications & test alert).
- **Home Appliance Bill Estimator** — Quick-add Pakistani household presets or custom appliances, adjust hours/quantity live, see tiered PKR slab breakdown + estimated FPA/GST/fixed charges, and compare against your monthly budget.
- **Top Savings Finder** — Ranked, personalized money-saving changes with interactive "what-if" checkboxes and slab-drop detection.
- **Bonus: Gemini AI Bill Reader** — Upload a bill photo for a simple English & Roman Urdu explanation, itemized breakdown, tips, and Supabase scan history (plus instant Demo Mode if no Gemini API key is set).
- **Supabase Auth & Persistence** — Full login/signup via Supabase Auth; areas & schedules load publicly without login while profiles, appliances, reminders, and bill scans sync per user.

## Tech Stack
- **Frontend:** Vite + React 19 + TypeScript + Tailwind CSS v4
- **Icons:** Lucide React
- **Backend / Auth / DB:** Supabase (`@supabase/supabase-js`)
- **AI Vision:** Google Gemini API (`gemini-3.8-flash`)

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Environment variables:**
   `.env.local` is already configured with your Supabase URL and publishable key:
   ```env
   VITE_SUPABASE_URL=https://lhwlbtpkwednyfidduhc.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_rAv9hqInCA_afMZcmT8yNQ_bXkf5dMw
   VITE_GEMINI_API_KEY=your_optional_gemini_key
   ```

3. **Run the dev server:**
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

4. **Production build:**
   ```bash
   npm run build
   ```
