import { Pressable, Text, useWindowDimensions, View } from "react-native";

import { TABULAR } from "@/theme/tabular";

const PICKED_SHADOW = { boxShadow: "0px 2px 8px rgba(10, 26, 92, 0.22)" };

type Option<T extends string> = { key: T; label: string; count?: number };

// The one switch between two to four choices. The chosen one is blue and announced as selected.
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
  return (
    <View
      accessibilityRole="tablist"
      className={"flex-row rounded-full p-[3px] " + (disabled ? "bg-tint" : "bg-bone")}
    >
      {options.map(({ key, label, count }) => {
        const selected = key === value;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected, disabled }}
            accessibilityLabel={count === undefined ? label : label + ", " + count}
            disabled={disabled}
            onPress={() => onChange(key)}
            hitSlop={{ top: 3, bottom: 3 }}
            style={[
              even ? { flex: 1 } : { flexGrow: 1, flexShrink: 1 },
              selected && !disabled && PICKED_SHADOW,
            ]}
            className={
              "min-h-[40px] flex-row items-center justify-center gap-1.5 rounded-full px-1" +
              (selected ? (disabled ? " bg-line" : " bg-primary") : " active:bg-line")
            }
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1.4}
              minimumFontScale={0.8}
              className={
                "type-label-control shrink " +
                (disabled ? "text-off" : selected ? "text-on-primary" : "text-ink")
              }
            >
              {label}
            </Text>
            {count === undefined ? null : (
              <Text
                style={TABULAR}
                className={
                  "type-label-caption " + (selected && !disabled ? "text-on-stage" : "text-muted")
                }
              >
                {count}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
