import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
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
import { FormError } from "@/components/ui/form-error";
import { RuleChecklist } from "@/components/ui/rule-checklist";
import { TextField } from "@/components/ui/text-field";
import {
  RESET_FAILURE_MESSAGES,
  SEND_CODE_FAILURE_MESSAGES,
  sendRecoveryCode,
  setNewPassword,
  verifyRecoveryCode,
} from "@/features/auth/reset-password-api";
import { PASSWORD_RULES, passwordMeetsRules, validatePassword } from "@/features/auth/sign-up-api";
import {
  CODE_INCOMPLETE_MESSAGE,
  OTP_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  digitsOnly,
} from "@/features/auth/verify-email-api";

// Same value as the `success` token in tailwind.config.js (Ionicons needs a plain color string).
const SUCCESS = "#17803D";

// The session exists once the code worked, so the screens that opened on top of the tabs are
// closed all the way down. Falls back to the home route if there is nothing to dismiss.
function leaveAuthFlow() {
  if (router.canDismiss()) {
    router.dismissAll();
  } else {
    router.replace("/");
  }
}

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = (typeof params.email === "string" ? params.email : "").trim();

  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  // True after a submit with a non-empty password that breaks a rule: the checklist turns the
  // unmet rules red and the field border turns red. Cleared as soon as the person types.
  const [passwordSubmitFailed, setPasswordSubmitFailed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  // The code works only once. After it is accepted, a retry only sets the password.
  const [codeVerified, setCodeVerified] = useState(false);
  // The first code was just sent, so the cooldown starts when the screen opens.
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);

  const passwordRef = useRef<TextInput>(null);

  const passwordMet = passwordMeetsRules(password);
  const passwordSuccess = passwordMet ? "Password meets all requirements" : null;
  const passwordRules = PASSWORD_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    met: rule.test(password),
  }));

  // Counts down one second at a time. State is only set inside the timer callback.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  async function submit() {
    if (loading || !email) return;

    const nextCodeError =
      codeVerified || code.length === OTP_LENGTH ? null : CODE_INCOMPLETE_MESSAGE;
    const nextPasswordError = validatePassword(password);
    // A weak password has no sentence: the checklist shows what is missing.
    const weakPassword = password.length > 0 && !passwordMet;
    setCodeError(nextCodeError);
    setPasswordError(nextPasswordError);
    setPasswordSubmitFailed(weakPassword);
    setFormError(null);
    setResendNotice(false);
    if (nextCodeError || nextPasswordError || weakPassword) return;

    setLoading(true);

    if (!codeVerified) {
      const verified = await verifyRecoveryCode(email, code);
      if (!verified.ok) {
        setLoading(false);
        if (verified.reason === "invalid_code") {
          setCodeError(RESET_FAILURE_MESSAGES.invalid_code);
        } else {
          setFormError(RESET_FAILURE_MESSAGES[verified.reason]);
        }
        return;
      }
      setCodeVerified(true);
    }

    const updated = await setNewPassword(password);
    setLoading(false);

    if (updated.ok) {
      // The session is stored, so the auth provider shows the signed-in Profile tab.
      leaveAuthFlow();
      return;
    }

    if (updated.reason === "weak_password" || updated.reason === "same_password") {
      setPasswordError(RESET_FAILURE_MESSAGES[updated.reason]);
    } else {
      setFormError(RESET_FAILURE_MESSAGES[updated.reason]);
    }
  }

  async function resend() {
    if (resending || secondsLeft > 0 || codeVerified || !email) return;

    setResending(true);
    setFormError(null);
    setResendNotice(false);
    const result = await sendRecoveryCode(email);
    setResending(false);

    if (result.ok) {
      setResendNotice(true);
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    } else {
      setFormError(SEND_CODE_FAILURE_MESSAGES[result.reason]);
    }
  }

  function changeEmail() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/forgot-password");
    }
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
            <Text accessibilityRole="header" className="mb-2 font-heading text-2xl text-ink">
              Enter your code
            </Text>

            {email ? (
              <>
                <Text className="mb-6 font-body text-base leading-6 text-ink">
                  {`If an account uses `}
                  <Text className="font-body-semibold">{email}</Text>
                  {`, we sent a ${OTP_LENGTH}-digit code to it. Enter it and choose a new password.`}
                </Text>

                {formError ? (
                  <View className="mb-4">
                    <FormError message={formError} />
                  </View>
                ) : null}

                {resendNotice ? (
                  <View
                    accessibilityLiveRegion="polite"
                    className="mb-4 flex-row items-start gap-1.5"
                  >
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={16}
                      color={SUCCESS}
                      style={{ marginTop: 2 }}
                    />
                    <Text className="flex-1 font-body-medium text-sm text-success">
                      New code sent.
                    </Text>
                  </View>
                ) : null}

                <View className="gap-4">
                  <TextField
                    label="Code"
                    value={code}
                    onChangeText={(text) => {
                      setCode(digitsOnly(text));
                      setCodeError(null);
                    }}
                    error={codeError}
                    editable={!loading && !codeVerified}
                    keyboardType="number-pad"
                    autoComplete="one-time-code"
                    textContentType="oneTimeCode"
                    autoCorrect={false}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                  <View>
                    <TextField
                      label="New password"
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

                <View className="mt-4 gap-3">
                  <Button label="Reset password" onPress={submit} loading={loading} />
                  {codeVerified ? null : (
                    <Button
                      label={secondsLeft > 0 ? `Resend code in ${secondsLeft} s` : "Resend code"}
                      variant="secondary"
                      onPress={resend}
                      loading={resending}
                      disabled={secondsLeft > 0}
                    />
                  )}
                </View>

                <View className="mt-4 flex-row flex-wrap items-center justify-center">
                  <Text className="font-body text-sm text-gray-600">Wrong address? </Text>
                  <Pressable
                    accessibilityRole="link"
                    onPress={changeEmail}
                    className="min-h-[44px] justify-center"
                  >
                    <Text className="font-body-semibold text-sm text-primary underline">
                      Use a different email
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                <Text className="mb-6 font-body text-base leading-6 text-ink">
                  We couldn&rsquo;t tell which email to check. Go back and start again.
                </Text>
                <Button label="Start again" onPress={() => router.replace("/forgot-password")} />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
