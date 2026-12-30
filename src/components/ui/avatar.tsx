import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { avatarUrl } from "@/features/auth/avatar-api";
import { times } from "@/theme/motion";

// The first letters of the first and the last word, upper-cased. Array.from keeps an emoji or an
// accented letter in one piece. An empty name shows a question mark.
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const chosen = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return chosen.map((word) => Array.from(word)[0].toUpperCase()).join("") || "?";
}

type AvatarProps = {
  name: string;
  path?: string | null;
  // 32 in a small list, 44 in a row, 84 on a profile.
  size?: number;
};

// A blue circle with the initials of a person. When there is a picture it covers them, so they still
// show while the picture loads or if it cannot load. It is decorative,
// because the name is always shown as text next to it.
export function Avatar({ name, path, size = 96 }: AvatarProps) {
  const fontSize = Math.round(size * 0.36);
  const lineHeight = Math.round(size * 0.46);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="items-center justify-center overflow-hidden bg-line"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
      }}
    >
      {/* Fixed size on purpose: the initials must stay inside the circle at any font scale. */}
      <Text
        allowFontScaling={false}
        className="font-heading-extrabold text-primary"
        style={{ fontSize, lineHeight }}
      >
        {initials(name)}
      </Text>
      {path ? (
        <Image
          source={avatarUrl(path)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={times.fade}
        />
      ) : null}
    </View>
  );
}
