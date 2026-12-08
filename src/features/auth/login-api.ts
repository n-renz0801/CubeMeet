import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

export type LoginFailure =
  "invalid_credentials" | "email_not_confirmed" | "rate_limited" | "network" | "server";

export type LoginResult = { ok: true } | { ok: false; reason: LoginFailure; email?: string };

export const LOGIN_FAILURE_MESSAGES: Record<LoginFailure, string> = {
  invalid_credentials: "Wrong username, email or password. Check them and try again.",
  email_not_confirmed:
    "Your email isn't confirmed yet. Check your inbox for the 6-digit code we sent you.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  network: "Can't reach CubeMeet. Check your connection and try again.",
  server: "Something went wrong on our side. Try again in a moment.",
};

type LoginBody = { session?: { access_token?: unknown; refresh_token?: unknown } } | null;

// The login Edge Function answers 401 invalid_credentials, 403 email_not_confirmed and
// 429 rate_limited, so the HTTP status alone says which message to show.
function failureFromStatus(status: unknown): LoginFailure {
  if (status === 401) return "invalid_credentials";
  if (status === 403) return "email_not_confirmed";
  if (status === 429) return "rate_limited";
  return "server";
}

// The login function adds the account's email to its 403 answer, only after a correct password.
async function readEmail(response: Response | null): Promise<string | undefined> {
  try {
    const body = (await response?.json()) as { email?: unknown } | undefined;
    return typeof body?.email === "string" ? body.email : undefined;
  } catch {
    return undefined;
  }
}

export async function logIn(identifier: string, password: string): Promise<LoginResult> {
  try {
    const { data, error } = await supabase.functions.invoke("login", {
      body: { identifier, password },
      timeout: 20000,
    });

    if (error) {
      if (error instanceof FunctionsHttpError) {
        const context = error.context as Response | null;
        const reason = failureFromStatus(context?.status);
        if (reason === "email_not_confirmed") {
          return { ok: false, reason, email: await readEmail(context) };
        }
        return { ok: false, reason };
      }
      if (error instanceof FunctionsFetchError) {
        return { ok: false, reason: "network" };
      }
      return { ok: false, reason: "server" };
    }

    const body = data as LoginBody;
    const accessToken = body?.session?.access_token;
    const refreshToken = body?.session?.refresh_token;
    if (typeof accessToken !== "string" || typeof refreshToken !== "string") {
      return { ok: false, reason: "server" };
    }

    const { error: sessionError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (sessionError) {
      return { ok: false, reason: "server" };
    }

    return { ok: true };
  } catch {
    return { ok: false, reason: "server" };
  }
}
