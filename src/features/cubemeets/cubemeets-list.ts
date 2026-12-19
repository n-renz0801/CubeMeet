import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import { supabase } from "@/lib/supabase";

import { parseHm, parseYmd, toStatus, type CubemeetStatus } from "./cubemeets-api";
import { formatFieldTime } from "./time-zones";

// The list behind the Cubemeets tab and Your drafts (Phase 5 slice 1). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9 ("Slice 1 list rules" and "Card date text").

export type CubemeetRole = "creator" | "organizer" | "participant";

export type CubemeetListItem = {
  id: string;
  // A draft may have no name yet (an empty string).
  name: string;
  status: CubemeetStatus;
  // The Cubemeet's own time, no zone shown. Null when there is no start date.
  dateLabel: string | null;
  placeLabel: string | null;
  // "creator" for the person's own Cubemeets, "organizer" for a published Cubemeet that someone
  // else created and the person helps to run.
  role: CubemeetRole;
  // Relative text for the last save, for example "2m ago". Drafts show it.
  savedLabel: string;
};

export type ListState =
  { kind: "loading" } | { kind: "error" } | { kind: "ready"; items: CubemeetListItem[] };

export type MyCubemeetsResult = { ok: true; items: CubemeetListItem[] } | { ok: false };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EN_DASH = "\u2013";

type Ymd = { y: number; m: number; d: number };

function nonEmpty(value: string | null): string | null {
  if (value === null) return null;
  const text = value.trim();
  return text === "" ? null : text;
}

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

function buildPlaceLabel(row: {
  location_type: string;
  venue: string | null;
  address: string | null;
  platform: string | null;
}): string | null {
  if (row.location_type === "physical") return nonEmpty(row.venue) ?? nonEmpty(row.address);
  if (row.location_type === "online") return nonEmpty(row.platform) ?? "Online";
  return null;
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

type Row = { item: CubemeetListItem; startKey: string | null; updatedMs: number };

const STATUS_RANK: Record<CubemeetStatus, number> = {
  draft: 0,
  ongoing: 1,
  upcoming: 2,
  concluded: 3,
};

// Drafts: newest saved first. Upcoming and Ongoing: soonest start first. Concluded: newest start
// first. No start date sorts last in its group, then by name.
function compareRows(a: Row, b: Row): number {
  const status = a.item.status;
  if (status !== b.item.status) return STATUS_RANK[status] - STATUS_RANK[b.item.status];
  if (status === "draft") return b.updatedMs - a.updatedMs;

  if (a.startKey === null && b.startKey === null) return a.item.name.localeCompare(b.item.name);
  if (a.startKey === null) return 1;
  if (b.startKey === null) return -1;
  if (a.startKey !== b.startKey) {
    const diff = a.startKey < b.startKey ? -1 : 1;
    return status === "concluded" ? -diff : diff;
  }
  return a.item.name.localeCompare(b.item.name);
}

// The columns the list needs from a Cubemeet row.
type ListRow = {
  id: string;
  name: string;
  status: string;
  location_type: string;
  venue: string | null;
  address: string | null;
  platform: string | null;
  start_date: string | null;
  start_time: string | null;
  end_date: string | null;
  updated_at: string;
};

function toListRow(row: ListRow, role: CubemeetRole, now: number, thisYear: number): Row {
  return {
    item: {
      id: row.id,
      name: row.name,
      status: toStatus(row.status),
      dateLabel: buildDateLabel(row, thisYear),
      placeLabel: buildPlaceLabel(row),
      role,
      savedLabel: savedText(row.updated_at, now),
    },
    startKey: row.start_date ? row.start_date + " " + (row.start_time ?? "00:00:00") : null,
    updatedMs: Date.parse(row.updated_at) || 0,
  };
}

// Every Cubemeet and draft the signed-in person created, plus the published Cubemeets of other
// people where the person is an organizer (screen 15), already sorted (see compareRows). Drafts
// never come from the organizer query. The creator also has an organizer row on their own
// Cubemeets, so the second query leaves those out. There is no paging yet.
export async function fetchMyCubemeets(): Promise<MyCubemeetsResult> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) return { ok: false };

    const [mine, organized] = await Promise.all([
      supabase
        .from("cubemeets")
        .select(
          "id, name, status, location_type, venue, address, platform, start_date, start_time, end_date, updated_at",
        )
        .eq("creator_id", userId),
      supabase
        .from("cubemeets")
        .select(
          "id, name, status, location_type, venue, address, platform, start_date, start_time, end_date, updated_at, cubemeet_organizers!inner(profile_id)",
        )
        .neq("creator_id", userId)
        .neq("status", "draft")
        .eq("cubemeet_organizers.profile_id", userId),
    ]);
    if (mine.error || !mine.data || organized.error || !organized.data) return { ok: false };

    const now = Date.now();
    const thisYear = new Date(now).getFullYear();
    const rows: Row[] = [
      ...mine.data.map((row) => toListRow(row, "creator", now, thisYear)),
      ...organized.data.map((row) => toListRow(row, "organizer", now, thisYear)),
    ];
    rows.sort(compareRows);
    return { ok: true, items: rows.map((row) => row.item) };
  } catch {
    return { ok: false };
  }
}

// Loads the list each time the screen comes into focus (so a new draft or a published Cubemeet
// shows when the person comes back). The old list stays on screen while it reloads. `retry` shows
// the loading state again. `removeLocal` drops a row after a successful delete.
export function useMyCubemeets(signedIn: boolean) {
  const [state, setState] = useState<ListState>({ kind: "loading" });

  const load = useCallback((isCancelled: () => boolean) => {
    fetchMyCubemeets().then((result) => {
      if (isCancelled()) return;
      setState(result.ok ? { kind: "ready", items: result.items } : { kind: "error" });
    });
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!signedIn) return undefined;
      let cancelled = false;
      load(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [signedIn, load]),
  );

  const retry = useCallback(() => {
    setState({ kind: "loading" });
    load(() => false);
  }, [load]);

  const removeLocal = useCallback((id: string) => {
    setState((current) =>
      current.kind === "ready"
        ? { kind: "ready", items: current.items.filter((item) => item.id !== id) }
        : current,
    );
  }, []);

  // Signed out: nothing to load, so show an empty list rather than a spinner that never ends.
  const shown: ListState = signedIn ? state : { kind: "ready", items: [] };
  return { state: shown, retry, removeLocal };
}
