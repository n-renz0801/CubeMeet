import { supabase } from "@/lib/supabase";

// Database access for registering for a whole Cubemeet (Phase 6 slice 6a). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9. Picking events waits for Phase 7.

export type RegistrationState = "open" | "full" | "closed" | "deadline_passed" | "concluded";

const STATES: RegistrationState[] = ["open", "full", "closed", "deadline_passed", "concluded"];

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
};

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
};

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
const REGISTER_FAILED_MESSAGE = "Couldn\u2019t register. Check your connection and try again.";
const WITHDRAW_FAILED_MESSAGE = "Couldn\u2019t withdraw. Check your connection and try again.";
const FULL_MESSAGE = "Registration just filled up.";
const CLOSED_MESSAGE = "Registration is closed.";
const UNAVAILABLE_MESSAGE = "This Cubemeet is no longer open for registration.";

function fail(message: string, stale = false): RegistrationActionResult {
  return { ok: false, message, stale };
}

// The database functions raise errors whose message text is the code.
export async function registerForCubemeet(cubemeetId: string): Promise<RegistrationActionResult> {
  try {
    const { error } = await supabase.rpc("register_for_cubemeet", { p_cubemeet_id: cubemeetId });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    // Already registered: the person got what they wanted.
    if (text.includes("already_registered")) return { ok: true };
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
