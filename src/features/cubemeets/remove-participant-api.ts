import { supabase } from "@/lib/supabase";

// Database access for removing a participant (Phase 6 slice 6d). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9: the creator and organizers remove plain
// participants; only the creator removes an organizer's registration; the creator is never
// removable; only the removed person is notified.

// `stale: true` means the page was out of date (the person is already gone, the Cubemeet changed or
// the caller's rights changed), so the caller should read the list again.
export type RemoveParticipantResult = { ok: true } | { ok: false; message: string; stale: boolean };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const FAILED_MESSAGE = "Couldn\u2019t remove this person. Check your connection and try again.";
const NOT_ALLOWED_MESSAGE = "You can\u2019t remove this person.";
const UNAVAILABLE_MESSAGE = "Participants can\u2019t be removed from this Cubemeet any more.";

function fail(message: string, stale = false): RemoveParticipantResult {
  return { ok: false, message, stale };
}

const EVENT_FAILED_MESSAGE =
  "Couldn\u2019t remove them from this event. Check your connection and try again.";
const GONE_MESSAGE = "This person is no longer registered.";

// Removes a participant from one event (Phase 7 slice 7c). They stay registered.
export async function removeParticipantEvent(
  cubemeetId: string,
  profileId: string,
  code: string,
): Promise<RemoveParticipantResult> {
  try {
    const { error } = await supabase.rpc("remove_participant_event", {
      p_cubemeet_id: cubemeetId,
      p_profile_id: profileId,
      p_code: code,
    });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    // Already out of the event: the person got what they wanted.
    if (text.includes("event_not_found")) return { ok: true };
    if (text.includes("not_a_participant")) return fail(GONE_MESSAGE, true);
    if (text.includes("cannot_remove_creator") || text.includes("not_allowed")) {
      return fail(NOT_ALLOWED_MESSAGE, true);
    }
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return fail(UNAVAILABLE_MESSAGE, true);
    }
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(EVENT_FAILED_MESSAGE);
  } catch {
    return fail(EVENT_FAILED_MESSAGE);
  }
}

// The database function raises errors whose message text is the code.
export async function removeParticipant(
  cubemeetId: string,
  profileId: string,
): Promise<RemoveParticipantResult> {
  try {
    const { error } = await supabase.rpc("remove_participant", {
      p_cubemeet_id: cubemeetId,
      p_profile_id: profileId,
    });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    // Already gone (they withdrew or someone else removed them): the person got what they wanted.
    if (text.includes("not_a_participant")) return { ok: true };
    if (text.includes("cannot_remove_creator") || text.includes("not_allowed")) {
      return fail(NOT_ALLOWED_MESSAGE, true);
    }
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return fail(UNAVAILABLE_MESSAGE, true);
    }
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(FAILED_MESSAGE);
  } catch {
    return fail(FAILED_MESSAGE);
  }
}
