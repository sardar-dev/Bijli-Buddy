import type { BillBreakdown } from '../types';

export interface AnalyzedBillResult {
  billing_month: string;
  units_consumed: number;
  total_amount_pkr: number;
  due_date: string | null;
  summary_simple: string;
  raw_breakdown: BillBreakdown;
}

const SESSION_KEY_STORAGE = 'bijli_buddy_gemini_key';

export function getSavedGeminiKey(): string {
  const envKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  if (envKey) return envKey;
  try {
    return sessionStorage.getItem(SESSION_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveSessionGeminiKey(key: string): void {
  try {
    if (key.trim()) {
      sessionStorage.setItem(SESSION_KEY_STORAGE, key.trim());
    } else {
      sessionStorage.removeItem(SESSION_KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

export function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.split(',')[1] || '';
      resolve({ base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function analyzeBillWithGemini(
  file: File,
  apiKey: string
): Promise<AnalyzedBillResult> {
  const { base64, mimeType } = await fileToBase64(file);

  const prompt = `You are "Bijli Buddy", a helpful Pakistani home electricity bill explainer for Karachi families.
Carefully read this electricity bill photo and return ONLY valid JSON (no markdown fences, no extra prose) matching this exact schema:
{
  "billing_month": "e.g. June 2026",
  "units_consumed": 420,
  "total_amount_pkr": 18450,
  "due_date": "YYYY-MM-DD or null",
  "summary_simple": "2-4 short, crystal-clear sentences in simple English explaining why the bill is this amount and the single biggest thing to watch.",
  "raw_breakdown": {
    "energy_charges": "PKR amount as string or number",
    "fuel_adjustment": "PKR amount as string or number",
    "taxes_and_surcharges": "PKR amount as string or number",
    "fixed_charges": "PKR amount as string or number",
    "tariff_slab": "e.g. 401-500 units",
    "why_high": ["short reason 1", "short reason 2"],
    "tips": ["practical tip 1", "practical tip 2", "practical tip 3"],
    "roman_urdu_summary": "2 simple sentences in friendly Roman Urdu explaining this bill."
  }
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64 } },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 220)}`);
  }

  const data = await res.json();
  const rawText: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleaned) as AnalyzedBillResult;

  return {
    billing_month: parsed.billing_month || 'Current Month',
    units_consumed: Number(parsed.units_consumed) || 0,
    total_amount_pkr: Number(parsed.total_amount_pkr) || 0,
    due_date: parsed.due_date && parsed.due_date !== 'null' ? parsed.due_date : null,
    summary_simple: parsed.summary_simple || 'Could not generate summary.',
    raw_breakdown: {
      ...(parsed.raw_breakdown || {}),
      is_demo: false,
    },
  };
}

export function getDemoBillAnalysis(fileName?: string): AnalyzedBillResult {
  const today = new Date();
  const due = new Date(today.getTime() + 10 * 24 * 60 * 60 * 1000);
  const dueStr = due.toISOString().split('T')[0];

  return {
    billing_month: `${today.toLocaleString('en-US', { month: 'long' })} ${today.getFullYear()}`,
    units_consumed: 418,
    total_amount_pkr: 19240,
    due_date: dueStr,
    summary_simple:
      `Your bill crossed into the 401–500 unit slab (418 units used), which increased your per-unit electricity rate. ` +
      `Taxes, GST, and Fuel Price Adjustment added roughly Rs. 4,580 on top of your actual energy usage. ` +
      `Cutting just 19 units next month (less than 1 hour of AC/day) will drop you into a cheaper slab!` +
      (fileName ? ` (Demo preview generated for "${fileName}" — add a Gemini API key for live reading.)` : ''),
    raw_breakdown: {
      energy_charges: 'Rs. 14,060',
      fuel_adjustment: 'Rs. 1,420',
      taxes_and_surcharges: 'Rs. 3,160',
      fixed_charges: 'Rs. 600',
      tariff_slab: '401 – 500 units (Higher Residential Slab)',
      why_high: [
        'Crossed 400 units by just 18 units, pushing the bill into a steeper slab rate.',
        'Fuel Price Adjustment (FPA) + GST together make up ~24% of the final amount.',
        'Afternoon cooling usage likely drives over half of your total kWh.',
      ],
      tips: [
        'Set AC to 26°C with a ceiling fan to easily drop below 400 units next month.',
        'Pay before the due date to avoid late payment surcharge (~10% penalty).',
        'Batch-iron clothes twice a week and switch old fans to 35W DC inverter fans.',
      ],
      roman_urdu_summary:
        'Aapka bill 418 units hone ki wajah se 401–500 wale mehnge slab mein chala gaya hai. Sirf 19 units kam karne se (rozana 1 ghanta AC kam) aap saste slab mein wapas aa kar kaafi paise bacha sakte hain!',
      is_demo: true,
    },
  };
}

