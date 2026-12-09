import {
  deviceZoneId,
  formatFieldTime,
  offsetLabel,
  offsetMinutes,
  wallToInstant,
  zoneInfo,
} from "./time-zones";

// The value of the Dates and time zone sheet (Phase 5 screen 04, shell). Dates and times are clock
// readings in the CHOSEN zone (tzId), not in the phone's zone. Every part is optional.
export type Ymd = { y: number; m: number; d: number };
export type Hm = { h: number; min: number };

export type DatesValue = {
  startDate: Ymd | null;
  startTime: Hm | null;
  endDate: Ymd | null;
  endTime: Hm | null;
  // True once the person changed an end field by hand: from then on the end stops following the
  // start.
  endEdited: boolean;
  tzId: string;
};

export function makeDefaultDates(): DatesValue {
  return {
    startDate: null,
    startTime: null,
    endDate: null,
    endTime: null,
    endEdited: false,
    tzId: deviceZoneId(),
  };
}

export const DEFAULT_DATES: DatesValue = makeDefaultDates();

// A Date in the phone's own zone with these clock fields; the native picker works with it.
export function toLocalDate(date: Ymd, time: Hm): Date {
  return new Date(date.y, date.m - 1, date.d, time.h, time.min);
}

export function fromLocalDate(value: Date): { date: Ymd; time: Hm } {
  return {
    date: { y: value.getFullYear(), m: value.getMonth() + 1, d: value.getDate() },
    time: { h: value.getHours(), min: value.getMinutes() },
  };
}

function addMinutes(date: Ymd, time: Hm, minutes: number): { date: Ymd; time: Hm } {
  const moved = new Date(Date.UTC(date.y, date.m - 1, date.d, time.h, time.min + minutes));
  return {
    date: { y: moved.getUTCFullYear(), m: moved.getUTCMonth() + 1, d: moved.getUTCDate() },
    time: { h: moved.getUTCHours(), min: moved.getUTCMinutes() },
  };
}

// While the person has not touched the end, it follows the start: same day, 2 hours later.
export function followStart(value: DatesValue): DatesValue {
  if (value.endEdited) return value;
  const { startDate, startTime } = value;
  if (startDate && startTime) {
    const end = addMinutes(startDate, startTime, 120);
    return { ...value, endDate: end.date, endTime: end.time };
  }
  if (startDate) return { ...value, endDate: startDate, endTime: null };
  if (startTime) {
    const end = addMinutes({ y: 2000, m: 1, d: 1 }, startTime, 120);
    return { ...value, endTime: end.time };
  }
  return value;
}

function dayNumber(date: Ymd): number {
  return date.y * 10000 + date.m * 100 + date.d;
}

// The only rule that blocks Confirm: an end that is not after the start (compared as clock readings
// in the same zone, so the zone does not matter).
export function endBeforeStart(value: DatesValue): boolean {
  const { startDate, endDate, startTime, endTime } = value;
  if (!startDate || !endDate) return false;
  const start = dayNumber(startDate);
  const end = dayNumber(endDate);
  if (end < start) return true;
  if (end > start) return false;
  if (startTime && endTime) return endTime.h * 60 + endTime.min <= startTime.h * 60 + startTime.min;
  return false;
}

// ---- Text helpers. Formats follow the phone's regional settings (Intl with no fixed locale). ----

const EN_DASH = "\u2013";
const MIDDLE_DOT = "\u00B7";

function pad2(n: number): string {
  return n < 10 ? "0" + n : String(n);
}

// A day name for a real moment, read in the zone `tz`. The words come from the phone's language and
// the pattern is ALWAYS "Weekday, day month year" so every line in the app reads the same: "long"
// is "Friday, 11 December 2026", "short" is "Fri, 11 Dec 2026".
function formatDayText(ms: number, tz: string, style: "long" | "short", withYear: boolean): string {
  const parts = new Intl.DateTimeFormat(undefined, {
    weekday: style,
    day: "numeric",
    month: style,
    year: "numeric",
    timeZone: tz,
  }).formatToParts(ms);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return (
    get("weekday") + ", " + get("day") + " " + get("month") + (withYear ? " " + get("year") : "")
  );
}

function formatYmd(date: Ymd, style: "long" | "short", withYear: boolean): string {
  return formatDayText(Date.UTC(date.y, date.m - 1, date.d, 12), "UTC", style, withYear);
}

// The clock reading of a moment in the zone `tz`, written like every other time in the app.
function formatTimeIn(ms: number, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "numeric",
    hour12: false,
    timeZone: tz,
  }).formatToParts(ms);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
  return formatFieldTime(get("hour") % 24, get("minute"));
}

// "20261211" for the calendar day of a moment in the zone `tz`, to compare days across zones.
function dayKeyIn(ms: number, tz: string): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: tz,
  }).formatToParts(ms);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return get("year") + get("month") + get("day");
}

function ymdKey(date: Ymd): string {
  return String(date.y) + pad2(date.m) + pad2(date.d);
}

// The short date used on the sheet fields and everywhere else: "Thu, 10 Dec 2026".
export function formatDateShort(date: Ymd): string {
  return formatYmd(date, "short", true);
}

function clockText(time: Hm | null): string | null {
  return time ? formatFieldTime(time.h, time.min) : null;
}

// "4:25 AM \u2013 6:25 AM", "4:25 AM", "Until 6:25 AM" or, over several days, "From 4:25 AM".
function timesText(start: string | null, end: string | null, severalDays: boolean): string | null {
  if (start && end) return start + " " + EN_DASH + " " + end;
  if (start) return severalDays ? "From " + start : start;
  if (end) return "Until " + end;
  return null;
}

// The two lines the Dates and time zone row shows after the sheet is confirmed: the date first (the
// main line), then the time and the zone city in a quieter line.
export type DatesRow = { title: string; detail: string | null };

export function formatDatesRow(value: DatesValue): DatesRow {
  const { startDate, startTime, endDate, endTime } = value;
  if (!startDate && !startTime && !endDate && !endTime) return { title: "Not set", detail: null };

  const city = zoneInfo(value.tzId).city;
  const startClock = clockText(startTime);
  const endClock = clockText(endTime);
  let title: string;
  let times: string | null;

  if (startDate && (endDate === null || dayNumber(startDate) === dayNumber(endDate))) {
    // One day: the date once, never repeated for the end.
    title = formatYmd(startDate, "long", true);
    times = timesText(startClock, endClock, false);
  } else if (startDate && endDate) {
    title =
      formatYmd(startDate, "short", startDate.y !== endDate.y) +
      " " +
      EN_DASH +
      " " +
      formatYmd(endDate, "short", true);
    times = timesText(startClock, endClock, true);
  } else if (endDate) {
    title = "Ends " + formatYmd(endDate, "long", true);
    times = timesText(startClock, endClock, false);
  } else {
    title = "Date not set";
    times = timesText(startClock, endClock, false);
  }

  const detail = times ? times + " " + MIDDLE_DOT + " " + city : city + " time";
  return { title, detail };
}

export type Preview =
  | { kind: "none" }
  | { kind: "needsTime" }
  | {
      kind: "ready";
      // The date (main line), the time (second line), both in the viewer's zone.
      dateLine: string;
      timeLine: string;
      // The original time and zone, only when the viewer's offset differs.
      original: string | null;
    };

// How another person sees the time: in THEIR local time (here: the phone's zone). The date is the
// main line and the time sits under it. When the chosen zone has a different offset, a small third
// line gives the original time and zone.
export function buildPreview(value: DatesValue): Preview {
  const { startDate, startTime, endDate, endTime, tzId } = value;
  if (!startDate) return { kind: "none" };
  if (!startTime) return { kind: "needsTime" };

  const viewer = deviceZoneId();
  const startMs = wallToInstant({ ...startDate, ...startTime }, tzId);
  const endMs = endDate && endTime ? wallToInstant({ ...endDate, ...endTime }, tzId) : null;

  const severalDays = endMs !== null && dayKeyIn(endMs, viewer) !== dayKeyIn(startMs, viewer);
  const dateLine =
    severalDays && endMs !== null
      ? formatDayText(startMs, viewer, "short", false) +
        " " +
        EN_DASH +
        " " +
        formatDayText(endMs, viewer, "short", true)
      : formatDayText(startMs, viewer, "long", true);
  const timeLine =
    formatTimeIn(startMs, viewer) +
    (endMs !== null ? " " + EN_DASH + " " + formatTimeIn(endMs, viewer) : "");

  const chosen = offsetMinutes(startMs, tzId);
  const local = offsetMinutes(startMs, viewer);
  if (chosen === local) return { kind: "ready", dateLine, timeLine, original: null };

  // The original reading is the clock the organizer typed; add the day when it is a different day
  // than the viewer's.
  const dayPrefix =
    ymdKey(startDate) !== dayKeyIn(startMs, viewer)
      ? formatYmd(startDate, "short", false) + ", "
      : "";
  const original =
    dayPrefix +
    (timesText(clockText(startTime), endDate && endTime ? clockText(endTime) : null, false) ?? "") +
    " in " +
    zoneInfo(tzId).city +
    " (" +
    offsetLabel(chosen) +
    ")";
  return { kind: "ready", dateLine, timeLine, original };
}
