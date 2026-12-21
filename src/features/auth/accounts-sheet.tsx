import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { forgetAccount, listAccounts, type SavedAccount } from "@/features/auth/account-store";
import { SWITCH_FAILED_MESSAGE, switchAccount } from "@/features/auth/account-switch";
import { BottomSheet } from "@/features/cubemeets/rounds-parts";

// Plain color strings (icons need them).
const PRIMARY = "#2457F5";
const ERROR = "#C62828";

// The Accounts sheet (approved 21 Dec 2026): the current account first, then the others by last
// use, then Add account. An account whose session stopped working offers Log in again and Remove.
export function AccountsSheet({
  visible,
  currentUserId,
  onClose,
}: {
  visible: boolean;
  currentUserId: string;
  onClose: () => void;
}) {
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  function reload() {
    void listAccounts().then((saved) =>
      setAccounts(
        [...saved].sort(
          (a, b) => Number(b.userId === currentUserId) - Number(a.userId === currentUserId),
        ),
      ),
    );
  }

  useEffect(() => {
    if (!visible) return;
    let active = true;
    void listAccounts().then((saved) => {
      if (!active) return;
      setAccounts(
        [...saved].sort(
          (a, b) => Number(b.userId === currentUserId) - Number(a.userId === currentUserId),
        ),
      );
    });
    return () => {
      active = false;
    };
  }, [visible, currentUserId]);

  function close() {
    if (busyId) return;
    setErrorText(null);
    onClose();
  }

  function openLogin(identifier?: string) {
    close();
    router.push(identifier ? { pathname: "/login", params: { identifier } } : "/login");
  }

  // On success the Profile screen is rebuilt for the new account, which also removes this sheet.
  function choose(account: SavedAccount) {
    if (busyId) return;
    if (account.userId === currentUserId) {
      close();
      return;
    }
    if (account.needsLogin) {
      openLogin(account.username ?? account.email ?? undefined);
      return;
    }
    setErrorText(null);
    setBusyId(account.userId);
    void switchAccount(account.userId).then((result) => {
      setBusyId(null);
      if (result === "ok") {
        onClose();
        return;
      }
      if (result === "failed") setErrorText(SWITCH_FAILED_MESSAGE);
      reload();
    });
  }

  function remove(userId: string) {
    if (busyId) return;
    void forgetAccount(userId).then(reload);
  }

  return (
    <BottomSheet
      visible={visible}
      title="Accounts"
      closeLabel="Close accounts"
      onClose={close}
      footer={null}
    >
      {errorText ? (
        <View accessibilityRole="alert" className="mb-3 flex-row items-center gap-3 px-1">
          <Ionicons name="alert-circle" size={20} color={ERROR} />
          <Text className="flex-1 font-body-medium text-sm leading-5 text-error">{errorText}</Text>
        </View>
      ) : null}

      <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
        {accounts.map((account, index) => {
          const current = account.userId === currentUserId;
          const expired = account.needsLogin && !current;
          const name = account.displayName ?? account.username ?? account.email ?? "Account";
          const handle = account.username ? "@" + account.username : null;
          const note = current ? "Current" : expired ? "Log in again" : null;
          return (
            <View
              key={account.userId}
              className={
                "flex-row items-center" + (index === 0 ? "" : " border-t border-ink/[0.08]")
              }
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={[name, handle, note].filter(Boolean).join(", ")}
                accessibilityState={{
                  selected: current,
                  busy: busyId === account.userId,
                  disabled: busyId !== null,
                }}
                onPress={() => choose(account)}
                className="min-h-[64px] flex-1 flex-row items-center gap-3 px-4 py-3 active:opacity-80"
              >
                <Avatar name={name} path={account.avatarPath} size={40} />
                <View className="flex-1">
                  <Text numberOfLines={1} className="font-body-semibold text-base text-ink">
                    {name}
                  </Text>
                  {handle ? (
                    <Text numberOfLines={1} className="font-body text-sm text-gray-600">
                      {handle}
                    </Text>
                  ) : null}
                  {expired ? (
                    <Text className="font-body-medium text-sm text-error">Log in again</Text>
                  ) : null}
                </View>
                {busyId === account.userId ? <ActivityIndicator color={PRIMARY} /> : null}
                {current ? (
                  <View className="flex-row items-center gap-1">
                    <Ionicons name="checkmark-circle" size={20} color={PRIMARY} />
                    <Text className="font-body-semibold text-sm text-primary">Current</Text>
                  </View>
                ) : null}
              </Pressable>
              {expired ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Remove " + name + " from this device"}
                  onPress={() => remove(account.userId)}
                  className="min-h-[44px] justify-center px-4 active:opacity-80"
                >
                  <Text className="font-body-semibold text-sm text-primary">Remove</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
        <Pressable
          accessibilityRole="button"
          onPress={() => openLogin()}
          className="min-h-[64px] flex-row items-center gap-3 border-t border-ink/[0.08] px-4 py-3 active:opacity-80"
        >
          <View className="h-[40px] w-[40px] items-center justify-center rounded-full bg-primary/10">
            <Ionicons name="person-add" size={20} color={PRIMARY} />
          </View>
          <Text className="flex-1 font-body-semibold text-base text-primary">Add account</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}
