const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// The time line under a notification: "Just now", "n min ago", "n hour(s) ago" (under 24 hours),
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

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(then)) / 86400000);
  if (days <= 1) return "Yesterday";
  if (days <= 6) return days + " days ago";

  const date = then.getDate() + " " + MONTHS[then.getMonth()];
  return then.getFullYear() === now.getFullYear() ? date : date + " " + then.getFullYear();
}
