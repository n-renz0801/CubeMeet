import { supabase } from "@/lib/supabase";

// Must match auth.email.otp_length (default 6, allowed 6 to 10) in the Supabase auth settings.
export const OTP_LENGTH = 6;
// Matches the cooldown shown on the screen. Auth has its own limit on how often emails can go out.
export const RESEND_COOLDOWN_SECONDS = 60;

export type VerifyFailure = "invalid_code" | "rate_limited" | "network" | "server";

export type VerifyResult = { ok: true } | { ok: false; reason: VerifyFailure };

export const VERIFY_FAILURE_MESSAGES: Record<VerifyFailure, string> = {
  invalid_code: "That code is wrong or has expired. Check it or resend a new code.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  network: "Can't reach CubeMeet. Check your connection and try again.",
  server: "We couldn't verify your code. Try again in a moment.",
};

export const CODE_INCOMPLETE_MESSAGE = `Enter the ${OTP_LENGTH}-digit code.`;

// Keeps digits only, so a pasted "482 913" works, and cuts the value to the code length.
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "").slice(0, OTP_LENGTH);
}

type AuthFailureShape = { name?: string; status?: number; code?: string };

function failureFromError(error: AuthFailureShape): VerifyFailure {
  if (
    error.status === 429 ||
    error.code === "over_request_rate_limit" ||
    error.code === "over_email_send_rate_limit"
  ) {
    return "rate_limited";
  }
  if (error.name === "AuthRetryableFetchError") return "network";
  if (error.code === "otp_expired" || error.status === 403 || error.status === 422) {
    return "invalid_code";
  }
  return "server";
}

// Confirms the email with the code from the message. On success Auth returns a session, which
// supabase-js stores; the auth provider then sees it and the person is signed in.
// type "email" is the current type for a signup code (the older "signup" type is deprecated).
export async function verifySignupCode(email: string, code: string): Promise<VerifyResult> {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) return { ok: false, reason: failureFromError(error) };
    if (!data.session) return { ok: false, reason: "server" };
    return { ok: true };
  } catch {
    return { ok: false, reason: "server" };
  }
}

export type ResendFailure = Exclude<VerifyFailure, "invalid_code">;

export type ResendResult = { ok: true } | { ok: false; reason: ResendFailure };

// Sends a new signup code. Auth only sends one if a sign-up for this email is waiting.
export async function resendSignupCode(email: string): Promise<ResendResult> {
  try {
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) {
      const reason = failureFromError(error);
      return { ok: false, reason: reason === "invalid_code" ? "server" : reason };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "server" };
  }
}
