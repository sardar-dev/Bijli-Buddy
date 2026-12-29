import React, { useMemo, useState, useEffect, useRef } from 'react';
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
  CalendarClock,
  Timer,
  Power,
  Pin,
  Sparkles,
} from 'lucide-react';
import { LiveGhar } from './LiveGhar';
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
  onOutageThemeChange?: (locked: boolean) => void;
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
  onOutageThemeChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [minutesBefore, setMinutesBefore] = useState<number>(15);
  const [savingReminder, setSavingReminder] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [copiedSchedule, setCopiedSchedule] = useState(false);
  const [simMode, setSimMode] = useState<'real' | 'soon' | 'off'>('real');
  const [selectedTimelineSlotId, setSelectedTimelineSlotId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const prevDarkRef = useRef<boolean | null>(null);

  // Keep live clock ticking every minute
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const currentArea = useMemo(
    () => areas.find((a) => a.name === selectedAreaName) ?? areas[0] ?? null,
    [areas, selectedAreaName]
  );

  // Selected area pinned at top of the list
  const orderedFilteredAreas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matches = q
      ? areas.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            (a.feeder_name || '').toLowerCase().includes(q) ||
            (a.category || '').toLowerCase().includes(q)
        )
      : areas;

    if (!currentArea) return matches;
    const pinned = matches.filter((a) => a.id === currentArea.id);
    const rest = matches.filter((a) => a.id !== currentArea.id);
    return [...pinned, ...rest];
  }, [areas, searchQuery, currentArea]);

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

  const realStatusInfo = useMemo(
    () => computeAreaPowerStatus(areaSlots, now),
    [areaSlots, now]
  );

  // Single consistent simulated clock ("effectiveNow") so countdown, Power Back At,
  // timeline marker, past dimmed hours, and schedule highlights ALWAYS agree.
  const effectiveNow = useMemo(() => {
    if (simMode === 'real' || areaSlots.length === 0) return now;

    const targetSlot = realStatusInfo.activeSlot ?? realStatusInfo.nextSlot ?? areaSlots[0];
    const startMins = timeToMinutes(targetSlot.start_time);
    const durMins = getSlotDurationMinutes(targetSlot);

    const simMins =
      simMode === 'off'
        ? (startMins + Math.max(10, Math.round(durMins * 0.25))) % 1440
        : (startMins - 28 + 1440) % 1440;

    const d = new Date(now);
    d.setHours(Math.floor(simMins / 60), simMins % 60, 0, 0);
    return d;
  }, [simMode, areaSlots, now, realStatusInfo]);

  const statusInfo = useMemo(
    () => computeAreaPowerStatus(areaSlots, effectiveNow),
    [areaSlots, effectiveNow]
  );

  // Visual state allows safe demo simulation without touching real schedule data
  const effectiveStatus: 'on' | 'soon' | 'off' =
    simMode === 'real' ? statusInfo.status : simMode;

  const displayLabel =
    simMode === 'off'
      ? 'Demo: Power Outage'
      : simMode === 'soon'
      ? 'Demo: Outage Soon'
      : loadingSchedule
      ? 'Loading Schedule'
      : statusInfo.label;

  const displayHeadline = loadingSchedule
    ? '—'
    : statusInfo.minutesUntilChange !== null
    ? formatDuration(statusInfo.minutesUntilChange)
    : 'All Day';

  const displaySubline =
    simMode === 'off'
      ? `Simulated outage · ${statusInfo.detail} (real schedule unchanged)`
      : simMode === 'soon'
      ? `Simulated alert · ${statusInfo.detail} (real schedule unchanged)`
      : loadingSchedule
      ? 'Fetching today’s Karachi area power schedule...'
      : statusInfo.detail;

  // Apply existing .dark theme + night effects during outage, restoring user's theme on reset
  useEffect(() => {
    const root = document.documentElement;
    if (effectiveStatus === 'off') {
      if (prevDarkRef.current === null) {
        prevDarkRef.current = root.classList.contains('dark');
      }
      root.classList.add('dark');
      root.setAttribute('data-power', 'off');
      onOutageThemeChange?.(true);
    } else {
      root.removeAttribute('data-power');
      onOutageThemeChange?.(false);
      if (prevDarkRef.current !== null) {
        if (prevDarkRef.current) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
        prevDarkRef.current = null;
      }
    }
    return () => {
      root.removeAttribute('data-power');
      onOutageThemeChange?.(false);
      if (prevDarkRef.current !== null) {
        if (prevDarkRef.current) {
          root.classList.add('dark');
        } else {
          root.classList.remove('dark');
        }
        prevDarkRef.current = null;
      }
    };
  }, [effectiveStatus, onOutageThemeChange]);

  const cycleSimulation = () => {
    setSimMode((prev) => (prev === 'real' ? 'soon' : prev === 'soon' ? 'off' : 'real'));
  };

  // End time of the current active outage or the next upcoming outage (uses effectiveNow)
  const powerBackAt = useMemo(() => {
    const target = statusInfo.activeSlot ?? statusInfo.nextSlot;
    return target ? formatTime12h(target.end_time) : 'No outage';
  }, [statusInfo]);

  const existingReminder = useMemo(
    () =>
      currentArea
        ? reminders.find((r) => r.area_id === currentArea.id || r.area_name === currentArea.name)
        : undefined,
    [reminders, currentArea]
  );

  const currentMinsNow = effectiveNow.getHours() * 60 + effectiveNow.getMinutes();
  const currentDayPercent = (currentMinsNow / 1440) * 100;
  const formattedNowTime = effectiveNow.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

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
            (s) =>
              `• ${formatTime12h(s.start_time)} – ${formatTime12h(s.end_time)} (${formatDuration(
                getSlotDurationMinutes(s)
              )})`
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

  const isSlotPast = (slot: LoadSheddingSlot) => {
    const start = timeToMinutes(slot.start_time);
    const end = timeToMinutes(slot.end_time);
    if (end < start) return false; // overnight slot
    return currentMinsNow >= end;
  };

  return (
    <div className="space-y-4">
      {/* 1. Full-Width Compact "Live Ghar" Hero */}
      <div
        className={`relative overflow-hidden rounded-2xl border px-5 py-4 shadow-sm transition-all duration-700 sm:px-6 sm:py-3.5 ${
          effectiveStatus === 'off'
            ? 'border-slate-700/80 bg-gradient-to-br from-[#0b1120] via-[#111827] to-[#020617] text-white'
            : effectiveStatus === 'soon'
            ? 'border-amber-300/70 bg-gradient-to-br from-amber-600 via-orange-700 to-slate-900 text-white'
            : 'border-slate-200/90 bg-white text-slate-900'
        }`}
      >
        <div
          className={`pointer-events-none absolute -right-10 -top-12 h-60 w-60 rounded-full blur-3xl transition-colors duration-700 ${
            effectiveStatus === 'off'
              ? 'bg-indigo-500/20'
              : effectiveStatus === 'soon'
              ? 'bg-amber-300/30'
              : 'bg-emerald-400/20'
          }`}
        />

        <div className="relative grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          {/* Left: Status, Very Large Countdown, Demo Simulate Button & Timeline */}
          <div className="min-w-0 lg:col-span-6 xl:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                  effectiveStatus === 'on'
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                    : effectiveStatus === 'soon'
                    ? 'bg-amber-200/25 text-amber-100 ring-1 ring-amber-200/40 backdrop-blur'
                    : 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/40 backdrop-blur'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    loadingSchedule
                      ? 'bg-slate-400 animate-soft-pulse'
                      : effectiveStatus === 'off'
                      ? 'bg-rose-300 animate-soft-pulse'
                      : effectiveStatus === 'soon'
                      ? 'bg-amber-300 animate-soft-pulse'
                      : 'bg-emerald-500 animate-soft-pulse'
                  }`}
                />
                {displayLabel}
              </span>
              {!loadingSchedule && currentArea && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    effectiveStatus === 'on'
                      ? 'border border-slate-200 bg-slate-50 text-slate-700'
                      : 'bg-white/10 text-white/95 backdrop-blur'
                  }`}
                >
                  <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                  {currentArea.name}, {currentArea.city}
                </span>
              )}
              <button
                onClick={cycleSimulation}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  simMode !== 'real'
                    ? 'bg-amber-400 text-slate-950 shadow-sm hover:bg-amber-300'
                    : 'border border-slate-300/80 bg-white/90 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800'
                }`}
                title="Preview outage states without changing real schedule data"
              >
                <Sparkles className="h-3 w-3" />
                {simMode === 'real'
                  ? 'Demo: Simulate Outage'
                  : simMode === 'soon'
                  ? 'Demo: Next → Outage'
                  : 'Demo: Reset Live'}
              </button>
            </div>

            <div className="mt-3">
              <div
                className={`text-xs font-bold uppercase tracking-wider ${
                  effectiveStatus === 'on' ? 'text-slate-500' : 'text-white/70'
                }`}
              >
                {effectiveStatus === 'off'
                  ? 'Power expected back in'
                  : effectiveStatus === 'soon'
                  ? 'Scheduled outage begins in'
                  : statusInfo.nextSlot
                  ? 'Next outage in'
                  : 'Power status'}
              </div>
              <h1
                className={`tabular-nums font-display text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl ${
                  effectiveStatus === 'on' ? 'text-slate-900' : 'text-white'
                }`}
              >
                {displayHeadline}
              </h1>
            </div>
            <p
              className={`mt-1.5 text-sm ${
                effectiveStatus === 'on' ? 'text-slate-600' : 'text-white/80'
              }`}
            >
              {displaySubline}
            </p>

            {/* Upgraded Thicker 24-Hour Timeline with Past Dim, "Now" Label & Tooltips */}
            <div className="relative mt-8">
              <div
                style={{ left: `${Math.min(82, Math.max(18, currentDayPercent))}%` }}
                className="pointer-events-none absolute -top-6 -translate-x-1/2 whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                  Now · {formattedNowTime}
                </span>
              </div>

              <div
                className={`relative h-5 w-full overflow-hidden rounded-full ${
                  effectiveStatus === 'on'
                    ? 'bg-emerald-100/90 ring-1 ring-emerald-200/70'
                    : 'bg-white/15 backdrop-blur'
                }`}
              >
                <div
                  style={{ width: `${currentDayPercent}%` }}
                  className="pointer-events-none absolute inset-y-0 left-0 bg-slate-900/25"
                />

                {areaSlots.map((slot) => {
                  const startMins = timeToMinutes(slot.start_time);
                  const endMins = timeToMinutes(slot.end_time);
                  const isOvernight = endMins < startMins;
                  const startPct = (startMins / 1440) * 100;
                  const widthPct = (getSlotDurationMinutes(slot) / 1440) * 100;
                  const past = isSlotPast(slot);
                  const active = statusInfo.activeSlot?.id === slot.id;
                  const next = statusInfo.nextSlot?.id === slot.id && !active;
                  const selected = selectedTimelineSlotId === slot.id;
                  const stateText = active ? 'Now' : next ? 'Next' : past ? 'Done' : 'Upcoming';
                  const titleText = `${formatTime12h(slot.start_time)} – ${formatTime12h(
                    slot.end_time
                  )} (${formatDuration(getSlotDurationMinutes(slot))}) · ${stateText}`;
                  const blockClass = `absolute top-0 h-full cursor-pointer transition-all hover:opacity-100 ${
                    selected
                      ? 'bg-rose-400 ring-2 ring-white'
                      : past
                      ? 'bg-rose-400/45'
                      : active
                      ? 'bg-rose-600 ring-1 ring-white/60'
                      : 'bg-rose-500'
                  }`;

                  if (isOvernight) {
                    const firstWidthPct = ((1440 - startMins) / 1440) * 100;
                    const secondWidthPct = (endMins / 1440) * 100;
                    return (
                      <React.Fragment key={slot.id}>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTimelineSlotId((prev) => (prev === slot.id ? null : slot.id))
                          }
                          aria-label={titleText}
                          title={titleText}
                          style={{ left: `${startPct}%`, width: `${Math.max(firstWidthPct, 1.5)}%` }}
                          className={blockClass}
                        />
                        {endMins > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedTimelineSlotId((prev) => (prev === slot.id ? null : slot.id))
                            }
                            aria-label={titleText}
                            title={titleText}
                            style={{ left: '0%', width: `${Math.max(secondWidthPct, 1.5)}%` }}
                            className={blockClass}
                          />
                        )}
                      </React.Fragment>
                    );
                  }

                  return (
                    <button
                      type="button"
                      key={slot.id}
                      onClick={() =>
                        setSelectedTimelineSlotId((prev) => (prev === slot.id ? null : slot.id))
                      }
                      aria-label={titleText}
                      title={titleText}
                      style={{ left: `${startPct}%`, width: `${Math.max(widthPct, 1.5)}%` }}
                      className={blockClass}
                    />
                  );
                })}

                <div
                  style={{ left: `${currentDayPercent}%` }}
                  title={`Now: ${formattedNowTime}`}
                  className="pointer-events-none absolute top-0 h-full w-1 -translate-x-1/2 bg-amber-400 shadow"
                />
              </div>

              <div
                className={`mt-1.5 flex items-center justify-between text-[11px] font-semibold ${
                  effectiveStatus === 'on' ? 'text-slate-500' : 'text-white/70'
                }`}
              >
                <span>12 AM</span>
                <span>6 AM</span>
                <span>12 PM</span>
                <span>6 PM</span>
                <span>12 AM</span>
              </div>

              {/* Tap-to-view slot details pill (works on mobile & touchscreens) */}
              {(() => {
                const tapped = areaSlots.find((s) => s.id === selectedTimelineSlotId);
                if (tapped) {
                  const active = statusInfo.activeSlot?.id === tapped.id;
                  const next = statusInfo.nextSlot?.id === tapped.id && !active;
                  const past = !active && !next && isSlotPast(tapped);
                  const stateText = active ? 'Now' : next ? 'Next' : past ? 'Done' : 'Upcoming';
                  return (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300/60 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold">
                      <span className="tabular-nums">
                        {formatTime12h(tapped.start_time)} – {formatTime12h(tapped.end_time)} ·{' '}
                        {formatDuration(getSlotDurationMinutes(tapped))} · {stateText}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedTimelineSlotId(null)}
                        className="text-[11px] font-bold underline opacity-85 hover:opacity-100"
                      >
                        Close
                      </button>
                    </div>
                  );
                }
                return (
                  <p
                    className={`mt-1.5 text-[11px] ${
                      effectiveStatus === 'on' ? 'text-slate-500' : 'text-white/65'
                    }`}
                  >
                    Tap any red bar on the timeline to inspect outage time.
                  </p>
                );
              })()}
            </div>
          </div>

          {/* Right: Live Ghar Isometric Cutaway Karachi Home (~45–50% hero width) */}
          <div className="flex flex-col items-center justify-center lg:col-span-6 xl:col-span-6">
            <LiveGhar status={effectiveStatus} />
          </div>
        </div>
      </div>

      {/* 2. Three Small Equal Stat Cards (White/Dark Surfaces + Small Colored Icons) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="hover-card flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Timer className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Daily Outage
            </div>
            <div className="tabular-nums font-display text-xl font-extrabold text-slate-900">
              {loadingSchedule ? '—' : formatDuration(totalOutageMins)}
            </div>
          </div>
        </div>

        <div className="hover-card flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CalendarClock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Slots Today
            </div>
            <div className="tabular-nums font-display text-xl font-extrabold text-slate-900">
              {loadingSchedule ? '—' : areaSlots.length}
            </div>
          </div>
        </div>

        <div className="hover-card flex items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
            <Power className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Power Back At
            </div>
            <div className="tabular-nums truncate font-display text-xl font-extrabold text-slate-900">
              {loadingSchedule ? '—' : powerBackAt}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 5. Taller Area List with Selected Area Pinned at Top */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm sm:p-5">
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

            <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {loadingSchedule && (
                <div className="flex items-center justify-center py-10 text-sm text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin text-emerald-600" />
                  Loading areas...
                </div>
              )}

              {!loadingSchedule && orderedFilteredAreas.length === 0 && (
                <div className="py-10 text-center text-sm text-slate-500">
                  No areas match "{searchQuery}".
                </div>
              )}

              {orderedFilteredAreas.map((area) => {
                const selected = currentArea?.id === area.id;
                const count = schedules.filter((s) => s.area_id === area.id).length;
                const hasRem = reminders.some((r) => r.area_id === area.id && r.enabled);
                return (
                  <button
                    key={area.id}
                    onClick={() => onSelectArea(area.name)}
                    className={`hover-card w-full rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-emerald-500 bg-emerald-50/70 ring-1 ring-emerald-500/25'
                        : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                          {selected && <Pin className="h-3.5 w-3.5 shrink-0 text-emerald-600" />}
                          <span className="truncate">{area.name}</span>
                          {hasRem && (
                            <BellRing className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          )}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500">
                          {area.feeder_name || 'Standard Feeder'} · {count} slot
                          {count !== 1 ? 's' : ''}
                          {selected ? ' · Pinned' : ''}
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

        {/* Right: Vertical Schedule List + Reminders */}
        <div className="space-y-4 lg:col-span-8">
          {/* 4. Vertical Schedule List with Next Highlight & Done State */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    title="Share on WhatsApp"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    WhatsApp
                  </button>
                </div>
              )}
            </div>

            {loadingSchedule ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-18 animate-pulse rounded-xl border border-slate-200 bg-slate-100/80"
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
              <div className="space-y-2.5">
                {areaSlots.map((slot) => {
                  const isActive = statusInfo.activeSlot?.id === slot.id;
                  const isNext = statusInfo.nextSlot?.id === slot.id && !isActive;
                  const past = !isActive && !isNext && isSlotPast(slot);
                  const dur = getSlotDurationMinutes(slot);
                  return (
                    <div
                      key={slot.id}
                      className={`hover-card flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 sm:p-4 ${
                        isActive
                          ? 'border-rose-300 bg-rose-50 ring-1 ring-rose-300/60'
                          : isNext
                          ? 'border-amber-300 bg-amber-50/70 ring-1 ring-amber-300/50'
                          : past
                          ? 'border-slate-200/70 bg-slate-50/60 opacity-65'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                            isActive
                              ? 'bg-rose-600 text-white'
                              : isNext
                              ? 'bg-amber-500 text-white'
                              : past
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isActive ? (
                            <ZapOff className="h-4 w-4" />
                          ) : isNext ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : past ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Clock className="h-4 w-4" />
                          )}
                        </div>
                        <div>
                          <div
                            className={`tabular-nums text-sm font-bold sm:text-base ${
                              past ? 'text-slate-500 line-through' : 'text-slate-900'
                            }`}
                          >
                            {formatTime12h(slot.start_time)} – {formatTime12h(slot.end_time)}
                          </div>
                          <div className="text-xs text-slate-500">
                            {getDayLabel(slot.day_of_week)} · {formatDuration(dur)}
                            {slot.notes ? ` · ${slot.notes}` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isActive && (
                          <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            Now
                          </span>
                        )}
                        {isNext && (
                          <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            Next
                          </span>
                        )}
                        {past && (
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-800">
                            Done
                          </span>
                        )}
                        {!isActive && !isNext && !past && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                            Later
                          </span>
                        )}
                      </div>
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
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm sm:p-6">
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
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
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
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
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
                        className={`relative inline-flex h-6 w-11 items-center rounded-full ${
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
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
