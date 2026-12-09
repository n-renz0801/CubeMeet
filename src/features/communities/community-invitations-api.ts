import { supabase } from "@/lib/supabase";

import type { MembershipResult } from "./community-membership-api";
import type { PersonRow } from "./community-people-api";

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
export const INVITE_FAILED_MESSAGE =
  "Couldn\u2019t send the invitation. Check your connection and try again.";
export const WITHDRAW_FAILED_MESSAGE =
  "Couldn\u2019t withdraw the invitation. Check your connection and try again.";
export const RESPOND_FAILED_MESSAGE =
  "Couldn\u2019t answer the invitation. Check your connection and try again.";

// These codes mean the person is already where the caller wanted them (a second tap, the person
// answered a moment ago, or the owner withdrew the invitation). They count as success: the
// screen reloads and shows the real state afterwards.
const ALREADY_THERE = ["already_member", "already_invited", "no_pending_invitation"];

// The database functions raise errors whose message text is the code (SQLSTATE P0001).
function mapError(error: { message?: string | null }, fallback: string): MembershipResult {
  const text = error.message ?? "";
  if (ALREADY_THERE.some((code) => text.includes(code))) return { ok: true };
  if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
  if (text.includes("cannot_invite_self")) {
    return { ok: false, message: "You can\u2019t invite yourself." };
  }
  if (text.includes("community_not_found")) {
    return { ok: false, message: "This community no longer exists." };
  }
  if (text.includes("not_owner")) return { ok: false, message: "Only the owner can do this." };
  if (text.includes("user_not_found")) {
    return { ok: false, message: "That person\u2019s account is no longer available." };
  }
  if (text.includes("has_pending_request")) {
    return { ok: false, message: "They already asked to join. Accept their request instead." };
  }
  if (text.includes("too_many_pending")) {
    return {
      ok: false,
      message: "You have 100 open invitations. Withdraw some before inviting more people.",
    };
  }
  return { ok: false, message: fallback };
}

// Owner only: invites one person to the community.
export async function inviteToCommunity(
  communityId: string,
  userId: string,
): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("invite_to_community", {
      p_community_id: communityId,
      p_user_id: userId,
    });
    return error ? mapError(error, INVITE_FAILED_MESSAGE) : { ok: true };
  } catch {
    return { ok: false, message: INVITE_FAILED_MESSAGE };
  }
}

// Owner only: withdraws one pending invitation.
export async function withdrawCommunityInvitation(
  communityId: string,
  userId: string,
): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("withdraw_community_invitation", {
      p_community_id: communityId,
      p_user_id: userId,
    });
    return error ? mapError(error, WITHDRAW_FAILED_MESSAGE) : { ok: true };
  } catch {
    return { ok: false, message: WITHDRAW_FAILED_MESSAGE };
  }
}

// The invited person accepts or declines their own invitation (the function takes no user id: it
// uses the signed-in person). Accepting makes them a member.
export async function respondToCommunityInvitation(
  communityId: string,
  accept: boolean,
): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("respond_to_community_invitation", {
      p_community_id: communityId,
      p_accept: accept,
    });
    return error ? mapError(error, RESPOND_FAILED_MESSAGE) : { ok: true };
  } catch {
    return { ok: false, message: RESPOND_FAILED_MESSAGE };
  }
}

export type LoadInvitationsResult = { ok: true; invited: PersonRow[] } | { ok: false };

// The people with a pending invitation to this community, oldest first. Row level security lets
// the owner read them. The table has two links to `profiles`, so the profiles are fetched in a
// second query. A person whose account is deleted, or who has no username, is skipped.
export async function loadPendingInvitations(communityId: string): Promise<LoadInvitationsResult> {
  try {
    const rows = await supabase
      .from("community_invitations")
      .select("invitee_id")
      .eq("community_id", communityId)
      .eq("status", "pending")
      .order("created_at", { ascending: true });
    if (rows.error) return { ok: false };

    const ids = (rows.data ?? []).map((row) => row.invitee_id);
    if (ids.length === 0) return { ok: true, invited: [] };

    const profiles = await supabase
      .from("profiles")
      .select("id, display_name, username, avatar_path")
      .in("id", ids)
      .is("deleted_at", null);
    if (profiles.error) return { ok: false };

    const byId = new Map((profiles.data ?? []).map((profile) => [profile.id, profile]));
    const invited: PersonRow[] = [];
    for (const id of ids) {
      const profile = byId.get(id);
      if (!profile || !profile.username) continue;
      invited.push({
        userId: id,
        displayName: profile.display_name,
        username: profile.username,
        avatarPath: profile.avatar_path,
      });
    }
    return { ok: true, invited };
  } catch {
    return { ok: false };
  }
}
