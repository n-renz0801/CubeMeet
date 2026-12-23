import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

export type DeleteAccountFailure =
  "wrong_password" | "rate_limited" | "owns_community" | "owns_cubemeet" | "network" | "server";

export type DeleteAccountResult = { ok: true } | { ok: false; reason: DeleteAccountFailure };

export const DELETE_ACCOUNT_FAILURE_MESSAGES: Record<DeleteAccountFailure, string> = {
  wrong_password: "Wrong password. Check it and try again.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  owns_community: "You still own a community. Transfer or delete it first.",
  owns_cubemeet:
    "You created a Cubemeet that isn\u2019t concluded. Conclude, transfer or delete it first.",
  network: "Can't reach CubeMeet. Check your connection and try again.",
  server: "We couldn't delete your account. Try again in a moment.",
};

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
