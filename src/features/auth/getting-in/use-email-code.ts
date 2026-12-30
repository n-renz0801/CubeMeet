import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

import {
  OTP_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  digitsOnly,
  resendSignupCode,
  verifySignupCode,
  type VerifyFailure,
} from "@/features/auth/verify-email-api";
import { feel } from "@/lib/feel";

const FAILURES: Record<VerifyFailure, string> = {
  invalid_code: "That code is wrong or has expired.",
  rate_limited: "Too many tries. Wait a few minutes.",
  network: "No connection. Try again.",
  server: "That didn\u2019t work. Try again.",
};

// The six digits that confirm an email. The sixth one sends them.
export function useEmailCode(onDone: () => void) {
  const [email, setEmail] = useState("");
  // The account is there already, so the words of a new account do not fit.
  const [known, setKnown] = useState(false);
  const [code, setCode] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [seconds, setSeconds] = useState(0);

  // Counts down one second at a time. State is only set inside the timer.
  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((left) => left - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  // A code was just sent to this address.
  function start(to: string, hasAccount: boolean) {
    setEmail(to);
    setKnown(hasAccount);
    setCode("");
    setProblem(null);
    setSeconds(RESEND_COOLDOWN_SECONDS);
  }

  async function check(digits: string) {
    setChecking(true);
    const result = await verifySignupCode(email, digits);
    setChecking(false);
    if (result.ok) {
      feel.done();
      onDone();
      return;
    }
    feel.failed();
    setProblem(FAILURES[result.reason]);
    AccessibilityInfo.announceForAccessibility(FAILURES[result.reason]);
  }

  function type(text: string) {
    if (checking) return;
    // After a wrong code the next digit starts a new one.
    const typed =
      problem && code.length === OTP_LENGTH
        ? text.length > code.length
          ? text.slice(code.length)
          : ""
        : text;
    const digits = digitsOnly(typed);
    setProblem(null);
    setCode(digits);
    if (digits.length === OTP_LENGTH && digits !== code) void check(digits);
  }

  async function sendAgain() {
    if (sending || checking || seconds > 0) return;
    setSending(true);
    setProblem(null);
    setCode("");
    const result = await resendSignupCode(email);
    setSending(false);
    if (result.ok) {
      setSeconds(RESEND_COOLDOWN_SECONDS);
      AccessibilityInfo.announceForAccessibility("New code sent.");
    } else {
      setProblem(FAILURES[result.reason]);
    }
  }

  return {
    email,
    known,
    code,
    problem,
    checking,
    sending,
    seconds,
    start,
    type,
    sendAgain,
  } as const;
}

export type EmailCodeForm = ReturnType<typeof useEmailCode>;
