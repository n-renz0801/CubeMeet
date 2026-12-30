import { Pressable, Text, View } from "react-native";

import { Fill } from "@/components/ui/fill";
import { Icon } from "@/components/ui/icon";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { KINDS, type CubemeetKind } from "./kind";

const ORDER: CubemeetKind[] = ["competitive", "casual"];

// Competitive or Casual, as two tiles beside each other.
export function KindTiles({
  value,
  onChange,
}: {
  value: CubemeetKind;
  onChange: (kind: CubemeetKind) => void;
}) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row gap-3">
      {ORDER.map((kind) => {
        const { icon, word, line } = KINDS[kind];
        const on = kind === value;
        return (
          <Pressable
            key={kind}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={word + ". " + line}
            onPress={() => {
              if (on) return;
              feel.tick();
              onChange(kind);
            }}
            className="flex-1 gap-4 rounded-card bg-tint p-4 active:bg-line"
          >
            <Fill on={on} color={colors.primary} radius={24} />
            <View className="flex-row items-start justify-between">
              <Icon name={icon} size={28} color={on ? colors.onPrimary : colors.primary} />
              {on ? <Icon name="check" size={20} color={colors.onPrimary} /> : null}
            </View>
            <View className="gap-0.5">
              <Text
                maxFontSizeMultiplier={1.3}
                className={"type-body-name " + (on ? "text-on-primary" : "text-ink")}
              >
                {word}
              </Text>
              <Text className={"type-body-small " + (on ? "text-on-primary" : "text-muted")}>
                {line}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
