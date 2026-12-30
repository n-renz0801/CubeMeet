import { supabase } from "@/lib/supabase";

import { parseHm, parseYmd } from "./cubemeets-api";
import { buildDateLabel } from "./date-labels";
import type { DatesValue } from "./dates-model";
import { toKind, type CubemeetKind } from "./kind";
import { DEFAULT_LOCATION, type LocationValue } from "./location-sheet";

// Every Cubemeet that is not a draft, behind the Cubemeets tab, the search and the community pages. One
// database call: live first, then coming up soonest first, then finished newest first, with optional
// filters, a search in name and place, and paging. The database decides the order. Someone without an
// account reads the same list through a function of its own, without people and numbers.

export type ListedStatus = "upcoming" | "ongoing" | "concluded";

export type ListedCubemeet = {
  id: string;
  name: string;
  status: ListedStatus;
  kind: CubemeetKind;
  // By its own switch or because its community is.
  isPrivate: boolean;
  // The Cubemeet's own time, no zone shown. Null when there is no start date.
  dateLabel: string | null;
  dates: DatesValue;
  // Only the type, the venue and the address; the rest is on the page of the Cubemeet.
  location: LocationValue;
  // All its events in catalog order (codes and display names, same order).
  eventCodes: string[];
  eventNames: string[];
  // Everyone who joined. Null without an account.
  goingCount: number | null;
  // Null means no limit.
  capacity: number | null;
  isIn: boolean;
  organizes: boolean;
  // Joining is possible now.
  canJoin: boolean;
};

export const LIST_PAGE_SIZE = 20;
// The database returns 50 rows at most, and one row more than asked says whether there are others.
const MAX_ROWS = 49;

export type ListQuery = {
  // "coming": live and upcoming together. Null means every status.
  status: ListedStatus | "coming" | null;
  // Only what the person created, helps to run or joined.
  mine: boolean;
  communityId: string | null;
  // Already trimmed; empty means no search.
  search: string;
  // Someone without an account. `mine` and `communityId` do not work then.
  visitor?: boolean;
};

export type ListPageResult =
  { ok: true; items: ListedCubemeet[]; hasMore: boolean } | { ok: false };

// What both functions return, with null where the generated types leave it out.
type Row = {
  id: string;
  name: string;
  status: string;
  kind: string;
  location_type: string;
  venue: string | null;
  address: string | null;
  start_date: string | null;
  start_time: string | null;
  end_date: string | null;
  end_time: string | null;
  time_zone: string;
  event_codes: string[];
  event_names: string[];
  // Only with an account.
  is_private?: boolean;
  going_count?: number;
  capacity?: number | null;
  is_registered?: boolean;
  is_organizer?: boolean;
  joining?: string;
  // Only without one.
  joining_open?: boolean;
};

export function toListedStatus(value: string): ListedStatus | null {
  return value === "upcoming" || value === "ongoing" || value === "concluded" ? value : null;
}

export function datesOf(
  row: Pick<Row, "start_date" | "start_time" | "end_date" | "end_time" | "time_zone">,
): DatesValue {
  return {
    startDate: parseYmd(row.start_date),
    startTime: parseHm(row.start_time),
    endDate: parseYmd(row.end_date),
    endTime: parseHm(row.end_time),
    endEdited: true,
    tzId: row.time_zone,
  };
}

export function locationOf(row: {
  location_type: string | null;
  venue: string | null;
  address: string | null;
}): LocationValue {
  const type = row.location_type;
  return {
    ...DEFAULT_LOCATION,
    type: type === "physical" || type === "online" ? type : "none",
    venue: row.venue ?? "",
    address: row.address ?? "",
  };
}

function toItem(row: Row, thisYear: number): ListedCubemeet | null {
  const status = toListedStatus(row.status);
  if (status === null) return null;
  return {
    id: row.id,
    name: row.name,
    status,
    kind: toKind(row.kind),
    isPrivate: row.is_private === true,
    dateLabel: buildDateLabel(row, thisYear),
    dates: datesOf(row),
    location: locationOf(row),
    eventCodes: row.event_codes,
    eventNames: row.event_names,
    goingCount: row.going_count ?? null,
    capacity: row.capacity ?? null,
    isIn: row.is_registered === true,
    organizes: row.is_organizer === true,
    canJoin: row.joining === "open" || row.joining_open === true,
  };
}

// Rows from `offset` on: one page, or more to read a longer list again.
export async function fetchCubemeetsPage(
  query: ListQuery,
  offset: number,
  count = LIST_PAGE_SIZE,
): Promise<ListPageResult> {
  const size = Math.min(count, MAX_ROWS);
  const coming = query.status === "coming";
  const common = {
    p_status: query.status === null || coming ? undefined : query.status,
    p_search: query.search === "" ? undefined : query.search,
    p_limit: size + 1,
    p_offset: offset,
  };
  try {
    const { data, error } = query.visitor
      ? await supabase.rpc("list_public_cubemeets", common)
      : await supabase.rpc("list_cubemeets", {
          ...common,
          // Only sent when they are used.
          ...(query.mine ? { p_mine: true } : {}),
          ...(query.communityId ? { p_community_id: query.communityId } : {}),
        });
    if (error || !data) return { ok: false };

    // The finished ones come last, so "coming up" is everything before the first of them.
    const rows = data as Row[];
    const end = coming ? rows.findIndex((row) => row.status === "concluded") : -1;
    const wanted = end === -1 ? rows : rows.slice(0, end);
    const thisYear = new Date().getFullYear();
    return {
      ok: true,
      items: wanted
        .slice(0, size)
        .map((row) => toItem(row, thisYear))
        .filter((item) => item !== null),
      hasMore: wanted.length > size,
    };
  } catch {
    return { ok: false };
  }
}
