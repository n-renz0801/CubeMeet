import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

import { avatarUrl } from "@/features/auth/avatar-api";

// First visible character of the display name, upper-cased. Array.from keeps an emoji or an
// accented letter in one piece. An empty name shows a question mark.
export function avatarInitial(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : "?";
}

// A blue rounded square with the person's initial. When there is a picture it covers the initial,
// so the initial still shows while the picture loads or if it cannot load. It is decorative,
// because the name is always shown as text next to it.
export function Avatar({ name, path }: { name: string; path?: string | null }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-24 w-24 items-center justify-center overflow-hidden rounded-[28px] bg-primary"
    >
      {/* Fixed size on purpose: the initial must stay inside the tile at any font scale. */}
      <Text
        allowFontScaling={false}
        className="font-heading text-[44px] leading-[52px] text-on-primary"
      >
        {avatarInitial(name)}
      </Text>
      {path ? (
        <Image source={avatarUrl(path)} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : null}
    </View>
  );
}
