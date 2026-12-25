import { supabase } from "@/lib/supabase";

import { buildDateLabel } from "./date-labels";

// The list of every Cubemeet that is not a draft, behind the Cubemeets tab (Phase 5 slice 4).
// One database call, `list_cubemeets`: Ongoing first, then Upcoming, then Concluded, with optional
// filters, a name search and paging. The database decides the order. Community pages use it too.

export type ListedStatus = "upcoming" | "ongoing" | "concluded";

export type ListedCubemeet = {
  id: string;
  name: string;
  status: ListedStatus;
  // The Cubemeet's own time, no zone shown. Null when there is no start date.
  dateLabel: string | null;
  // "In person" or "Online". Null when the location is not specified.
  placeLabel: string | null;
  communityName: string | null;
  // All events of the Cubemeet in catalog order (codes and display names, same order), and how
  // many there are. The card shows the first five.
  eventCodes: string[];
  eventNames: string[];
  eventCount: number;
  // Everyone registered, the same number as the Registration card.
  goingCount: number;
};

export const LIST_PAGE_SIZE = 20;
// The database returns 50 rows at most, and one row more than asked says whether there are others.
const MAX_ROWS = 49;

export type ListQuery = {
  // Null means every status.
  status: ListedStatus | null;
  // Only what the person created, helps to run or is registered for.
  mine: boolean;
  communityId: string | null;
  // Already trimmed; empty means no search.
  search: string;
};

export type ListPageResult =
  { ok: true; items: ListedCubemeet[]; hasMore: boolean } | { ok: false };

function toListedStatus(value: string): ListedStatus | null {
  return value === "upcoming" || value === "ongoing" || value === "concluded" ? value : null;
}

function placeLabelOf(locationType: string): string | null {
  if (locationType === "physical") return "In person";
  if (locationType === "online") return "Online";
  return null;
}

// Rows from `offset` on: one page, or more to read a longer list again.
export async function fetchCubemeetsPage(
  query: ListQuery,
  offset: number,
  count = LIST_PAGE_SIZE,
): Promise<ListPageResult> {
  const size = Math.min(count, MAX_ROWS);
  try {
    const { data, error } = await supabase.rpc("list_cubemeets", {
      p_status: query.status ?? undefined,
      p_search: query.search === "" ? undefined : query.search,
      p_limit: size + 1,
      p_offset: offset,
      // Only sent when they are used.
      ...(query.mine ? { p_mine: true } : {}),
      ...(query.communityId ? { p_community_id: query.communityId } : {}),
    });
    if (error || !data) return { ok: false };

    const thisYear = new Date().getFullYear();
    const items: ListedCubemeet[] = [];
    for (const row of data.slice(0, size)) {
      const rowStatus = toListedStatus(row.status);
      if (rowStatus === null) continue;
      items.push({
        id: row.id,
        name: row.name,
        status: rowStatus,
        dateLabel: buildDateLabel(row, thisYear),
        placeLabel: placeLabelOf(row.location_type),
        communityName: row.community_name,
        eventCodes: row.event_codes,
        eventNames: row.event_names,
        eventCount: row.event_count,
        goingCount: row.going_count,
      });
    }
    return { ok: true, items, hasMore: data.length > size };
  } catch {
    return { ok: false };
  }
}
