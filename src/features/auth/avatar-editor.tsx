import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { Avatar } from "@/components/ui/avatar";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormError } from "@/components/ui/form-error";
import { SettingsGroup, SettingsRow } from "@/components/ui/settings-group";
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
import { colors } from "@/theme/colors";

type AvatarEditorProps = {
  userId: string;
  name: string;
  path: string | null;
  onPathChange: (path: string | null) => void;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
};

// The avatar with a pencil badge. Without a picture the badge opens the photo library. With one
// it opens a small menu below. A change is saved at once, apart from the "Save changes" button.
export function AvatarEditor({
  userId,
  name,
  path,
  onPathChange,
  busy,
  onBusyChange,
}: AvatarEditorProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose() {
    setMenuOpen(false);
    setError(null);
    // Nothing may be awaited before this call, or a browser will not open the file dialog.
    const picked = await pickPhoto();
    if (picked.kind === "canceled") return;
    if (picked.kind === "error") {
      setError(AVATAR_PICK_FAILED_MESSAGE);
      return;
    }

    onBusyChange(true);
    const nextPath = await saveAvatar(userId, picked.uri, path);
    if (nextPath) {
      // Download first, so the old picture stays until the new one is ready.
      await Image.prefetch(avatarUrl(nextPath)).catch(() => false);
      onPathChange(nextPath);
    } else {
      setError(AVATAR_SAVE_FAILED_MESSAGE);
    }
    onBusyChange(false);
  }

  const remove = useConfirmAction<string>(
    async (current) => ({
      ok: await removeAvatar(userId, current),
      message: AVATAR_REMOVE_FAILED_MESSAGE,
    }),
    () => onPathChange(null),
  );

  function askRemove() {
    if (!path) return;
    setMenuOpen(false);
    setError(null);
    remove.ask(path);
  }

  function pressBadge() {
    if (path) {
      setError(null);
      setMenuOpen((open) => !open);
    } else {
      choose();
    }
  }

  return (
    <View className="items-center">
      {/* The padding keeps the whole 48 px touch area inside its parent, which Android needs. */}
      <View className="px-4 pb-4">
        <Avatar name={name} path={path} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Change profile photo"
          accessibilityState={{ busy, expanded: path ? menuOpen : undefined }}
          onPress={busy ? undefined : pressBadge}
          className="absolute bottom-0 right-0 h-12 w-12 items-center justify-center active:opacity-80"
        >
          {/* A gap in the screen color, then a solid light blue circle over any picture. */}
          <View className="rounded-full bg-card p-[3px]">
            <View className="overflow-hidden rounded-full bg-card">
              <View className="h-8 w-8 items-center justify-center bg-primary/10">
                {busy ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Ionicons name="pencil" size={16} color={colors.primary} />
                )}
              </View>
            </View>
          </View>
        </Pressable>
      </View>

      {menuOpen ? (
        <View className="mt-1 w-[260px]">
          <SettingsGroup>
            <SettingsRow
              icon="image-outline"
              label="Choose new photo"
              trailing={null}
              onPress={choose}
            />
            <SettingsRow
              icon="trash-outline"
              label="Remove photo"
              trailing={null}
              tone="danger"
              onPress={askRemove}
            />
          </SettingsGroup>
        </View>
      ) : null}

      {error ? (
        <View className="mt-1">
          <FormError message={error} />
        </View>
      ) : null}
      <ConfirmDialog
        {...remove.dialog}
        title="Remove your profile photo?"
        message="Your initial shows instead."
        confirmLabel="Remove"
      />
    </View>
  );
}
