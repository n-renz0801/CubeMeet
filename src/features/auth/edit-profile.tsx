import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";
import { AvatarEditor } from "@/features/auth/avatar-editor";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  PROFILE_LOAD_FAILED_MESSAGE,
  PROFILE_SAVE_FAILED_MESSAGE,
  fetchOwnProfile,
  normalizeBio,
  updateOwnProfile,
  validateDisplayName,
  type OwnProfile,
} from "@/features/auth/profile-api";

type LoadState = { kind: "loading" } | { kind: "ready"; profile: OwnProfile } | { kind: "error" };

function leave() {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace("/");
  }
}

// Loads the person's own profile, then shows the form with those values already filled in.
export function EditProfile({ userId }: { userId: string }) {
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  // Changing this number runs the load again (the "Try again" link).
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
    <View className="flex-1 px-5 pt-8">
      <View className="w-full max-w-[420px] self-center">
        {state.kind === "loading" ? (
          <View
            accessible
            accessibilityLabel="Loading your profile"
            accessibilityLiveRegion="polite"
            className="items-center"
          >
            <View className="h-24 w-24 rounded-[28px] bg-gray-200" />
            <View className="mt-7 h-12 w-full rounded-lg bg-gray-200" />
          </View>
        ) : (
          <View>
            <FormError message={PROFILE_LOAD_FAILED_MESSAGE} />
            <Pressable
              accessibilityRole="link"
              onPress={retry}
              className="min-h-[44px] justify-center self-start"
            >
              <Text className="font-body-semibold text-sm text-primary underline">Try again</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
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

  async function save() {
    if (saving) return;
    const nameMessage = validateDisplayName(displayName);
    setNameError(nameMessage);
    setSaveError(null);
    if (nameMessage) return;

    const nextName = displayName.trim();
    const nextBio = normalizeBio(bio);

    // Nothing changed: leave without a network call.
    if (nextName === initial.displayName && nextBio === initial.bio) {
      leave();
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
    leave();
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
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
          />
        </View>

        <View className="mt-4">
          <TextField
            label="Bio"
            value={bio}
            onChangeText={setBio}
            maxLength={BIO_MAX}
            counter={`${bio.length}/${BIO_MAX}`}
            hint="Optional. Shown on your profile."
            multiline
            autoCapitalize="sentences"
          />
        </View>

        <View className="mt-6">
          {saveError ? (
            <View className="mb-3">
              <FormError message={saveError} />
            </View>
          ) : null}
          <Button label="Save changes" onPress={save} loading={saving} disabled={photoBusy} />
        </View>
      </View>
    </ScrollView>
  );
}
