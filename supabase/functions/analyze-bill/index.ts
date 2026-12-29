// Supabase Edge Function: analyze-bill
// Keeps GEMINI_API_KEY strictly server-side (never exposed to the browser).
// Set secret with: supabase secrets set GEMINI_API_KEY=your_new_key

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface ValidatedBillResult {
  billing_month: string;
  units_consumed: number;
  total_amount_pkr: number;
  due_date: string | null;
  summary_simple: string;
  raw_breakdown: {
    energy_charges: string;
    fuel_adjustment: string;
    taxes_and_surcharges: string;
    fixed_charges: string;
    tariff_slab: string;
    why_high: string[];
    tips: string[];
    roman_urdu_summary: string;
    is_demo: false;
  };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

function toSafeString(value: unknown, fallback = '—'): string {
  if (typeof value === 'string' && value.trim()) return value.trim().slice(0, 500);
  if (typeof value === 'number' && Number.isFinite(value)) return `Rs. ${Math.round(value).toLocaleString('en-PK')}`;
  return fallback;
}

function toSafeNumber(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return Math.round(value * 100) / 100;
  if (typeof value === 'string') {
    const cleaned = Number(value.replace(/[^0-9.]/g, ''));
    if (Number.isFinite(cleaned) && cleaned >= 0) return Math.round(cleaned * 100) / 100;
  }
  return 0;
}

function toSafeStringArray(value: unknown, max = 5): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, 240))
    .slice(0, max);
}

function validateBillPayload(raw: unknown): ValidatedBillResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rb = (obj.raw_breakdown && typeof obj.raw_breakdown === 'object'
    ? obj.raw_breakdown
    : {}) as Record<string, unknown>;

  const summary = typeof obj.summary_simple === 'string' ? obj.summary_simple.trim() : '';
  const total = toSafeNumber(obj.total_amount_pkr);
  const units = toSafeNumber(obj.units_consumed);

  if (!summary && total === 0 && units === 0) return null;

  const dueRaw = typeof obj.due_date === 'string' ? obj.due_date.trim() : null;
  const dueDate =
    dueRaw && /^\d{4}-\d{2}-\d{2}$/.test(dueRaw) ? dueRaw : null;

  return {
    billing_month: toSafeString(obj.billing_month, 'Current Month'),
    units_consumed: units,
    total_amount_pkr: total,
    due_date: dueDate,
    summary_simple:
      summary ||
      `Your bill shows ${units} units used with a total payable amount of Rs. ${Math.round(total).toLocaleString('en-PK')}.`,
    raw_breakdown: {
      energy_charges: toSafeString(rb.energy_charges),
      fuel_adjustment: toSafeString(rb.fuel_adjustment),
      taxes_and_surcharges: toSafeString(rb.taxes_and_surcharges),
      fixed_charges: toSafeString(rb.fixed_charges),
      tariff_slab: toSafeString(rb.tariff_slab, 'Residential Slab'),
      why_high: toSafeStringArray(rb.why_high, 4),
      tips: toSafeStringArray(rb.tips, 4),
      roman_urdu_summary:
        typeof rb.roman_urdu_summary === 'string' && rb.roman_urdu_summary.trim()
          ? rb.roman_urdu_summary.trim().slice(0, 600)
          : '',
      is_demo: false,
    },
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed.' }, 405);
  }

  const apiKey = Deno.env.get('GEMINI_API_KEY')?.trim();
  if (!apiKey) {
    return jsonResponse(
      { error: 'Bill scanner AI is not configured on the server yet.' },
      503
    );
  }

  try {
    const body = await req.json();
    const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.trim() : 'image/jpeg';

    if (!imageBase64) {
      return jsonResponse({ error: 'Please upload a valid bill image.' }, 400);
    }

    if (!mimeType.startsWith('image/')) {
      return jsonResponse({ error: 'Only image files (PNG, JPG, WEBP) are supported.' }, 400);
    }

    // ~6 MB safety limit
    if (imageBase64.length > 8_500_000) {
      return jsonResponse({ error: 'Image is too large. Please upload a photo under 6 MB.' }, 413);
    }

    const prompt = `You are "Bijli Buddy", a helpful Pakistani home electricity bill explainer for Karachi families.
Carefully read this electricity bill photo and return ONLY valid JSON (no markdown fences, no extra text) matching this exact schema:
{
  "billing_month": "e.g. June 2026",
  "units_consumed": 420,
  "total_amount_pkr": 18450,
  "due_date": "YYYY-MM-DD or null",
  "summary_simple": "2-4 short, crystal-clear sentences in simple English explaining why the bill is this amount and the biggest thing to watch.",
  "raw_breakdown": {
    "energy_charges": "Rs. amount",
    "fuel_adjustment": "Rs. amount",
    "taxes_and_surcharges": "Rs. amount",
    "fixed_charges": "Rs. amount",
    "tariff_slab": "e.g. 401-500 units",
    "why_high": ["short reason 1", "short reason 2"],
    "tips": ["practical tip 1", "practical tip 2", "practical tip 3"],
    "roman_urdu_summary": "2 simple sentences in friendly Roman Urdu explaining this bill."
  }
}`;

    // Verified working models sorted fastest -> slowest, plus secondary 503 backups
    const modelsToTry = [
      'gemini-3.5-flash-lite',
      'gemini-3.1-flash-lite-preview',
      'gemini-3-flash-preview',
      'gemini-3.1-flash-lite',
      'gemini-3.5-flash',
      'gemini-3.6-flash',
    ];

    let geminiRes: Response | null = null;
    let lastStatus = 502;

    for (const modelName of modelsToTry) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: prompt },
                  { inline_data: { mime_type: mimeType, data: imageBase64 } },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
        });

        if (res.ok) {
          geminiRes = res;
          break;
        }

        lastStatus = res.status;
        console.error(`Gemini model ${modelName} returned status:`, res.status);

        // Retry next model on temporary overload / rate limit / unavailable
        if (![404, 429, 500, 502, 503, 504].includes(res.status)) {
          break;
        }
      } catch (fetchErr) {
        console.error(`Gemini model ${modelName} failed:`, fetchErr);
      } finally {
        clearTimeout(timeoutId);
      }
    }

    if (!geminiRes || !geminiRes.ok) {
      console.error('All Gemini fallback models failed. Last status:', lastStatus);
      return jsonResponse(
        { error: 'The AI scanner is busy right now. Please try again in a moment.' },
        503
      );
    }

    const geminiData = await geminiRes.json();
    const rawText: string =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    let parsed: unknown;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error('Gemini JSON parse failed');
      return jsonResponse(
        { error: 'We could not understand the bill layout. Try a sharper, well-lit photo.' },
        422
      );
    }

    const validated = validateBillPayload(parsed);
    if (!validated) {
      return jsonResponse(
        { error: 'No clear electricity bill details were found in that image.' },
        422
      );
    }

    return jsonResponse({ data: validated }, 200);
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return jsonResponse(
        { error: 'The scan took too long. Please try again with a smaller or clearer photo.' },
        504
      );
    }
    console.error('Edge function error:', err);
    return jsonResponse(
      { error: 'Something went wrong while analyzing your bill. Please try again.' },
      500
    );
  }
});
