import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";

import type { PageLoad } from "@/features/cubemeets/page-load";
import { supabase } from "@/lib/supabase";

export type DeleteAccountFailure =
  "wrong_password" | "rate_limited" | "owns_community" | "owns_cubemeet" | "network" | "server";

export type DeleteAccountResult = { ok: true } | { ok: false; reason: DeleteAccountFailure };

export const DELETE_ACCOUNT_FAILURE_MESSAGES: Record<DeleteAccountFailure, string> = {
  wrong_password: "Wrong password. Check it and try again.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  owns_community: "You still own a community. Hand it over or delete it first.",
  owns_cubemeet: "You still run a Cubemeet. Finish it, hand it over or delete it first.",
  network: "Can't reach CubeMeet. Check your connection and try again.",
  server: "We couldn't delete your account. Try again in a moment.",
};

type Named = { id: string; name: string };

// What this person has to hand over or delete first. The database checks the same when the account is
// deleted (`delete_account_data`), but names only one kind at a time.
export async function fetchBlockers(
  userId: string,
): Promise<PageLoad<{ communities: Named[]; cubemeets: Named[] }>> {
  const [communities, cubemeets] = await Promise.all([
    supabase.from("communities").select("id, name").eq("owner_id", userId).order("name"),
    supabase
      .from("cubemeets")
      .select("id, name")
      .eq("creator_id", userId)
      .in("status", ["upcoming", "ongoing"])
      .order("name"),
  ]);
  if (communities.error || cubemeets.error) return { kind: "error" };
  return {
    kind: "ready",
    communities: communities.data,
    cubemeets: cubemeets.data.map(({ id, name }) => ({ id, name: name || "Untitled" })),
  };
}

// The function answers 403 for a wrong password, 429 for too many attempts, and 409 with the
// reason when something the person owns blocks the deletion.
async function failureFromResponse(response: Response | null): Promise<DeleteAccountFailure> {
  if (response?.status === 403) return "wrong_password";
  if (response?.status === 429) return "rate_limited";
  if (response?.status === 409) {
    try {
      const body = (await response.json()) as { error?: unknown };
      if (body.error === "owns_community" || body.error === "owns_cubemeet") return body.error;
    } catch {
      return "server";
    }
  }
  return "server";
}

export async function deleteAccount(password: string): Promise<DeleteAccountResult> {
  try {
    const { error } = await supabase.functions.invoke("delete-account", {
      body: { password },
      timeout: 30000,
    });
    if (!error) return { ok: true };
    if (error instanceof FunctionsHttpError) {
      return { ok: false, reason: await failureFromResponse(error.context as Response | null) };
    }
    if (error instanceof FunctionsFetchError) return { ok: false, reason: "network" };
    return { ok: false, reason: "server" };
  } catch {
    return { ok: false, reason: "server" };
  }
}
