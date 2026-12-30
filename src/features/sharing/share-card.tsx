import { useId } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";

import { Spinner } from "@/components/ui/spinner";
import { CARD_LIGHT } from "@/features/home/card-shapes";
import { colors } from "@/theme/colors";

import { QrCode } from "./qr-code";

const WIDTH = 350;
const HEIGHT = 385;
const BOX = 255;
// The white around the code.
const QUIET = 26;

function Light() {
  const id = "share" + useId().replace(/[^\w]/g, "");
  return (
    // Android cuts off a drawing that fills the card with "slice".
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id + "Base"} x1="0" y1="0" x2="0" y2="1">
            {CARD_LIGHT.base.map(({ offset, color }) => (
              <Stop key={offset} offset={offset} stopColor={color} />
            ))}
          </LinearGradient>
          <RadialGradient
            id={id + "Glow"}
            gradientUnits="userSpaceOnUse"
            cx={WIDTH / 2}
            cy={HEIGHT * 0.3}
            r={WIDTH * 0.72}
          >
            {CARD_LIGHT.glow.map(({ offset, color, opacity }) => (
              <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
            ))}
          </RadialGradient>
        </Defs>
        <Rect width={WIDTH} height={HEIGHT} fill={`url(#${id}Base)`} />
        <Rect width={WIDTH} height={HEIGHT} fill={`url(#${id}Glow)`} />
      </Svg>
    </View>
  );
}

// The picture people hold up for others to scan: the name, the date and the code. `url` is null while
// the link is being made.
export function ShareCard({
  name,
  when,
  url,
}: {
  name: string;
  when: string | null;
  url: string | null;
}) {
  const { width } = useWindowDimensions();
  const box = Math.min(BOX, width - 80);
  return (
    <View className="items-center gap-5 overflow-hidden rounded-[34px] px-5 pb-[30px] pt-[26px]">
      <Light />
      <View className="gap-1 self-stretch">
        <Text numberOfLines={3} className="type-heading-dialog text-center text-on-primary">
          {name}
        </Text>
        {when !== null ? (
          <Text className="type-label-control text-center text-on-primary">{when}</Text>
        ) : null}
      </View>
      <View
        className="items-center justify-center rounded-[24px] bg-card"
        style={{ width: box, height: box }}
      >
        {url === null ? (
          <View accessible accessibilityLabel="Making the link">
            <Spinner color={colors.primary} />
          </View>
        ) : (
          <QrCode text={url} size={box - 2 * QUIET} label={"QR code that opens " + name} />
        )}
      </View>
    </View>
  );
}
