import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type TextInput,
} from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { Button } from "@/components/ui/button";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { FormError } from "@/components/ui/form-error";
import { RuleChecklist } from "@/components/ui/rule-checklist";
import { TextField } from "@/components/ui/text-field";
import {
  PASSWORD_RULES,
  SIGN_UP_FAILURE_MESSAGES,
  TERMS_REQUIRED_MESSAGE,
  USERNAME_HINT,
  USERNAME_TAKEN_MESSAGE,
  type UsernameAvailability,
  checkUsernameAvailable,
  normalizeUsername,
  passwordMeetsRules,
  signUp,
  validateDisplayName,
  validateEmail,
  validatePassword,
  validateUsername,
} from "@/features/auth/sign-up-api";

export default function SignUpScreen() {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(false);

  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [displayNameError, setDisplayNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  // True after a submit with a non-empty password that breaks a rule. The checklist then shows
  // the unmet rules in red; it is cleared as soon as the person types.
  const [passwordSubmitFailed, setPasswordSubmitFailed] = useState(false);
  const [termsError, setTermsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // The database's latest answer, for the username it was asked about. "Checking", "is free"
  // and "taken" are worked out from it while rendering, so nothing is set inside the effect.
  const [checkResult, setCheckResult] = useState<{
    value: string;
    availability: UsernameAvailability;
  } | null>(null);

  // Set when sign-up worked but Auth wants the email confirmed first (confirmation is on).
  const [sentTo, setSentTo] = useState<string | null>(null);

  const displayNameRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);

  const normalizedUsername = normalizeUsername(username);
  const formatOk = Boolean(normalizedUsername) && !validateUsername(username);
  const resolved = checkResult?.value === normalizedUsername ? checkResult.availability : null;
  const checking = formatOk && resolved === null;
  const usernameSuccess = resolved === "free" ? `${normalizedUsername} is free` : null;
  const shownUsernameError =
    usernameError ?? (resolved === "taken" ? USERNAME_TAKEN_MESSAGE : null);
  const passwordMet = passwordMeetsRules(password);
  const passwordSuccess = passwordMet ? "Password meets all requirements" : null;
  const passwordRules = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    met: rule.test(password),
  }));

  // Checks the username while the person types. The check waits until typing pauses, and a
  // newer keystroke cancels an older check, so a late answer can never show for the wrong name.
  useEffect(() => {
    const value = normalizeUsername(username);
    if (!value || validateUsername(username)) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      const availability = await checkUsernameAvailable(value);
      if (!cancelled) setCheckResult({ value, availability });
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [username]);

  async function submit() {
    if (loading) return;

    const nextUsernameError = validateUsername(username);
    const nextDisplayNameError = validateDisplayName(displayName);
    const nextEmailError = validateEmail(email);
    const nextPasswordError = validatePassword(password);
    // A weak password has no sentence: the checklist shows what is missing.
    const weakPassword = password.length > 0 && !passwordMet;
    const nextTermsError = accepted ? null : TERMS_REQUIRED_MESSAGE;
    setUsernameError(nextUsernameError);
    setDisplayNameError(nextDisplayNameError);
    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setPasswordSubmitFailed(weakPassword);
    setTermsError(nextTermsError);
    setFormError(null);
    if (
      nextUsernameError ||
      nextDisplayNameError ||
      nextEmailError ||
      nextPasswordError ||
      weakPassword ||
      nextTermsError
    ) {
      return;
    }

    setLoading(true);

    // Ask the database before submitting. If the check itself fails (for example no
    // connection), carry on: the sign-up call reports the problem.
    const value = normalizeUsername(username);
    if (resolved !== "free") {
      const availability = await checkUsernameAvailable(value);
      setCheckResult({ value, availability });
      if (availability === "taken") {
        setLoading(false);
        return;
      }
    }

    const trimmedEmail = email.trim();
    const result = await signUp({
      username: value,
      displayName: displayName.trim(),
      email: trimmedEmail,
      password,
    });
    setLoading(false);

    if (result.ok) {
      if (!result.signedIn) {
        setSentTo(trimmedEmail);
        return;
      }
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/");
      }
      return;
    }

    if (result.reason === "email_taken") {
      setEmailError(SIGN_UP_FAILURE_MESSAGES.email_taken);
    } else if (result.reason === "weak_password") {
      setPasswordError(SIGN_UP_FAILURE_MESSAGES.weak_password);
    } else {
      setFormError(SIGN_UP_FAILURE_MESSAGES[result.reason]);
    }
  }

  // Temporary stand-in for the verify-email screen (built later in Phase 2).
  if (sentTo) {
    return (
      <View className="flex-1 bg-white">
        <BackHeader />
        <View className="w-full max-w-[420px] self-center px-5 pt-6">
          <Text accessibilityRole="header" className="mb-2 font-heading text-2xl text-ink">
            Check your email
          </Text>
          <Text className="mb-6 font-body text-base leading-6 text-ink">
            We sent a confirmation link to {sentTo}. Open it, then log in.
          </Text>
          <Button label="Log in" onPress={() => router.replace("/login")} />
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <BackHeader />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerClassName="px-5 pb-8 pt-6" keyboardShouldPersistTaps="handled">
          <View className="w-full max-w-[420px] self-center">
            <Text accessibilityRole="header" className="mb-4 font-heading text-2xl text-ink">
              Create account
            </Text>

            {formError ? (
              <View className="mb-4">
                <FormError message={formError} />
              </View>
            ) : null}

            <View className="gap-4">
              <TextField
                label="Username"
                value={username}
                onChangeText={(text) => {
                  const next = text.toLowerCase();
                  setUsername(next);
                  // Illegal characters or too long: say so at once. Too short waits for blur.
                  const value = normalizeUsername(next);
                  const formatError = validateUsername(next);
                  const illegal = /[^a-z0-9_]/.test(value) || value.length > 20;
                  setUsernameError(formatError && illegal ? formatError : null);
                }}
                onBlur={() => {
                  if (!username.trim()) return;
                  const formatError = validateUsername(username);
                  if (formatError) setUsernameError(formatError);
                }}
                error={shownUsernameError}
                success={usernameSuccess}
                hint={checking ? "Checking username\u2026" : USERNAME_HINT}
                editable={!loading}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username-new"
                textContentType="username"
                returnKeyType="next"
                onSubmitEditing={() => displayNameRef.current?.focus()}
              />
              <TextField
                label="Display name"
                inputRef={displayNameRef}
                value={displayName}
                onChangeText={(text) => {
                  setDisplayName(text);
                  setDisplayNameError(null);
                }}
                error={displayNameError}
                editable={!loading}
                autoCapitalize="words"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
              <TextField
                label="Email"
                inputRef={emailRef}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setEmailError(null);
                }}
                error={emailError}
                editable={!loading}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
              <View>
                <TextField
                  label="Password"
                  inputRef={passwordRef}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    setPasswordError(null);
                    setPasswordSubmitFailed(false);
                  }}
                  error={passwordError}
                  success={passwordSuccess}
                  invalid={passwordSubmitFailed}
                  editable={!loading}
                  isPassword
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  returnKeyType="go"
                  onSubmitEditing={submit}
                />
                {passwordMet ? null : (
                  <RuleChecklist rules={passwordRules} failed={passwordSubmitFailed} />
                )}
              </View>
            </View>

            <View className="mb-4 mt-3">
              <CheckboxField
                accessibilityLabel="I agree to the Terms and the Privacy Policy"
                checked={accepted}
                onToggle={() => {
                  setAccepted((value) => !value);
                  setTermsError(null);
                }}
                error={termsError}
                disabled={loading}
              >
                {"I agree to the "}
                <Text
                  accessibilityRole="link"
                  onPress={() => router.push("/legal/terms")}
                  className="font-body-semibold text-primary underline"
                >
                  Terms
                </Text>
                {" and the "}
                <Text
                  accessibilityRole="link"
                  onPress={() => router.push("/legal/privacy")}
                  className="font-body-semibold text-primary underline"
                >
                  Privacy Policy
                </Text>
              </CheckboxField>
            </View>

            <Button label="Create account" onPress={submit} loading={loading} />

            <View className="mt-4 flex-row flex-wrap items-center justify-center">
              <Text className="font-body text-sm text-gray-600">Already have an account? </Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => router.replace("/login")}
                className="min-h-[44px] justify-center"
              >
                <Text className="font-body-semibold text-sm text-primary underline">Log in</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
