import { useEffect, useState } from "react";

import {
  checkUsernameAvailable,
  passwordMeetsRules,
  signUp,
  validateDisplayName,
  validateEmail,
  type SignUpFailure,
  type UsernameAvailability,
} from "@/features/auth/sign-up-api";
import { feel } from "@/lib/feel";

const NAME_MAX = 40;
const USERNAME_MAX = 20;
const USERNAME_MIN = 3;

// One line fits on the badge.
const FAILURES: Record<SignUpFailure, string> = {
  email_taken: "This email has an account",
  weak_password: "Pick a stronger password",
  rate_limited: "Too many tries. Wait a few minutes.",
  network: "No connection. Try again.",
  server: "That didn\u2019t work. Try again.",
};

export type Hint = { text: string; bad: boolean };
export type SignUpOutcome = "code" | "in" | "stay";

// What a new person types on the badge, and the checks of each step.
export function useSignUp() {
  const [displayName, setDisplayName] = useState("");
  const [nameMissed, setNameMissed] = useState(false);

  const [username, setUsername] = useState("");
  // Characters that do not fit were left out of what was typed.
  const [dropped, setDropped] = useState<"kind" | "length" | null>(null);
  const [usernameMissed, setUsernameMissed] = useState(false);
  // The database's latest answer, for the username it was asked about. "Looking" and "taken" are worked
  // out from it while rendering, so nothing is set inside the effect.
  const [answer, setAnswer] = useState<{ value: string; found: UsernameAvailability } | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [agreeMissed, setAgreeMissed] = useState(false);
  const [rulesMissed, setRulesMissed] = useState(false);
  // The red line at the top of the white side.
  const [problem, setProblem] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const longEnough = username.length >= USERNAME_MIN;
  const found = answer?.value === username ? answer.found : null;

  // Asks when the typing pauses. A newer letter cancels the older question, so a late answer can never
  // show for the wrong name.
  useEffect(() => {
    if (username.length < USERNAME_MIN) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const result = await checkUsernameAvailable(username);
      if (!cancelled) setAnswer({ value: username, found: result });
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username]);

  const nameHint: Hint = nameMissed
    ? { text: "Add your name", bad: true }
    : { text: "You can change it any time.", bad: false };

  let usernameHint: Hint = { text: "You can\u2019t change it later.", bad: false };
  if (dropped === "kind") usernameHint = { text: "Letters, numbers and _ only", bad: true };
  else if (dropped === "length") usernameHint = { text: "20 characters at most", bad: true };
  else if (usernameMissed && !username) usernameHint = { text: "Add a username", bad: true };
  else if (usernameMissed && !longEnough)
    usernameHint = { text: "At least 3 characters", bad: true };
  else if (found === "taken") usernameHint = { text: "Taken. Try another.", bad: true };
  else if (found === "free")
    usernameHint = { text: "Free. You can\u2019t change it later.", bad: false };

  function typeName(text: string) {
    // By character, so an emoji is never cut in half.
    setDisplayName([...text].slice(0, NAME_MAX).join(""));
    setNameMissed(false);
  }

  function nameDone(): boolean {
    const missing = validateDisplayName(displayName) !== null;
    setNameMissed(missing);
    return !missing;
  }

  function typeUsername(text: string) {
    const typed = text.trim().toLowerCase();
    const fitting = typed.replace(/[^a-z0-9_]/g, "");
    setUsername(fitting.slice(0, USERNAME_MAX));
    setDropped(
      fitting.length < typed.length ? "kind" : fitting.length > USERNAME_MAX ? "length" : null,
    );
    setUsernameMissed(false);
  }

  // Asks the database when the live check has not answered yet. If the check itself fails (no
  // connection), carry on: creating the account reports the problem.
  async function usernameDone(): Promise<boolean> {
    if (loading) return false;
    setDropped(null);
    setUsernameMissed(!longEnough);
    if (!longEnough || found === "taken") return false;
    if (found === "free") return true;
    setLoading(true);
    const result = await checkUsernameAvailable(username);
    setAnswer({ value: username, found: result });
    setLoading(false);
    return result !== "taken";
  }

  function typeEmail(text: string) {
    setEmail(text);
    setProblem(null);
  }

  function typePassword(text: string) {
    setPassword(text);
    setProblem(null);
    setRulesMissed(false);
  }

  function toggleAgreed() {
    feel.tick();
    setAgreed(!agreed);
    setAgreeMissed(false);
  }

  async function create(): Promise<SignUpOutcome> {
    if (loading) return "stay";
    const wrongEmail = validateEmail(email) !== null;
    const weak = !passwordMeetsRules(password);
    setProblem(wrongEmail ? (email.trim() ? "Check your email address" : "Add your email") : null);
    setRulesMissed(weak);
    setAgreeMissed(!agreed);
    if (wrongEmail || weak || !agreed) return "stay";

    setLoading(true);
    const result = await signUp({
      username,
      displayName: displayName.trim(),
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (result.ok) {
      feel.done();
      return result.signedIn ? "in" : "code";
    }
    feel.failed();
    setProblem(FAILURES[result.reason]);
    return "stay";
  }

  return {
    displayName,
    typeName,
    nameHint,
    nameDone,
    username,
    typeUsername,
    usernameHint,
    usernameState:
      found === "free" || found === "taken" ? found : longEnough && !found ? "looking" : null,
    usernameDone,
    email,
    typeEmail,
    password,
    typePassword,
    rulesMissed,
    agreed,
    agreeMissed,
    toggleAgreed,
    problem,
    loading,
    create,
  } as const;
}

export type SignUpForm = ReturnType<typeof useSignUp>;
