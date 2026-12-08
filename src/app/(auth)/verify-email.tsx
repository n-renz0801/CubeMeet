import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import {
  CODE_INCOMPLETE_MESSAGE,
  OTP_LENGTH,
  RESEND_COOLDOWN_SECONDS,
  VERIFY_FAILURE_MESSAGES,
  digitsOnly,
  resendSignupCode,
  verifySignupCode,
} from "@/features/auth/verify-email-api";

// Same value as the `success` token in tailwind.config.js (Ionicons needs a plain color string).
const SUCCESS = "#17803D";

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams<{ email?: string; from?: string }>();
  const email = (typeof params.email === "string" ? params.email : "").trim();
  // Opened from the log-in screen: the account exists, so the sign-up wording and links do not fit.
  const fromLogin = params.from === "login";

  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [resendNotice, setResendNotice] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  // The first code was just sent, so the cooldown starts when the screen opens.
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);

  // Counts down one second at a time. State is only set inside the timer callback.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  async function submit() {
    if (loading || !email) return;

    const nextCodeError = code.length === OTP_LENGTH ? null : CODE_INCOMPLETE_MESSAGE;
    setCodeError(nextCodeError);
    setFormError(null);
    setResendNotice(false);
    if (nextCodeError) return;

    setLoading(true);
    const result = await verifySignupCode(email, code);
    setLoading(false);

    if (result.ok) {
      // The session is stored, so the auth provider shows the signed-in Profile tab.
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/");
      }
      return;
    }

    if (result.reason === "invalid_code") {
      setCodeError(VERIFY_FAILURE_MESSAGES.invalid_code);
    } else {
      setFormError(VERIFY_FAILURE_MESSAGES[result.reason]);
    }
  }

  async function resend() {
    if (resending || secondsLeft > 0 || !email) return;

    setResending(true);
    setFormError(null);
    setResendNotice(false);
    const result = await resendSignupCode(email);
    setResending(false);

    if (result.ok) {
      setResendNotice(true);
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    } else {
      setFormError(VERIFY_FAILURE_MESSAGES[result.reason]);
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
              Check your email
            </Text>

            {email ? (
              <>
                <Text className="mb-6 font-body text-base leading-6 text-ink">
                  {fromLogin
                    ? `Your email isn't confirmed yet. We sent a ${OTP_LENGTH}-digit code to `
                    : "If "}
                  <Text className="font-body-semibold">{email}</Text>
                  {fromLogin
                    ? "."
                    : ` can start a new account, we sent a ${OTP_LENGTH}-digit code to it.`}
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

                <TextField
                  label="Code"
                  value={code}
                  onChangeText={(text) => {
                    setCode(digitsOnly(text));
                    setCodeError(null);
                  }}
                  error={codeError}
                  editable={!loading}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  textContentType="oneTimeCode"
                  autoCorrect={false}
                  returnKeyType="go"
                  onSubmitEditing={submit}
                />

                <View className="mt-4 gap-3">
                  <Button label="Verify email" onPress={submit} loading={loading} />
                  <Button
                    label={secondsLeft > 0 ? `Resend code in ${secondsLeft} s` : "Resend code"}
                    variant="secondary"
                    onPress={resend}
                    loading={resending}
                    disabled={secondsLeft > 0}
                  />
                </View>

                {fromLogin ? null : (
                  <>
                    <View className="mt-4 flex-row flex-wrap items-center justify-center">
                      <Text className="font-body text-sm text-gray-600">Wrong address? </Text>
                      <Pressable
                        accessibilityRole="link"
                        onPress={() => router.replace("/sign-up")}
                        className="min-h-[44px] justify-center"
                      >
                        <Text className="font-body-semibold text-sm text-primary underline">
                          Use a different email
                        </Text>
                      </Pressable>
                    </View>

                    <View className="flex-row flex-wrap items-center justify-center">
                      <Text className="font-body text-sm text-gray-600">
                        Already have an account?{" "}
                      </Text>
                      <Pressable
                        accessibilityRole="link"
                        onPress={() => router.replace("/login")}
                        className="min-h-[44px] justify-center"
                      >
                        <Text className="font-body-semibold text-sm text-primary underline">
                          Log in
                        </Text>
                      </Pressable>
                    </View>
                  </>
                )}
              </>
            ) : (
              <>
                <Text className="mb-6 font-body text-base leading-6 text-ink">
                  We couldn&rsquo;t tell which email to check. Go back and create your account
                  again.
                </Text>
                <Button label="Create account" onPress={() => router.replace("/sign-up")} />
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
