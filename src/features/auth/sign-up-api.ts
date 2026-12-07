import { LEGAL_VERSION } from "@/features/legal/legal-content";
import { supabase } from "@/lib/supabase";

// Sent as sign-up metadata. The value lives next to the legal texts (open item 13).
export const TERMS_VERSION = LEGAL_VERSION;

// These rules mirror the database (profiles migration), so the device catches mistakes first.
const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DISPLAY_NAME_MAX = 40;

export const USERNAME_HINT = "3 to 20 characters: lowercase letters, numbers and underscores.";

// One list of rules: the checklist on the sign-up screen and the sign-up check both use it.
// They mirror the hosted password settings. Labels are short because they sit in two columns.
export const PASSWORD_RULES: { id: string; label: string; test: (value: string) => boolean }[] = [
  { id: "length", label: "8+ characters", test: (value) => value.length >= 8 },
  { id: "upper", label: "Uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { id: "lower", label: "Lowercase letter", test: (value) => /[a-z]/.test(value) },
  { id: "number", label: "Number", test: (value) => /[0-9]/.test(value) },
];
export const USERNAME_TAKEN_MESSAGE = "That username is taken. Try another.";
export const TERMS_REQUIRED_MESSAGE = "Accept the Terms and Privacy Policy to continue.";

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateUsername(raw: string): string | null {
  const value = normalizeUsername(raw);
  if (!value) return "Enter a username.";
  if (!USERNAME_PATTERN.test(value)) {
    return "Use 3 to 20 lowercase letters, numbers or underscores.";
  }
  return null;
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

// Only the empty case gets a sentence. A weak password is shown by the checklist, so the
// screen checks passwordMeetsRules for that instead of printing a long message.
export function validatePassword(value: string): string | null {
  if (!value) return "Enter a password.";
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

export const SIGN_UP_FAILURE_MESSAGES: Record<SignUpFailure, string> = {
  email_taken: "An account with this email already exists. Log in instead.",
  weak_password:
    "Choose a stronger password: at least 8 characters, with an uppercase letter, a lowercase letter and a number.",
  rate_limited: "Too many attempts. Wait a few minutes and try again.",
  network: "Can't reach CubeMeet. Check your connection and try again.",
  server: "We couldn't create your account. Check your username and try again in a moment.",
};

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
