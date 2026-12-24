import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  Sparkles,
  Loader2,
  Trash2,
  KeyRound,
  FileText,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Zap,
  Receipt,
  Lightbulb,
  Languages,
  Share2,
  Copy,
  Check,
} from 'lucide-react';
import type { BillScan } from '../types';
import {
  analyzeBillWithGemini,
  getDemoBillAnalysis,
  getSavedGeminiKey,
  saveSessionGeminiKey,
  type AnalyzedBillResult,
} from '../lib/gemini';
import { formatPKR } from '../lib/energy';

interface BillScannerViewProps {
  billScans: BillScan[];
  isLoggedIn: boolean;
  onOpenAuth: () => void;
  onSaveScan: (scan: Omit<BillScan, 'id' | 'created_at'>) => Promise<void>;
  onDeleteScan: (id: string) => Promise<void>;
}

export const BillScannerView: React.FC<BillScannerViewProps> = ({
  billScans,
  isLoggedIn,
  onOpenAuth,
  onSaveScan,
  onDeleteScan,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [geminiKey, setGeminiKey] = useState<string>(() => getSavedGeminiKey());
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzedBillResult | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [copiedBill, setCopiedBill] = useState(false);
  const [langMode, setLangMode] = useState<'both' | 'en' | 'ur'>('both');

  const hasEnvKey = Boolean((import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim());

  // Revoke object URLs to prevent memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setError(null);
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAnalyze = async (forceSample = false) => {
    setError(null);
    setSavedToast(null);
    const activeKey = geminiKey.trim();

    if (!forceSample && !selectedFile) {
      setError('Please upload a bill photo first, or click "Try Sample K-Electric Bill" to preview.');
      return;
    }

    setAnalyzing(true);

    try {
      let analyzed: AnalyzedBillResult;

      if (!forceSample && selectedFile && activeKey) {
        analyzed = await analyzeBillWithGemini(selectedFile, activeKey);
      } else {
        // Sample bill preview (only when no photo or no API key)
        await new Promise((res) => setTimeout(res, 600));
        analyzed = getDemoBillAnalysis(selectedFile?.name);
      }

      setResult(analyzed);

      if (isLoggedIn) {
        await onSaveScan({
          billing_month: analyzed.billing_month,
          units_consumed: analyzed.units_consumed,
          total_amount_pkr: analyzed.total_amount_pkr,
          due_date: analyzed.due_date,
          summary_simple: analyzed.summary_simple,
          raw_breakdown: analyzed.raw_breakdown,
        });
        setSavedToast('Saved to your Supabase bill history!');
        setTimeout(() => setSavedToast(null), 4500);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not analyze bill photo.';
      setError(msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleKeySave = (val: string) => {
    setGeminiKey(val);
    saveSessionGeminiKey(val);
  };

  const buildBillShareText = () => {
    if (!result) return '';
    return [
      `⚡ Bijli Buddy — Bill Explained (${result.billing_month})`,
      `💰 Total: ${formatPKR(result.total_amount_pkr)}`,
      `🔌 Units: ${result.units_consumed} kWh`,
      result.due_date ? `📅 Due Date: ${result.due_date}` : '',
      '',
      langMode !== 'ur' ? `Summary: ${result.summary_simple}` : '',
      langMode !== 'en' && result.raw_breakdown.roman_urdu_summary
        ? `Roman Urdu: ${result.raw_breakdown.roman_urdu_summary}`
        : '',
      '',
      `Explained with Bijli Buddy: https://bijli-buddy-three.vercel.app`,
    ]
      .filter((line) => line !== undefined && line !== null && line !== '')
      .join('\n');
  };

  const handleCopyBill = async () => {
    try {
      await navigator.clipboard.writeText(buildBillShareText());
      setCopiedBill(true);
      setTimeout(() => setCopiedBill(false), 2500);
    } catch {
      setError('Could not copy automatically.');
    }
  };

  const handleWhatsAppBill = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildBillShareText())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-800 p-6 text-white shadow-lg sm:p-7">
        <div className="bg-hero-pattern pointer-events-none absolute inset-0" />
        <Zap
          className="pointer-events-none absolute -bottom-8 -right-6 h-48 w-48 -rotate-12 text-white/[0.06]"
          fill="currentColor"
        />
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-400/20 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Bonus · Powered by Gemini AI
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Upload your bill, understand it in seconds
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-emerald-100">
              Take a photo of your K-Electric / electricity bill. Gemini reads the numbers and explains why it’s high in simple English & Roman Urdu.
            </p>
          </div>
          {!hasEnvKey ? (
            <button
              onClick={() => setShowKeyInput((v) => !v)}
              className="inline-flex w-fit items-center gap-2 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/25"
            >
              <KeyRound className="h-4 w-4 text-amber-300" />
              {geminiKey ? 'Gemini Live Key Active' : 'Add Gemini API Key'}
            </button>
          ) : (
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1.5 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/40 backdrop-blur">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              Gemini 3.8 Flash · Live
            </span>
          )}
        </div>

        {showKeyInput && !hasEnvKey && (
          <div className="relative mt-4 rounded-xl bg-black/25 p-3.5 backdrop-blur">
            <label className="mb-1 block text-xs font-semibold text-emerald-100">
              Optional: Paste your Google Gemini API Key (stored only in this browser tab session)
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="password"
                value={geminiKey}
                onChange={(e) => handleKeySave(e.target.value)}
                placeholder="AIzaSy..."
                className="flex-1 rounded-lg bg-white/95 px-3 py-2 text-sm text-slate-900 outline-none"
              />
              <button
                onClick={() => setShowKeyInput(false)}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-400"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Upload Area */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-bold text-slate-900">1. Upload Bill Photo</h2>

            <div
              onClick={() => fileInputRef.current?.click()}
              className="bg-dots-soft group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-emerald-300/70 bg-emerald-50/30 px-4 py-8 text-center transition hover:border-emerald-500 hover:bg-emerald-50/60"
            >
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Bill preview"
                  className="max-h-56 w-auto rounded-lg object-contain shadow-sm"
                />
              ) : (
                <>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 transition group-hover:scale-105">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    Click to upload bill photo
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    PNG, JPG, or WEBP · Clear photo gives best accuracy
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                className="hidden"
              />
            </div>

            {selectedFile && (
              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600">
                <span className="truncate font-medium">{selectedFile.name}</span>
                <button
                  onClick={handleClearFile}
                  className="font-semibold text-rose-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <button
                onClick={() => handleAnalyze(false)}
                disabled={analyzing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Reading bill with Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {geminiKey ? 'Explain Bill with Gemini' : 'Explain Bill (Add API Key)'}
                  </>
                )}
              </button>

              {!selectedFile && (
                <button
                  onClick={() => handleAnalyze(true)}
                  disabled={analyzing}
                  className="rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  Try Sample K-Electric Bill
                </button>
              )}
            </div>

            {error && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {savedToast && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{savedToast}</span>
              </div>
            )}

            {!isLoggedIn && (
              <p className="mt-3 text-center text-xs text-slate-500">
                <button onClick={onOpenAuth} className="font-semibold text-emerald-700 hover:underline">
                  Login
                </button>{' '}
                to automatically save scanned bills to your Supabase history.
              </p>
            )}
          </div>
        </div>

        {/* Result Panel */}
        <div className="space-y-6 lg:col-span-7">
          {result ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Bill Explained Simply
                  </h2>
                  <p className="text-xs text-slate-500">
                    {result.billing_month}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {result.raw_breakdown.is_demo && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">
                      Sample Bill
                    </span>
                  )}
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                    {([
                      { id: 'both', label: 'Both' },
                      { id: 'en', label: 'EN' },
                      { id: 'ur', label: 'Urdu' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setLangMode(opt.id)}
                        className={`rounded-md px-2 py-1 transition ${
                          langMode === opt.id
                            ? 'bg-white text-emerald-700 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={handleCopyBill}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                    title="Copy explanation"
                  >
                    {copiedBill ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedBill ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    onClick={handleWhatsAppBill}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                    title="Share on WhatsApp"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    WhatsApp
                  </button>
                </div>
              </div>

              {/* Key Numbers */}
              <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                <div className="col-span-2 rounded-xl bg-emerald-50 p-3.5 ring-1 ring-emerald-100 sm:col-span-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                    <Receipt className="h-3.5 w-3.5" /> Total Amount
                  </div>
                  <div className="tabular-nums mt-1 text-xl font-extrabold text-emerald-950">
                    {formatPKR(result.total_amount_pkr)}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Zap className="h-3.5 w-3.5 text-amber-500" /> Units Used
                  </div>
                  <div className="tabular-nums mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
                    {result.units_consumed} kWh
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Calendar className="h-3.5 w-3.5 text-rose-500" /> Due Date
                  </div>
                  <div className="tabular-nums mt-1 text-sm font-bold text-slate-900 sm:text-base">
                    {result.due_date || 'Not detected'}
                  </div>
                </div>
              </div>

              {/* Plain English Summary */}
              {langMode !== 'ur' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Simple Summary (English)
                  </div>
                  <p className="text-sm leading-relaxed text-slate-800">
                    {result.summary_simple}
                  </p>
                </div>
              )}

              {/* Roman Urdu Summary */}
              {langMode !== 'en' && result.raw_breakdown.roman_urdu_summary && (
                <div className={`${langMode === 'both' ? 'mt-3' : ''} rounded-xl border border-emerald-200 bg-emerald-50/70 p-4`}>
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                    <Languages className="h-3.5 w-3.5" /> Aasaan Roman Urdu Mein
                  </div>
                  <p className="text-sm leading-relaxed text-emerald-950">
                    {result.raw_breakdown.roman_urdu_summary}
                  </p>
                </div>
              )}

              {/* Breakdown Grid */}
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {result.raw_breakdown.energy_charges && (
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Energy</div>
                    <div className="mt-0.5 font-bold text-slate-900">
                      {result.raw_breakdown.energy_charges}
                    </div>
                  </div>
                )}
                {result.raw_breakdown.fuel_adjustment && (
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Fuel Adj.</div>
                    <div className="mt-0.5 font-bold text-slate-900">
                      {result.raw_breakdown.fuel_adjustment}
                    </div>
                  </div>
                )}
                {result.raw_breakdown.taxes_and_surcharges && (
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Taxes & GST</div>
                    <div className="mt-0.5 font-bold text-slate-900">
                      {result.raw_breakdown.taxes_and_surcharges}
                    </div>
                  </div>
                )}
                {result.raw_breakdown.fixed_charges && (
                  <div className="rounded-lg bg-slate-50 p-2.5">
                    <div className="text-slate-500">Fixed</div>
                    <div className="mt-0.5 font-bold text-slate-900">
                      {result.raw_breakdown.fixed_charges}
                    </div>
                  </div>
                )}
              </div>

              {/* Tips */}
              {result.raw_breakdown.tips && result.raw_breakdown.tips.length > 0 && (
                <div className="mt-5">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    What To Do Next Month
                  </div>
                  <ul className="space-y-1.5">
                    {result.raw_breakdown.tips.map((tip, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2 text-sm text-slate-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <FileText className="mb-3 h-10 w-10 text-slate-300" />
              <h3 className="text-base font-bold text-slate-800">
                Your simple explanation will appear here
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Upload a photo of your bill or tap <strong>Try Sample K-Electric Bill</strong> to see how Bijli Buddy breaks down confusing charges.
              </p>
            </div>
          )}

          {/* Saved History */}
          {isLoggedIn && billScans.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-base font-bold text-slate-900">
                Saved Bill History
              </h3>
              <div className="space-y-2.5">
                {billScans.map((scan) => (
                  <div
                    key={scan.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <button
                      onClick={() =>
                        setResult({
                          billing_month: scan.billing_month || 'Saved Bill',
                          units_consumed: Number(scan.units_consumed) || 0,
                          total_amount_pkr: Number(scan.total_amount_pkr) || 0,
                          due_date: scan.due_date,
                          summary_simple: scan.summary_simple,
                          raw_breakdown: scan.raw_breakdown || {},
                        })
                      }
                      className="flex-1 text-left"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {scan.billing_month || 'Electricity Bill'}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                          {scan.total_amount_pkr ? formatPKR(Number(scan.total_amount_pkr)) : '—'}
                        </span>
                        <span className="text-xs text-slate-500">
                          {scan.units_consumed ?? '—'} kWh
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-600">
                        {scan.summary_simple}
                      </p>
                    </button>
                    <button
                      onClick={() => onDeleteScan(scan.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="Delete scan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

