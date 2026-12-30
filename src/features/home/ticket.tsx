import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { Icon, type IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { usePressed } from "@/components/ui/use-pressed";
import { colors } from "@/theme/colors";
import { curves } from "@/theme/motion";

// The stub at the right, the corners and the two half circles bitten out where it tears.
const STUB = 94;
const CORNER = 24;
const BITE = 12;
const LOW = 108;
const TEAR_MS = 700;

type Part = "all" | "body" | "stub";

// `width` is the whole ticket; the stub is drawn in a box of its own.
function outline(part: Part, width: number, height: number): string {
  const cut = width - STUB;
  const right =
    `H${width - CORNER}A${CORNER} ${CORNER} 0 0 1 ${width} ${CORNER}V${height - CORNER}` +
    `A${CORNER} ${CORNER} 0 0 1 ${width - CORNER} ${height}`;
  const left =
    `H${CORNER}A${CORNER} ${CORNER} 0 0 1 0 ${height - CORNER}V${CORNER}` +
    `A${CORNER} ${CORNER} 0 0 1 ${CORNER} 0Z`;
  if (part === "all") {
    return (
      `M${CORNER} 0H${cut - BITE}A${BITE} ${BITE} 0 0 0 ${cut + BITE} 0${right}` +
      `H${cut + BITE}A${BITE} ${BITE} 0 0 0 ${cut - BITE} ${height}${left}`
    );
  }
  if (part === "body") {
    return (
      `M${CORNER} 0H${cut - BITE}A${BITE} ${BITE} 0 0 0 ${cut} ${BITE}V${height - BITE}` +
      `A${BITE} ${BITE} 0 0 0 ${cut - BITE} ${height}${left}`
    );
  }
  return (
    `M${cut + BITE} 0${right}H${cut + BITE}A${BITE} ${BITE} 0 0 0 ${cut} ${height - BITE}` +
    `V${BITE}A${BITE} ${BITE} 0 0 0 ${cut + BITE} 0Z`
  );
}

function Shape({
  part,
  width,
  height,
  glass,
}: {
  part: Part;
  width: number;
  height: number;
  glass: boolean;
}) {
  return (
    <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
      <Path
        d={outline(part, width, height)}
        fill={colors.onPrimary}
        fillOpacity={glass ? 0.15 : 1}
        stroke={glass ? colors.onPrimary : undefined}
        strokeOpacity={glass ? 0.22 : undefined}
        strokeWidth={glass ? 1 : undefined}
      />
      {part === "all" ? (
        <Path
          d={`M${width - STUB} ${18}V${height - 20}`}
          stroke={glass ? colors.onPrimary : colors.line}
          strokeOpacity={glass ? 0.4 : 1}
          strokeWidth={2}
          strokeDasharray="5 3.2"
        />
      ) : null}
    </Svg>
  );
}

// The one thing to do on Home, as a ticket. `torn`: you have just counted yourself in, so the stub
// comes off with a check on it. `glass`: a quieter ticket, for one you already have.
export function Ticket({
  title,
  line,
  icon = "next",
  look = "white",
  busy = false,
  onPress,
}: {
  title: string;
  line: string | null;
  icon?: IconName;
  look?: "white" | "glass" | "torn";
  busy?: boolean;
  onPress: () => void;
}) {
  const window = useWindowDimensions().width;
  const [size, setSize] = useState({ width: Math.min(window, 640) - 40, height: LOW });
  const calm = useReducedMotion();
  const pressed = usePressed(0.98);
  const torn = look === "torn";
  const glass = look === "glass";
  const off = useSharedValue(0);

  useEffect(() => {
    if (!torn) off.set(0);
    else
      off.set(calm ? 1 : withDelay(250, withTiming(1, { duration: TEAR_MS, easing: curves.move })));
  }, [calm, off, torn]);

  const stub = useAnimatedStyle(() => ({
    transform: [{ translateX: off.get() * 8 }, { rotate: off.get() * 4 + "deg" }],
  }));

  const circle = (
    <View
      className={
        "h-14 w-14 items-center justify-center rounded-full " +
        (glass ? "border border-on-primary/20 bg-on-primary/20" : "bg-primary")
      }
    >
      {busy ? (
        <Spinner size={24} color={colors.onPrimary} />
      ) : (
        <Icon name={torn ? "check" : icon} size={26} color={colors.onPrimary} />
      )}
    </View>
  );

  return (
    <Animated.View style={pressed.style}>
      <Pressable
        {...pressed.touch}
        accessibilityRole="button"
        accessibilityLabel={line ? title + ", " + line : title}
        accessibilityState={{ busy, disabled: busy }}
        disabled={busy}
        onPress={onPress}
        onLayout={({ nativeEvent }) => {
          const { width, height } = nativeEvent.layout;
          setSize((old) =>
            old.width === width && old.height === height ? old : { width, height },
          );
        }}
        className="min-h-[108px] flex-row active:opacity-90"
      >
        {glass ? null : (
          <View
            pointerEvents="none"
            className="absolute bottom-0 left-0 top-0 rounded-card"
            style={{ right: torn ? STUB : 0, boxShadow: "0px 10px 44px rgba(6, 14, 62, 0.26)" }}
          />
        )}
        <Shape part={torn ? "body" : "all"} glass={glass} {...size} />
        <View className="flex-1 justify-center gap-1 py-5 pl-6 pr-5">
          <Text
            maxFontSizeMultiplier={1.3}
            textBreakStrategy="simple"
            className={"type-heading-dialog " + (glass ? "text-on-primary" : "text-primary")}
          >
            {title}
          </Text>
          {line ? (
            <Text className={"type-body-small " + (glass ? "text-on-stage" : "text-neutral")}>
              {line}
            </Text>
          ) : null}
        </View>
        <Animated.View style={[{ width: STUB }, stub]}>
          {torn ? (
            <View style={{ position: "absolute", top: 0, right: 0, ...size }}>
              <Shape part="stub" glass={false} {...size} />
            </View>
          ) : null}
          <View className="flex-1 items-center justify-center">{circle}</View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
