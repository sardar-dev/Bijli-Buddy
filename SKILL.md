# Bijli Buddy — AI Agent & Contributor Skill Guide

Use this file to give any AI assistant (Muse AI, Gemini, Antigravity, etc.) full context about **Bijli Buddy** before making changes.

## Project Identity
- **App:** Bijli Buddy (Home Energy Helper for Karachi Families)
- **Event:** CodeStorm — Hack Day Karachi (Task 5 of 6: *Power at Home*)
- **Frontend:** Vite 6 + React 19 + TypeScript + Tailwind CSS v4 + Lucide React
- **Backend / Auth / DB:** Supabase (`@supabase/supabase-js`)
- **AI Vision:** Google Gemini API (`gemini-2.0-flash`)

## Hard Rules (Do NOT Violate)
1. **Do NOT recreate or drop Supabase tables.** All 6 tables (`profiles`, `areas`, `load_shedding_schedules`, `appliances`, `outage_reminders`, `bill_scans`), triggers, indexes, GRANTs, and RLS policies are already live.
2. **Use `VITE_` env vars only** in client code:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (publishable/anon key only — never put `service_role` in frontend)
   - `VITE_GEMINI_API_KEY` (optional; falls back to session key or Demo Mode)
3. **Never commit `.env.local`** — keep secrets gitignored.
4. **Public vs Private Data:**
   - `areas` and `load_shedding_schedules` MUST load without login (`anon` SELECT).
   - `profiles`, `appliances`, `outage_reminders`, and `bill_scans` are strictly scoped per logged-in user (`auth.uid() = user_id` / `id`).
5. **Duplicate-safe Reminders:** Always update an existing reminder for the same `area_id`/`area_name` instead of inserting duplicates.
6. **Avoid fetch loops:** Keep `loadPublicSchedule` dependency array empty (`[]`) so switching areas never re-fetches all schedules or re-subscribes to auth.

## Repository Map
```text
CodeStorm/
├── docs/
│   └── requirements.md          # Hackathon brief & requirements tracker
├── src/
│   ├── components/
│   │   ├── Navbar.tsx           # Sticky header + desktop/mobile tabs + auth trigger
│   │   ├── AuthModal.tsx        # Supabase Email login/signup modal
│   │   ├── ScheduleView.tsx     # Load-shedding schedule, timeline & reminders
│   │   ├── CalculatorView.tsx   # Appliance bill estimator & slab breakdown
│   │   ├── SavingsView.tsx      # Ranked savings & what-if simulator
│   │   └── BillScannerView.tsx  # Gemini bill photo reader & history
│   ├── lib/
│   │   ├── supabase.ts          # Supabase client initialization
│   │   ├── schedule.ts          # Live power status & time formatting helpers
│   │   ├── energy.ts            # Slab bill calculator, presets & savings ranker
│   │   └── gemini.ts            # Gemini Vision REST call + Demo fallback
│   ├── types.ts                 # Shared TypeScript interfaces
│   ├── App.tsx                  # Root state, Supabase sync & tab router
│   ├── main.tsx                 # React entrypoint
│   └── index.css                # Tailwind v4 + font/theme helpers
├── DESIGN.md                    # Architecture & visual design doc
├── DEPLOYMENT.md                # Vercel + Supabase deployment guide
├── PITCH.md                     # Hack Day demo & pitch script
├── vercel.json                  # SPA rewrite config for Vercel
└── README.md                    # Quickstart documentation
```

## Design Tokens
- **Brand Primary:** Emerald `600` (`#059669`) → Teal `700` (`#0f766e`)
- **Accent:** Amber `300–500`
- **Outage / Alert:** Rose `500–600`
- **Background:** `#f6f8f7`, **Cards:** `#ffffff` with `rounded-2xl border border-slate-200`
- **Fonts:** `Plus Jakarta Sans` (headings), `Inter` (body)

## Commands
- `npm run dev` — Start Vite dev server on `http://localhost:3000`
- `npm run build` — Run `tsc -b && vite build` (must pass with 0 errors before deploying)
- `npm run preview` — Preview production `dist/` bundle locally

## Definition of Done for Any Change
1. Preserve all existing working features & Supabase table contracts.
2. Keep mobile and desktop layouts responsive.
3. Run `npm run build` and confirm 0 TypeScript or Vite build errors.

