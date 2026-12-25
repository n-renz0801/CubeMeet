import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import { Card, rowDivider } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { colors } from "@/theme/colors";

type IconName = ComponentProps<typeof Ionicons>["name"];

// A card of radio rows under a heading. One choice is selected; a tap changes it.
export function OptionGroup<T extends string>({
  icon,
  title,
  options,
  value,
  disabled = false,
  onChange,
}: {
  icon: IconName;
  title: string;
  options: { code: T; name: string }[];
  value: T;
  disabled?: boolean;
  onChange: (code: T) => void;
}) {
  return (
    <View>
      <SectionHeading icon={icon} title={title} />
      <Card>
        {options.map((option, index) => {
          const selected = option.code === value;
          return (
            <Pressable
              key={option.code}
              accessibilityRole="radio"
              accessibilityLabel={option.name}
              accessibilityState={{ checked: selected, selected, disabled }}
              onPress={disabled ? undefined : () => onChange(option.code)}
              className={
                "min-h-[52px] flex-row items-center gap-3 px-4 py-2 active:bg-ink/5" +
                rowDivider(index === 0)
              }
            >
              <Ionicons
                name={selected ? "radio-button-on" : "radio-button-off"}
                size={24}
                color={selected ? colors.primary : colors.faint}
              />
              <Text className="flex-1 font-body-medium text-base text-ink">{option.name}</Text>
            </Pressable>
          );
        })}
      </Card>
    </View>
  );
}

// A number between two round buttons (no keyboard, which would cover the sheet).
export function Stepper({
  text,
  value,
  min,
  max,
  step = 1,
  lessLabel,
  moreLabel,
  disabled = false,
  onChange,
}: {
  // What stands between the buttons, for example "Top 8".
  text: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  lessLabel: string;
  moreLabel: string;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  function button(icon: "add" | "remove", label: string, next: number, off: boolean) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={() => onChange(next)}
        className={
          "h-[44px] w-[44px] items-center justify-center rounded-full bg-primary/10 active:bg-primary/20" +
          (off ? " opacity-40" : "")
        }
      >
        <Ionicons name={icon} size={22} color={colors.primary} />
      </Pressable>
    );
  }

  return (
    <Card>
      <View className="flex-row items-center justify-between px-4 py-2">
        {button("remove", lessLabel, Math.max(min, value - step), disabled || value <= min)}
        <Text accessibilityLiveRegion="polite" className="font-heading-extrabold text-lg text-ink">
          {text}
        </Text>
        {button("add", moreLabel, Math.min(max, value + step), disabled || value >= max)}
      </View>
    </Card>
  );
}
