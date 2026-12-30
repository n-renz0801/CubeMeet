import type { RefObject } from "react";
import { Pressable, Text, View, type TextInput } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ListRow } from "@/components/ui/list-row";
import { SegmentedControl } from "@/components/ui/segmented-control";
import type { SavedAccount } from "@/features/auth/account-store";
import { BadgeField, JoinedFields } from "@/features/auth/getting-in/fields";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import { HintLine } from "@/features/auth/getting-in/sign-up-front";
import type { LogInForm } from "@/features/auth/getting-in/use-log-in";
import type { Forgotten, RecoveryForm } from "@/features/auth/getting-in/use-recovery";

export function LogInFront({
  layout,
  form,
  nameRef,
  passwordRef,
  onDone,
  onHelp,
}: {
  layout: Layout;
  form: LogInForm;
  nameRef: RefObject<TextInput | null>;
  passwordRef: RefObject<TextInput | null>;
  onDone: () => void;
  onHelp: () => void;
}) {
  return (
    <>
      <View className="absolute inset-x-5" style={{ top: layout.loginY }}>
        <JoinedFields
          layout={layout}
          bad={form.problem !== null}
          first={{
            ref: nameRef,
            label: "Username or email",
            value: form.identifier,
            onChangeText: form.typeIdentifier,
            editable: !form.loading,
            autoCapitalize: "none",
            autoCorrect: false,
            autoComplete: "username",
            textContentType: "username",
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
            autoComplete: "current-password",
            textContentType: "password",
            returnKeyType: "go",
            submitBehavior: "submit",
            onSubmitEditing: onDone,
          }}
        />
      </View>
      <View
        className="absolute inset-x-5 h-11 flex-row items-center justify-center gap-3"
        style={{ top: layout.helpY }}
      >
        {form.problem ? (
          <Text
            accessibilityLiveRegion="polite"
            numberOfLines={2}
            maxFontSizeMultiplier={MAX_FONT}
            className="type-label-caption shrink text-error"
          >
            {form.problem}
          </Text>
        ) : null}
        <Pressable
          accessibilityRole="button"
          onPress={onHelp}
          className="h-11 justify-center px-1 active:opacity-70"
        >
          <Text
            maxFontSizeMultiplier={MAX_FONT}
            textBreakStrategy="simple"
            className="type-label-control px-0.5 text-primary"
          >
            Can&apos;t log in?
          </Text>
        </Pressable>
      </View>
    </>
  );
}

const FORGOTTEN: { key: Forgotten; label: string }[] = [
  { key: "password", label: "Forgot password" },
  { key: "username", label: "Forgot username" },
];

export function RecoverFront({
  layout,
  form,
  emailRef,
  onDone,
}: {
  layout: Layout;
  form: RecoveryForm;
  emailRef: RefObject<TextInput | null>;
  onDone: () => void;
}) {
  return (
    <>
      <View className="absolute inset-x-5" style={{ top: layout.switchY }}>
        <SegmentedControl
          options={FORGOTTEN}
          value={form.forgotten}
          onChange={form.choose}
          disabled={form.loading}
        />
      </View>
      <View className="absolute inset-x-5" style={{ top: layout.emailY }}>
        <BadgeField
          ref={emailRef}
          label="Email"
          layout={layout}
          bad={form.emailHint?.bad ?? false}
          value={form.email}
          onChangeText={form.typeEmail}
          editable={!form.loading}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="go"
          submitBehavior="submit"
          onSubmitEditing={onDone}
        />
        {form.emailHint ? <HintLine layout={layout} hint={form.emailHint} /> : null}
      </View>
    </>
  );
}

export function AccountsFront({
  layout,
  accounts,
  problem,
  onChoose,
  onOther,
}: {
  layout: Layout;
  accounts: SavedAccount[];
  problem: string | null;
  onChoose: (account: SavedAccount) => void;
  onOther: () => void;
}) {
  return (
    <>
      <View className="absolute inset-x-5" style={{ top: layout.accountsTitleY }}>
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={MAX_FONT}
          textBreakStrategy="simple"
          className={
            problem
              ? "type-body-small pt-1 text-center text-error"
              : "type-heading-dialog text-center text-ink"
          }
        >
          {problem ?? "Who\u2019s solving?"}
        </Text>
      </View>
      <View className="absolute inset-x-5" style={{ top: layout.accountsY }}>
        {accounts.map((account) => {
          const name = account.displayName ?? account.username ?? account.email ?? "Account";
          return (
            <ListRow
              key={account.userId}
              picture={<Avatar name={name} path={account.avatarPath} size={44} />}
              title={name}
              detail={
                account.needsLogin
                  ? "Log in again"
                  : account.username
                    ? "@" + account.username
                    : undefined
              }
              arrow={false}
              onPress={() => onChoose(account)}
            />
          );
        })}
        <ListRow icon="plus" title="Another account" arrow={false} last onPress={onOther} />
      </View>
    </>
  );
}
