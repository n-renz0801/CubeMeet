import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Keyboard, Text, View } from "react-native";

import { Arrive } from "@/components/ui/arrive";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { goBackOr } from "@/components/ui/go-back";
import { ListRow } from "@/components/ui/list-row";
import { Page } from "@/components/ui/page";
import { LoadingRows } from "@/components/ui/row-skeleton";
import { ErrorBlock } from "@/components/ui/state-block";
import { TextField } from "@/components/ui/text-field";
import { Toolbar } from "@/components/ui/toolbar";
import { useRefreshOnReturn } from "@/components/ui/use-refresh-on-return";
import { logOutAndSwitch } from "@/features/auth/account-switch";
import { usePageLoad } from "@/features/cubemeets/page-load";
import { supabase } from "@/lib/supabase";

import {
  DELETE_ACCOUNT_FAILURE_MESSAGES,
  deleteAccount,
  fetchBlockers,
  type DeleteAccountFailure,
} from "./delete-account-api";

// Deleting your account: what goes and what stays, your password, one last question. While you still own
// a community or run a Cubemeet that is not finished, the page lists those instead.
export function DeleteAccountScreen({ userId }: { userId: string }) {
  const { state, refresh, retry } = usePageLoad(useCallback(() => fetchBlockers(userId), [userId]));
  useRefreshOnReturn(refresh);

  const [password, setPassword] = useState("");
  const [asking, setAsking] = useState(false);
  // Stays on after a success until the screen closes.
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<DeleteAccountFailure | null>(null);

  const ready = state.kind === "ready" ? state : null;
  const blocked = ready !== null && ready.communities.length + ready.cubemeets.length > 0;

  async function confirm() {
    if (busy) return;
    setBusy(true);
    const result = await deleteAccount(password);
    if (!result.ok) {
      setFailure(result.reason);
      setBusy(false);
      setAsking(false);
      // Something was made or handed over to this person since the page opened.
      if (result.reason === "owns_community" || result.reason === "owns_cubemeet") void refresh();
      return;
    }
    setAsking(false);
    // Takes this account off the phone and moves to another saved one, if there is one.
    await logOutAndSwitch();
    // Signed out: the Settings screen underneath closes everything. Switched: close it here.
    const { data } = await supabase.auth.getSession();
    if (data.session && router.canDismiss()) router.dismissAll();
  }

  return (
    <Page
      toolbar={<Toolbar title="Delete account" onBack={() => goBackOr("/settings")} />}
      footer={
        ready ? (
          <View className="gap-3">
            {failure && failure !== "wrong_password" && !blocked ? (
              <FormError message={DELETE_ACCOUNT_FAILURE_MESSAGES[failure]} />
            ) : null}
            <Button
              label="Delete account"
              variant="danger-main"
              large
              disabled={blocked || password.length === 0}
              loading={busy && !asking}
              onPress={() => {
                Keyboard.dismiss();
                setFailure(null);
                setAsking(true);
              }}
            />
          </View>
        ) : undefined
      }
    >
      {ready === null ? (
        state.kind === "loading" ? (
          <LoadingRows label="Loading" rows={2} />
        ) : (
          <ErrorBlock onRetry={retry} />
        )
      ) : blocked ? (
        <Arrive>
          <View>
            <Text className="type-body-regular mb-2 text-neutral">Finish these first.</Text>
            {ready.communities.map(({ id, name }, index) => (
              <ListRow
                key={id}
                icon="people"
                title={name}
                detail="Hand it over or delete it"
                onPress={() => router.push({ pathname: "/community-manage", params: { id } })}
                last={ready.cubemeets.length === 0 && index === ready.communities.length - 1}
              />
            ))}
            {ready.cubemeets.map(({ id, name }, index) => (
              <ListRow
                key={id}
                icon="meets"
                title={name}
                detail="Hand it over or delete it"
                onPress={() => router.push({ pathname: "/cubemeet-manage", params: { id } })}
                last={index === ready.cubemeets.length - 1}
              />
            ))}
          </View>
        </Arrive>
      ) : (
        <Arrive>
          <View className="gap-7">
            <Part
              title="Goes away"
              text="Your profile, friends, community memberships and drafts, and your times in Cubemeets that are not finished."
            />
            <Part
              title="Stays"
              text={"Results from finished Cubemeets. They show \u201cDeleted User\u201d."}
            />
            <TextField
              label="Password"
              isPassword
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setFailure(null);
              }}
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
          </View>
        </Arrive>
      )}
      <ConfirmDialog
        visible={asking}
        title="Delete your account?"
        message="This cannot be undone."
        confirmLabel="Delete"
        phase={busy ? "working" : "ready"}
        onCancel={() => setAsking(false)}
        onConfirm={() => void confirm()}
      />
    </Page>
  );
}

function Part({ title, text }: { title: string; text: string }) {
  return (
    <View className="gap-2.5">
      <Text accessibilityRole="header" className="type-heading-section text-ink">
        {title}
      </Text>
      <Text className="type-body-regular text-neutral">{text}</Text>
    </View>
  );
}
