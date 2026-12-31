import type { DatesValue, Hm, Ymd } from "./dates-model";
import type { LocationValue } from "./location-sheet";
import { deviceZoneId, offsetLabel, offsetMinutes, wallToInstant } from "./time-zones";

// The dates of a Cubemeet as short text, in one fixed pattern: "Sat 9 Jan, 6 PM".

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const HALF_YEAR_MS = 183 * 24 * 60 * 60 * 1000;
const HALF_DAY_MS = 12 * 60 * 60 * 1000;

type When = {
  start: Ymd | null;
  startTime: Hm | null;
  // Null when it ends on the same day or the night after.
  end: Ymd | null;
  endTime: Hm | null;
  // " (UTC+8)" when the clock is another one than that of the phone.
  zone: string;
};

function utcOf(date: Ymd, time: Hm = { h: 12, min: 0 }): number {
  return Date.UTC(date.y, date.m - 1, date.d, time.h, time.min);
}

function same(one: Ymd, other: Ymd): boolean {
  return one.y === other.y && one.m === other.m && one.d === other.d;
}

// A clock reading in `zone`, as the phone shows that moment.
function onPhone(date: Ymd, time: Hm, zone: string): { date: Ymd; time: Hm } {
  const local = new Date(wallToInstant({ ...date, ...time }, zone));
  return {
    date: { y: local.getFullYear(), m: local.getMonth() + 1, d: local.getDate() },
    time: { h: local.getHours(), min: local.getMinutes() },
  };
}

// A place has its own clock. Online, everyone reads the time of their own phone.
function whenOf(dates: DatesValue, online: boolean): When {
  let { startDate: start, startTime, endDate: end, endTime } = dates;
  let zone = "";
  if (start && startTime) {
    if (online) {
      if (end && endTime) {
        const moved = onPhone(end, endTime, dates.tzId);
        end = moved.date;
        endTime = moved.time;
      }
      const moved = onPhone(start, startTime, dates.tzId);
      start = moved.date;
      startTime = moved.time;
    } else {
      const moment = wallToInstant({ ...start, ...startTime }, dates.tzId);
      const there = offsetMinutes(moment, dates.tzId);
      if (there !== offsetMinutes(moment, deviceZoneId())) zone = " (" + offsetLabel(there) + ")";
    }
  }
  if (start && end) {
    const overnight =
      startTime !== null &&
      endTime !== null &&
      utcOf(end, endTime) - utcOf(start, startTime) < HALF_DAY_MS;
    if (same(start, end) || overnight) end = null;
  }
  return { start, startTime, end, endTime, zone };
}

// "6 PM", "6:30 PM".
export function clock({ h, min }: Hm, half = true): string {
  const minutes = min === 0 ? "" : ":" + String(min).padStart(2, "0");
  return (h % 12 === 0 ? 12 : h % 12) + minutes + (half ? (h < 12 ? " AM" : " PM") : "");
}

// The year only for a date that is far away.
function yearOf(date: Ymd): string {
  return Math.abs(utcOf(date) - Date.now()) > HALF_YEAR_MS ? " " + date.y : "";
}

function weekday(date: Ymd): string {
  return DAYS[new Date(utcOf(date)).getUTCDay()];
}

function dayMonth(date: Ymd): string {
  return date.d + " " + MONTHS[date.m - 1].slice(0, 3);
}

function shortDay(date: Ymd): string {
  return weekday(date).slice(0, 3) + " " + dayMonth(date);
}

// "Sat 9 Jan", with the year when it is far away.
export function dayText(date: Ymd): string {
  return shortDay(date) + yearOf(date);
}

function daysText(start: Ymd, end: Ymd): string {
  const first =
    start.y === end.y && start.m === end.m
      ? weekday(start).slice(0, 3) + " " + start.d
      : shortDay(start);
  return first + " to " + shortDay(end) + yearOf(end);
}

// "Sat 9 Jan, 6 PM", "Sat 9 to Sun 10 Jan", or null without a date.
export function shortWhen(dates: DatesValue, location: LocationValue): string | null {
  const { start, startTime, end, zone } = whenOf(dates, location.type === "online");
  if (!start) return end ? "Until " + shortDay(end) + yearOf(end) : null;
  if (end) return daysText(start, end);
  return shortDay(start) + yearOf(start) + (startTime ? ", " + clock(startTime) + zone : "");
}

// "Sunday 24 January" with "8 to 10 PM", or null without a date.
export function longWhen(
  dates: DatesValue,
  location: LocationValue,
): { title: string; detail?: string } | null {
  const { start, startTime, end, endTime, zone } = whenOf(dates, location.type === "online");
  if (!start) return end ? { title: "Until " + shortDay(end) + yearOf(end) } : null;
  const title = end
    ? daysText(start, end)
    : weekday(start) + " " + start.d + " " + MONTHS[start.m - 1] + yearOf(start);
  if (!startTime) return { title, detail: endTime ? "Until " + clock(endTime) : undefined };
  if (!endTime) return { title, detail: (end ? "From " : "") + clock(startTime) + zone };
  if (end) {
    return { title, detail: "Starts " + clock(startTime) + ", ends " + clock(endTime) + zone };
  }
  const oneHalf = startTime.h < 12 === endTime.h < 12;
  return { title, detail: clock(startTime, !oneHalf) + " to " + clock(endTime) + zone };
}

// "12 Dec": the last day of a Cubemeet, or null.
export function lastDay(dates: DatesValue): string | null {
  const day = dates.endDate ?? dates.startDate;
  return day ? dayMonth(day) + yearOf(day) : null;
}

// "30 December 2026": the last day, for something that is kept, so always with the year.
export function fullLastDay(dates: DatesValue): string | null {
  const day = dates.endDate ?? dates.startDate;
  return day ? day.d + " " + MONTHS[day.m - 1] + " " + day.y : null;
}

// The day a row of the list stands for: the first day, and the last one once it is finished.
export function listDay(
  dates: DatesValue,
  online: boolean,
  finished: boolean,
): { day: string; month: string; year: string | null; fullYear: number; spoken: string } | null {
  const { start, end } = whenOf(dates, online);
  const date = finished ? (end ?? start) : (start ?? end);
  if (!date) return null;
  return {
    day: String(date.d),
    month: MONTHS[date.m - 1].slice(0, 3),
    year: yearOf(date).trim() || null,
    fullYear: date.y,
    spoken: dayText(date),
  };
}

// "Changed today", "Changed 12 Dec": when a draft was last saved.
export function changedText(iso: string): string {
  const local = new Date(iso);
  const day = { y: local.getFullYear(), m: local.getMonth() + 1, d: local.getDate() };
  const now = new Date();
  const today = { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  return "Changed " + (same(day, today) ? "today" : dayMonth(day) + yearOf(day));
}

// "Fri 30 Jan", the day of a moment on this phone.
export function dayOf(iso: string): string {
  const local = new Date(iso);
  return shortDay({ y: local.getFullYear(), m: local.getMonth() + 1, d: local.getDate() });
}

// "9 PM", the time of a moment on this phone.
export function clockOf(iso: string): string {
  const local = new Date(iso);
  return clock({ h: local.getHours(), min: local.getMinutes() });
}
