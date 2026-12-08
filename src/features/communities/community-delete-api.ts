import { supabase } from "@/lib/supabase";

// ok: true means the community is gone, or already was.
export type DeleteResult = { ok: true } | { ok: false; message: string };

const SESSION_MESSAGE = "Your session ended. Log in again and try once more.";
const NOT_OWNER_MESSAGE = "Only the owner can delete this community.";
export const DELETE_FAILED_MESSAGE =
  "Couldn\u2019t delete the community. Check your connection and try again.";

// Owner only. The database removes the community and all its members. A community that no
// longer exists counts as success (a second tap, or it was deleted a moment ago): the person
// wanted it gone and it is.
export async function deleteCommunity(communityId: string): Promise<DeleteResult> {
  try {
    const { error } = await supabase.rpc("delete_community", { p_community_id: communityId });
    if (!error) return { ok: true };

    const text = error.message ?? "";
    if (text.includes("community_not_found")) return { ok: true };
    if (text.includes("not_signed_in")) return { ok: false, message: SESSION_MESSAGE };
    if (text.includes("not_owner")) return { ok: false, message: NOT_OWNER_MESSAGE };
    return { ok: false, message: DELETE_FAILED_MESSAGE };
  } catch {
    return { ok: false, message: DELETE_FAILED_MESSAGE };
  }
}
