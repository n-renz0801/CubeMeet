import { Image } from "expo-image";
import { useRef, useState } from "react";
import { TextInput, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Sheet } from "@/components/ui/sheet";
import { TextField } from "@/components/ui/text-field";
import { useConfirmAction } from "@/components/ui/use-confirm-action";
import {
  AVATAR_PICK_FAILED_MESSAGE,
  AVATAR_REMOVE_FAILED_MESSAGE,
  AVATAR_SAVE_FAILED_MESSAGE,
  avatarUrl,
  pickPhoto,
  removeAvatar,
  saveAvatar,
} from "@/features/auth/avatar-api";
import {
  BIO_MAX,
  DISPLAY_NAME_MAX,
  normalizeBio,
  PROFILE_SAVE_FAILED_MESSAGE,
  updateOwnProfile,
  validateDisplayName,
} from "@/features/auth/profile-api";
import type { PersonData } from "@/features/friends/people-api";
import { feel } from "@/lib/feel";

// Your name, what you say about yourself, and your picture. The check saves the words; a picture is saved
// the moment it is chosen. The parent mounts the sheet each time it opens.
export function EditProfileSheet({
  userId,
  profile,
  onClose,
  onChanged,
}: {
  userId: string;
  profile: PersonData["profile"];
  onClose: () => void;
  // Reads the profile again.
  onChanged: () => Promise<unknown>;
}) {
  // What the form started with: the page behind may read the profile again.
  const [initial] = useState(profile);
  const [name, setName] = useState(initial.displayName);
  const [about, setAbout] = useState(initial.bio ?? "");
  const [path, setPath] = useState(initial.avatarPath);
  const [nameError, setNameError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  // The picture is uploading.
  const [photoBusy, setPhotoBusy] = useState(false);
  // The same sheet shows what to do with the picture; its cross goes back to the form.
  const [onPhoto, setOnPhoto] = useState(false);
  const [asking, setAsking] = useState(false);
  const aboutRef = useRef<TextInput>(null);

  const nextName = name.trim();
  const nextAbout = normalizeBio(about);
  const changed = nextName !== initial.displayName || nextAbout !== normalizeBio(initial.bio ?? "");

  function close() {
    if (saving || photoBusy) return;
    if (onPhoto) setOnPhoto(false);
    else if (changed) setAsking(true);
    else onClose();
  }

  async function save() {
    if (saving || photoBusy) return;
    setProblem(null);
    const message = validateDisplayName(name);
    setNameError(message);
    if (message) return;
    if (!changed) {
      onClose();
      return;
    }
    setSaving(true);
    if (await updateOwnProfile(userId, { displayName: nextName, bio: nextAbout })) {
      feel.done();
      await onChanged();
      onClose();
      return;
    }
    setProblem(PROFILE_SAVE_FAILED_MESSAGE);
    setSaving(false);
  }

  async function choose() {
    if (photoBusy) return;
    setProblem(null);
    // Nothing may be awaited before this call, or a browser will not open the file dialog.
    const picked = await pickPhoto();
    if (picked.kind === "canceled") return;
    setOnPhoto(false);
    if (picked.kind === "error") {
      setProblem(AVATAR_PICK_FAILED_MESSAGE);
      return;
    }
    setPhotoBusy(true);
    const nextPath = await saveAvatar(userId, picked.uri, path);
    if (nextPath) {
      // Download first, so the old picture stays until the new one is ready.
      await Image.prefetch(avatarUrl(nextPath)).catch(() => false);
      feel.done();
      setPath(nextPath);
      void onChanged();
    } else setProblem(AVATAR_SAVE_FAILED_MESSAGE);
    setPhotoBusy(false);
  }

  const remove = useConfirmAction<string>(
    async (current) => ({
      ok: await removeAvatar(userId, current),
      message: AVATAR_REMOVE_FAILED_MESSAGE,
    }),
    () => {
      setPath(null);
      setOnPhoto(false);
      void onChanged();
    },
  );

  return (
    <Sheet
      visible
      title={onPhoto ? "Photo" : "Edit profile"}
      onClose={close}
      save={
        onPhoto ? undefined : { onPress: () => void save(), loading: saving, disabled: photoBusy }
      }
    >
      {onPhoto ? (
        <View>
          <ListRow icon="image" title="Choose a photo" onPress={() => void choose()} />
          <ListRow
            icon="trash"
            title="Remove photo"
            tone="danger"
            arrow={false}
            onPress={() => {
              if (path) remove.ask(path);
            }}
            last
          />
        </View>
      ) : (
        <View className="gap-[18px] pb-2">
          {problem !== null ? <Note kind="problem" text={problem} /> : null}
          <View className="flex-row items-center gap-4">
            <Avatar name={name.trim() || initial.displayName} path={path} size={84} />
            <Button
              icon="camera"
              label={path ? "Change photo" : "Add a photo"}
              variant="secondary"
              loading={photoBusy}
              disabled={saving}
              onPress={() => {
                setProblem(null);
                if (path) setOnPhoto(true);
                else void choose();
              }}
            />
          </View>
          <TextField
            label="Name"
            value={name}
            onChangeText={(value) => {
              setName(value);
              setNameError(null);
            }}
            maxLength={DISPLAY_NAME_MAX}
            error={nameError}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => aboutRef.current?.focus()}
          />
          <TextField
            label="About you"
            inputRef={aboutRef}
            value={about}
            onChangeText={setAbout}
            maxLength={BIO_MAX}
            // Only when there is little room left.
            counter={about.length > BIO_MAX - 60 ? about.length + "/" + BIO_MAX : undefined}
            multiline
            autoCapitalize="sentences"
          />
        </View>
      )}
      <ConfirmDialog
        {...remove.dialog}
        title="Remove your photo?"
        message="Your initials show instead."
        confirmLabel="Remove"
      />
      <ConfirmDialog
        visible={asking}
        title="Discard changes?"
        message="Your changes are not saved yet."
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        onCancel={() => setAsking(false)}
        onConfirm={onClose}
      />
    </Sheet>
  );
}
