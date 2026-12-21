import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { AccessibilityInfo, Pressable, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { SettingsGroup, SettingsRow } from "@/components/ui/settings-group";
import {
  LOG_OUT_FAILED_MESSAGE,
  SIGN_OUT_OTHERS_DONE_MESSAGE,
  SIGN_OUT_OTHERS_FAILED_MESSAGE,
  signOutOtherDevices,
} from "@/features/auth/profile-api";
import { logOutAndSwitch } from "@/features/auth/account-switch";

// Same value as the `success` token in tailwind.config.js (Ionicons needs a plain color string).
const SUCCESS = "#17803D";

export function Settings() {
  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
    >
      <View className="w-full max-w-[420px] self-center">
        <SettingsGroup>
          <SignOutOtherDevices />
        </SettingsGroup>

        <View className="mt-6">
          <SettingsGroup>
            <SettingsRow
              icon="document-text-outline"
              label="Terms of Service"
              onPress={() => router.push("/legal/terms")}
            />
            <SettingsRow
              icon="shield-checkmark-outline"
              label="Privacy Policy"
              onPress={() => router.push("/legal/privacy")}
            />
          </SettingsGroup>
        </View>

        <View className="mt-6">
          <LogOut />
        </View>
      </View>
    </ScrollView>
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
        icon="phone-portrait-outline"
        label="Sign out other devices"
        onPress={toggle}
        trailing={open ? "chevron-up" : "chevron-down"}
        expanded={open}
      />
      {open ? (
        <View className="px-4 pb-3">
          {status === "done" ? (
            <View accessibilityLiveRegion="polite" className="min-h-[44px] flex-row items-center">
              <Ionicons name="checkmark-circle" size={20} color={SUCCESS} />
              <Text className="ml-2 flex-1 font-body-medium text-base text-success">
                {SIGN_OUT_OTHERS_DONE_MESSAGE}
              </Text>
            </View>
          ) : (
            <View>
              <Text className="font-body text-sm leading-5 text-gray-600">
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
                className="mt-1 min-h-[44px] items-center justify-center"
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

// Signs out this device only. On success the session becomes null and the Settings route
// takes the person back to the tabs, so only a failure needs to update anything here.
function LogOut() {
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
      <SettingsGroup>
        <SettingsRow
          icon="log-out-outline"
          label="Log out"
          tone="danger"
          trailing={null}
          loading={loggingOut}
          onPress={logOut}
        />
      </SettingsGroup>
      {error ? (
        <View className="mt-3">
          <FormError message={error} />
        </View>
      ) : null}
    </View>
  );
}
