import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { colors } from "@/theme/colors";

// A quiet tile that opens something. What lies on it stays outside the button, so a switch on it works
// by itself.
export function Tile({
  label,
  className,
  onPress,
  children,
}: {
  // Spoken: everything the tile says.
  label: string;
  className: string;
  onPress?: () => void;
  children: ReactNode;
}) {
  return (
    <View className={"overflow-hidden rounded-card bg-tint " + className}>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          className="absolute bottom-0 left-0 right-0 top-0 active:bg-line"
        />
      ) : null}
      {children}
    </View>
  );
}

export type TileAction = {
  icon: IconName;
  label: string;
  onPress: () => void;
  right?: ReactNode;
  danger?: boolean;
  // Off for a row that acts at once instead of opening something. The red one never has it.
  arrow?: boolean;
  // Shows a spinner at the right and ignores presses.
  loading?: boolean;
};

// A row of a tile that holds a list of actions. The dangerous one is red and stands last.
export function TileRow({
  icon,
  label,
  onPress,
  right,
  danger = false,
  arrow = !danger,
  loading = false,
  last,
}: TileAction & { last: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading }}
      onPress={loading ? undefined : onPress}
      className="min-h-[60px] flex-row items-center gap-3.5 pl-4 pr-3.5 active:bg-line"
    >
      <Icon name={icon} size={26} color={danger ? colors.error : colors.primary} />
      <Text className={"type-body-name flex-1 " + (danger ? "text-error" : "text-ink")}>
        {label}
      </Text>
      {right}
      {loading ? (
        <Spinner size={20} color={danger ? colors.error : colors.primary} />
      ) : arrow ? (
        <Icon name="next" size={17} color={colors.primary} />
      ) : null}
      {last ? null : <View className="absolute bottom-0 left-14 right-3.5 h-px bg-line" />}
    </Pressable>
  );
}
