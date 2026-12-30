import type { RefObject } from "react";
import { router } from "expo-router";
import { Pressable, Text, View, type TextInput } from "react-native";

import { Icon } from "@/components/ui/icon";
import { JoinedFields } from "@/features/auth/getting-in/fields";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import { PasswordRules } from "@/features/auth/getting-in/password-rules";
import type { RecoveryForm } from "@/features/auth/getting-in/use-recovery";
import type { SignUpForm } from "@/features/auth/getting-in/use-sign-up";
import { OTP_LENGTH } from "@/features/auth/verify-email-api";
import { colors } from "@/theme/colors";

// The line under the slot. What went wrong takes its place, so nothing moves.
function TopLine({
  layout,
  text,
  problem,
}: {
  layout: Layout;
  text: string;
  problem: string | null;
}) {
  return (
    <View
      accessibilityLiveRegion="polite"
      className="absolute inset-x-5 flex-row items-center justify-center gap-[7px]"
      style={{ top: layout.lineY }}
    >
      <Icon
        name={problem ? "alert" : "lock"}
        size={18}
        color={problem ? colors.error : colors.primary}
      />
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        maxFontSizeMultiplier={MAX_FONT}
        textBreakStrategy="simple"
        className={"type-label-control shrink " + (problem ? "text-error" : "text-neutral")}
      >
        {problem ?? text}
      </Text>
    </View>
  );
}

// Step 3 of a new account, on the white side: email, password and the terms.
export function PrivateSide({
  layout,
  form,
  active,
  emailRef,
  passwordRef,
  onDone,
}: {
  layout: Layout;
  form: SignUpForm;
  active: boolean;
  emailRef: RefObject<TextInput | null>;
  passwordRef: RefObject<TextInput | null>;
  onDone: () => void;
}) {
  return (
    <>
      <TopLine layout={layout} text="Only you see this side" problem={form.problem} />
      <View className="absolute inset-x-5" style={{ top: layout.privateY }}>
        <JoinedFields
          layout={layout}
          bad={form.problem !== null || form.rulesMissed}
          first={{
            ref: emailRef,
            label: "Email",
            value: form.email,
            onChangeText: form.typeEmail,
            editable: !form.loading,
            tabIndex: active ? 0 : -1,
            autoCapitalize: "none",
            autoCorrect: false,
            autoComplete: "email",
            keyboardType: "email-address",
            textContentType: "emailAddress",
            returnKeyType: "next",
            submitBehavior: "submit",
            onSubmitEditing: () => passwordRef.current?.focus(),
          }}
          password={{
            ref: passwordRef,
            label: "Password",
            value: form.password,
            onChangeText: form.typePassword,
            editable: !form.loading,
            tabIndex: active ? 0 : -1,
            autoComplete: "new-password",
            textContentType: "newPassword",
            returnKeyType: "go",
            submitBehavior: "submit",
            onSubmitEditing: onDone,
          }}
        />
      </View>
      <View className="absolute inset-x-5" style={{ top: layout.rulesY }}>
        <PasswordRules password={form.password} missed={form.rulesMissed} />
      </View>
      <View
        className="absolute left-6 right-5 flex-row items-center gap-3"
        style={{ top: layout.agreeY, height: layout.agree }}
      >
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: form.agreed, disabled: form.loading }}
          accessibilityLabel="I agree to the Terms and the Privacy Policy"
          disabled={form.loading}
          onPress={form.toggleAgreed}
          hitSlop={9}
          className="active:opacity-70"
        >
          <View
            className={
              "h-[26px] w-[26px] items-center justify-center rounded-mark border-2 " +
              (form.agreed
                ? "border-primary bg-primary"
                : form.agreeMissed
                  ? "border-error"
                  : "border-off")
            }
          >
            {form.agreed ? <Icon name="check" size={16} color={colors.onPrimary} /> : null}
          </View>
        </Pressable>
        <Text
          onPress={form.loading ? undefined : form.toggleAgreed}
          maxFontSizeMultiplier={MAX_FONT}
          className={"type-body-small shrink " + (form.agreeMissed ? "text-error" : "text-neutral")}
        >
          {"I agree to the "}
          <Text
            accessibilityRole="link"
            onPress={() => router.push("/legal/terms")}
            className="type-label-control text-primary"
          >
            Terms
          </Text>
          {"\nand the "}
          <Text
            accessibilityRole="link"
            onPress={() => router.push("/legal/privacy")}
            className="type-label-control text-primary"
          >
            Privacy Policy
          </Text>
        </Text>
      </View>
    </>
  );
}

// The code from the email and the new password together.
export function NewPasswordSide({
  layout,
  form,
  active,
  codeRef,
  passwordRef,
  onDone,
}: {
  layout: Layout;
  form: RecoveryForm;
  active: boolean;
  codeRef: RefObject<TextInput | null>;
  passwordRef: RefObject<TextInput | null>;
  onDone: () => void;
}) {
  // Nothing under the rules here, so the group stands a little lower.
  const lower = layout.compact ? 0 : 14;
  const shifted = { ...layout, lineY: layout.lineY + lower };
  return (
    <>
      <TopLine layout={shifted} text="We sent a code to your email" problem={form.problem} />
      <View className="absolute inset-x-5" style={{ top: layout.privateY + lower + 8 }}>
        <JoinedFields
          layout={layout}
          bad={form.problem !== null || form.rulesMissed}
          first={{
            ref: codeRef,
            label: "Code",
            value: form.code,
            onChangeText: form.typeCode,
            editable: !form.loading && !form.codeUsed,
            tabIndex: active ? 0 : -1,
            autoCorrect: false,
            autoComplete: "one-time-code",
            keyboardType: "number-pad",
            textContentType: "oneTimeCode",
            maxLength: OTP_LENGTH + 4,
            returnKeyType: "next",
            submitBehavior: "submit",
            onSubmitEditing: () => passwordRef.current?.focus(),
          }}
          password={{
            ref: passwordRef,
            label: "New password",
            value: form.password,
            onChangeText: form.typePassword,
            editable: !form.loading,
            tabIndex: active ? 0 : -1,
            autoComplete: "new-password",
            textContentType: "newPassword",
            returnKeyType: "go",
            submitBehavior: "submit",
            onSubmitEditing: onDone,
          }}
        />
      </View>
      <View className="absolute inset-x-5" style={{ top: layout.rulesY + lower + 17 }}>
        <PasswordRules password={form.password} missed={form.rulesMissed} />
      </View>
    </>
  );
}
