import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Fill } from "@/components/ui/fill";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

import { EventIcon } from "./event-icon";
import type { CatalogEvent, CubemeetEvent } from "./events-api";

// Two tiles beside each other, 8 between them.
export function EventTiles({ children }: { children: ReactNode }) {
  return <View className="-m-1 flex-row flex-wrap">{children}</View>;
}

// One event as a tile. Blue: picked, or one of yours. `picks` makes it a choice instead of a link.
export function EventTile({
  event,
  on,
  picks = false,
  disabled = false,
  onPress,
}: {
  event: CatalogEvent & Partial<CubemeetEvent>;
  on: boolean;
  picks?: boolean;
  disabled?: boolean;
  // Without it the tile only names the event.
  onPress?: () => void;
}) {
  const spoken = event.name + (picks ? (event.isEnded ? ", finished" : "") : on ? ", yours" : "");
  const shape = disabled
    ? on
      ? "bg-line"
      : "border-[1.5px] border-line"
    : on && !picks
      ? "bg-primary active:bg-primary-pressed"
      : "bg-tint active:bg-line";
  return (
    <View className="w-1/2 p-1">
      <Pressable
        accessibilityRole={picks ? "checkbox" : onPress ? "button" : "text"}
        accessibilityLabel={spoken}
        accessibilityState={picks ? { checked: on, disabled } : undefined}
        disabled={disabled || !onPress}
        onPress={
          picks && onPress
            ? () => {
                feel.tick();
                onPress();
              }
            : onPress
        }
        className={"min-h-[58px] flex-row items-center gap-2 rounded-tile pl-3.5 pr-1 " + shape}
      >
        {picks && !disabled ? <Fill on={on} color={colors.primary} radius={18} /> : null}
        <EventIcon
          code={event.code}
          size={24}
          color={disabled ? colors.tintMid : on ? colors.onPrimary : colors.primary}
          hidden
        />
        <Text
          numberOfLines={2}
          maxFontSizeMultiplier={1.1}
          className={
            "type-label-control flex-1 " +
            (disabled ? "text-muted" : on ? "text-on-primary" : "text-ink")
          }
        >
          {event.name}
        </Text>
      </Pressable>
    </View>
  );
}
