import { Text, View } from "react-native";

import { Title } from "@/components/ui/title";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import { GlassButton, MainButton } from "@/features/auth/getting-in/main-button";

// The words and buttons of the first screen. Its logo is drawn by the screen itself, because it flies to
// the badge.
export function FirstScreen({
  layout,
  onCreate,
  onLogIn,
  onLookAround,
}: {
  layout: Layout;
  onCreate: () => void;
  onLogIn: () => void;
  onLookAround: () => void;
}) {
  const { first, left, inner, tall } = layout;
  return (
    <>
      <Text
        maxFontSizeMultiplier={MAX_FONT}
        textBreakStrategy="simple"
        className="type-brand-wordmark absolute inset-x-0 text-center text-on-primary"
        style={{ top: first.nameY }}
      >
        CubeMeet
      </Text>
      <View className="absolute inset-x-4" style={{ top: first.taglineY }}>
        <Title
          kind={tall ? "intro" : "intro-small"}
          maxFontSizeMultiplier={MAX_FONT}
          textBreakStrategy="simple"
          className="text-center text-on-primary"
        >
          {"From cube\nto community."}
        </Title>
      </View>
      <View className="absolute" style={{ top: first.createY, left, width: inner }}>
        <MainButton label="Create account" height={56} onPress={onCreate} />
      </View>
      <View className="absolute flex-row gap-2.5" style={{ top: first.pairY, left, width: inner }}>
        <GlassButton label="Log in" height={first.glass} onPress={onLogIn} />
        <GlassButton label="Look around" height={first.glass} onPress={onLookAround} />
      </View>
    </>
  );
}
