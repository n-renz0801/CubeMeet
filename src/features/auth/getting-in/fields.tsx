import { useState, type ReactNode, type Ref } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";

import { Icon } from "@/components/ui/icon";
import { MAX_FONT, type Layout } from "@/features/auth/getting-in/layout";
import { colors } from "@/theme/colors";

type InputProps = Omit<TextInputProps, "style" | "className"> & { ref?: Ref<TextInput> };

// The label and the words under it. A tap on either opens the keyboard, because the box is the target.
function FieldInput({
  label,
  layout,
  lead,
  room = 0,
  ...input
}: InputProps & { label: string; layout: Layout; lead?: string; room?: number }) {
  const line = Math.round(22 * layout.font);
  return (
    <View className="flex-1">
      <Text
        aria-hidden
        importantForAccessibility="no"
        maxFontSizeMultiplier={MAX_FONT}
        numberOfLines={1}
        className="type-label-caption text-muted"
      >
        {label}
      </Text>
      <View className="flex-row" style={{ paddingRight: room }}>
        {lead ? (
          <Text
            aria-hidden
            importantForAccessibility="no"
            maxFontSizeMultiplier={MAX_FONT}
            className="type-body-input text-muted"
          >
            {lead}
          </Text>
        ) : null}
        <TextInput
          {...input}
          accessibilityLabel={label}
          maxFontSizeMultiplier={MAX_FONT}
          selectionColor={colors.primary}
          underlineColorAndroid="transparent"
          className="type-body-input min-w-0 flex-1 text-ink"
          // The whole box takes the tap: the input reaches over its label and to the lower edge.
          style={{
            height: line + 28,
            marginTop: -22,
            marginBottom: -6,
            paddingTop: 22,
            paddingBottom: 6,
            paddingHorizontal: 0,
            includeFontPadding: false,
            textAlignVertical: "center",
          }}
        />
      </View>
    </View>
  );
}

// The one field of a step.
export function BadgeField({
  layout,
  bad = false,
  mark,
  ...input
}: InputProps & {
  label: string;
  layout: Layout;
  bad?: boolean;
  lead?: string;
  // At the right: free, taken, or looking.
  mark?: ReactNode;
}) {
  return (
    <View
      className={
        "flex-row items-center rounded-tile border-2 bg-card px-3.5 " +
        (bad ? "border-error" : "border-primary")
      }
      style={{ height: layout.field }}
    >
      <FieldInput layout={layout} room={mark ? 28 : 0} {...input} />
      {mark ? <View className="absolute right-3.5">{mark}</View> : null}
    </View>
  );
}

// Two fields that belong together, in one box with a line between them. The second one is a password.
export function JoinedFields({
  layout,
  bad = false,
  first,
  password,
}: {
  layout: Layout;
  bad?: boolean;
  first: InputProps & { label: string };
  password: InputProps & { label: string };
}) {
  const [seen, setSeen] = useState(false);
  return (
    <View
      className={
        "rounded-tile bg-surface " + (bad ? "border-2 border-error" : "border border-line")
      }
      style={{ paddingHorizontal: bad ? 13 : 14, height: layout.row * 2 }}
    >
      <View className="flex-1 flex-row items-center border-b border-line">
        <FieldInput layout={layout} {...first} />
      </View>
      <View className="flex-1 flex-row items-center">
        <FieldInput
          layout={layout}
          room={40}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={!seen}
          {...password}
        />
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: seen }}
          accessibilityLabel="Show password"
          onPress={() => setSeen(!seen)}
          className="absolute -right-2.5 h-11 w-11 items-center justify-center rounded-full active:bg-tint"
        >
          <Icon name="eye" size={20} color={seen ? colors.off : colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}
