import { router } from "expo-router";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { goBackOr } from "@/components/ui/go-back";
import { Icon, type IconName } from "@/components/ui/icon";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Stage } from "@/components/ui/stage";
import { Tile, TileRow } from "@/components/ui/tile";
import { Toolbar } from "@/components/ui/toolbar";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import { accountSwitchingAvailable, listAccounts } from "@/features/auth/account-store";
import { logOutAndSwitch } from "@/features/auth/account-switch";
import {
  fetchOwnProfile,
  LOG_OUT_FAILED_MESSAGE,
  SIGN_OUT_OTHERS_DONE_MESSAGE,
  SIGN_OUT_OTHERS_FAILED_MESSAGE,
  signOutOtherDevices,
} from "@/features/auth/profile-api";
import { colors } from "@/theme/colors";

import { OtherAccounts } from "./other-accounts";

type Person = { displayName: string; username: string | null; avatarPath: string | null };

// Who is logged in: at once from what this phone remembers, then as the database has it.
function useMe(userId: string): Person | null {
  const [me, setMe] = useState<Person | null>(null);

  useEffect(() => {
    let active = true;
    void listAccounts().then((accounts) => {
      const saved = accounts.find((account) => account.userId === userId);
      if (!active || !saved?.displayName) return;
      const { displayName, username, avatarPath } = saved;
      setMe((now) => now ?? { displayName, username, avatarPath });
    });
    void fetchOwnProfile(userId).then((profile) => {
      if (active && profile) setMe(profile);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  return me;
}

export function SettingsScreen({ userId }: { userId: string }) {
  const me = useMe(userId);
  const [othersOut, setOthersOut] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const signOut = useConfirmAction<true>(
    async () => ({ ok: await signOutOtherDevices(), message: SIGN_OUT_OTHERS_FAILED_MESSAGE }),
    () => {
      setOthersOut(true);
      AccessibilityInfo.announceForAccessibility(SIGN_OUT_OTHERS_DONE_MESSAGE);
    },
  );

  // This phone only. When it worked there is no session any more, or the one of another account, and
  // the route closes this page; so only a failure changes something here.
  async function logOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    setProblem(null);
    if (await logOutAndSwitch()) return;
    setProblem(LOG_OUT_FAILED_MESSAGE);
    setLoggingOut(false);
  }

  return (
    <Page
      stage={
        <Stage
          toolbar={<Toolbar on="stage" title="Settings" onBack={() => goBackOr("/profile")} />}
        >
          <View className="pb-6 pt-6">
            <View className="min-h-[84px] flex-row items-center gap-4 px-5">
              {me ? (
                <>
                  <Avatar name={me.displayName} path={me.avatarPath} size={84} />
                  <View className="flex-1 gap-0.5">
                    <Text
                      numberOfLines={2}
                      maxFontSizeMultiplier={1.4}
                      className="type-heading-dialog text-on-primary"
                    >
                      {me.displayName}
                    </Text>
                    {me.username ? (
                      <Text numberOfLines={1} className="type-body-small text-on-stage">
                        {"@" + me.username}
                      </Text>
                    ) : null}
                  </View>
                </>
              ) : (
                <View className="h-[84px] w-[84px] rounded-full bg-on-primary/15" />
              )}
            </View>
            {accountSwitchingAvailable ? (
              <OtherAccounts userId={userId} locked={loggingOut} onProblem={setProblem} />
            ) : null}
          </View>
        </Stage>
      }
    >
      <View className="gap-3">
        {problem ? <FormError message={problem} /> : null}
        {othersOut ? <Note icon="check" text={SIGN_OUT_OTHERS_DONE_MESSAGE} /> : null}
        <View className="flex-row gap-3">
          <ActionTile icon="chat" label="Send feedback" onPress={() => router.push("/feedback")} />
          <ActionTile
            icon="phone"
            label="Sign out other devices"
            onPress={() => {
              setOthersOut(false);
              signOut.ask(true);
            }}
          />
        </View>
        <View className="overflow-hidden rounded-card bg-tint">
          <TileRow
            icon="doc"
            label="Terms"
            onPress={() => router.push("/legal/terms")}
            last={false}
          />
          <TileRow icon="lock" label="Privacy" onPress={() => router.push("/legal/privacy")} last />
        </View>
        <View className="overflow-hidden rounded-card bg-tint">
          <TileRow
            icon="logout"
            label="Log out"
            arrow={false}
            loading={loggingOut}
            onPress={() => void logOut()}
            last={false}
          />
          <TileRow
            icon="trash"
            label="Delete account"
            onPress={() => router.push("/delete-account")}
            danger
            last
          />
        </View>
      </View>
      <ConfirmDialog
        {...signOut.dialog}
        tone="primary"
        title="Sign out other devices?"
        message="This phone stays logged in."
        confirmLabel="Sign out"
      />
    </Page>
  );
}

function ActionTile({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  return (
    <Tile label={label} onPress={onPress} className="min-h-[124px] flex-1">
      <View pointerEvents="none" className="flex-1 justify-between gap-3 p-[18px]">
        <Icon name={icon} size={28} color={colors.primary} />
        <Text className="type-heading-group text-ink">{label}</Text>
      </View>
    </Tile>
  );
}
