import { LEGAL_VERSION } from "@/features/legal/legal-content";
import { supabase } from "@/lib/supabase";

// Sent as sign-up metadata. The value lives next to the legal texts (open item 13).
export const TERMS_VERSION = LEGAL_VERSION;

// These rules mirror the database (profiles migration), so the device catches mistakes first.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DISPLAY_NAME_MAX = 40;

// One list of rules: the row under the password and the check of the form both use it. They mirror the
// hosted password settings. A screen reader says the labels.
export const PASSWORD_RULES: { id: string; label: string; test: (value: string) => boolean }[] = [
  { id: "length", label: "8+ characters", test: (value) => value.length >= 8 },
  { id: "upper", label: "Uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { id: "lower", label: "Lowercase letter", test: (value) => /[a-z]/.test(value) },
  { id: "number", label: "Number", test: (value) => /[0-9]/.test(value) },
];

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateDisplayName(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Enter your display name.";
  if ([...value].length > DISPLAY_NAME_MAX) return "Use 40 characters or fewer.";
  return null;
}

export function validateEmail(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Enter your email.";
  if (!EMAIL_PATTERN.test(value)) return "Enter a valid email address.";
  return null;
}

export function passwordMeetsRules(value: string): boolean {
  return PASSWORD_RULES.every((rule) => rule.test(value));
}

export type UsernameAvailability = "free" | "taken" | "unknown";

// Asks the database function for ONE candidate. "unknown" means the check itself failed
// (for example no connection), so the caller should not block the sign-up on it.
export async function checkUsernameAvailable(candidate: string): Promise<UsernameAvailability> {
  try {
    const { data, error } = await supabase.rpc("username_available", { candidate });
    if (error || typeof data !== "boolean") return "unknown";
    return data ? "free" : "taken";
  } catch {
    return "unknown";
  }
}

export type SignUpFailure = "email_taken" | "weak_password" | "rate_limited" | "network" | "server";

export type SignUpResult = { ok: true; signedIn: boolean } | { ok: false; reason: SignUpFailure };

type AuthFailureShape = { name?: string; status?: number; code?: string };

// Auth gives no field-level reason for a taken or invalid username (HTTP 500, no usable body),
// so anything unrecognised becomes the generic "server" message, which also covers a lost
// username race.
function failureFromError(error: AuthFailureShape): SignUpFailure {
  if (error.code === "user_already_exists") return "email_taken";
  if (error.code === "weak_password") return "weak_password";
  if (
    error.status === 429 ||
    error.code === "over_request_rate_limit" ||
    error.code === "over_email_send_rate_limit"
  ) {
    return "rate_limited";
  }
  if (error.name === "AuthRetryableFetchError") return "network";
  return "server";
}

// Asks the account-email function to tell the owner of this address, if one exists, that someone
// tried to sign up with it. It is called after EVERY sign-up attempt that reached Auth, it is
// never awaited, and its result and any error are ignored. The screen therefore behaves the same
// in every case, and a person cannot tell whether the address already has an account.
function notifyAccountOwner(email: string): void {
  try {
    void supabase.functions.invoke("account-email", { body: { email } }).catch(() => {});
  } catch {
    // Ignored on purpose: this must never change what the sign-up screen does.
  }
}

type SignUpInput = {
  username: string;
  displayName: string;
  email: string;
  password: string;
};

// signedIn is true when email confirmation is off (hosted today): Auth returns a session at once.
// With confirmation on there is no session yet, and the person must open the email link first.
export async function signUp(input: SignUpInput): Promise<SignUpResult> {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        data: {
          username: input.username,
          display_name: input.displayName,
          terms_version: TERMS_VERSION,
        },
      },
    });

    notifyAccountOwner(input.email);

    if (error) {
      return { ok: false, reason: failureFromError(error) };
    }
    return { ok: true, signedIn: Boolean(data.session) };
  } catch {
    return { ok: false, reason: "server" };
  }
}
