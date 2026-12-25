import { parseHm, parseYmd } from "./cubemeets-api";
import { formatFieldTime } from "./time-zones";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EN_DASH = "\u2013";

type Ymd = { y: number; m: number; d: number };

function monthDay(date: Ymd): string {
  return MONTHS[date.m - 1] + " " + date.d;
}

function sameDay(a: Ymd, b: Ymd): boolean {
  return a.y === b.y && a.m === b.m && a.d === b.d;
}

// One fixed pattern (not the phone locale): "Apr 26, 10:00 AM" for one day with a time, "Apr 26"
// for one day without, "Apr 12\u201313" or "Apr 30\u2013May 2" over several days. The year is added
// only when it is not the current year (my choice, so 2027 dates are not ambiguous).
export function buildDateLabel(
  row: {
    start_date: string | null;
    start_time: string | null;
    end_date: string | null;
  },
  thisYear: number,
): string | null {
  const start = parseYmd(row.start_date);
  if (!start) return null;
  const end = parseYmd(row.end_date);
  const time = parseHm(row.start_time);
  const yearSuffix = start.y !== thisYear ? ", " + start.y : "";

  if (!end || sameDay(start, end)) {
    return monthDay(start) + yearSuffix + (time ? ", " + formatFieldTime(time.h, time.min) : "");
  }
  if (end.y !== start.y) {
    return monthDay(start) + ", " + start.y + EN_DASH + monthDay(end) + ", " + end.y;
  }
  if (end.m === start.m) {
    return monthDay(start) + EN_DASH + end.d + yearSuffix;
  }
  return monthDay(start) + EN_DASH + monthDay(end) + yearSuffix;
}

// "2m ago", "3h ago", "yesterday", "3 days ago", "1 week ago", "2 weeks ago", "1 month ago".
export function savedText(iso: string, now: number): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return "recently";
  const minutes = Math.floor((now - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return minutes + "m ago";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + "h ago";
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return days + " days ago";
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? "1 week ago" : weeks + " weeks ago";
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return months === 1 ? "1 month ago" : months + " months ago";
  }
  return "over a year ago";
}
