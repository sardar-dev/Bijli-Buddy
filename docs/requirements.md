# Hackathon Requirements Tracker — Bijli Buddy

## 1. Project Overview
- **Name:** Bijli Buddy
- **Event:** CodeStorm — Hack Day Karachi
- **Task:** Task 5 of 6 — Power at home
- **Goal:** Build a home energy helper that saves time and money.
- **Problem:** Families can't plan around load-shedding, and high bills are hard to understand.

## 2. Core Features (MVP — Must Have)
1. **Load-shedding schedule by area, with reminders**
   - Browse/select Karachi areas (with realistic sample KE feeder/area schedules)
   - Show current power status (Power On / Outage Soon / Power Off) and countdown timer
   - Toggle & set browser/in-app reminders before an outage starts (e.g., 15 min / 30 min / 60 min before)
2. **Estimate the monthly bill from appliances at home**
   - Interactive appliance calculator (AC, Fan, Fridge, TV, Washing Machine, Iron, Water Pump, LED Lights, Laptop, Geyser, Microwave, etc.)
   - Configure wattage, quantity, hours/day
   - Calculate monthly kWh (units) and estimated PKR bill using tiered residential electricity slabs (with slab breakdown & estimated taxes/fuel adjustment)
   - Visualize consumption breakdown by appliance
3. **List the changes that would save the most money**
   - Ranked, actionable savings recommendations dynamically calculated from the user's selected appliances
   - Show estimated monthly PKR saved and units saved per change
   - Interactive "what-if" toggle to preview new bill & slab drop savings

## 3. Bonus Feature
- **Gemini Bill Photo Reader**
  - Upload a photo of an electricity bill
  - Use Gemini Vision API (server-side route `/api/analyze-bill`) to extract key info (units consumed, total amount, due date, tariff slab, charges breakdown)
  - Explain the bill in simple, family-friendly language (English + optional Roman Urdu / Urdu summary)
  - Include a clearly labeled Demo / Sample mode fallback if no `GEMINI_API_KEY` is configured yet

## 4. Tech Stack & Integrations
- **AI Assistance:** Muse AI (planned for help/collaboration)
- **Framework:** _Next.js (App Router) + TypeScript + Tailwind CSS (proposed)_
- **Auth & Database:** Supabase (login/signup + user data persistence for area, reminders, appliances, bill history)
- **AI / Vision:** Google Gemini API
- **Icons / UI:** Lucide React

## 5. Rules / Constraints / Judging Criteria
- Must be a complete working web app with all 3 must-have features and the bonus Gemini bill reader.

## 6. Notes & Decisions Log
- **2026-12-24:** Initial workspace setup created.
- **2026-12-24:** User plans to use Muse AI for help during the hackathon.
- **2026-12-24:** Received full project brief for **Bijli Buddy** (Task 5 of 6, CodeStorm Hack Day Karachi).
- **2026-12-24:** Confirmed **Supabase** will be used for Login/Auth and saving user data.
