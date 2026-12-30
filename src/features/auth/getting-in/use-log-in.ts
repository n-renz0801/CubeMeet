import { useState } from "react";

import { logIn, type LoginFailure } from "@/features/auth/login-api";
import { resendSignupCode } from "@/features/auth/verify-email-api";
import { feel } from "@/lib/feel";

// One answer for every wrong pair. It stands beside "Can't log in?", so it is short.
const FAILURES: Record<LoginFailure, string> = {
  invalid_credentials: "No match.",
  email_not_confirmed: "Email not confirmed yet.",
  rate_limited: "Too many tries. Wait a bit.",
  network: "No connection.",
  server: "Try again in a moment.",
};

export type LogInOutcome = { in: true } | { in: false; confirm?: string };

export function useLogIn(startWith: string) {
  const [identifier, setIdentifier] = useState(startWith);
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Another account was chosen: nothing of the last one stays.
  function start(name: string) {
    setIdentifier(name);
    setPassword("");
    setProblem(null);
  }

  function typeIdentifier(text: string) {
    setIdentifier(text);
    setProblem(null);
  }

  function typePassword(text: string) {
    setPassword(text);
    setProblem(null);
  }

  async function submit(): Promise<LogInOutcome> {
    if (loading) return { in: false };
    const name = identifier.trim();
    if (!name || !password) {
      setProblem(name ? "Add your password." : "Add your username.");
      return { in: false };
    }
    setProblem(null);
    setLoading(true);
    const result = await logIn(name, password);
    if (!result.ok && result.reason === "email_not_confirmed" && result.email) {
      // The password was right but the email is not confirmed: a fresh code, and its step opens.
      await resendSignupCode(result.email);
      setLoading(false);
      return { in: false, confirm: result.email };
    }
    setLoading(false);
    if (result.ok) {
      feel.done();
      return { in: true };
    }
    feel.failed();
    setProblem(FAILURES[result.reason]);
    return { in: false };
  }

  return {
    identifier,
    typeIdentifier,
    password,
    typePassword,
    problem,
    loading,
    start,
    submit,
  } as const;
}

export type LogInForm = ReturnType<typeof useLogIn>;
