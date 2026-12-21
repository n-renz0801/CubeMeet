import { supabase } from "@/lib/supabase";

// My own event registrations (Phase 7 slice 7c). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9.

export type MyEventsResult = { ok: true; codes: string[] } | { ok: false };

// Null means saved; otherwise the message to show.
export type SaveEventsError = string | null;

const SAVE_FAILED_MESSAGE = "Couldn\u2019t save your events. Check your connection and try again.";

export async function fetchMyEventCodes(cubemeetId: string): Promise<MyEventsResult> {
  try {
    const { data: auth } = await supabase.auth.getSession();
    const userId = auth.session?.user.id;
    if (!userId) return { ok: false };
    const { data, error } = await supabase
      .from("cubemeet_event_registrations")
      .select("event_code")
      .eq("cubemeet_id", cubemeetId)
      .eq("profile_id", userId);
    if (error || !data) return { ok: false };
    return { ok: true, codes: data.map((row) => row.event_code) };
  } catch {
    return { ok: false };
  }
}

export async function saveMyEvents(cubemeetId: string, codes: string[]): Promise<SaveEventsError> {
  try {
    const { error } = await supabase.rpc("set_my_events", {
      p_cubemeet_id: cubemeetId,
      p_event_codes: codes,
    });
    if (!error) return null;
    const text = error.message ?? "";
    if (text.includes("event_ended")) return "An event has ended. Close this and try again.";
    if (text.includes("registration_closed")) return "Registration is closed.";
    if (text.includes("invalid_events")) {
      return "One of those events was removed. Close this and try again.";
    }
    if (text.includes("not_registered")) return "You\u2019re no longer registered.";
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return "Events can\u2019t be changed on this Cubemeet any more.";
    }
    if (text.includes("not_signed_in"))
      return "Your session ended. Log in again and try once more.";
    return SAVE_FAILED_MESSAGE;
  } catch {
    return SAVE_FAILED_MESSAGE;
  }
}
