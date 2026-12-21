import { supabase } from "@/lib/supabase";

// Database access for the events of a Cubemeet (Phase 7 slice 7a). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9 (bullet "Phase 7 slice 7a events"): each event once
// per Cubemeet, shown in catalog order; the creator and organizers of an Upcoming or Ongoing
// Cubemeet add and remove; an inactive event cannot be added but can still be removed.

// One event on a Cubemeet, in catalog order.
export type CubemeetEvent = {
  code: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  // Ended events have locked rounds, and nobody can newly join or drop them.
  isEnded: boolean;
};

// One event of the catalog that can be added (active events only).
export type CatalogEvent = {
  code: string;
  name: string;
  sortOrder: number;
};

export type EventsResult = { ok: true; items: CubemeetEvent[] } | { ok: false };
export type CatalogResult = { ok: true; items: CatalogEvent[] } | { ok: false };

// `stale: true` means the page was out of date (the Cubemeet changed status, or the caller's rights
// changed), so the caller should read everything again.
export type ChangeEventsResult = { ok: true } | { ok: false; message: string; stale: boolean };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const ADD_FAILED_MESSAGE = "Couldn\u2019t add the events. Check your connection and try again.";
const REMOVE_FAILED_MESSAGE =
  "Couldn\u2019t remove this event. Check your connection and try again.";
const UNAVAILABLE_MESSAGE = "Events can\u2019t be changed on this Cubemeet any more.";
const INVALID_MESSAGE = "One of those events isn\u2019t available. Close this and try again.";

function fail(message: string, stale = false): ChangeEventsResult {
  return { ok: false, message, stale };
}

// The events of one Cubemeet, in catalog order. The database decides the order.
export async function fetchEvents(cubemeetId: string): Promise<EventsResult> {
  try {
    const { data, error } = await supabase.rpc("list_cubemeet_events", {
      p_cubemeet_id: cubemeetId,
    });
    if (error || !data) return { ok: false };
    return {
      ok: true,
      items: data.map((row) => ({
        code: row.code,
        name: row.name,
        sortOrder: row.sort_order,
        isActive: row.is_active,
        isEnded: row.is_ended,
      })),
    };
  } catch {
    return { ok: false };
  }
}

// The active events of the catalog, in catalog order. The sheet takes out the ones already added.
export async function fetchCatalog(): Promise<CatalogResult> {
  try {
    const { data, error } = await supabase
      .from("event_catalog")
      .select("code, name, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });
    if (error || !data) return { ok: false };
    return {
      ok: true,
      items: data.map((row) => ({ code: row.code, name: row.name, sortOrder: row.sort_order })),
    };
  } catch {
    return { ok: false };
  }
}

// The database function raises errors whose message text is the code. An event that is already
// there is ignored by the database, so a repeated add is not an error.
export async function addEvents(cubemeetId: string, codes: string[]): Promise<ChangeEventsResult> {
  try {
    const { error } = await supabase.rpc("add_cubemeet_events", {
      p_cubemeet_id: cubemeetId,
      p_codes: codes,
    });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    if (text.includes("invalid_events")) return fail(INVALID_MESSAGE);
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return fail(UNAVAILABLE_MESSAGE, true);
    }
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(ADD_FAILED_MESSAGE);
  } catch {
    return fail(ADD_FAILED_MESSAGE);
  }
}

const END_FAILED_MESSAGE = "Couldn\u2019t end this event. Check your connection and try again.";
const REOPEN_FAILED_MESSAGE =
  "Couldn\u2019t reopen this event. Check your connection and try again.";
const NOT_COMPLETED_MESSAGE = "Every round has to be completed first.";
const GONE_MESSAGE = "This event isn\u2019t on the Cubemeet any more.";

// End or reopen one event (Phase 7 slice 7d). Already in the wanted state counts as success.
export async function setEventEnded(
  cubemeetId: string,
  code: string,
  ended: boolean,
): Promise<ChangeEventsResult> {
  const fallback = ended ? END_FAILED_MESSAGE : REOPEN_FAILED_MESSAGE;
  try {
    const { error } = await supabase.rpc(ended ? "end_event" : "reopen_event", {
      p_cubemeet_id: cubemeetId,
      p_code: code,
    });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    if (text.includes("already_ended") || text.includes("event_not_ended")) return { ok: true };
    if (text.includes("rounds_not_completed") || text.includes("no_rounds")) {
      return fail(NOT_COMPLETED_MESSAGE, true);
    }
    if (text.includes("event_not_found")) return fail(GONE_MESSAGE, true);
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return fail(UNAVAILABLE_MESSAGE, true);
    }
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(fallback);
  } catch {
    return fail(fallback);
  }
}

export async function removeEvent(cubemeetId: string, code: string): Promise<ChangeEventsResult> {
  try {
    const { error } = await supabase.rpc("remove_cubemeet_event", {
      p_cubemeet_id: cubemeetId,
      p_code: code,
    });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    // Already gone (someone else removed it): the person got what they wanted, the list reloads.
    if (text.includes("event_not_found")) return { ok: true };
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return fail(UNAVAILABLE_MESSAGE, true);
    }
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(REMOVE_FAILED_MESSAGE);
  } catch {
    return fail(REMOVE_FAILED_MESSAGE);
  }
}
