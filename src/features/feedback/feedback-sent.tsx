import { Image } from "expo-image";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/ui/button";
import { Page } from "@/components/ui/page";
import { StageLight } from "@/components/ui/stage";
import { Title } from "@/components/ui/title";

const CUBE = require("@/../assets/images/cube.png");

// Thanks, with the number of the feedback, on the whole stage.
export function FeedbackSent({ reference, onDone }: { reference: string; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Page
      bare
      stage={
        <View className="grow overflow-hidden">
          <StageLight />
          <View
            className="w-full max-w-[640px] grow self-center"
            style={{ paddingTop: insets.top + 24, paddingBottom: Math.max(insets.bottom, 22) + 22 }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="min-h-[200px] flex-1 items-center justify-center"
            >
              <Image
                source={CUBE}
                contentFit="contain"
                style={{ width: "100%", height: "100%", maxHeight: 390 }}
              />
            </View>
            <View className="gap-2 px-5">
              <Title kind="stage" maxFontSizeMultiplier={1.15} className="text-on-primary">
                Thanks, got it
              </Title>
              <Text selectable className="type-heading-group mt-1 text-on-primary">
                {"Your number is " + reference}
              </Text>
              <Text className="type-body-regular text-on-stage">
                Keep it if you want to ask about this later.
              </Text>
            </View>
            <View className="mt-7 px-5">
              <Button label="Done" variant="glass" large onPress={onDone} />
            </View>
          </View>
        </View>
      }
    />
  );
}
