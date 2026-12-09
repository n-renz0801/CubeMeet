import { supabase } from "@/lib/supabase";

import type { MembershipResult } from "./community-membership-api";

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
export const TRANSFER_RESPOND_FAILED_MESSAGE =
  "Couldn\u2019t answer the request. Check your connection and try again.";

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
    return { ok: false, message: "This community no longer exists." };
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
