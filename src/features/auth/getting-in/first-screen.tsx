import { Text, View } from "react-native";
import type { SharedValue } from "react-native-reanimated";

import { Title } from "@/components/ui/title";
import { IntroPart } from "@/features/auth/getting-in/intro";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import { GlassButton, MainButton } from "@/features/auth/getting-in/main-button";

// The words and buttons of the first screen. Its logo is drawn by the screen itself, because it flies to
// the badge. `intro` counts through the intro; they come in one after the other.
export function FirstScreen({
  layout,
  intro,
  still,
  onCreate,
  onLogIn,
  onLookAround,
}: {
  layout: Layout;
  intro: SharedValue<number>;
  still: boolean;
  onCreate: () => void;
  onLogIn: () => void;
  onLookAround: () => void;
}) {
  const { first, left, inner, tall } = layout;
  const coming = { time: intro, still };
  const line = {
    kind: tall ? ("intro" as const) : ("intro-small" as const),
    accessibilityRole: "none" as const,
    maxFontSizeMultiplier: MAX_FONT,
    textBreakStrategy: "simple" as const,
    className: "text-center text-on-primary",
  };
  return (
    <>
      <View className="absolute inset-x-0" style={{ top: first.nameY }}>
        <IntroPart {...coming} part="name">
          <Text
            maxFontSizeMultiplier={MAX_FONT}
            textBreakStrategy="simple"
            className="type-brand-wordmark text-center text-on-primary"
          >
            CubeMeet
          </Text>
        </IntroPart>
      </View>
      <View
        accessible
        accessibilityRole="header"
        accessibilityLabel="From cube to community."
        className="absolute inset-x-4"
        style={{ top: first.taglineY }}
      >
        <IntroPart {...coming} part="one" text>
          <Title {...line}>From cube</Title>
        </IntroPart>
        <IntroPart {...coming} part="two" text>
          <Title {...line}>to community.</Title>
        </IntroPart>
      </View>
      <View className="absolute" style={{ top: first.createY, left, width: inner }}>
        <IntroPart {...coming} part="create">
          <MainButton label="Create account" height={56} onPress={onCreate} />
        </IntroPart>
      </View>
      <View className="absolute" style={{ top: first.pairY, left, width: inner }}>
        <IntroPart {...coming} part="others">
          <View className="flex-row gap-2.5">
            <GlassButton label="Log in" height={first.glass} onPress={onLogIn} />
            <GlassButton label="Look around" height={first.glass} onPress={onLookAround} />
          </View>
        </IntroPart>
      </View>
    </>
  );
}
