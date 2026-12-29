import type { BillBreakdown } from '../types';
import { supabase } from './supabase';

export interface AnalyzedBillResult {
  billing_month: string;
  units_consumed: number;
  total_amount_pkr: number;
  due_date: string | null;
  summary_simple: string;
  raw_breakdown: BillBreakdown;
}

export function fileToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1280;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        // Fallback to raw FileReader if canvas unavailable
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || '');
          resolve({ base64: result.split(',')[1] || '', mimeType: file.type || 'image/jpeg' });
        };
        reader.onerror = () => reject(new Error('Could not read the selected image file.'));
        reader.readAsDataURL(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
      resolve({ base64: dataUrl.split(',')[1] || '', mimeType: 'image/jpeg' });
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read the selected image file.'));
    };

    img.src = objectUrl;
  });
}

function isValidAnalyzedResult(value: unknown): value is AnalyzedBillResult {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.summary_simple === 'string' &&
    obj.summary_simple.trim().length > 0 &&
    typeof obj.units_consumed === 'number' &&
    Number.isFinite(obj.units_consumed) &&
    typeof obj.total_amount_pkr === 'number' &&
    Number.isFinite(obj.total_amount_pkr)
  );
}

/**
 * Calls the Supabase Edge Function `analyze-bill`.
 * The Gemini API key lives strictly on the server — NEVER in the browser bundle.
 */
export async function analyzeBillViaEdgeFunction(file: File): Promise<AnalyzedBillResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a PNG, JPG, or WEBP image of your electricity bill.');
  }
  if (file.size > 6 * 1024 * 1024) {
    throw new Error('Please upload an image smaller than 6 MB.');
  }

  const { base64, mimeType } = await fileToBase64(file);

  const { data, error } = await supabase.functions.invoke('analyze-bill', {
    body: { imageBase64: base64, mimeType },
  });

  if (error) {
    // Supabase returns FunctionsHttpError for non-2xx responses; extract our friendly server message if available
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx && typeof ctx.json === 'function') {
        const errBody = await ctx.json();
        if (typeof errBody?.error === 'string' && errBody.error.trim()) {
          throw new Error(errBody.error.trim());
        }
      }
    } catch (innerErr) {
      if (innerErr instanceof Error && innerErr.message && innerErr !== error) {
        throw innerErr;
      }
    }
    throw new Error('We could not connect to the bill scanner service right now.');
  }

  if (data?.error && typeof data.error === 'string') {
    throw new Error(data.error);
  }

  const result = data?.data;
  if (!isValidAnalyzedResult(result)) {
    throw new Error('We could not read clear bill details from that photo. Please try a sharper image.');
  }

  return {
    billing_month: result.billing_month || 'Current Month',
    units_consumed: result.units_consumed,
    total_amount_pkr: result.total_amount_pkr,
    due_date: result.due_date || null,
    summary_simple: result.summary_simple,
    raw_breakdown: {
      ...(result.raw_breakdown || {}),
      is_demo: false,
    },
  };
}

export function getSampleBillAnalysis(fileName?: string): AnalyzedBillResult {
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
      (fileName ? ` (Sample preview shown instead of "${fileName}".)` : ''),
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
