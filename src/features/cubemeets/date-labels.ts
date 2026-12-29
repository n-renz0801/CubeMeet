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
