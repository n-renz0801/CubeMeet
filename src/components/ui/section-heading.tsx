import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { AnyIcon, type AnyIconName } from "@/components/ui/any-icon";
import { Icon } from "@/components/ui/icon";
import { colors } from "@/theme/colors";
import { TABULAR } from "@/theme/tabular";

type SectionHeadingProps = {
  // Only on screens that are not rebuilt yet.
  icon?: AnyIconName;
  title: string;
  count?: number;
  // A quiet line under the title.
  detail?: string;
  // The title opens a page with all of it: an arrow stands behind it.
  onPress?: () => void;
  // One quiet text action at the right end, for example "Change".
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
  // Anything else at the right end (a menu button).
  right?: ReactNode;
};

// The heading above a card, the same on every screen.
export function SectionHeading({
  icon,
  title,
  count,
  detail,
  onPress,
  action,
  right,
}: SectionHeadingProps) {
  const spoken = count === undefined ? title : title + ", " + count;
  const alone = count === undefined && !onPress;
  const heading = (
    <>
      {icon ? <AnyIcon name={icon} size={20} color={colors.ink} /> : null}
      <Text
        accessibilityRole={onPress ? undefined : "header"}
        accessibilityLabel={spoken}
        numberOfLines={2}
        // Alone it takes the whole line: Android measures the tight letters a little too narrow and
        // would drop the last word.
        className={"type-heading-section text-ink " + (alone ? "flex-1" : "shrink")}
      >
        {title}
      </Text>
      {count !== undefined ? (
        <Text
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="type-label-control text-muted"
          style={TABULAR}
        >
          {count.toLocaleString("en-US")}
        </Text>
      ) : null}
    </>
  );

  return (
    <View className="mb-2">
      <View className="min-h-[32px] flex-row items-center gap-2">
        {onPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={spoken}
            onPress={onPress}
            className="min-h-[44px] shrink flex-row items-center gap-1.5 active:opacity-70"
          >
            {heading}
            <Icon name="next" size={17} color={colors.primary} />
          </Pressable>
        ) : (
          heading
        )}
        {alone ? null : <View className="flex-1" />}
        {action ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={action.accessibilityLabel ?? action.label}
            onPress={action.onPress}
            className="min-h-[44px] justify-center pl-2 active:opacity-70"
          >
            <Text className="type-label-control text-primary">{action.label}</Text>
          </Pressable>
        ) : null}
        {right}
      </View>
      {detail ? <Text className="type-body-small text-muted">{detail}</Text> : null}
    </View>
  );
}
