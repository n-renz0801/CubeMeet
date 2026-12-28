import { Children, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { AnyIcon, type AnyIconName } from "@/components/ui/any-icon";
import { Icon } from "@/components/ui/icon";
import { Spinner } from "@/components/ui/spinner";
import { SwitchTrack } from "@/components/ui/switch";
import { colors } from "@/theme/colors";

// A quiet card of rows. The lines between the rows start at the label.
export function SettingsGroup({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);

  return (
    <View className="overflow-hidden rounded-card bg-tint">
      {items.map((item, index) => (
        <View key={index}>
          {index > 0 ? <View className="ml-[54px] mr-4 h-px bg-line" /> : null}
          {item}
        </View>
      ))}
    </View>
  );
}

type SettingsRowProps = {
  icon: AnyIconName;
  label: string;
  onPress: () => void;
  // A word before the arrow: what is chosen now.
  value?: string;
  // Makes the row a switch: a tap anywhere turns it on or off.
  on?: boolean;
  // The icon on the right. By default the arrow of a row that opens a screen; null for none.
  trailing?: AnyIconName | null;
  // danger: red, for the one destructive row, which is the last.
  tone?: "default" | "danger";
  // Shows a spinner on the right and ignores presses.
  loading?: boolean;
  // Only for a row that opens a section below it: announced as expanded or collapsed.
  expanded?: boolean;
};

export function SettingsRow({
  icon,
  label,
  onPress,
  value,
  on,
  trailing = "next",
  tone = "default",
  loading = false,
  expanded,
}: SettingsRowProps) {
  const danger = tone === "danger";
  const isSwitch = on !== undefined;
  const tint = danger ? colors.error : colors.primary;

  let end: ReactNode = null;
  if (loading) end = <Spinner size={20} color={tint} />;
  else if (isSwitch) end = <SwitchTrack on={on} />;
  else if (trailing === "next") end = <Icon name="next" size={18} color={tint} />;
  else if (trailing) end = <AnyIcon name={trailing} size={20} color={tint} />;

  return (
    <Pressable
      accessibilityRole={isSwitch ? "switch" : "button"}
      accessibilityLabel={value ? label + ", " + value : label}
      accessibilityState={isSwitch ? { busy: loading, checked: on } : { busy: loading, expanded }}
      onPress={loading ? undefined : onPress}
      className="min-h-[58px] flex-row items-center gap-3.5 px-4 py-2 active:bg-bone"
    >
      {/* The icons only repeat the label, so screen readers skip them. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="w-6 items-center"
      >
        <AnyIcon name={icon} size={24} color={tint} />
      </View>
      <Text className={"type-body-name flex-1 " + (danger ? "text-error" : "text-ink")}>
        {label}
      </Text>
      {value ? <Text className="type-label-control text-muted">{value}</Text> : null}
      {end}
    </Pressable>
  );
}
