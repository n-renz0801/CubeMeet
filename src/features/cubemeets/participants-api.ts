import { supabase } from "@/lib/supabase";

// The participants of a Cubemeet (Phase 6 slice 6b). One database call, `list_cubemeet_participants`:
// alphabetical by display name, with an optional search (display name or username) and paging. A
// deleted account is never listed. The database decides the order and the role of each person.

export type ParticipantRole = "creator" | "organizer" | "participant";

export type ParticipantEvent = { code: string; name: string };

export type Participant = {
  id: string;
  name: string;
  username: string;
  avatarPath: string | null;
  role: ParticipantRole;
  // The events the person entered, in catalog order.
  events: ParticipantEvent[];
};

export const PARTICIPANTS_PAGE_SIZE = 20;

// `total` is everyone listed for the Cubemeet (not narrowed by the search), for the screen title.
// It is null when the page has no rows and the number cannot be known from it (a search with no
// match, or a page past the end).
export type ParticipantsPageResult =
  { ok: true; items: Participant[]; hasMore: boolean; total: number | null } | { ok: false };

function toRole(value: string): ParticipantRole {
  return value === "creator" || value === "organizer" ? value : "participant";
}

// One page. `search` is already trimmed; an empty string means no search. The call asks for one
// row more than a page, only to know whether another page exists.
export async function fetchParticipantsPage(
  cubemeetId: string,
  search: string,
  offset: number,
  limit: number = PARTICIPANTS_PAGE_SIZE,
): Promise<ParticipantsPageResult> {
  try {
    const { data, error } = await supabase.rpc("list_cubemeet_participants", {
      p_cubemeet_id: cubemeetId,
      p_search: search === "" ? undefined : search,
      p_limit: limit + 1,
      p_offset: offset,
    });
    if (error || !data) return { ok: false };

    const items: Participant[] = data.slice(0, limit).map((row) => ({
      id: row.profile_id,
      name: row.display_name,
      username: row.username ?? "",
      avatarPath: row.avatar_path,
      role: toRole(row.role),
      events: row.event_codes.map((code, index) => ({
        code,
        name: row.event_names[index] ?? code,
      })),
    }));

    let total: number | null = null;
    if (data.length > 0) total = Number(data[0].total_count);
    else if (search === "" && offset === 0) total = 0;

    return { ok: true, items, hasMore: data.length > limit, total };
  } catch {
    return { ok: false };
  }
}

// The database gives 50 rows at most, and a page asks for one more than it shows.
const LARGEST_PAGE = 49;

// Everyone who takes part, by display name. Null when a page could not be read.
export async function fetchEveryone(cubemeetId: string): Promise<Participant[] | null> {
  const found: Participant[] = [];
  for (;;) {
    const page = await fetchParticipantsPage(cubemeetId, "", found.length, LARGEST_PAGE);
    if (!page.ok) return null;
    found.push(...page.items);
    if (!page.hasMore) return found;
  }
}
