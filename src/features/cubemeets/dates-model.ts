import { deviceZoneId } from "./time-zones";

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

// The only rule that blocks the check: an end that is not after the start (compared as clock readings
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
