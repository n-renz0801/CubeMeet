import { supabase } from "@/lib/supabase";

// Database access for registering for a whole Cubemeet (Phase 6 slice 6a). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9. Picking events: my-events-api.ts.

export type RegistrationState = "open" | "full" | "closed" | "deadline_passed" | "concluded";

const STATES: RegistrationState[] = ["open", "full", "closed", "deadline_passed", "concluded"];

// The manual switch: "closed" was closed by hand, "open" was reopened by hand after the deadline,
// null follows the rules.
export type ManualOverride = "open" | "closed";

// How registration stands now, as the server clock decides.
export type Registration = {
  participantCount: number;
  // Null means no limit.
  capacity: number | null;
  // An ISO time, or null when there is no deadline.
  deadline: string | null;
  // True when the deadline is already behind us (an organizer may have reopened registration by
  // hand, and then "Closes ..." would mislead).
  deadlineInPast: boolean;
  isRegistered: boolean;
  registeredAt: string | null;
  state: RegistrationState;
  // True for the creator and the organizers of an Upcoming or Ongoing Cubemeet: they may change the
  // registration settings.
  canManage: boolean;
  manualOverride: ManualOverride | null;
};

// Someone who is in can't change events while registration is closed. A full Cubemeet is not closed,
// unless its deadline passed too (and nobody reopened it by hand).
export function eventsLocked({ state, deadlineInPast, manualOverride }: Registration): boolean {
  return (
    state === "closed" ||
    state === "deadline_passed" ||
    (state === "full" && deadlineInPast && manualOverride !== "open")
  );
}

export type FetchRegistrationResult = { ok: true; registration: Registration } | { ok: false };

// The generated types mark every column of get_registration as non-null, but capacity, deadline
// and my_registered_at can be null. Same shape with null allowed.
type RegistrationRow = {
  capacity: number | null;
  deadline: string | null;
  is_registered: boolean;
  my_registered_at: string | null;
  participant_count: number;
  state: string;
  can_manage: boolean;
  manual_override: string | null;
};

function toOverride(value: string | null): ManualOverride | null {
  return value === "open" || value === "closed" ? value : null;
}

function toState(value: string): RegistrationState | null {
  return STATES.find((state) => state === value) ?? null;
}

export async function fetchRegistration(cubemeetId: string): Promise<FetchRegistrationResult> {
  try {
    const { data, error } = await supabase.rpc("get_registration", {
      p_cubemeet_id: cubemeetId,
    });
    if (error || !data) return { ok: false };
    const row = (data as RegistrationRow[])[0];
    if (!row) return { ok: false };
    const state = toState(row.state);
    if (!state) return { ok: false };
    return {
      ok: true,
      registration: {
        participantCount: row.participant_count,
        capacity: row.capacity,
        deadline: row.deadline,
        deadlineInPast: row.deadline !== null && Date.parse(row.deadline) < Date.now(),
        isRegistered: row.is_registered,
        registeredAt: row.my_registered_at,
        state,
        canManage: row.can_manage === true,
        manualOverride: toOverride(row.manual_override),
      },
    };
  } catch {
    return { ok: false };
  }
}

// ---- Register and withdraw ----

// `stale: true` means the page was out of date (registration filled up, closed or the Cubemeet
// changed), so the caller should read the state again.
export type RegistrationActionResult =
  { ok: true } | { ok: false; message: string; stale: boolean };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const REGISTER_FAILED_MESSAGE = "Couldn\u2019t count you in. Check your connection and try again.";
const WITHDRAW_FAILED_MESSAGE = "Couldn\u2019t withdraw. Check your connection and try again.";
const FULL_MESSAGE = "It just filled up.";
const CLOSED_MESSAGE = "Registration is closed.";
const UNAVAILABLE_MESSAGE = "This Cubemeet has changed. Go back and open it again.";

function fail(message: string, stale = false): RegistrationActionResult {
  return { ok: false, message, stale };
}

// The database functions raise errors whose message text is the code.
export async function registerForCubemeet(
  cubemeetId: string,
  eventCodes: string[] = [],
): Promise<RegistrationActionResult> {
  try {
    const { error } = await supabase.rpc("register_for_cubemeet", {
      p_cubemeet_id: cubemeetId,
      p_event_codes: eventCodes,
    });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    // Already registered: the person got what they wanted.
    if (text.includes("already_registered")) return { ok: true };
    if (text.includes("invalid_events")) {
      return fail("One of those events was removed. Close this and try again.", true);
    }
    if (text.includes("event_ended")) {
      return fail("One of those events has ended. Close this and try again.", true);
    }
    if (text.includes("registration_full")) return fail(FULL_MESSAGE, true);
    if (text.includes("registration_closed")) return fail(CLOSED_MESSAGE, true);
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return fail(UNAVAILABLE_MESSAGE, true);
    }
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(REGISTER_FAILED_MESSAGE);
  } catch {
    return fail(REGISTER_FAILED_MESSAGE);
  }
}

export async function withdrawFromCubemeet(cubemeetId: string): Promise<RegistrationActionResult> {
  try {
    const { error } = await supabase.rpc("withdraw_from_cubemeet", { p_cubemeet_id: cubemeetId });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    // Not registered any more: the person got what they wanted.
    if (text.includes("not_registered")) return { ok: true };
    if (text.includes("invalid_status") || text.includes("cubemeet_not_found")) {
      return fail(UNAVAILABLE_MESSAGE, true);
    }
    if (text.includes("not_signed_in")) return fail(SESSION_MESSAGE);
    return fail(WITHDRAW_FAILED_MESSAGE);
  } catch {
    return fail(WITHDRAW_FAILED_MESSAGE);
  }
}
