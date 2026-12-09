// Time zone helpers for the Dates and time zone sheet (Phase 5 screen 04, shell).
// No library: everything uses the built-in Intl API. A "wall time" is the clock reading in the
// chosen time zone (year, month, day, hour, minute); it becomes a real moment with wallToInstant.

export type ZoneInfo = { id: string; city: string; country: string };

// Shell list: a fixed set of cities, NOT the full IANA list. The real build decides the final list.
export const ZONES: ZoneInfo[] = [
  { id: "Asia/Manila", city: "Manila", country: "Philippines" },
  { id: "Asia/Tokyo", city: "Tokyo", country: "Japan" },
  { id: "Asia/Seoul", city: "Seoul", country: "South Korea" },
  { id: "Asia/Shanghai", city: "Shanghai", country: "China" },
  { id: "Asia/Hong_Kong", city: "Hong Kong", country: "China" },
  { id: "Asia/Taipei", city: "Taipei", country: "Taiwan" },
  { id: "Asia/Singapore", city: "Singapore", country: "Singapore" },
  { id: "Asia/Kuala_Lumpur", city: "Kuala Lumpur", country: "Malaysia" },
  { id: "Asia/Bangkok", city: "Bangkok", country: "Thailand" },
  { id: "Asia/Ho_Chi_Minh", city: "Ho Chi Minh City", country: "Vietnam" },
  { id: "Asia/Jakarta", city: "Jakarta", country: "Indonesia" },
  { id: "Asia/Kolkata", city: "Kolkata", country: "India" },
  { id: "Asia/Colombo", city: "Colombo", country: "Sri Lanka" },
  { id: "Asia/Kathmandu", city: "Kathmandu", country: "Nepal" },
  { id: "Asia/Dhaka", city: "Dhaka", country: "Bangladesh" },
  { id: "Asia/Karachi", city: "Karachi", country: "Pakistan" },
  { id: "Asia/Almaty", city: "Almaty", country: "Kazakhstan" },
  { id: "Asia/Dubai", city: "Dubai", country: "UAE" },
  { id: "Asia/Riyadh", city: "Riyadh", country: "Saudi Arabia" },
  { id: "Asia/Tehran", city: "Tehran", country: "Iran" },
  { id: "Asia/Jerusalem", city: "Jerusalem", country: "Israel" },
  { id: "Europe/Istanbul", city: "Istanbul", country: "Turkey" },
  { id: "Europe/Moscow", city: "Moscow", country: "Russia" },
  { id: "Europe/Kyiv", city: "Kyiv", country: "Ukraine" },
  { id: "Europe/Athens", city: "Athens", country: "Greece" },
  { id: "Europe/Warsaw", city: "Warsaw", country: "Poland" },
  { id: "Europe/Stockholm", city: "Stockholm", country: "Sweden" },
  { id: "Europe/Berlin", city: "Berlin", country: "Germany" },
  { id: "Europe/Amsterdam", city: "Amsterdam", country: "Netherlands" },
  { id: "Europe/Paris", city: "Paris", country: "France" },
  { id: "Europe/Rome", city: "Rome", country: "Italy" },
  { id: "Europe/Madrid", city: "Madrid", country: "Spain" },
  { id: "Europe/Lisbon", city: "Lisbon", country: "Portugal" },
  { id: "Europe/London", city: "London", country: "UK" },
  { id: "Europe/Dublin", city: "Dublin", country: "Ireland" },
  { id: "Atlantic/Reykjavik", city: "Reykjavik", country: "Iceland" },
  { id: "Africa/Cairo", city: "Cairo", country: "Egypt" },
  { id: "Africa/Lagos", city: "Lagos", country: "Nigeria" },
  { id: "Africa/Nairobi", city: "Nairobi", country: "Kenya" },
  { id: "Africa/Johannesburg", city: "Johannesburg", country: "South Africa" },
  { id: "America/New_York", city: "New York", country: "USA" },
  { id: "America/Chicago", city: "Chicago", country: "USA" },
  { id: "America/Denver", city: "Denver", country: "USA" },
  { id: "America/Los_Angeles", city: "Los Angeles", country: "USA" },
  { id: "America/Anchorage", city: "Anchorage", country: "USA" },
  { id: "Pacific/Honolulu", city: "Honolulu", country: "USA" },
  { id: "America/Toronto", city: "Toronto", country: "Canada" },
  { id: "America/Vancouver", city: "Vancouver", country: "Canada" },
  { id: "America/Mexico_City", city: "Mexico City", country: "Mexico" },
  { id: "America/Bogota", city: "Bogota", country: "Colombia" },
  { id: "America/Lima", city: "Lima", country: "Peru" },
  { id: "America/Santiago", city: "Santiago", country: "Chile" },
  { id: "America/Sao_Paulo", city: "Sao Paulo", country: "Brazil" },
  { id: "America/Argentina/Buenos_Aires", city: "Buenos Aires", country: "Argentina" },
  { id: "Australia/Perth", city: "Perth", country: "Australia" },
  { id: "Australia/Sydney", city: "Sydney", country: "Australia" },
  { id: "Pacific/Guam", city: "Guam", country: "USA" },
  { id: "Pacific/Auckland", city: "Auckland", country: "New Zealand" },
  { id: "UTC", city: "UTC", country: "Coordinated Universal Time" },
];

// The phone's own time zone (an IANA id such as "Asia/Manila").
export function deviceZoneId(): string {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

// City and country for an id; an id outside the shell list falls back to its last word.
export function zoneInfo(id: string): ZoneInfo {
  const found = ZONES.find((zone) => zone.id === id);
  if (found) return found;
  const last = id.split("/").pop() ?? id;
  return { id, city: last.replace(/_/g, " "), country: "" };
}

const partsFormatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(zone: string): Intl.DateTimeFormat {
  let formatter = partsFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    partsFormatters.set(zone, formatter);
  }
  return formatter;
}

// Minutes the zone is ahead of UTC at a moment (Manila is 480). Uses the phone's own offset if the
// zone cannot be read.
export function offsetMinutes(ms: number, zone: string): number {
  try {
    const parts = partsFormatter(zone).formatToParts(new Date(ms));
    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? "0");
    const hour = get("hour") === 24 ? 0 : get("hour");
    const asUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      hour,
      get("minute"),
      get("second"),
    );
    return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
  } catch {
    return -new Date(ms).getTimezoneOffset();
  }
}

// "UTC+8", "UTC-5", "UTC+5:30", "UTC".
export function offsetLabel(minutes: number): string {
  if (minutes === 0) return "UTC";
  const sign = minutes > 0 ? "+" : "-";
  const abs = Math.abs(minutes);
  const hours = Math.floor(abs / 60);
  const rest = abs % 60;
  return "UTC" + sign + hours + (rest > 0 ? ":" + String(rest).padStart(2, "0") : "");
}

// The real moment (milliseconds since 1970 UTC) of a clock reading in a zone.
export function wallToInstant(
  wall: { y: number; m: number; d: number; h: number; min: number },
  zone: string,
): number {
  const guess = Date.UTC(wall.y, wall.m - 1, wall.d, wall.h, wall.min);
  const first = guess - offsetMinutes(guess, zone) * 60000;
  return guess - offsetMinutes(first, zone) * 60000;
}

// Formatting follows the phone's regional settings. Pass a zone to read the moment in that zone.
export function formatDay(ms: number, zone?: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: zone,
  }).format(ms);
}

export function formatClock(ms: number, zone?: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    timeZone: zone,
  }).format(ms);
}

function dayKey(ms: number, zone?: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: zone,
  }).format(ms);
}

// A date as shown in a field, with the year: "Sat, 14 Mar 2026". A wall date has no zone, so it is
// formatted as UTC to stay the same on every phone.
export function formatFieldDate(y: number, m: number, d: number): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(y, m - 1, d));
}

export function formatFieldTime(h: number, min: number): string {
  return formatClock(Date.UTC(1970, 0, 1, h, min), "UTC");
}

// "Sat, 14 Mar, 9:00 AM to 11:00 AM", or with both days when the end is on another day.
export function formatRange(startMs: number, endMs: number | null, zone?: string): string {
  const start = formatDay(startMs, zone) + ", " + formatClock(startMs, zone);
  if (endMs === null) return start;
  if (dayKey(startMs, zone) === dayKey(endMs, zone)) {
    return start + " to " + formatClock(endMs, zone);
  }
  return start + " to " + formatDay(endMs, zone) + ", " + formatClock(endMs, zone);
}
