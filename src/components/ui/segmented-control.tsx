import { Pressable, Text, View } from "react-native";

import { TABULAR } from "@/theme/tabular";

type Option<T extends string> = { key: T; label: string; count?: number };

// The one switch between two or three choices. The chosen one is white, bold and announced as
// selected.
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
      className={"flex-row gap-1 rounded-lg bg-primary/10 p-1" + (disabled ? " opacity-60" : "")}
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
            className={
              "min-h-[44px] flex-1 flex-row items-center justify-center gap-2 rounded-md px-1" +
              (selected ? " bg-card active:opacity-70" : " active:bg-primary/10")
            }
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
              className={
                "shrink text-base " +
                (selected ? "font-body-bold text-navy" : "font-body-medium text-ink")
              }
            >
              {label}
            </Text>
            {count === undefined ? null : (
              <Text style={TABULAR} className="font-body-medium text-sm text-muted">
                {count}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
