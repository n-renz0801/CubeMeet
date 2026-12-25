import { router, useLocalSearchParams } from "expo-router";
import { useRef, useState } from "react";
import { Pressable, Text, View, type TextInput } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import { AuthScreen } from "@/features/auth/auth-screen";
import { LOGIN_FAILURE_MESSAGES, logIn } from "@/features/auth/login-api";
import { resendSignupCode } from "@/features/auth/verify-email-api";

export default function LoginScreen() {
  // Filled in when an expired saved account is chosen in the Accounts sheet.
  const params = useLocalSearchParams<{ identifier?: string }>();
  const [identifier, setIdentifier] = useState(params.identifier ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [identifierError, setIdentifierError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const passwordRef = useRef<TextInput>(null);

  async function submit() {
    if (loading) return;

    const trimmed = identifier.trim();
    const nextIdentifierError = trimmed ? null : "Enter your username or email.";
    const nextPasswordError = password ? null : "Enter your password.";
    setIdentifierError(nextIdentifierError);
    setPasswordError(nextPasswordError);
    setFormError(null);
    if (nextIdentifierError || nextPasswordError) return;

    setLoading(true);
    const result = await logIn(trimmed, password);

    if (!result.ok && result.reason === "email_not_confirmed" && result.email) {
      // The password was right but the email is not confirmed: send a fresh code and open the
      // verify-email screen. A failed resend is ignored; that screen has its own Resend button.
      await resendSignupCode(result.email);
      setLoading(false);
      router.replace({ pathname: "/verify-email", params: { email: result.email, from: "login" } });
      return;
    }

    setLoading(false);

    if (result.ok) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/");
      }
      return;
    }
    setFormError(LOGIN_FAILURE_MESSAGES[result.reason]);
  }

  return (
    <AuthScreen title="Log in">
      {formError ? (
        <View className="mb-4">
          <FormError message={formError} />
        </View>
      ) : null}

      <View className="gap-4">
        <TextField
          label="Username or email"
          value={identifier}
          onChangeText={(text) => {
            setIdentifier(text);
            setIdentifierError(null);
          }}
          error={identifierError}
          editable={!loading}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          label="Password"
          inputRef={passwordRef}
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setPasswordError(null);
          }}
          error={passwordError}
          editable={!loading}
          isPassword
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
      </View>

      <View className="flex-row flex-wrap justify-between gap-x-6">
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/forgot-password")}
          className="min-h-[44px] justify-center active:opacity-70"
        >
          <Text className="font-body-medium text-sm text-primary underline">Forgot password?</Text>
        </Pressable>
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push("/forgot-username")}
          className="min-h-[44px] justify-center active:opacity-70"
        >
          <Text className="font-body-medium text-sm text-primary underline">Forgot username?</Text>
        </Pressable>
      </View>

      <View className="mt-2">
        <Button label="Log in" onPress={submit} loading={loading} />
      </View>

      <View className="my-4 flex-row items-center gap-3">
        <View className="h-px flex-1 bg-line" />
        <Text className="font-body text-xs text-muted">or</Text>
        <View className="h-px flex-1 bg-line" />
      </View>

      <Button
        label="Create account"
        variant="secondary"
        onPress={() => router.replace("/sign-up")}
      />
    </AuthScreen>
  );
}
