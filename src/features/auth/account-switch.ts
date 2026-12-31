import { createClient, isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";

import {
  forgetAccount,
  listAccounts,
  markNeedsLogin,
  readTokens,
  rememberSession,
} from "@/features/auth/account-store";
import { leavePush, stayWithPush } from "@/features/notifications/push";
import { supabase } from "@/lib/supabase";

export type SwitchResult = "ok" | "needs_login" | "failed";

export const SWITCH_FAILED_MESSAGE =
  "Couldn't switch accounts. Check your connection and try again.";

// A temporary client that keeps its session in memory only. A saved session is tested here
// first: on the main client, a revoked session can sign out the CURRENT account.
function createProbe() {
  return createClient(
    process.env.EXPO_PUBLIC_SUPABASE_URL!,
    process.env.EXPO_PUBLIC_SUPABASE_KEY!,
    {
      auth: {
        storageKey: "cubemeet-switch-probe",
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}

// A lost connection or a busy server says nothing about whether the session still works.
function isTemporary(error: AuthError): boolean {
  const status = error.status ?? 0;
  return isAuthRetryableFetchError(error) || status === 429 || status >= 500;
}

let switching = false;

export async function switchAccount(userId: string): Promise<SwitchResult> {
  if (switching) return "failed";
  switching = true;
  try {
    const { data: current } = await supabase.auth.getSession();
    if (current.session) {
      if (current.session.user.id === userId) return "ok";
      await rememberSession(current.session);
    }

    const tokens = await readTokens(userId);
    if (!tokens) {
      await markNeedsLogin(userId);
      return "needs_login";
    }

    const { data, error } = await createProbe().auth.setSession(tokens);
    if (error) {
      if (isTemporary(error)) return "failed";
      await markNeedsLogin(userId);
      return "needs_login";
    }
    if (!data.session) return "failed";

    // The test may have refreshed the tokens, so save them before anything else can fail.
    await rememberSession(data.session);

    const { error: switchError } = await supabase.auth.setSession({
      access_token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    });
    return switchError ? "failed" : "ok";
  } catch {
    return "failed";
  } finally {
    switching = false;
  }
}

// Logs out the current account only, then moves to the most recently used account that still
// works. False means the person is still logged in.
export async function logOutAndSwitch(): Promise<boolean> {
  try {
    const { data: before } = await supabase.auth.getSession();
    const userId = before.session?.user.id;

    // This phone gets nothing for this account any more. An account that takes over takes it along.
    await leavePush();
    // "local" always clears this device, even when the server call fails.
    await supabase.auth.signOut({ scope: "local" });
    const { data: after } = await supabase.auth.getSession();
    if (after.session) {
      stayWithPush(after.session.user.id);
      return false;
    }
    if (!userId) return true;

    await forgetAccount(userId);
    for (const account of await listAccounts()) {
      if (account.needsLogin) continue;
      if ((await switchAccount(account.userId)) !== "needs_login") break;
    }
    return true;
  } catch {
    return false;
  }
}
