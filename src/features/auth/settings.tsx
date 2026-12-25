import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { AccessibilityInfo, Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { FormError } from "@/components/ui/form-error";
import { SectionHeading } from "@/components/ui/section-heading";
import { SettingsGroup, SettingsRow } from "@/components/ui/settings-group";
import { accountSwitchingAvailable } from "@/features/auth/account-store";
import { logOutAndSwitch } from "@/features/auth/account-switch";
import { AccountsSheet } from "@/features/auth/accounts-sheet";
import {
  LOG_OUT_FAILED_MESSAGE,
  SIGN_OUT_OTHERS_DONE_MESSAGE,
  SIGN_OUT_OTHERS_FAILED_MESSAGE,
  signOutOtherDevices,
} from "@/features/auth/profile-api";
import { colors } from "@/theme/colors";

export function Settings({ userId }: { userId: string }) {
  return (
    <View>
      <SectionHeading icon="lock-closed" title="Security" />
      <Card>
        <SignOutOtherDevices />
      </Card>

      <View className="mt-8">
        <SectionHeading icon="help-buoy" title="Support" />
        <Card>
          <SettingsRow
            icon="chatbubble-ellipses"
            label="Feedback"
            onPress={() => router.push("/feedback")}
          />
        </Card>
      </View>

      <View className="mt-8">
        <SectionHeading icon="document-text" title="Legal" />
        <Card>
          <SettingsRow
            icon="document-text"
            label="Terms of Service"
            onPress={() => router.push("/legal/terms")}
          />
          <SettingsRow
            icon="shield-checkmark"
            label="Privacy Policy"
            onPress={() => router.push("/legal/privacy")}
          />
        </Card>
      </View>

      <View className="mt-8">
        <SectionHeading icon="person" title="Account" />
        <Account userId={userId} />
      </View>
    </View>
  );
}

// The shadow sits on a wrapper so the group's own clipping does not cut it off.
function Card({ children }: { children: ReactNode }) {
  return (
    <View style={CARD_SHADOW} className="rounded-2xl">
      <SettingsGroup>{children}</SettingsGroup>
    </View>
  );
}

type OthersStatus = "idle" | "working" | "done";

// The row opens its explanation and confirm button below it (no modal). After a successful
// call the same space shows one green line.
function SignOutOtherDevices() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<OthersStatus>("idle");
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    if (status === "working") return;
    setOpen(!open);
    setStatus("idle");
    setError(null);
  }

  function cancel() {
    if (status === "working") return;
    setOpen(false);
    setError(null);
  }

  async function confirm() {
    if (status === "working") return;
    setStatus("working");
    setError(null);
    const ok = await signOutOtherDevices();
    if (ok) {
      setStatus("done");
      AccessibilityInfo.announceForAccessibility(SIGN_OUT_OTHERS_DONE_MESSAGE);
    } else {
      setStatus("idle");
      setError(SIGN_OUT_OTHERS_FAILED_MESSAGE);
    }
  }

  return (
    <View>
      <SettingsRow
        icon="phone-portrait"
        label="Sign out other devices"
        onPress={toggle}
        trailing={open ? "chevron-up" : "chevron-down"}
        expanded={open}
      />
      {open ? (
        <View className="px-4 pb-3">
          {status === "done" ? (
            <View accessibilityLiveRegion="polite" className="min-h-[44px] flex-row items-center">
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
              <Text className="ml-2 flex-1 font-body-medium text-base text-success">
                {SIGN_OUT_OTHERS_DONE_MESSAGE}
              </Text>
            </View>
          ) : (
            <View>
              <Text className="font-body text-sm leading-5 text-muted">
                You will stay signed in here. Every other device will need to log in again.
              </Text>
              {error ? (
                <View className="mt-3">
                  <FormError message={error} />
                </View>
              ) : null}
              <View className="mt-4">
                <Button
                  label="Sign out other devices"
                  variant="tonal"
                  onPress={confirm}
                  loading={status === "working"}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={cancel}
                className="mt-1 min-h-[44px] items-center justify-center active:opacity-70"
              >
                <Text className="font-body-semibold text-sm text-primary underline">Cancel</Text>
              </Pressable>
            </View>
          )}
        </View>
      ) : null}
    </View>
  );
}

// Log out signs out this device only. On success the session becomes null and the Settings route
// takes the person back to the tabs, so only a failure needs to update anything here.
function Account({ userId }: { userId: string }) {
  const [accountsOpen, setAccountsOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function logOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    setError(null);
    const ok = await logOutAndSwitch();
    if (!ok) {
      setError(LOG_OUT_FAILED_MESSAGE);
      setLoggingOut(false);
    }
  }

  return (
    <View>
      <Card>
        {accountSwitchingAvailable ? (
          <SettingsRow
            icon="swap-horizontal"
            label="Switch account"
            onPress={() => setAccountsOpen(true)}
          />
        ) : null}
        <SettingsRow
          icon="log-out"
          label="Log out"
          trailing={null}
          loading={loggingOut}
          onPress={logOut}
        />
        <SettingsRow
          icon="trash"
          label="Delete account"
          tone="danger"
          onPress={() => router.push("/delete-account")}
        />
      </Card>
      {error ? (
        <View className="mt-3">
          <FormError message={error} />
        </View>
      ) : null}
      <AccountsSheet
        visible={accountsOpen}
        currentUserId={userId}
        onClose={() => setAccountsOpen(false)}
        onSwitched={() => {
          if (router.canDismiss()) router.dismissAll();
        }}
      />
    </View>
  );
}
