import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { GradientHeader, HEADER_OVERLAP } from "@/components/ui/gradient-header";
import { listAccounts } from "@/features/auth/account-store";
import { AccountsSheet } from "@/features/auth/accounts-sheet";

// Plain color string (Ionicons needs one). Same value as the `primary` token.
const PRIMARY = "#2457F5";

export function SignedOutProfile() {
  const [hasSaved, setHasSaved] = useState(false);
  const [accountsOpen, setAccountsOpen] = useState(false);

  // Accounts can still be saved here, for example after logging out offline.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      setStatusBarStyle("light");
      void listAccounts().then((saved) => {
        if (active) setHasSaved(saved.length > 0);
      });
      return () => {
        active = false;
        setStatusBarStyle("dark");
      };
    }, []),
  );

  // The person may have removed the last saved account in the sheet.
  function closeAccounts() {
    setAccountsOpen(false);
    void listAccounts().then((saved) => setHasSaved(saved.length > 0));
  }

  return (
    <ScrollView
      className="flex-1 bg-surface"
      contentContainerStyle={{ flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <GradientHeader title="Profile" large showBell={false} />
      <View
        className="grow rounded-t-[28px] bg-surface px-5 pb-10 pt-10"
        style={{ marginTop: -HEADER_OVERLAP }}
      >
        <View className="w-full max-w-[420px] self-center">
          <View className="items-center">
            <View className="h-[72px] w-[72px] items-center justify-center rounded-[16px] bg-primary/10">
              <Ionicons name="person" size={32} color={PRIMARY} />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-5 text-center font-heading-extrabold text-2xl leading-8 text-ink"
            >
              Log in to see your profile
            </Text>
            <Text className="mt-2 text-center font-body text-base leading-6 text-gray-600">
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
              className="min-h-[44px] justify-center"
            >
              <Text className="font-body-semibold text-sm text-primary underline">Terms</Text>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push("/legal/privacy")}
              className="min-h-[44px] justify-center"
            >
              <Text className="font-body-semibold text-sm text-primary underline">
                Privacy Policy
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
      <AccountsSheet visible={accountsOpen} currentUserId="" onClose={closeAccounts} />
    </ScrollView>
  );
}
