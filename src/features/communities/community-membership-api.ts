import { supabase } from "@/lib/supabase";

// ok: true means the person's membership is now what they asked for, or already was (see below).
export type MembershipResult = { ok: true } | { ok: false; message: string };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const NOT_FOUND_MESSAGE = "This community no longer exists.";
const OWNER_CANNOT_LEAVE_MESSAGE = "The owner can\u2019t leave their own community.";
const NOT_OWNER_MESSAGE = "Only the owner can do this.";
const CANNOT_REMOVE_OWNER_MESSAGE = "The owner can\u2019t be removed from their own community.";
export const MEMBERSHIP_FAILED_MESSAGE =
  "Couldn\u2019t update your membership. Check your connection and try again.";
export const OWNER_ACTION_FAILED_MESSAGE =
  "Couldn\u2019t update the community. Check your connection and try again.";

// These codes mean the person is already where they wanted to be (for example a second tap, or
// the owner answered a request a moment ago, or the person left before the owner removed them).
// They count as success: the screen reloads and shows the real state.
const ALREADY_THERE = ["already_member", "already_requested", "no_pending_request", "not_a_member"];

// The database functions raise errors whose message text is the code (SQLSTATE P0001).
function mapError(
  error: { message?: string | null },
  fallback: string = MEMBERSHIP_FAILED_MESSAGE,
): MembershipResult {
  const text = error.message ?? "";
  if (ALREADY_THERE.some((code) => text.includes(code))) return { ok: true };
  if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
  if (text.includes("community_not_found")) return { ok: false, message: NOT_FOUND_MESSAGE };
  if (text.includes("owner_cannot_leave")) {
    return { ok: false, message: OWNER_CANNOT_LEAVE_MESSAGE };
  }
  if (text.includes("not_owner")) return { ok: false, message: NOT_OWNER_MESSAGE };
  if (text.includes("cannot_remove_owner")) {
    return { ok: false, message: CANNOT_REMOVE_OWNER_MESSAGE };
  }
  return { ok: false, message: fallback };
}

// Joins an open community (the person becomes a member) or sends a request to an approval
// community (the person becomes pending). The detail screen reloads to show which one happened.
export async function joinCommunity(communityId: string): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("join_community", { p_community_id: communityId });
    return error ? mapError(error) : { ok: true };
  } catch {
    return { ok: false, message: MEMBERSHIP_FAILED_MESSAGE };
  }
}

export async function cancelJoinRequest(communityId: string): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("cancel_join_request", { p_community_id: communityId });
    return error ? mapError(error) : { ok: true };
  } catch {
    return { ok: false, message: MEMBERSHIP_FAILED_MESSAGE };
  }
}

export async function leaveCommunity(communityId: string): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("leave_community", { p_community_id: communityId });
    return error ? mapError(error) : { ok: true };
  } catch {
    return { ok: false, message: MEMBERSHIP_FAILED_MESSAGE };
  }
}

// Owner only: approves (approve = true) or declines (approve = false) one pending request.
export async function respondToJoinRequest(
  communityId: string,
  userId: string,
  approve: boolean,
): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("respond_to_join_request", {
      p_community_id: communityId,
      p_user_id: userId,
      p_approve: approve,
    });
    return error ? mapError(error, OWNER_ACTION_FAILED_MESSAGE) : { ok: true };
  } catch {
    return { ok: false, message: OWNER_ACTION_FAILED_MESSAGE };
  }
}

// Owner only: removes one member from the community.
export async function removeCommunityMember(
  communityId: string,
  userId: string,
): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("remove_community_member", {
      p_community_id: communityId,
      p_user_id: userId,
    });
    return error ? mapError(error, OWNER_ACTION_FAILED_MESSAGE) : { ok: true };
  } catch {
    return { ok: false, message: OWNER_ACTION_FAILED_MESSAGE };
  }
}
