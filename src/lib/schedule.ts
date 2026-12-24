import type { LoadSheddingSlot } from '../types';

export interface PowerStatusInfo {
  status: 'on' | 'soon' | 'off';
  label: string;
  headline: string;
  detail: string;
  minutesUntilChange: number | null;
  activeSlot: LoadSheddingSlot | null;
  nextSlot: LoadSheddingSlot | null;
}

export function timeToMinutes(timeStr: string): number {
  const parts = timeStr.split(':').map(Number);
  return (parts[0] || 0) * 60 + (parts[1] || 0);
}

export function formatTime12h(timeStr: string): string {
  const [hStr, mStr] = timeStr.split(':');
  let h = Number(hStr || 0);
  const m = Number(mStr || 0);
  const period = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, '0')} ${period}`;
}

export function formatDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function getDayLabel(dayOfWeek: number | null): string {
  if (dayOfWeek === null || dayOfWeek === undefined) return 'Daily';
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return days[dayOfWeek] ?? 'Daily';
}

export function getSlotDurationMinutes(slot: LoadSheddingSlot): number {
  const start = timeToMinutes(slot.start_time);
  const end = timeToMinutes(slot.end_time);
  return end >= start ? end - start : 1440 - start + end;
}

export function computeAreaPowerStatus(
  slots: LoadSheddingSlot[],
  now: Date = new Date()
): PowerStatusInfo {
  const today = now.getDay();
  const currentMins = now.getHours() * 60 + now.getMinutes();

  const todaySlots = slots
    .filter((s) => s.day_of_week === null || s.day_of_week === today)
    .sort((a, b) => timeToMinutes(a.start_time) - timeToMinutes(b.start_time));

  if (todaySlots.length === 0) {
    return {
      status: 'on',
      label: 'No Scheduled Outage',
      headline: 'Power should stay ON today',
      detail: 'No load-shedding slots are scheduled for this area today.',
      minutesUntilChange: null,
      activeSlot: null,
      nextSlot: null,
    };
  }

  // Check if currently inside an outage window
  for (const slot of todaySlots) {
    const start = timeToMinutes(slot.start_time);
    const end = timeToMinutes(slot.end_time);
    const isInside =
      end >= start
        ? currentMins >= start && currentMins < end
        : currentMins >= start || currentMins < end;

    if (isInside) {
      const minsLeft = end >= start ? end - currentMins : (end + 1440 - currentMins) % 1440;
      return {
        status: 'off',
        label: 'Scheduled Outage',
        headline: `Power back in ${formatDuration(minsLeft)}`,
        detail: `Current slot: ${formatTime12h(slot.start_time)} – ${formatTime12h(slot.end_time)}`,
        minutesUntilChange: minsLeft,
        activeSlot: slot,
        nextSlot: slot,
      };
    }
  }

  // Find next upcoming slot today (or first slot tomorrow)
  let nextSlot = todaySlots.find((s) => timeToMinutes(s.start_time) > currentMins) ?? null;
  let minsUntil = 0;

  if (nextSlot) {
    minsUntil = timeToMinutes(nextSlot.start_time) - currentMins;
  } else {
    nextSlot = todaySlots[0];
    minsUntil = 1440 - currentMins + timeToMinutes(nextSlot.start_time);
  }

  if (minsUntil <= 60) {
    return {
      status: 'soon',
      label: 'Outage Starting Soon',
      headline: `Power cuts in ${formatDuration(minsUntil)}`,
      detail: `Charge phones & fill water tank before ${formatTime12h(nextSlot.start_time)}.`,
      minutesUntilChange: minsUntil,
      activeSlot: null,
      nextSlot,
    };
  }

  return {
    status: 'on',
    label: 'Power On',
    headline: `Next outage in ${formatDuration(minsUntil)}`,
    detail: `Scheduled for ${formatTime12h(nextSlot.start_time)} – ${formatTime12h(nextSlot.end_time)}`,
    minutesUntilChange: minsUntil,
    activeSlot: null,
    nextSlot,
  };
}

