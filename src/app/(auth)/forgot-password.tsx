import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";

import { BackHeader } from "@/components/ui/back-header";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import { OTP_LENGTH } from "@/features/auth/verify-email-api";
import { SEND_CODE_FAILURE_MESSAGES, sendRecoveryCode } from "@/features/auth/reset-password-api";
import { validateEmail } from "@/features/auth/sign-up-api";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (loading) return;

    const nextEmailError = validateEmail(email);
    setEmailError(nextEmailError);
    setFormError(null);
    if (nextEmailError) return;

    setLoading(true);
    const trimmedEmail = email.trim();
    const result = await sendRecoveryCode(trimmedEmail);
    setLoading(false);

    if (!result.ok) {
      setFormError(SEND_CODE_FAILURE_MESSAGES[result.reason]);
      return;
    }
    // Same next screen whether or not an account uses this email.
    router.push({ pathname: "/reset-password", params: { email: trimmedEmail } });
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
              Reset your password
            </Text>
            <Text className="mb-6 font-body text-base leading-6 text-ink">
              {`Enter the email you signed up with. If an account uses it, we'll send a ${OTP_LENGTH}-digit code.`}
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
              <Button label="Send code" onPress={submit} loading={loading} />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
