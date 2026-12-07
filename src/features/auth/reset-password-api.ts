import { supabase } from "@/lib/supabase";

type AuthFailureShape = { name?: string; status?: number; code?: string };

function isRateLimited(error: AuthFailureShape): boolean {
  return (
    error.status === 429 ||
    error.code === "over_request_rate_limit" ||
    error.code === "over_email_send_rate_limit"
  );
}

// ---- Step 1: send the code -------------------------------------------------------------

export type SendCodeFailure = "rate_limited" | "network";

export type SendCodeResult = { ok: true } | { ok: false; reason: SendCodeFailure };

export const SEND_CODE_FAILURE_MESSAGES: Record<SendCodeFailure, string> = {
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  network: "Can't reach CubeMeet. Check your connection and try again.",
};

// Asks Auth to email a recovery code. The screen shows the same next step whether or not an
// account uses the address, so only two failures are ever reported: too many requests and a
// lost connection. Any other error is treated as success on purpose, because a failure that
// only happens for registered addresses (for example the email could not be sent) would
// otherwise reveal that an account exists. A person who gets no code can use Resend.
export async function sendRecoveryCode(email: string): Promise<SendCodeResult> {
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (!error) return { ok: true };
    if (isRateLimited(error)) return { ok: false, reason: "rate_limited" };
    if (error.name === "AuthRetryableFetchError") return { ok: false, reason: "network" };
    return { ok: true };
  } catch {
    return { ok: false, reason: "network" };
  }
}

// ---- Step 2: check the code, then set the new password ---------------------------------

export type ResetFailure =
  "invalid_code" | "weak_password" | "same_password" | "rate_limited" | "network" | "server";

export type VerifyRecoveryResult = { ok: true } | { ok: false; reason: ResetFailure };
export type SetPasswordResult = { ok: true } | { ok: false; reason: ResetFailure };

export const RESET_FAILURE_MESSAGES: Record<ResetFailure, string> = {
  invalid_code: "That code is wrong or has expired. Check it or resend a new code.",
  weak_password:
    "Choose a stronger password: at least 8 characters, with an uppercase letter, a lowercase letter and a number.",
  same_password: "Choose a password different from your current one.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  network: "Can't reach CubeMeet. Check your connection and try again.",
  server: "We couldn't reset your password. Try again in a moment.",
};

function failureFromError(error: AuthFailureShape): ResetFailure {
  if (isRateLimited(error)) return "rate_limited";
  if (error.name === "AuthRetryableFetchError") return "network";
  if (error.code === "weak_password") return "weak_password";
  if (error.code === "same_password") return "same_password";
  if (error.code === "otp_expired" || error.status === 403 || error.status === 422) {
    return "invalid_code";
  }
  return "server";
}

// Checks the code from the email. On success Auth returns a session, which supabase-js stores,
// so the person is signed in from this point on. The code works only once: if setting the
// password fails afterwards, the screen must call setNewPassword again, not this function.
export async function verifyRecoveryCode(
  email: string,
  code: string,
): Promise<VerifyRecoveryResult> {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });
    if (error) return { ok: false, reason: failureFromError(error) };
    if (!data.session) return { ok: false, reason: "server" };
    return { ok: true };
  } catch {
    return { ok: false, reason: "server" };
  }
}

// Sets the new password for the person who is now signed in through the recovery code.
export async function setNewPassword(password: string): Promise<SetPasswordResult> {
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      const reason = failureFromError(error);
      // A 403 or 422 here is not a bad code, so it falls back to the generic message.
      return { ok: false, reason: reason === "invalid_code" ? "server" : reason };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "server" };
  }
}
