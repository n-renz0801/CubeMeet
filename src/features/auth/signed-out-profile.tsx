import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/ui/logo-mark";
import { Screen } from "@/components/ui/screen";
import { listAccounts } from "@/features/auth/account-store";
import { AccountsSheet } from "@/features/auth/accounts-sheet";

export function SignedOutProfile() {
  const [hasSaved, setHasSaved] = useState(false);
  const [accountsOpen, setAccountsOpen] = useState(false);

  // Accounts can still be saved here, for example after logging out offline.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void listAccounts().then((saved) => {
        if (active) setHasSaved(saved.length > 0);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  // The person may have removed the last saved account in the sheet.
  function closeAccounts() {
    setAccountsOpen(false);
    void listAccounts().then((saved) => setHasSaved(saved.length > 0));
  }

  return (
    <Screen title="Profile" large>
      <View className="w-full max-w-[420px] self-center">
        <View className="items-center">
          <LogoMark size={72} />
          <Text
            accessibilityRole="header"
            className="mt-5 text-center font-heading-extrabold text-lg text-ink"
          >
            Log in to see your profile
          </Text>
          <Text className="mt-2 text-center font-body text-base leading-6 text-muted">
            Create an account to build your cubing profile.
          </Text>
        </View>

        <View className="mt-8 gap-3">
          <Button label="Log in" onPress={() => router.push("/login")} />
          <Button
            label="Create account"
            variant="secondary"
            onPress={() => router.push("/sign-up")}
          />
          {hasSaved ? (
            <Button
              label="Choose a saved account"
              variant="tonal"
              onPress={() => setAccountsOpen(true)}
            />
          ) : null}
        </View>

        <View className="mt-6 flex-row flex-wrap items-center justify-center gap-x-6">
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/legal/terms")}
            className="min-h-[44px] justify-center active:opacity-70"
          >
            <Text className="font-body-semibold text-sm text-primary underline">Terms</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push("/legal/privacy")}
            className="min-h-[44px] justify-center active:opacity-70"
          >
            <Text className="font-body-semibold text-sm text-primary underline">
              Privacy Policy
            </Text>
          </Pressable>
        </View>
      </View>
      <AccountsSheet visible={accountsOpen} currentUserId="" onClose={closeAccounts} />
    </Screen>
  );
}
