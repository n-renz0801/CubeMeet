import { supabase } from "@/lib/supabase";

import type { OrganizerPerson } from "./organizers-api";

// Database access for the ownership offers of a Cubemeet (screen 16). The rules are in
// docs/DECISIONS_AND_OPEN_ITEMS.md, section 9, "Screen 16 database rules", and PRD 5.4.

// The pending offer of a Cubemeet, seen by the creator (who sent it).
export type PendingOffer = { to: OrganizerPerson; sentAt: string };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const PENDING_MESSAGE = "This Cubemeet already has a pending offer.";
const CONCLUDED_MESSAGE = "Ownership can\u2019t be transferred after this Cubemeet is concluded.";
const USER_GONE_MESSAGE = "This person can no longer receive the offer.";
const CUBEMEET_GONE_MESSAGE = "This Cubemeet is no longer available. Go back and check it.";
export const SEND_FAILED_MESSAGE = "Couldn\u2019t send the offer. Try again.";

// ---- Reading the pending offer ----

export type PendingOfferResult = { ok: true; offer: PendingOffer | null } | { ok: false };

// The pending offer of this Cubemeet, or null when there is none. Row level security shows an
// offer only to the two people involved.
export async function fetchPendingOffer(cubemeetId: string): Promise<PendingOfferResult> {
  try {
    const { data, error } = await supabase
      .from("cubemeet_ownership_offers")
      .select(
        "created_at, to_user_id, to:profiles!cubemeet_ownership_offers_to_user_id_fkey(id, display_name, username, avatar_path)",
      )
      .eq("cubemeet_id", cubemeetId)
      .eq("status", "pending")
      .maybeSingle();
    if (error) return { ok: false };
    if (!data) return { ok: true, offer: null };

    return {
      ok: true,
      offer: {
        sentAt: data.created_at,
        to: data.to
          ? {
              id: data.to.id,
              name: data.to.display_name,
              username: data.to.username ?? "",
              avatarPath: data.to.avatar_path,
            }
          : { id: data.to_user_id, name: "Deleted User", username: "", avatarPath: null },
      },
    };
  } catch {
    return { ok: false };
  }
}

// ---- Sending, withdrawing and answering ----

export type SendOfferResult = { ok: true } | { ok: false; message: string };

export async function sendOffer(cubemeetId: string, userId: string): Promise<SendOfferResult> {
  try {
    const { error } = await supabase.rpc("offer_cubemeet_ownership", {
      p_cubemeet_id: cubemeetId,
      p_user_id: userId,
    });
    if (!error) return { ok: true };

    const text = error.message ?? "";
    if (text.includes("offer_pending")) return { ok: false, message: PENDING_MESSAGE };
    if (text.includes("invalid_status")) return { ok: false, message: CONCLUDED_MESSAGE };
    if (text.includes("user_not_found")) return { ok: false, message: USER_GONE_MESSAGE };
    if (text.includes("cubemeet_not_found")) return { ok: false, message: CUBEMEET_GONE_MESSAGE };
    if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
    return { ok: false, message: SEND_FAILED_MESSAGE };
  } catch {
    return { ok: false, message: SEND_FAILED_MESSAGE };
  }
}

// ok: true means no offer is pending any more (withdrawn now, or already closed).
export type WithdrawOfferResult = { ok: true } | { ok: false };

export async function withdrawOffer(cubemeetId: string): Promise<WithdrawOfferResult> {
  try {
    const { error } = await supabase.rpc("withdraw_cubemeet_offer", {
      p_cubemeet_id: cubemeetId,
    });
    if (!error) return { ok: true };
    if ((error.message ?? "").includes("no_pending_offer")) return { ok: true };
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

// `closed` is true when the offer is no longer pending (withdrawn, cancelled or already
// answered), so the caller can refresh the row instead of offering a retry.
export type RespondOfferResult = { ok: true } | { ok: false; closed: boolean };

export async function respondToOffer(
  cubemeetId: string,
  accept: boolean,
): Promise<RespondOfferResult> {
  try {
    const { error } = await supabase.rpc("respond_to_cubemeet_offer", {
      p_cubemeet_id: cubemeetId,
      p_accept: accept,
    });
    if (!error) return { ok: true };
    const text = error.message ?? "";
    const closed =
      text.includes("no_pending_offer") ||
      text.includes("offer_outdated") ||
      text.includes("cubemeet_not_found");
    return { ok: false, closed };
  } catch {
    return { ok: false, closed: false };
  }
}
