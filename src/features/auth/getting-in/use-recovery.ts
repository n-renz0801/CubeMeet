import { useState } from "react";

import { requestUsernameEmail } from "@/features/auth/forgot-username-api";
import type { Hint } from "@/features/auth/getting-in/use-sign-up";
import {
  sendRecoveryCode,
  setNewPassword,
  verifyRecoveryCode,
  type ResetFailure,
} from "@/features/auth/reset-password-api";
import { passwordMeetsRules, validateEmail } from "@/features/auth/sign-up-api";
import { OTP_LENGTH, digitsOnly } from "@/features/auth/verify-email-api";
import { feel } from "@/lib/feel";

const FAILURES: Record<ResetFailure, string> = {
  invalid_code: "Code wrong or expired",
  weak_password: "Pick a stronger password",
  same_password: "That\u2019s your current password",
  rate_limited: "Too many tries. Wait a few minutes.",
  network: "No connection. Try again.",
  server: "That didn\u2019t work. Try again.",
};

export type Forgotten = "password" | "username";

// A forgotten password or username. The words never say whether an account uses the email.
export function useRecovery() {
  const [forgotten, setForgotten] = useState<Forgotten>("password");
  const [email, setEmail] = useState("");
  const [emailProblem, setEmailProblem] = useState<string | null>(null);
  const [usernameSent, setUsernameSent] = useState(false);

  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [rulesMissed, setRulesMissed] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The code works only once. After it is accepted, a retry only sets the password.
  const [codeUsed, setCodeUsed] = useState(false);
  const [loading, setLoading] = useState(false);

  let emailHint: Hint | null = null;
  if (emailProblem) emailHint = { text: emailProblem, bad: true };
  else if (usernameSent) emailHint = { text: "On its way, if we know this email.", bad: false };

  function choose(next: Forgotten) {
    setForgotten(next);
    setEmailProblem(null);
    setUsernameSent(false);
  }

  function typeEmail(text: string) {
    setEmail(text);
    setEmailProblem(null);
    setUsernameSent(false);
  }

  // True when the code is on its way and its step can open.
  async function send(): Promise<boolean> {
    if (loading) return false;
    if (validateEmail(email)) {
      setEmailProblem(email.trim() ? "Check your email address" : "Add your email");
      return false;
    }
    setEmailProblem(null);
    setLoading(true);
    if (forgotten === "username") {
      const asked = await requestUsernameEmail(email.trim());
      setLoading(false);
      if (asked.ok) setUsernameSent(true);
      else setEmailProblem(FAILURES[asked.reason]);
      return false;
    }
    const sent = await sendRecoveryCode(email.trim());
    setLoading(false);
    if (!sent.ok) {
      setEmailProblem(FAILURES[sent.reason]);
      return false;
    }
    setCode("");
    setPassword("");
    setProblem(null);
    setRulesMissed(false);
    return true;
  }

  function typeCode(text: string) {
    setCode(digitsOnly(text));
    setProblem(null);
  }

  function typePassword(text: string) {
    setPassword(text);
    setProblem(null);
    setRulesMissed(false);
  }

  // True when the new password is saved. The person is logged in then.
  async function save(): Promise<boolean> {
    if (loading) return false;
    const short = !codeUsed && code.length < OTP_LENGTH;
    const weak = !passwordMeetsRules(password);
    setProblem(short ? "Add the 6-digit code" : null);
    setRulesMissed(weak);
    if (short || weak) return false;

    setLoading(true);
    if (!codeUsed) {
      const checked = await verifyRecoveryCode(email.trim(), code);
      if (!checked.ok) {
        setLoading(false);
        feel.failed();
        setProblem(FAILURES[checked.reason]);
        return false;
      }
      setCodeUsed(true);
    }
    const saved = await setNewPassword(password);
    setLoading(false);
    if (saved.ok) feel.done();
    else {
      feel.failed();
      setProblem(FAILURES[saved.reason]);
    }
    return saved.ok;
  }

  return {
    forgotten,
    choose,
    email,
    typeEmail,
    emailHint,
    usernameSent,
    send,
    code,
    typeCode,
    codeUsed,
    password,
    typePassword,
    rulesMissed,
    problem,
    loading,
    save,
  } as const;
}

export type RecoveryForm = ReturnType<typeof useRecovery>;
