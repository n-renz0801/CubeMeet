import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Icon, type IconName } from "@/components/ui/icon";
import { SwitchTrack } from "@/components/ui/switch";
import { feel } from "@/lib/feel";
import { colors } from "@/theme/colors";

type ListRowProps = {
  title: string;
  detail?: string;
  // At the left: one of our icons, or a picture 44 wide (an Avatar).
  icon?: IconName;
  picture?: ReactNode;
  // Or a drawing as wide as an icon (an event).
  symbol?: ReactNode;
  // Under the detail (the events of a person).
  below?: ReactNode;
  // A word at the right: a tag ("Owner") or the value behind the row ("Open").
  value?: string;
  // For news. true: not seen yet, on pale blue with a dot. false: seen, so its title is quiet.
  fresh?: boolean;
  // Controls at the right. Then only the part left of them opens something.
  right?: ReactNode;
  // Makes the row a switch: a tap anywhere turns it on or off.
  on?: boolean;
  onPress?: () => void;
  // The arrow that says a tap opens something. Off for a row that chooses.
  arrow?: boolean;
  // danger: red, for the last row of a list.
  tone?: "default" | "danger";
  disabled?: boolean;
  // No line under the last row.
  last?: boolean;
  // Instead of title, detail and value.
  accessibilityLabel?: string;
};

// A row that stands on the white page, without a card. The line under it starts at the text, and the
// pressed color reaches a little past both ends.
export function ListRow({
  title,
  detail,
  icon,
  picture,
  symbol,
  below,
  value,
  fresh,
  right,
  on,
  onPress,
  arrow = true,
  tone = "default",
  disabled = false,
  last = false,
  accessibilityLabel = [title, detail, value].filter(Boolean).join(", "),
}: ListRowProps) {
  const danger = tone === "danger";
  const isSwitch = on !== undefined;
  const hasRight = right !== undefined && right !== null;
  // A short title ("Date") keeps its place beside a long value; a short value (a time) keeps its own.
  const longValue = value !== undefined && value.length > 10;
  const lineStart = icon || symbol ? 42 : picture ? 58 : 0;

  const main = (
    <>
      {icon ? (
        <View className="w-7 items-center">
          <Icon name={icon} size={24} color={danger ? colors.error : colors.primary} />
        </View>
      ) : null}
      {symbol ? <View className="w-7 items-center">{symbol}</View> : null}
      {picture}
      <View
        className={"gap-0.5 " + (longValue ? "grow" : "flex-1")}
        style={longValue && { maxWidth: "60%" }}
      >
        <Text
          numberOfLines={2}
          className={
            fresh === false
              ? "type-body-regular text-neutral"
              : "type-body-name " + (danger ? "text-error" : "text-ink")
          }
        >
          {title}
        </Text>
        {detail ? <Text className="type-body-small text-muted">{detail}</Text> : null}
        {below}
      </View>
      {fresh && !hasRight ? <View className="-mr-1 h-2.5 w-2.5 rounded-full bg-primary" /> : null}
      {value ? (
        <Text
          numberOfLines={1}
          className={
            "type-label-control " +
            (fresh ? "text-primary" : "text-muted") +
            (longValue ? " shrink" : "")
          }
        >
          {value}
        </Text>
      ) : null}
      {isSwitch ? <SwitchTrack on={on} locked={disabled} /> : null}
      {onPress && arrow && !isSwitch && !hasRight ? (
        <Icon name="next" size={17} color={danger ? colors.error : colors.primary} />
      ) : null}
    </>
  );
  // The pale blue already sets a new one apart.
  const line =
    last || fresh ? null : (
      <View
        pointerEvents="none"
        className="absolute bottom-0 right-0 h-px bg-line"
        style={{ left: lineStart }}
      />
    );
  const inner = "min-h-[68px] flex-1 flex-row items-center gap-3.5 py-3";

  return (
    <View className="flex-row items-center gap-2.5">
      {fresh ? (
        <View
          pointerEvents="none"
          className="absolute bottom-0.5 top-0.5 rounded-tile bg-tint"
          style={{ left: -14, right: -14 }}
        />
      ) : null}
      {onPress ? (
        <Pressable
          accessibilityRole={isSwitch ? "switch" : "button"}
          accessibilityLabel={accessibilityLabel}
          accessibilityState={isSwitch ? { checked: on, disabled } : { disabled }}
          aria-checked={isSwitch ? on : undefined}
          disabled={disabled}
          onPress={() => {
            if (isSwitch) feel.tick();
            onPress();
          }}
          className="flex-1"
        >
          {({ pressed }) => (
            <View className={inner}>
              {pressed ? (
                <View
                  className={
                    "absolute rounded-tile " +
                    (fresh ? "bottom-0.5 top-0.5 bg-bone" : "bottom-0 top-0 bg-tint")
                  }
                  style={{ left: -14, right: hasRight ? 0 : -14 }}
                />
              ) : null}
              {main}
            </View>
          )}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={accessibilityLabel} className={inner}>
          {main}
        </View>
      )}
      {right}
      {line}
    </View>
  );
}
