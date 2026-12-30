import { supabase } from "@/lib/supabase";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// How the signed-in person stands with the person being viewed.
export type Relationship = "none" | "request_sent" | "request_received" | "friends";

export type FriendPreview = {
  id: string;
  displayName: string;
  username: string | null;
  avatarPath: string | null;
};

export type PersonData = {
  profile: FriendPreview & { bio: string | null };
  relationship: Relationship;
  // All accepted friends of the viewed person.
  friendCount: number;
  // Their three most recently accepted friends (the profile shows only these).
  friends: FriendPreview[];
};

export type PersonResult =
  { kind: "ok"; data: PersonData } | { kind: "not_found" } | { kind: "error" };

type ProfileRow = {
  id: string;
  display_name: string;
  username: string | null;
  bio: string | null;
  avatar_path: string | null;
};

const PROFILE_COLUMNS = "id, display_name, username, bio, avatar_path";

function toPreview(row: ProfileRow): FriendPreview {
  return {
    id: row.id,
    displayName: row.display_name,
    username: row.username,
    avatarPath: row.avatar_path,
  };
}

// Loads the profile of a person, how the signed-in person stands with them, their friend count
// and their three newest friends. Row level security shows every logged-in user the profile and
// the accepted friendships, and only the two people involved see a pending request. A missing or
// deleted person comes back as "not_found"; any failed query comes back as "error".
export async function fetchPerson(myId: string, personId: string): Promise<PersonResult> {
  if (!UUID.test(personId) || !UUID.test(myId)) return { kind: "not_found" };

  // Both ids are checked as UUIDs above, so they are safe to put in the filter strings.
  const pairFilter =
    "and(requester_id.eq." +
    myId +
    ",addressee_id.eq." +
    personId +
    "),and(requester_id.eq." +
    personId +
    ",addressee_id.eq." +
    myId +
    ")";
  const personFilter = "requester_id.eq." + personId + ",addressee_id.eq." + personId;

  const [profile, pair, count, recent] = await Promise.all([
    supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", personId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("friendships")
      .select("requester_id, addressee_id, status")
      .or(pairFilter)
      .maybeSingle(),
    supabase
      .from("friendships")
      .select("id", { count: "exact", head: true })
      .eq("status", "accepted")
      .or(personFilter),
    supabase
      .from("friendships")
      .select("requester_id, addressee_id")
      .eq("status", "accepted")
      .or(personFilter)
      .order("accepted_at", { ascending: false })
      .limit(3),
  ]);

  if (profile.error || pair.error || count.error || recent.error || count.count === null) {
    return { kind: "error" };
  }
  if (!profile.data) return { kind: "not_found" };

  let relationship: Relationship = "none";
  if (pair.data) {
    if (pair.data.status === "accepted") relationship = "friends";
    else relationship = pair.data.requester_id === myId ? "request_sent" : "request_received";
  }

  const friendIds = (recent.data ?? []).map((row) =>
    row.requester_id === personId ? row.addressee_id : row.requester_id,
  );
  let friends: FriendPreview[] = [];
  if (friendIds.length > 0) {
    const friendProfiles = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .in("id", friendIds)
      .is("deleted_at", null);
    if (friendProfiles.error) return { kind: "error" };
    const byId = new Map((friendProfiles.data ?? []).map((row) => [row.id, toPreview(row)]));
    friends = friendIds.flatMap((id) => {
      const found = byId.get(id);
      return found ? [found] : [];
    });
  }

  return {
    kind: "ok",
    data: {
      profile: { ...toPreview(profile.data), bio: profile.data.bio },
      relationship,
      friendCount: count.count,
      friends,
    },
  };
}

export type FriendAction = "send" | "accept" | "decline" | "cancel" | "unfriend";
export type ActionResult = { ok: true } | { ok: false; message: string };

const GENERIC_FAILED = "Couldn\u2019t update. Try again.";

// Error codes of the friend functions (see the decisions file). The three "soft" codes mean the
// state already is what the person wanted or has changed meanwhile: the screen reloads and shows
// the real state, so they count as success.
const SOFT_CODES = ["already_friends", "already_requested", "incoming_request_exists"];
const MESSAGES: Record<string, string> = {
  too_many_pending: "You have too many pending requests. Cancel one first.",
  user_not_found: "This person isn\u2019t available.",
  cannot_friend_self: "You can\u2019t add yourself.",
  not_signed_in: "Log in to do that.",
  no_pending_request: "That request is no longer there.",
  not_a_friend: "You\u2019re no longer friends.",
};

async function callAction(
  action: FriendAction,
  personId: string,
): Promise<{ message: string } | null> {
  switch (action) {
    case "send": {
      const { error } = await supabase.rpc("send_friend_request", { p_user_id: personId });
      return error;
    }
    case "accept": {
      const { error } = await supabase.rpc("respond_to_friend_request", {
        p_requester_id: personId,
        p_accept: true,
      });
      return error;
    }
    case "decline": {
      const { error } = await supabase.rpc("respond_to_friend_request", {
        p_requester_id: personId,
        p_accept: false,
      });
      return error;
    }
    case "cancel": {
      const { error } = await supabase.rpc("cancel_friend_request", { p_user_id: personId });
      return error;
    }
    case "unfriend": {
      const { error } = await supabase.rpc("remove_friend", { p_user_id: personId });
      return error;
    }
  }
}

// Runs one friend action. The function raises its error code as the message, so the code is found
// by looking for it in the message text.
export async function runFriendAction(
  action: FriendAction,
  personId: string,
): Promise<ActionResult> {
  try {
    const error = await callAction(action, personId);
    if (!error) return { ok: true };
    const text = error.message ?? "";
    if (SOFT_CODES.some((code) => text.includes(code))) return { ok: true };
    const code = Object.keys(MESSAGES).find((known) => text.includes(known));
    return { ok: false, message: code ? MESSAGES[code] : GENERIC_FAILED };
  } catch {
    return { ok: false, message: GENERIC_FAILED };
  }
}
