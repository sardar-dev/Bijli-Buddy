# Deployment Guide — Bijli Buddy (Vercel + Supabase)

## 1. Pre-Deploy Check
Make sure the production build passes locally with zero errors:
```bash
npm run build
```

## 2. Deploy to Vercel
1. Push this repo to GitHub (confirm `.env.local` is **not** committed).
2. Go to [vercel.com](https://vercel.com) → **Add New Project** → import your repo.
3. Confirm settings (auto-detected via Vite):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Add **Environment Variables** in Vercel Project Settings:
   - `VITE_SUPABASE_URL` = `https://lhwlbtpkwednyfidduhc.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `sb_publishable_rAv9hqInCA_afMZcmT8yNQ_bXkf5dMw`
   - `VITE_GEMINI_API_KEY` = *(optional — your Google Gemini API key for live bill photo scanning)*
5. Click **Deploy** and copy your live URL (e.g., `https://bijli-buddy.vercel.app`).

## 3. Update Supabase URL Configuration (Important!)
After deploying, open **Supabase Dashboard → Authentication → URL Configuration**:
- Add your live Vercel URL to **Redirect URLs**, e.g.:
  - `https://bijli-buddy.vercel.app/**`
- Optionally set **Site URL** to `https://bijli-buddy.vercel.app` (keep `http://localhost:3000/**` in Redirect URLs for local dev).

## 4. Smoke Test After Deploy
- [ ] Load-Shedding tab loads all 8 Karachi areas without login.
- [ ] Sign up / Login works immediately.
- [ ] Adding an appliance persists after refreshing the page.
- [ ] Saving an outage reminder persists after refreshing the page.
- [ ] AI Bill Reader works (live with Gemini key or Demo Mode).

