import React, { useEffect, useRef, useState } from 'react';
import {
  UploadCloud,
  Sparkles,
  Loader2,
  Trash2,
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
  ShieldCheck,
} from 'lucide-react';
import type { BillScan } from '../types';
import {
  analyzeBillViaEdgeFunction,
  getSampleBillAnalysis,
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
  const [analyzing, setAnalyzing] = useState(false);
  const [friendlyError, setFriendlyError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzedBillResult | null>(null);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [copiedBill, setCopiedBill] = useState(false);
  const [langMode, setLangMode] = useState<'both' | 'en' | 'ur'>('both');

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setFriendlyError(null);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleClearFile = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setFriendlyError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleViewSample = async () => {
    setFriendlyError(null);
    setSavedToast(null);
    const sample = getSampleBillAnalysis(selectedFile?.name);
    setResult(sample);

    if (isLoggedIn) {
      await onSaveScan({
        billing_month: sample.billing_month,
        units_consumed: sample.units_consumed,
        total_amount_pkr: sample.total_amount_pkr,
        due_date: sample.due_date,
        summary_simple: sample.summary_simple,
        raw_breakdown: sample.raw_breakdown,
      });
      setSavedToast('Sample result saved to your bill history.');
      setTimeout(() => setSavedToast(null), 4000);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setFriendlyError('Please upload a bill photo first.');
      return;
    }

    setFriendlyError(null);
    setSavedToast(null);
    setAnalyzing(true);

    try {
      const analyzed = await analyzeBillViaEdgeFunction(selectedFile);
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
      // Friendly user-facing message only — never dump raw stack/API errors
      const msg =
        err instanceof Error && err.message && err.message.length < 180
          ? err.message
          : 'We could not read that bill photo right now. Please try a clearer image.';
      setFriendlyError(msg);
    } finally {
      setAnalyzing(false);
    }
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
      .filter(Boolean)
      .join('\n');
  };

  const handleCopyBill = async () => {
    try {
      await navigator.clipboard.writeText(buildBillShareText());
      setCopiedBill(true);
      setTimeout(() => setCopiedBill(false), 2500);
    } catch {
      setFriendlyError('Could not copy automatically. Please copy the text manually.');
    }
  };

  const handleWhatsAppBill = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildBillShareText())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Compact Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-teal-900 to-emerald-800 p-5 text-white shadow-sm sm:p-6">
        <div className="bg-hero-pattern pointer-events-none absolute inset-0" />
        <Zap
          className="pointer-events-none absolute -bottom-8 -right-6 h-44 w-44 -rotate-12 text-white/[0.06]"
          fill="currentColor"
        />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              AI Bill Reader
            </div>
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Upload your bill, understand it in seconds
            </h1>
            <p className="mt-1 max-w-xl text-xs text-emerald-100 sm:text-sm">
              Upload a photo of your electricity bill to get a plain-language breakdown in English and Roman Urdu.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/40 backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            Secure Server Analysis
          </span>
        </div>
      </div>

      {/* Main Split — Equal Height Columns */}
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
        {/* Upload Area */}
        <div className="flex flex-col lg:col-span-5">
          <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-base font-bold text-slate-900">1. Upload Bill Photo</h2>

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const dropped = e.dataTransfer.files?.[0] || null;
                if (dropped && dropped.type.startsWith('image/')) handleFileChange(dropped);
              }}
              className="bg-dots-soft group relative flex min-h-[210px] flex-1 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-emerald-300/70 bg-emerald-50/30 px-4 py-7 text-center transition hover:border-emerald-500 hover:bg-emerald-50/60"
            >
              {previewUrl ? (
                <div className="relative inline-block overflow-hidden rounded-lg">
                  <img
                    src={previewUrl}
                    alt="Bill preview"
                    className={`max-h-56 w-auto rounded-lg object-contain shadow-sm transition ${
                      analyzing ? 'brightness-90' : ''
                    }`}
                  />
                  {analyzing && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-lg bg-emerald-950/20"
                    >
                      <div className="bill-scanline" />
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 transition group-hover:scale-105">
                    <UploadCloud className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800">
                    Drag &amp; drop or click to upload
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    PNG, JPG, or WEBP (max 6 MB)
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
                onClick={handleAnalyze}
                disabled={analyzing || !selectedFile}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Scanning bill...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Explain Bill
                  </>
                )}
              </button>

              <button
                onClick={handleViewSample}
                disabled={analyzing}
                className="rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                View Sample Result
              </button>
            </div>

            {/* Friendly Error State with Sample Fallback Button */}
            {friendlyError && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div className="space-y-2">
                    <p className="font-medium">{friendlyError}</p>
                    <button
                      onClick={handleViewSample}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800 ring-1 ring-rose-200 hover:bg-rose-100"
                    >
                      <Sparkles className="h-3 w-3 text-amber-500" />
                      View Sample Result (Sample)
                    </button>
                  </div>
                </div>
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
                to save scanned bills to your history.
              </p>
            )}
          </div>
        </div>

        {/* Result Panel */}
        <div className="flex flex-col space-y-4 lg:col-span-7">
          {result ? (
            <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Bill Explained Simply</h2>
                  <p className="text-xs text-slate-500">{result.billing_month}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {result.raw_breakdown.is_demo && (
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800">
                      Sample Result
                    </span>
                  )}
                  <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                    {([
                      { id: 'both', label: 'Both' },
                      { id: 'en', label: 'English' },
                      { id: 'ur', label: 'Roman Urdu' },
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
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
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
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    WhatsApp
                  </button>
                </div>
              </div>

              {/* Key Numbers */}
              <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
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

              {langMode !== 'en' && result.raw_breakdown.roman_urdu_summary && (
                <div
                  className={`${
                    langMode === 'both' ? 'mt-3' : ''
                  } rounded-xl border border-emerald-200 bg-emerald-50/70 p-4`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800">
                    <Languages className="h-3.5 w-3.5" /> Aasaan Roman Urdu Mein
                  </div>
                  <p className="text-sm leading-relaxed text-emerald-950">
                    {result.raw_breakdown.roman_urdu_summary}
                  </p>
                </div>
              )}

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
                    <div className="text-slate-500">Taxes &amp; GST</div>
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

              {result.raw_breakdown.tips && result.raw_breakdown.tips.length > 0 && (
                <div className="mt-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    What To Do Next Month
                  </div>
                  <ul className="space-y-1.5">
                    {result.raw_breakdown.tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between rounded-2xl border border-dashed border-slate-300 bg-white p-6">
              <div className="pointer-events-none select-none opacity-45">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Example Output Preview
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                    English · Roman Urdu
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <div className="col-span-2 rounded-xl bg-emerald-50 p-3 sm:col-span-1">
                    <div className="text-[11px] font-semibold text-emerald-700">Total</div>
                    <div className="tabular-nums text-lg font-extrabold text-emerald-950">
                      Rs. 19,240
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-[11px] font-semibold text-slate-500">Units</div>
                    <div className="tabular-nums text-lg font-extrabold text-slate-900">418 kWh</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="text-[11px] font-semibold text-slate-500">Due Date</div>
                    <div className="tabular-nums text-sm font-bold text-slate-900">15th</div>
                  </div>
                </div>
                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                  “Your bill crossed into the 401–500 unit slab. Cutting 19 units next month drops you into a cheaper rate…”
                </div>
              </div>

              <div className="mt-5 border-t border-slate-100 pt-4 text-center">
                <FileText className="mx-auto mb-1.5 h-6 w-6 text-emerald-600" />
                <p className="text-sm font-bold text-slate-800">
                  Upload a bill photo to unlock your live explanation
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Or click <strong>View Sample Result</strong> on the left to preview.
                </p>
              </div>
            </div>
          )}

          {/* Saved History */}
          {isLoggedIn && billScans.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-3 text-base font-bold text-slate-900">Saved Bill History</h3>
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
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
