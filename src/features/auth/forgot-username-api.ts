import { supabase } from "@/lib/supabase";

export type RequestUsernameFailure = "network" | "server";

export type RequestUsernameResult = { ok: true } | { ok: false; reason: RequestUsernameFailure };

export const REQUEST_USERNAME_FAILURE_MESSAGES: Record<RequestUsernameFailure, string> = {
  network: "Can't reach CubeMeet. Check your connection and try again.",
  server: "We couldn't send the request. Try again in a moment.",
};

// Asks the account-email function to email the username to this address, if a confirmed account
// uses it. The function answers the same way in every case, so a success here says nothing about
// whether an account exists. Only a lost connection or a server failure is reported, because
// neither reveals anything about the address.
export async function requestUsernameEmail(email: string): Promise<RequestUsernameResult> {
  try {
    const { error } = await supabase.functions.invoke("account-email", {
      body: { email, kind: "forgot_username" },
    });
    if (!error) return { ok: true };
    if (error.name === "FunctionsFetchError") return { ok: false, reason: "network" };
    return { ok: false, reason: "server" };
  } catch {
    return { ok: false, reason: "network" };
  }
}
