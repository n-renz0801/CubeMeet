import { supabase } from "@/lib/supabase";

import { buildDateLabel } from "./cubemeets-list";

// The list of every Cubemeet that is not a draft, behind the Cubemeets tab (Phase 5 slice 4).
// One database call, `list_cubemeets`: Ongoing first, then Upcoming, then Concluded, with an
// optional status filter, an optional name search and paging. The database decides the order.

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

// One page. `status` null means every status. `search` is already trimmed; an empty string means
// no search. The call asks for one row more than a page, only to know whether another exists.
export async function fetchCubemeetsPage(
  status: ListedStatus | null,
  search: string,
  offset: number,
): Promise<ListPageResult> {
  try {
    const { data, error } = await supabase.rpc("list_cubemeets", {
      p_status: status ?? undefined,
      p_search: search === "" ? undefined : search,
      p_limit: LIST_PAGE_SIZE + 1,
      p_offset: offset,
    });
    if (error || !data) return { ok: false };

    const thisYear = new Date().getFullYear();
    const items: ListedCubemeet[] = [];
    for (const row of data.slice(0, LIST_PAGE_SIZE)) {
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
    return { ok: true, items, hasMore: data.length > LIST_PAGE_SIZE };
  } catch {
    return { ok: false };
  }
}
