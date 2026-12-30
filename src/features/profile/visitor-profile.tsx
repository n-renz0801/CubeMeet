import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";

import { Page } from "@/components/ui/page";
import { Stage } from "@/components/ui/stage";
import { StateBlock } from "@/components/ui/state-block";
import { TileRow } from "@/components/ui/tile";
import { Title } from "@/components/ui/title";
import { Toolbar } from "@/components/ui/toolbar";
import { listAccounts } from "@/features/auth/account-store";
import { AccountsSheet } from "@/features/auth/accounts-sheet";
import { Brand, LogInPill, TabCube } from "@/features/cubemeets/live/live-header";

// The Profile tab without an account. While the session loads only the stage shows.
export function VisitorProfile({ loading }: { loading: boolean }) {
  const [hasSaved, setHasSaved] = useState(false);
  const [choosing, setChoosing] = useState(false);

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

  // The last saved account may have been removed in the sheet.
  function closeAccounts() {
    setChoosing(false);
    void listAccounts().then((saved) => setHasSaved(saved.length > 0));
  }

  return (
    <Page
      tab
      stage={
        <Stage
          toolbar={
            <Toolbar on="stage" left={<Brand />} right={loading ? undefined : <LogInPill />} />
          }
          art={<TabCube size={136} right={-26} drop={26} />}
        >
          <View className="px-5 pb-5 pt-[26px]">
            <Title kind="stage" className="text-on-primary">
              Profile
            </Title>
          </View>
        </Stage>
      }
    >
      {loading ? null : (
        <>
          <StateBlock
            art="first"
            title="Log in to see your profile"
            line="Your times and friends live here."
            action={{ label: "Create account", onPress: () => router.push("/sign-up") }}
          />
          <View className="overflow-hidden rounded-card bg-tint">
            {hasSaved ? (
              <TileRow
                icon="swap"
                label="Accounts on this phone"
                onPress={() => setChoosing(true)}
                last={false}
              />
            ) : null}
            <TileRow
              icon="doc"
              label="Terms"
              onPress={() => router.push("/legal/terms")}
              last={false}
            />
            <TileRow
              icon="lock"
              label="Privacy"
              onPress={() => router.push("/legal/privacy")}
              last
            />
          </View>
        </>
      )}
      <AccountsSheet visible={choosing} currentUserId="" onClose={closeAccounts} />
    </Page>
  );
}
