import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import {
  REQUEST_USERNAME_FAILURE_MESSAGES,
  requestUsernameEmail,
} from "@/features/auth/forgot-username-api";
import { validateEmail } from "@/features/auth/sign-up-api";

export default function ForgotUsernameScreen() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit() {
    if (loading) return;

    const nextEmailError = validateEmail(email);
    setEmailError(nextEmailError);
    setFormError(null);
    if (nextEmailError) return;

    setLoading(true);
    const trimmedEmail = email.trim();
    const result = await requestUsernameEmail(trimmedEmail);
    setLoading(false);

    if (!result.ok) {
      setFormError(REQUEST_USERNAME_FAILURE_MESSAGES[result.reason]);
      return;
    }
    // Same confirmation whether or not an account uses this email.
    setSentTo(trimmedEmail);
  }

  function useDifferentEmail() {
    setSentTo(null);
    setFormError(null);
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
              Find your username
            </Text>

            {sentTo ? (
              <View>
                <Text
                  accessibilityLiveRegion="polite"
                  className="mb-3 font-body text-base leading-6 text-ink"
                >
                  {"If an account uses "}
                  <Text className="font-body-semibold">{sentTo}</Text>
                  {", we've sent its username to that address."}
                </Text>
                <Text className="mb-6 font-body text-base leading-6 text-gray-600">
                  It can take a few minutes, so check your spam folder too. We send at most one
                  email an hour.
                </Text>
                <Button label="Back to log in" onPress={() => router.replace("/login")} />
                <Pressable
                  accessibilityRole="button"
                  onPress={useDifferentEmail}
                  className="mt-2 min-h-[44px] items-center justify-center"
                >
                  <Text className="font-body-semibold text-base text-primary">
                    Use a different email
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View>
                <Text className="mb-6 font-body text-base leading-6 text-ink">
                  Enter the email you signed up with. If an account uses it, we&apos;ll email its
                  username to you.
                </Text>

                {formError ? (
                  <View className="mb-4">
                    <FormError message={formError} />
                  </View>
                ) : null}

                <TextField
                  label="Email"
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
                  returnKeyType="go"
                  onSubmitEditing={submit}
                />

                <View className="mt-4">
                  <Button label="Send username" onPress={submit} loading={loading} />
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
