import { StyleSheet, Text, View } from "react-native";

import { LogoMark } from "@/components/ui/logo-mark";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import type { Names } from "@/features/auth/profile-api";

// The side the badge turns to after a log in: the name and the username, as on a badge that is worn.
export function NameSide({ layout, person }: { layout: Layout; person: Names }) {
  return (
    <>
      <View
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: layout.logoY - layout.logoSize / 2,
          alignItems: "center",
        }}
      >
        <LogoMark size={layout.logoSize} on="blue" full />
      </View>
      <View className="absolute inset-x-0 bg-card" style={{ top: layout.blue, height: 2000 }} />
      <View
        style={[StyleSheet.absoluteFill, { top: layout.blue }]}
        className="items-center justify-center gap-1 px-5"
      >
        <Text
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          maxFontSizeMultiplier={MAX_FONT}
          textBreakStrategy="simple"
          className="type-heading-dialog text-center text-ink web:[overflow-wrap:anywhere] web:[text-wrap:balance]"
        >
          {person.displayName}
        </Text>
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_FONT}
          className="type-body-input text-center text-muted"
        >
          {"@" + person.username}
        </Text>
      </View>
    </>
  );
}
