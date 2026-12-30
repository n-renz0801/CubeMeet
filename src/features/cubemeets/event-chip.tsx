import type { ReactNode } from "react";
import { Pressable, Text, View, type LayoutChangeEvent, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, withTiming } from "react-native-reanimated";

import { useGrowing } from "@/components/ui/arrive";
import { Look } from "@/components/ui/fill";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { curves, times } from "@/theme/motion";

import { EventIcon } from "./event-icon";

// A tile on the stage: white at 15%.
const GLASS = "rgba(255, 255, 255, 0.15)";

// One event in a row of them. Only the open one shows its name: it grows for that, and the others make
// room.
export function EventChip({
  code,
  name,
  spoken = name,
  open,
  on = "page",
  mark,
  style,
  onLayout,
  onPress,
}: {
  code: string;
  name: string;
  spoken?: string;
  open: boolean;
  // What it lies on: the white page, or the stage.
  on?: "page" | "stage";
  // A small mark that stands a little over the top right corner.
  mark?: ReactNode;
  style?: ViewStyle;
  onLayout?: (event: LayoutChangeEvent) => void;
  onPress: () => void;
}) {
  const growing = useGrowing();
  const stage = on === "stage";
  // On the part that changes its width, not on what is in it: that has its new width at once.
  const color = open ? (stage ? colors.card : colors.primary) : stage ? GLASS : colors.bone;
  const fill = useAnimatedStyle(() => ({
    backgroundColor: withTiming(color, { duration: times.fade, easing: curves.enter }),
  }));
  return (
    <Animated.View layout={growing} onLayout={onLayout} style={style}>
      <Animated.View layout={growing} style={[{ borderRadius: 16, overflow: "hidden" }, fill]}>
        <Pressable
          accessibilityRole="tab"
          accessibilityState={{ selected: open }}
          accessibilityLabel={spoken}
          onPress={() => {
            if (!open) feel.tick();
            onPress();
          }}
          className={
            "h-[46px] min-w-[46px] flex-row items-center justify-center gap-2 " +
            (open ? "pl-[11px] pr-[13px] " : "") +
            (open ? "" : stage ? "active:bg-on-primary/15" : "active:bg-line")
          }
        >
          <View>
            <Look on={!open}>
              <EventIcon
                code={code}
                size={24}
                color={stage ? colors.onPrimary : colors.primary}
                hidden
              />
            </Look>
            <Look on={open} over>
              <EventIcon
                code={code}
                size={24}
                color={stage ? colors.primary : colors.onPrimary}
                hidden
              />
            </Look>
          </View>
          {open ? (
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.3}
              textBreakStrategy="simple"
              className={"type-heading-group px-0.5 " + (stage ? "text-ink" : "text-on-primary")}
            >
              {name}
            </Text>
          ) : null}
        </Pressable>
      </Animated.View>
      {mark ? (
        <Animated.View
          layout={growing}
          style={{ position: "absolute", right: 0, top: 0, pointerEvents: "none" }}
        >
          {mark}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}
