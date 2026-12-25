import { useEffect, useRef, useState } from "react";
import { TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { ErrorBlock } from "@/components/ui/state-block";
import { TextField } from "@/components/ui/text-field";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";
import { AvatarEditor } from "@/features/auth/avatar-editor";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  PROFILE_SAVE_FAILED_MESSAGE,
  fetchOwnProfile,
  normalizeBio,
  updateOwnProfile,
  validateDisplayName,
  type OwnProfile,
} from "@/features/auth/profile-api";

type LoadState = { kind: "loading" } | { kind: "ready"; profile: OwnProfile } | { kind: "error" };

const TITLE = "Edit profile";

function goBack() {
  goBackOr("/profile");
}

// Loads the person's own profile, then shows the form with those values already filled in.
export function EditProfile({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  // Changing this number runs the load again (Try again).
  const [attempt, setAttempt] = useState(0);

  // State is only set in the promise callback, never directly in the effect body.
  useEffect(() => {
    let active = true;
    fetchOwnProfile(userId).then((profile) => {
      if (!active) return;
      setState(profile ? { kind: "ready", profile } : { kind: "error" });
    });
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  function retry() {
    setState({ kind: "loading" });
    setAttempt((value) => value + 1);
  }

  if (state.kind === "ready") {
    return <EditProfileForm userId={userId} initial={state.profile} />;
  }

  return (
    <Screen title={TITLE} onBack={goBack}>
      <View className="w-full max-w-[420px] self-center">
        {state.kind === "loading" ? (
          <View
            accessible
            accessibilityLabel="Loading your profile"
            accessibilityLiveRegion="polite"
            className="items-center"
          >
            <View className="h-24 w-24 rounded-3xl bg-bone" />
            <View className="mt-7 h-12 w-full rounded-lg bg-bone" />
          </View>
        ) : (
          <ErrorBlock title={"Couldn\u2019t load your profile"} onRetry={retry} />
        )}
      </View>
    </Screen>
  );
}

function EditProfileForm({ userId, initial }: { userId: string; initial: OwnProfile }) {
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [bio, setBio] = useState(initial.bio ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [avatarPath, setAvatarPath] = useState(initial.avatarPath);
  // True while the picture is uploading or being removed.
  const [photoBusy, setPhotoBusy] = useState(false);
  const bioRef = useRef<TextInput>(null);

  const nextName = displayName.trim();
  const nextBio = normalizeBio(bio);
  // The picture is not part of this: it is saved the moment it changes.
  const changed = nextName !== initial.displayName || nextBio !== initial.bio;
  const { leave, dialog } = useDiscardGuard({ changed, busy: saving });

  async function save() {
    if (saving) return;
    const nameMessage = validateDisplayName(displayName);
    setNameError(nameMessage);
    setSaveError(null);
    if (nameMessage) return;

    // Nothing changed: leave without a network call.
    if (!changed) {
      goBack();
      return;
    }

    setSaving(true);
    const ok = await updateOwnProfile(userId, { displayName: nextName, bio: nextBio });
    if (!ok) {
      setSaveError(PROFILE_SAVE_FAILED_MESSAGE);
      setSaving(false);
      return;
    }
    // The Profile tab reloads when it comes back into focus, so it shows the new values.
    leave(goBack);
  }

  return (
    <Screen
      title={TITLE}
      onBack={goBack}
      footer={
        <View className="gap-2">
          {saveError ? <FormError message={saveError} /> : null}
          <Button
            label="Save changes"
            large
            onPress={() => void save()}
            loading={saving}
            disabled={photoBusy}
          />
        </View>
      }
    >
      <View className="w-full max-w-[420px] self-center">
        <AvatarEditor
          userId={userId}
          name={displayName}
          path={avatarPath}
          onPathChange={setAvatarPath}
          busy={photoBusy}
          onBusyChange={setPhotoBusy}
        />

        <View className="mt-3">
          <TextField
            label="Display name"
            value={displayName}
            onChangeText={(value) => {
              setDisplayName(value);
              setNameError(null);
            }}
            maxLength={DISPLAY_NAME_MAX}
            counter={`${displayName.length}/${DISPLAY_NAME_MAX}`}
            error={nameError}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => bioRef.current?.focus()}
          />
        </View>

        <View className="mt-4">
          <TextField
            label="Bio"
            inputRef={bioRef}
            value={bio}
            onChangeText={setBio}
            maxLength={BIO_MAX}
            counter={`${bio.length}/${BIO_MAX}`}
            hint="Optional. Shown on your profile."
            multiline
            autoCapitalize="sentences"
          />
        </View>
      </View>
      {dialog}
    </Screen>
  );
}
