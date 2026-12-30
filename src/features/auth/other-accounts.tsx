import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, Text } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { forgetAccount, listAccounts, type SavedAccount } from "@/features/auth/account-store";
import { SWITCH_FAILED_MESSAGE, switchAccount } from "@/features/auth/account-switch";
import { colors } from "@/theme/colors";

const nameOf = (account: SavedAccount) =>
  account.displayName ?? account.username ?? account.email ?? "Account";

// The other accounts on this phone, one pill each: a tap switches. One whose session has ended asks to
// log in again, or to be taken off the phone. The last one adds an account.
export function OtherAccounts({
  userId,
  locked,
  onProblem,
}: {
  userId: string;
  // Something else is running (logging out).
  locked: boolean;
  onProblem: (message: string | null) => void;
}) {
  const [others, setOthers] = useState<SavedAccount[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [ended, setEnded] = useState<SavedAccount | null>(null);
  // Apart from `ended`, so the name stays while the question fades out.
  const [asking, setAsking] = useState(false);

  const read = useCallback(
    () => listAccounts().then((saved) => setOthers(saved.filter((item) => item.userId !== userId))),
    [userId],
  );
  useEffect(() => {
    void read();
  }, [read]);

  function ask(account: SavedAccount) {
    setEnded(account);
    setAsking(true);
  }

  // The tabs are made again for the new account.
  function choose(account: SavedAccount) {
    if (busyId || locked) return;
    onProblem(null);
    if (account.needsLogin) {
      ask(account);
      return;
    }
    setBusyId(account.userId);
    void switchAccount(account.userId).then((result) => {
      setBusyId(null);
      if (result === "ok") {
        if (router.canDismiss()) router.dismissAll();
        return;
      }
      if (result === "failed") onProblem(SWITCH_FAILED_MESSAGE);
      else ask(account);
      void read();
    });
  }

  return (
    <>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="mt-[18px] grow-0"
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
      >
        {others.map((account) => {
          const name = nameOf(account);
          const busy = busyId === account.userId;
          return (
            <Pressable
              key={account.userId}
              accessibilityRole="button"
              accessibilityLabel={
                account.needsLogin ? name + ", log in again" : "Switch to " + name
              }
              accessibilityState={{ busy, disabled: locked || busyId !== null }}
              onPress={() => choose(account)}
              className="h-[46px] max-w-[260px] flex-row items-center gap-2 rounded-full border border-on-primary/20 bg-on-primary/15 pl-1.5 pr-3.5 active:bg-on-primary/30"
            >
              <Avatar name={name} path={account.avatarPath} size={32} />
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.4}
                className="type-label-control shrink text-on-primary"
              >
                {name}
              </Text>
              {busy ? (
                <Spinner size={20} color={colors.onPrimary} />
              ) : (
                <Icon
                  name={account.needsLogin ? "lock" : "swap"}
                  size={20}
                  color={colors.onPrimary}
                />
              )}
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: locked || busyId !== null }}
          disabled={locked || busyId !== null}
          onPress={() => router.push("/login")}
          className="h-[46px] flex-row items-center gap-2 rounded-full border border-on-primary/20 bg-on-primary/15 pl-3 pr-4 active:bg-on-primary/30"
        >
          <Icon name="plus" size={20} color={colors.onPrimary} />
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.4}
            textBreakStrategy="simple"
            className="type-label-control px-0.5 text-on-primary"
          >
            Add account
          </Text>
        </Pressable>
      </ScrollView>
      <ConfirmDialog
        visible={asking}
        tone="primary"
        title={"Log in as " + (ended ? nameOf(ended) : "") + "?"}
        message="This phone was signed out of it."
        confirmLabel="Log in"
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          const identifier = ended?.username ?? ended?.email;
          router.push(identifier ? { pathname: "/login", params: { identifier } } : "/login");
        }}
        extra={{
          label: "Remove from this phone",
          onPress: () => {
            setAsking(false);
            if (ended) void forgetAccount(ended.userId).then(read);
          },
        }}
      />
    </>
  );
}
