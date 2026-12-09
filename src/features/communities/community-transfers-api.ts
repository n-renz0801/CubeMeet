import { supabase } from "@/lib/supabase";

import type { MembershipResult } from "./community-membership-api";

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const NOT_FOUND_MESSAGE = "This community no longer exists.";
export const TRANSFER_RESPOND_FAILED_MESSAGE =
  "Couldn\u2019t answer the request. Check your connection and try again.";
export const TRANSFER_START_FAILED_MESSAGE =
  "Couldn\u2019t send the request. Check your connection and try again.";
export const TRANSFER_WITHDRAW_FAILED_MESSAGE =
  "Couldn\u2019t withdraw the request. Check your connection and try again.";

// These codes mean the request is not open any more (the owner withdrew it, or the community
// changed since it was sent). They count as success: the page reloads and shows the real state,
// without the card.
const NOT_OPEN_ANY_MORE = ["no_pending_transfer", "transfer_outdated"];

// The database functions raise errors whose message text is the code (SQLSTATE P0001).
function mapError(error: { message?: string | null }, fallback: string): MembershipResult {
  const text = error.message ?? "";
  if (NOT_OPEN_ANY_MORE.some((code) => text.includes(code))) return { ok: true };
  if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
  if (text.includes("community_not_found")) {
    return { ok: false, message: NOT_FOUND_MESSAGE };
  }
  return { ok: false, message: fallback };
}

// The person who was offered ownership accepts or declines (the function takes no user id: it uses
// the signed-in person). Accepting makes them the owner.
export async function respondToOwnershipTransfer(
  communityId: string,
  accept: boolean,
): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("respond_to_ownership_transfer", {
      p_community_id: communityId,
      p_accept: accept,
    });
    return error ? mapError(error, TRANSFER_RESPOND_FAILED_MESSAGE) : { ok: true };
  } catch {
    return { ok: false, message: TRANSFER_RESPOND_FAILED_MESSAGE };
  }
}

// Owner only: offers ownership to one person (any registered user). `leaveAfter` says whether the
// owner is removed from the community once the person accepts. Nothing changes until then.
// `transfer_pending` is NOT treated as success: the open request may be for someone else.
export async function startOwnershipTransfer(
  communityId: string,
  toUserId: string,
  leaveAfter: boolean,
): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("start_ownership_transfer", {
      p_community_id: communityId,
      p_user_id: toUserId,
      p_leave_after: leaveAfter,
    });
    if (!error) return { ok: true };

    const text = error.message ?? "";
    if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
    if (text.includes("community_not_found")) return { ok: false, message: NOT_FOUND_MESSAGE };
    if (text.includes("not_owner")) {
      return { ok: false, message: "Only the owner can transfer ownership." };
    }
    if (text.includes("cannot_transfer_to_self")) {
      return { ok: false, message: "You are already the owner." };
    }
    if (text.includes("user_not_found")) {
      return { ok: false, message: "That person\u2019s account is no longer available." };
    }
    if (text.includes("transfer_pending")) {
      return {
        ok: false,
        message: "A request is already waiting for an answer. Withdraw it first.",
      };
    }
    return { ok: false, message: TRANSFER_START_FAILED_MESSAGE };
  } catch {
    return { ok: false, message: TRANSFER_START_FAILED_MESSAGE };
  }
}

// Owner only: withdraws the open ownership request of the community. A request that is already
// gone counts as success (the person answered a moment ago, or it was withdrawn).
export async function withdrawOwnershipTransfer(communityId: string): Promise<MembershipResult> {
  try {
    const { error } = await supabase.rpc("withdraw_ownership_transfer", {
      p_community_id: communityId,
    });
    if (!error) return { ok: true };

    const text = error.message ?? "";
    if (text.includes("no_pending_transfer")) return { ok: true };
    if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
    if (text.includes("community_not_found")) return { ok: false, message: NOT_FOUND_MESSAGE };
    if (text.includes("not_owner")) {
      return { ok: false, message: "Only the owner can withdraw this request." };
    }
    return { ok: false, message: TRANSFER_WITHDRAW_FAILED_MESSAGE };
  } catch {
    return { ok: false, message: TRANSFER_WITHDRAW_FAILED_MESSAGE };
  }
}

// The person an open ownership request was sent to. `person` is null when that account is deleted
// (the row then shows "Someone").
export type PendingTransfer = {
  toUserId: string;
  person: { displayName: string; username: string | null; avatarPath: string | null } | null;
};

export type LoadPendingTransferResult =
  { ok: true; transfer: PendingTransfer | null } | { ok: false };

// Reads the open ownership request of a community (at most one: a unique index in the database).
// Row level security lets the two people involved read it. The person's profile is a second query.
export async function loadPendingTransfer(communityId: string): Promise<LoadPendingTransferResult> {
  try {
    const row = await supabase
      .from("community_ownership_transfers")
      .select("to_user_id")
      .eq("community_id", communityId)
      .eq("status", "pending")
      .maybeSingle();
    if (row.error) return { ok: false };
    if (!row.data) return { ok: true, transfer: null };

    const profile = await supabase
      .from("profiles")
      .select("display_name, username, avatar_path")
      .eq("id", row.data.to_user_id)
      .is("deleted_at", null)
      .maybeSingle();
    if (profile.error) return { ok: false };

    return {
      ok: true,
      transfer: {
        toUserId: row.data.to_user_id,
        person: profile.data
          ? {
              displayName: profile.data.display_name,
              username: profile.data.username,
              avatarPath: profile.data.avatar_path,
            }
          : null,
      },
    };
  } catch {
    return { ok: false };
  }
}
