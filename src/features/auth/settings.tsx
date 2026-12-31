import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { FormError } from "@/components/ui/form-error";
import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { Stage } from "@/components/ui/stage";
import { TileRow } from "@/components/ui/tile";
import { Toolbar } from "@/components/ui/toolbar";
import { accountSwitchingAvailable, listAccounts } from "@/features/auth/account-store";
import { logOutAndSwitch } from "@/features/auth/account-switch";
import { fetchOwnProfile, LOG_OUT_FAILED_MESSAGE } from "@/features/auth/profile-api";
import { PhoneNotificationsRow } from "@/features/notifications/phone-notifications-row";
import { pushAvailable } from "@/features/notifications/push";
import { openNewVersion, ownVersion, useNewVersion } from "@/features/updates/new-version";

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
  const { version } = useNewVersion();
  const [loggingOut, setLoggingOut] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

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
        {version ? (
          <View className="overflow-hidden rounded-card bg-tint">
            <TileRow
              icon="phone"
              label="New version"
              right={<Text className="type-body-small text-muted">{version}</Text>}
              onPress={openNewVersion}
              last
            />
          </View>
        ) : null}
        {pushAvailable ? <PhoneNotificationsRow onProblem={setProblem} /> : null}
        <View className="overflow-hidden rounded-card bg-tint">
          <TileRow
            icon="chat"
            label="Send feedback"
            onPress={() => router.push("/feedback")}
            last={false}
          />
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
            last={false}
          />
          <TileRow
            icon="info"
            label="Licenses"
            onPress={() => router.push("/legal/licenses")}
            last
          />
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
        {ownVersion ? (
          <Text className="type-body-small mt-2 text-center text-faint">
            {"Version " + ownVersion}
          </Text>
        ) : null}
      </View>
    </Page>
  );
}
