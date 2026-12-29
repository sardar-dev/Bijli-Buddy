import React, { useMemo, useState, useEffect } from 'react';
import {
  MapPin,
  Bell,
  BellRing,
  Clock,
  Zap,
  ZapOff,
  AlertTriangle,
  CheckCircle2,
  Search,
  Trash2,
  Plus,
  Loader2,
  ShieldCheck,
  Info,
  Share2,
  Copy,
  Check,
} from 'lucide-react';
import type { Area, LoadSheddingSlot, OutageReminder } from '../types';
import {
  computeAreaPowerStatus,
  formatTime12h,
  formatDuration,
  getDayLabel,
  getSlotDurationMinutes,
  timeToMinutes,
} from '../lib/schedule';

interface ScheduleViewProps {
  areas: Area[];
  schedules: LoadSheddingSlot[];
  loadingSchedule: boolean;
  selectedAreaName: string;
  onSelectArea: (areaName: string) => void;
  reminders: OutageReminder[];
  isLoggedIn: boolean;
  onOpenAuth: () => void;
  onAddReminder: (area: Area, minutesBefore: number) => Promise<void>;
  onToggleReminder: (reminder: OutageReminder) => Promise<void>;
  onDeleteReminder: (id: string) => Promise<void>;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  areas,
  schedules,
  loadingSchedule,
  selectedAreaName,
  onSelectArea,
  reminders,
  isLoggedIn,
  onOpenAuth,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [minutesBefore, setMinutesBefore] = useState<number>(15);
  const [savingReminder, setSavingReminder] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [copiedSchedule, setCopiedSchedule] = useState(false);
  const [now, setNow] = useState(() => new Date());

  // Keep live clock ticking every minute
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const filteredAreas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.feeder_name || '').toLowerCase().includes(q) ||
        (a.category || '').toLowerCase().includes(q)
    );
  }, [areas, searchQuery]);

  const currentArea = useMemo(
    () => areas.find((a) => a.name === selectedAreaName) ?? areas[0] ?? null,
    [areas, selectedAreaName]
  );

  const areaSlots = useMemo(() => {
    if (!currentArea) return [];
    return schedules
      .filter((s) => s.area_id === currentArea.id)
      .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));
  }, [schedules, currentArea]);

  const totalOutageMins = useMemo(
    () => areaSlots.reduce((sum, s) => sum + getSlotDurationMinutes(s), 0),
    [areaSlots]
  );

  const statusInfo = useMemo(
    () => computeAreaPowerStatus(areaSlots, now),
    [areaSlots, now]
  );

  const existingReminder = useMemo(
    () =>
      currentArea
        ? reminders.find((r) => r.area_id === currentArea.id || r.area_name === currentArea.name)
        : undefined,
    [reminders, currentArea]
  );

  const handleSetReminder = async () => {
    if (!isLoggedIn) {
      onOpenAuth();
      return;
    }
    if (!currentArea) return;

    setSavingReminder(true);
    setNotifFeedback(null);
    try {
      if ('Notification' in window && Notification.permission === 'default') {
        await Notification.requestPermission().catch(() => {});
      }
      await onAddReminder(currentArea, minutesBefore);
      setNotifFeedback(
        `Reminder saved! We'll alert you ${minutesBefore} min before outages in ${currentArea.name}.`
      );
      setTimeout(() => setNotifFeedback(null), 5000);
    } finally {
      setSavingReminder(false);
    }
  };

  const handleTestNotification = () => {
    const title = `Bijli Buddy Alert — ${currentArea?.name || 'Your Area'}`;
    const body = `Heads up! Scheduled load-shedding starts in ${minutesBefore} minutes. Charge phones & fill the water tank!`;

    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body });
      setNotifFeedback('Test browser notification sent!');
    } else if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') {
          new Notification(title, { body });
          setNotifFeedback('Test browser notification sent!');
        } else {
          setNotifFeedback(`In-app alert: ${body}`);
        }
      });
    } else {
      setNotifFeedback(`In-app alert: ${body}`);
    }
    setTimeout(() => setNotifFeedback(null), 5000);
  };

  const buildScheduleShareText = () => {
    const areaLabel = currentArea ? `${currentArea.name}, ${currentArea.city}` : 'Karachi';
    const lines =
      areaSlots.length > 0
        ? areaSlots.map(
            (s) => `• ${formatTime12h(s.start_time)} – ${formatTime12h(s.end_time)} (${formatDuration(getSlotDurationMinutes(s))})`
          )
        : ['• No scheduled outages today'];
    return [
      `⚡ Bijli Buddy — Load-Shedding Schedule`,
      `📍 ${areaLabel}`,
      ...lines,
      `Total Outage: ${formatDuration(totalOutageMins)}`,
      `Check live: https://bijli-buddy-three.vercel.app`,
    ].join('\n');
  };

  const handleCopySchedule = async () => {
    try {
      await navigator.clipboard.writeText(buildScheduleShareText());
      setCopiedSchedule(true);
      setTimeout(() => setCopiedSchedule(false), 2500);
    } catch {
      setNotifFeedback('Could not copy automatically.');
    }
  };

  const handleWhatsAppSchedule = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(buildScheduleShareText())}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const categoryBadgeColor = (cat: string | null) => {
    if (!cat) return 'bg-slate-100 text-slate-700';
    const c = cat.toLowerCase();
    if (c.includes('low')) return 'bg-emerald-100 text-emerald-800';
    if (c.includes('medium')) return 'bg-amber-100 text-amber-800';
    return 'bg-rose-100 text-rose-800';
  };

  const currentDayPercent = ((now.getHours() * 60 + now.getMinutes()) / 1440) * 100;

  return (
    <div className="space-y-6">
      {/* Stripe/Supabase Bento Hero Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Primary Live Power Status Card */}
        <div
          className={`relative overflow-hidden rounded-2xl border p-6 shadow-sm xl:col-span-8 sm:p-7 ${
            statusInfo.status === 'off'
              ? 'border-rose-200/80 bg-gradient-to-br from-rose-600 via-rose-700 to-slate-900 text-white'
              : statusInfo.status === 'soon'
              ? 'border-amber-200/80 bg-gradient-to-br from-amber-500 via-orange-600 to-slate-900 text-white'
              : 'border-slate-200/90 bg-white text-slate-900'
          }`}
        >
          {statusInfo.status === 'on' && (
            <div className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
          )}
          <div className="relative flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                statusInfo.status === 'on'
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'bg-white/20 text-white backdrop-blur'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  loadingSchedule
                    ? 'bg-slate-400 animate-soft-pulse'
                    : statusInfo.status === 'off'
                    ? 'bg-rose-200 animate-soft-pulse'
                    : statusInfo.status === 'soon'
                    ? 'bg-amber-200 animate-soft-pulse'
                    : 'bg-emerald-500 animate-soft-pulse'
                }`}
              />
              {loadingSchedule ? 'Loading Schedule' : statusInfo.label}
            </span>
            {!loadingSchedule && currentArea && (
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  statusInfo.status === 'on'
                    ? 'border border-slate-200 bg-slate-50 text-slate-700'
                    : 'bg-black/20 text-white/95 backdrop-blur'
                }`}
              >
                <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                {currentArea.name}, {currentArea.city}
              </span>
            )}
          </div>

          <h1
            className={`relative mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl ${
              statusInfo.status === 'on' ? 'text-slate-900' : 'text-white'
            }`}
          >
            {loadingSchedule ? 'Loading schedule...' : statusInfo.headline}
          </h1>
          <p
            className={`relative mt-1.5 max-w-xl text-sm sm:text-base ${
              statusInfo.status === 'on' ? 'text-slate-600' : 'text-white/85'
            }`}
          >
            {loadingSchedule
              ? 'Fetching today’s Karachi area power schedule...'
              : statusInfo.detail}
          </p>

          {/* 24-Hour Timeline Bar */}
          <div className="relative mt-6">
            <div
              className={`mb-1.5 flex items-center justify-between text-[11px] font-semibold ${
                statusInfo.status === 'on' ? 'text-slate-500' : 'text-white/75'
              }`}
            >
              <span>12 AM</span>
              <span>6 AM</span>
              <span>12 PM</span>
              <span>6 PM</span>
              <span>12 AM</span>
            </div>
            <div
              className={`relative h-3.5 w-full overflow-hidden rounded-full ${
                statusInfo.status === 'on'
                  ? 'bg-emerald-100/90 ring-1 ring-emerald-200/70'
                  : 'bg-white/20 backdrop-blur'
              }`}
            >
              {areaSlots.map((slot) => {
                const startPct = (timeToMinutes(slot.start_time) / 1440) * 100;
                const widthPct = (getSlotDurationMinutes(slot) / 1440) * 100;
                return (
                  <div
                    key={slot.id}
                    title={`${formatTime12h(slot.start_time)} – ${formatTime12h(slot.end_time)}`}
                    style={{ left: `${startPct}%`, width: `${Math.max(widthPct, 1.2)}%` }}
                    className="absolute top-0 h-full rounded-sm bg-rose-500 shadow-inner"
                  />
                );
              })}
              <div
                style={{ left: `${currentDayPercent}%` }}
                title="Current time"
                className="absolute top-0 h-full w-1 -translate-x-1/2 rounded-full bg-amber-400 shadow"
              />
            </div>
            <div
              className={`mt-2.5 flex flex-wrap items-center gap-4 text-[11px] font-medium ${
                statusInfo.status === 'on' ? 'text-slate-500' : 'text-white/80'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-2.5 w-2.5 rounded-sm ${
                    statusInfo.status === 'on' ? 'bg-emerald-200' : 'bg-white/30'
                  }`}
                />
                Power On
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Scheduled Outage
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-1 rounded-full bg-amber-400" /> Now
              </span>
            </div>
          </div>
        </div>

        {/* Right Bento KPI Stack — Figma Pastel Energy Blocks */}
        <div className="grid grid-cols-3 gap-3 xl:col-span-4 xl:grid-cols-1 xl:gap-3">
          <div className="pastel-amber card-lift flex flex-col justify-center rounded-2xl border p-4 shadow-sm sm:p-5">
            <div className="pastel-label text-[10px] font-bold uppercase tracking-wider text-amber-900/75 sm:text-[11px]">
              Daily Outage
            </div>
            <div className="pastel-value tabular-nums mt-1 font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
              {loadingSchedule ? '—' : formatDuration(totalOutageMins)}
            </div>
          </div>
          <div className="pastel-lime card-lift flex flex-col justify-center rounded-2xl border p-4 shadow-sm sm:p-5">
            <div className="pastel-label text-[10px] font-bold uppercase tracking-wider text-lime-900/75 sm:text-[11px]">
              Slots Today
            </div>
            <div className="pastel-value tabular-nums mt-1 font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
              {loadingSchedule ? '—' : areaSlots.length}
            </div>
          </div>
          <div className="pastel-lavender card-lift flex flex-col justify-center rounded-2xl border p-4 shadow-sm sm:p-5">
            <div className="pastel-label text-[10px] font-bold uppercase tracking-wider text-violet-900/75 sm:text-[11px]">
              Local Time
            </div>
            <div className="pastel-value tabular-nums mt-1 font-display text-base font-extrabold text-slate-900 sm:text-2xl">
              {now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Area Picker */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Karachi Areas</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {loadingSchedule ? 'Loading...' : `${areas.length} live`}
              </span>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search area or feeder..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>

            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {loadingSchedule && (
                <div className="flex items-center justify-center py-8 text-sm text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-600" />
                  Loading areas...
                </div>
              )}

              {!loadingSchedule && filteredAreas.length === 0 && (
                <div className="py-8 text-center text-sm text-slate-500">
                  No areas match "{searchQuery}".
                </div>
              )}

              {filteredAreas.map((area) => {
                const selected = currentArea?.id === area.id;
                const count = schedules.filter((s) => s.area_id === area.id).length;
                const hasRem = reminders.some((r) => r.area_id === area.id && r.enabled);
                return (
                  <button
                    key={area.id}
                    onClick={() => onSelectArea(area.name)}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/30'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                          {area.name}
                          {hasRem && (
                            <BellRing className="h-3.5 w-3.5 text-amber-500" />
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {area.feeder_name || 'Standard Feeder'} · {count} slot{count !== 1 ? 's' : ''}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${categoryBadgeColor(
                          area.category
                        )}`}
                      >
                        {area.category || 'Standard'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Schedule Slots + Reminders */}
        <div className="space-y-6 lg:col-span-8">
          {/* Today's Schedule */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {loadingSchedule
                    ? 'Daily Outage Schedule'
                    : currentArea
                    ? `${currentArea.name} Schedule`
                    : 'Daily Outage Schedule'}
                </h2>
                <p className="text-sm text-slate-500">
                  {loadingSchedule
                    ? 'Loading today’s feeder timings...'
                    : currentArea?.feeder_name
                    ? `Feeder: ${currentArea.feeder_name}`
                    : 'Daily Karachi load-shedding timings'}
                </p>
              </div>
              {!loadingSchedule && currentArea && (
                <div className="flex flex-wrap items-center gap-2">
                  {currentArea.category && (
                    <span
                      className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${categoryBadgeColor(
                        currentArea.category
                      )}`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {currentArea.category} Feeder
                    </span>
                  )}
                  <button
                    onClick={handleCopySchedule}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    title="Copy schedule"
                  >
                    {copiedSchedule ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedSchedule ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    onClick={handleWhatsAppSchedule}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    title="Share on WhatsApp"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    WhatsApp
                  </button>
                </div>
              )}
            </div>

            {loadingSchedule ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-24 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80 p-4"
                  />
                ))}
              </div>
            ) : areaSlots.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-200 bg-emerald-50/50 p-6 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-emerald-600" />
                <p className="font-semibold text-emerald-900">No outages scheduled!</p>
                <p className="mt-1 text-sm text-emerald-700">
                  This area currently has zero planned load-shedding slots.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {areaSlots.map((slot) => {
                  const isActive = statusInfo.activeSlot?.id === slot.id;
                  const isNext = statusInfo.nextSlot?.id === slot.id && !isActive;
                  const dur = getSlotDurationMinutes(slot);
                  return (
                    <div
                      key={slot.id}
                      className={`rounded-xl border p-4 transition ${
                        isActive
                          ? 'border-rose-300 bg-rose-50 ring-1 ring-rose-300/60'
                          : isNext
                          ? 'border-amber-300 bg-amber-50/70'
                          : 'border-slate-200 bg-slate-50/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              isActive
                                ? 'bg-rose-600 text-white'
                                : isNext
                                ? 'bg-amber-500 text-white'
                                : 'bg-white text-slate-700 ring-1 ring-slate-200'
                            }`}
                          >
                            {isActive ? (
                              <ZapOff className="h-4 w-4" />
                            ) : isNext ? (
                              <AlertTriangle className="h-4 w-4" />
                            ) : (
                              <Clock className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">
                              {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                            </div>
                            <div className="text-xs text-slate-500">
                              {getDayLabel(slot.day_of_week)} · {formatDuration(dur)}
                            </div>
                          </div>
                        </div>
                        {isActive && (
                          <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Now
                          </span>
                        )}
                        {isNext && (
                          <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Next
                          </span>
                        )}
                      </div>
                      {slot.notes && (
                        <p className="mt-2.5 text-xs text-slate-600">{slot.notes}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Schedules shown are sample Karachi feeder timings for planning purposes. Always keep phones, UPS &amp; water tanks ready before peak afternoon windows.
              </span>
            </div>
          </div>

          {/* Outage Reminders Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Bell className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Outage Reminders</h2>
                  <p className="text-sm text-slate-500">
                    Get notified before power goes off in {currentArea?.name || 'your area'}.
                  </p>
                </div>
              </div>
              <button
                onClick={handleTestNotification}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Test Alert
              </button>
            </div>

            {notifFeedback && (
              <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{notifFeedback}</span>
              </div>
            )}

            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium text-slate-700">Alert me</span>
                {[15, 30, 60].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMinutesBefore(m)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      minutesBefore === m
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {m} min before
                  </button>
                ))}
              </div>
              <button
                onClick={handleSetReminder}
                disabled={savingReminder || !currentArea}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
              >
                {savingReminder ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {isLoggedIn
                  ? existingReminder
                    ? 'Update Reminder'
                    : 'Save Reminder'
                  : 'Login to Save'}
              </button>
            </div>

            {/* Saved Reminders List */}
            {isLoggedIn && reminders.length > 0 && (
              <div className="mt-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Your Saved Reminders
                </div>
                {reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <Zap
                        className={`h-4 w-4 ${
                          rem.enabled ? 'text-amber-500' : 'text-slate-300'
                        }`}
                        fill="currentColor"
                      />
                      <div>
                        <div className="text-sm font-semibold text-slate-900">
                          {rem.area_name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {rem.minutes_before} minutes before each outage
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onToggleReminder(rem)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
                          rem.enabled ? 'bg-emerald-600' : 'bg-slate-200'
                        }`}
                        title={rem.enabled ? 'Disable reminder' : 'Enable reminder'}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                            rem.enabled ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                      <button
                        onClick={() => onDeleteReminder(rem.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Delete reminder"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!isLoggedIn && (
              <p className="mt-3 text-xs text-slate-500">
                Sign in to save personal outage reminders to your Supabase account and keep them synced across devices.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

