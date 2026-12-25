import { router } from "expo-router";
import { useState, type ComponentProps } from "react";
import { Keyboard, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { CARD_SHADOW } from "@/components/ui/card-shadow";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextField } from "@/components/ui/text-field";
import { logOutAndSwitch } from "@/features/auth/account-switch";
import { supabase } from "@/lib/supabase";

import {
  DELETE_ACCOUNT_FAILURE_MESSAGES,
  deleteAccount,
  type DeleteAccountFailure,
} from "./delete-account-api";

const REMOVED = [
  "Your profile, picture and username",
  "Friends, requests and notifications",
  "Community memberships and Cubemeet drafts",
  "Your registrations, solves and organizer roles in Cubemeets that aren\u2019t concluded",
];

const KEPT = ["Results and records from concluded Cubemeets, shown as \u201cDeleted User\u201d"];

export function DeleteAccount() {
  const [password, setPassword] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  // Stays on after a success until the screen closes.
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<DeleteAccountFailure | null>(null);

  function changePassword(value: string) {
    setPassword(value);
    setFailure(null);
  }

  function ask() {
    Keyboard.dismiss();
    setFailure(null);
    setConfirmOpen(true);
  }

  async function confirm() {
    if (busy) return;
    setBusy(true);
    const result = await deleteAccount(password);
    if (!result.ok) {
      setFailure(result.reason);
      setBusy(false);
      setConfirmOpen(false);
      return;
    }
    setConfirmOpen(false);
    // Clears this account from the device and moves to another saved account, if there is one.
    await logOutAndSwitch();
    // Signed out: the Settings screen underneath closes everything. Switched: close it here.
    const { data } = await supabase.auth.getSession();
    if (data.session && router.canDismiss()) router.dismissAll();
  }

  return (
    <View>
      <SectionHeading icon="trash" title="What gets removed" />
      <List lines={REMOVED} />

      <View className="mt-8">
        <SectionHeading icon="archive" title="What stays" />
        <List lines={KEPT} />
      </View>

      <View className="mt-8">
        <SectionHeading icon="key" title={"Confirm it\u2019s you"} />
        <View style={CARD_SHADOW} className="rounded-2xl bg-card p-4">
          <Text className="mb-4 font-body text-base text-muted">
            Deleting your account can&apos;t be undone. Hand over or delete the communities you own
            and the unfinished Cubemeets you created first.
          </Text>
          <TextField
            label="Password"
            isPassword
            value={password}
            onChangeText={changePassword}
            error={
              failure === "wrong_password" ? DELETE_ACCOUNT_FAILURE_MESSAGES.wrong_password : null
            }
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            autoCorrect={false}
            maxLength={72}
            editable={!busy}
          />
          {failure && failure !== "wrong_password" ? (
            <View className="mt-3">
              <FormError message={DELETE_ACCOUNT_FAILURE_MESSAGES[failure]} />
            </View>
          ) : null}
          <View className="mt-4">
            <Button
              label="Delete account"
              variant="danger"
              disabled={password.length === 0}
              loading={busy && !confirmOpen}
              onPress={ask}
              large
            />
          </View>
        </View>
      </View>

      <ConfirmDialog
        visible={confirmOpen}
        title="Delete your account?"
        message={"This can\u2019t be undone."}
        confirmLabel="Delete"
        phase={busy ? "working" : "ready"}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void confirm()}
      />
    </View>
  );
}

function List({ lines }: { lines: ComponentProps<typeof Text>["children"][] }) {
  return (
    <View style={CARD_SHADOW} className="gap-3 rounded-2xl bg-card p-4">
      {lines.map((line, index) => (
        <View key={index} className="flex-row gap-3">
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no"
            className="font-body text-base text-muted"
          >
            {"\u2022"}
          </Text>
          <Text className="flex-1 font-body text-base text-ink">{line}</Text>
        </View>
      ))}
    </View>
  );
}
