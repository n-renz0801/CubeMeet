import { Pressable, Text, useWindowDimensions, View } from "react-native";
import Animated from "react-native-reanimated";

import { Look } from "@/components/ui/fill";
import { useThumb } from "@/components/ui/use-thumb";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

const PICKED_SHADOW = { boxShadow: "0px 2px 8px rgba(10, 26, 92, 0.22)" };

type Option<T extends string> = { key: T; label: string; count?: number };

// The words of one part. `picked` is how they look on the blue pill.
function Words({
  label,
  count,
  picked,
  off,
}: {
  label: string;
  count?: number;
  picked: boolean;
  off: boolean;
}) {
  return (
    <View className="flex-row items-center justify-center gap-1.5 px-1">
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        maxFontSizeMultiplier={1.4}
        minimumFontScale={0.8}
        className={
          "type-label-control shrink " +
          (off ? "text-off" : picked ? "text-on-primary" : "text-ink")
        }
      >
        {label}
      </Text>
      {count === undefined ? null : (
        <Text
          style={TABULAR}
          className={"type-label-caption " + (picked && !off ? "text-on-stage" : "text-muted")}
        >
          {count}
        </Text>
      )}
    </View>
  );
}

// The one switch between two to four choices. The chosen one is blue and announced as selected; the
// blue pill slides to the next one.
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: {
  options: readonly Option<T>[];
  // Null while nothing is chosen.
  value: T | null;
  onChange: (key: T) => void;
  disabled?: boolean;
}) {
  // Equal parts cut a long label on a very small phone or in large text: there the words share the room.
  const { width, fontScale } = useWindowDimensions();
  const even = options.length < 3 || (width >= 350 && fontScale <= 1.15);
  const thumb = useThumb(value);
  const fill = disabled ? colors.line : colors.primary;
  return (
    <View
      accessibilityRole="tablist"
      className={"rounded-full p-[3px] " + (disabled ? "bg-tint" : "bg-bone")}
    >
      <View className="flex-row">
        {thumb.place ? (
          <Animated.View
            style={[
              { borderRadius: 999, backgroundColor: fill, pointerEvents: "none" },
              !disabled && PICKED_SHADOW,
              thumb.style,
            ]}
          />
        ) : null}
        {options.map(({ key, label, count }) => {
          const selected = key === value;
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={count === undefined ? label : label + ", " + count}
              disabled={disabled}
              onPress={() => {
                if (!selected) feel.tick();
                onChange(key);
              }}
              onLayout={thumb.measure(key)}
              hitSlop={{ top: 3, bottom: 3 }}
              style={[
                even ? { flex: 1 } : { flexGrow: 1, flexShrink: 1 },
                selected && !thumb.ready && { backgroundColor: fill },
              ]}
              className={
                "min-h-[40px] items-center justify-center rounded-full" +
                (selected ? "" : " active:bg-line")
              }
            >
              <Look on={!selected}>
                <Words label={label} count={count} picked={false} off={disabled} />
              </Look>
              <Look on={selected} over>
                <Words label={label} count={count} picked off={disabled} />
              </Look>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
