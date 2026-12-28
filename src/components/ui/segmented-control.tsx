import { Pressable, Text, View } from "react-native";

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
            style={selected && !disabled ? PICKED_SHADOW : undefined}
            className={
              "min-h-[40px] flex-1 flex-row items-center justify-center gap-1.5 rounded-full px-2" +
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
