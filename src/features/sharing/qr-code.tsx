import { useMemo } from "react";
import { PixelRatio, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { encode } from "uqr";

import { colors } from "@/theme/colors";

// The code of a text, at most `size` wide. Each square is a whole number of screen pixels, so the edges
// stay sharp. The white around it (at least four squares) belongs to the parent.
export function QrCode({ text, size, label }: { text: string; size: number; label: string }) {
  const { count, path } = useMemo(() => {
    const { data, size: squares } = encode(text, { ecc: "M", border: 0 });
    let drawn = "";
    data.forEach((row, y) => {
      for (let x = 0; x < squares; x++) {
        if (!row[x]) continue;
        const from = x;
        while (x + 1 < squares && row[x + 1]) x++;
        drawn += `M${from} ${y}h${x + 1 - from}v1h-${x + 1 - from}z`;
      }
    });
    return { count: squares, path: drawn };
  }, [text]);
  const pixels = PixelRatio.get();
  const side = (Math.max(1, Math.floor((size * pixels) / count)) * count) / pixels;

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label}>
      <Svg width={side} height={side} viewBox={`0 0 ${count} ${count}`}>
        <Path d={path} fill={colors.ink} />
      </Svg>
    </View>
  );
}
