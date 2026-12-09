import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { avatarUrl } from "@/features/auth/avatar-api";

// First visible character of the display name, upper-cased. Array.from keeps an emoji or an
// accented letter in one piece. An empty name shows a question mark.
export function avatarInitial(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : "?";
}

type AvatarProps = {
  name: string;
  path?: string | null;
  // Side of the square in px. 96 is the original size (28 px corners, 44 px initial); other sizes
  // scale those proportions.
  size?: number;
  // A white ring on a darker blue fill, for use on the gradient header.
  outlined?: boolean;
};

// A blue rounded square with the person's initial. When there is a picture it covers the initial,
// so the initial still shows while the picture loads or if it cannot load. It is decorative,
// because the name is always shown as text next to it.
export function Avatar({ name, path, size = 96, outlined = false }: AvatarProps) {
  const radius = Math.round(size * 0.29);
  const fontSize = Math.round(size * 0.46);
  const lineHeight = Math.round(size * 0.54);

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="items-center justify-center overflow-hidden bg-primary"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        ...(outlined
          ? { backgroundColor: "#1B3FB8", borderWidth: 2, borderColor: "rgba(255,255,255,0.85)" }
          : null),
      }}
    >
      {/* Fixed size on purpose: the initial must stay inside the tile at any font scale. */}
      <Text
        allowFontScaling={false}
        className="font-heading text-on-primary"
        style={{ fontSize, lineHeight }}
      >
        {avatarInitial(name)}
      </Text>
      {path ? (
        <Image source={avatarUrl(path)} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : null}
    </View>
  );
}
