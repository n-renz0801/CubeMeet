import { useState, type ReactNode, type Ref } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";
import { Icon } from "@/components/ui/icon";
import { colors } from "@/theme/colors";

type TextFieldProps = Omit<TextInputProps, "style" | "secureTextEntry"> & {
  label: string;
  // Shown in red with an alert icon. Wins over `success` and `hint`.
  error?: string | null;
  // Red border with no message line, for when something else on the screen says what is wrong
  // (for example the password checklist). Never use it alone for a problem nothing else explains.
  invalid?: boolean;
  // Shown in green, with a check in the field (for example "kuya_cube is free").
  success?: string | null;
  // Neutral helper text under the field (for example the password rules).
  hint?: string | null;
  // Short text on the right under the field, for example a character count ("4/40").
  counter?: string | null;
  isPassword?: boolean;
  inputRef?: Ref<TextInput>;
};

export function TextField({
  label,
  error,
  invalid = false,
  success,
  hint,
  counter,
  isPassword = false,
  inputRef,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const hasError = Boolean(error) || invalid;
  const hasSuccess = Boolean(success);
  const disabled = inputProps.editable === false;
  const multiline = Boolean(inputProps.multiline);

  // The thicker edge takes its half pixel from the padding, so the words stay where they are.
  let edge = { borderWidth: 1.5, borderColor: colors.off, paddingHorizontal: 14.5 };
  if (focused) edge = { borderWidth: 2, borderColor: colors.primary, paddingHorizontal: 14 };
  else if (hasError) edge = { ...edge, borderColor: colors.error };
  else if (hasSuccess) edge = { ...edge, borderColor: colors.success };
  else if (disabled) edge = { ...edge, borderColor: colors.tint };

  let message: ReactNode = null;
  if (error) {
    message = (
      <View className="flex-row items-start gap-1.5">
        <View className="mt-px">
          <Icon name="alert" size={18} color={colors.error} />
        </View>
        <Text className="type-body-small flex-1 text-error">{error}</Text>
      </View>
    );
  } else if (success) {
    message = (
      <Text accessibilityLiveRegion="polite" className="type-body-small text-success">
        {success}
      </Text>
    );
  } else if (hint) {
    message = <Text className="type-body-small text-muted">{hint}</Text>;
  }

  return (
    <View>
      <Text className="type-label-control mb-2 text-ink">{label}</Text>
      <View
        style={edge}
        className={
          "flex-row gap-2.5 rounded-tile " +
          (multiline ? "min-h-[116px] items-start " : "min-h-[56px] items-center ") +
          (disabled ? "bg-tint" : "bg-card")
        }
      >
        <TextInput
          {...inputProps}
          ref={inputRef}
          accessibilityLabel={label}
          placeholderTextColor={colors.faint}
          secureTextEntry={isPassword && !revealed}
          textAlignVertical={multiline ? "top" : undefined}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className={
            "flex-1 font-body-medium text-base " +
            (multiline ? "min-h-[112px] py-4 " : "min-h-[52px] py-0 ") +
            (disabled ? "text-muted" : "text-ink")
          }
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            onPress={() => setRevealed((value) => !value)}
            className="-mr-2.5 h-11 w-11 items-center justify-center active:opacity-70"
          >
            <Icon name="eye" size={22} color={revealed ? colors.primary : colors.muted} />
          </Pressable>
        ) : hasSuccess && !hasError && !focused ? (
          <Icon name="check" size={20} color={colors.success} />
        ) : null}
      </View>
      {message || counter ? (
        <View className="mt-2 flex-row items-start justify-between gap-3">
          <View className="flex-1">{message}</View>
          {counter ? <Text className="type-body-small text-muted">{counter}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}
