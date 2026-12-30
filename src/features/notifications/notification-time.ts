const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const dayStart = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

// The time of a notification as a screen reader says it: "Just now", "n min ago", "n hour(s) ago" (under 24 hours),
// "Yesterday", "n days ago" up to 6 days, then a date such as "2 Dec" (with the year when it is
// not the current year). A time in the future counts as "Just now".
export function formatNotificationTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";

  const minutes = Math.floor((now.getTime() - then.getTime()) / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes + " min ago";

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : hours + " hours ago";

  const days = Math.round((dayStart(now) - dayStart(then)) / 86400000);
  if (days <= 1) return "Yesterday";
  if (days <= 6) return days + " days ago";

  const date = then.getDate() + " " + MONTHS[then.getMonth()];
  return then.getFullYear() === now.getFullYear() ? date : date + " " + then.getFullYear();
}

export function isToday(iso: string, now: Date = new Date()): boolean {
  return dayStart(new Date(iso)) >= dayStart(now);
}

// The same time as it stands at the end of the row: "now", "5m", "2h", then the weekday, and after a
// week the date.
export function shortNotificationTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso);
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60000);
  if (minutes < 1) return "now";
  if (isToday(iso, now)) return minutes < 60 ? minutes + "m" : Math.floor(minutes / 60) + "h";
  const days = Math.round((dayStart(now) - dayStart(then)) / 86400000);
  if (days <= 6) return DAYS[then.getDay()];
  const date = then.getDate() + " " + MONTHS[then.getMonth()];
  return then.getFullYear() === now.getFullYear() ? date : date + " " + then.getFullYear();
}
