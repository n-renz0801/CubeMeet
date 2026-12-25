import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode, type Ref } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";

// Same values as the `ink`, `error` and `success` tokens in tailwind.config.js
// (Ionicons needs plain color strings).
const INK = "#151A24";
const ERROR = "#C62828";
const SUCCESS = "#17803D";

type TextFieldProps = Omit<TextInputProps, "style" | "secureTextEntry"> & {
  label: string;
  // Shown in red with an alert icon. Wins over `success` and `hint`.
  error?: string | null;
  // Red border with no message line, for when something else on the screen says what is wrong
  // (for example the password checklist). Never use it alone for a problem nothing else explains.
  invalid?: boolean;
  // Shown in green with a check icon (for example "kuya_cube is free").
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

  let borderClass = "border border-gray-500 px-3";
  if (focused) {
    borderClass = "border-2 border-primary px-[11px]";
  } else if (hasError) {
    borderClass = "border-2 border-error px-[11px]";
  } else if (hasSuccess) {
    borderClass = "border-2 border-success px-[11px]";
  }

  let message: ReactNode = null;
  if (error) {
    message = (
      <View className="flex-row items-start gap-1.5">
        <Ionicons name="alert-circle-outline" size={16} color={ERROR} style={{ marginTop: 2 }} />
        <Text className="flex-1 font-body text-sm text-error">{error}</Text>
      </View>
    );
  } else if (success) {
    message = (
      <View accessibilityLiveRegion="polite" className="flex-row items-start gap-1.5">
        <Ionicons
          name="checkmark-circle-outline"
          size={16}
          color={SUCCESS}
          style={{ marginTop: 2 }}
        />
        <Text className="flex-1 font-body-medium text-sm text-success">{success}</Text>
      </View>
    );
  } else if (hint) {
    message = <Text className="font-body text-sm text-gray-600">{hint}</Text>;
  }

  return (
    <View>
      <Text className="mb-1 font-body-medium text-sm text-ink">{label}</Text>
      <View
        className={`flex-row rounded-lg bg-card ${
          multiline ? "min-h-[112px] items-start" : "min-h-[48px] items-center"
        } ${borderClass} ${disabled ? "opacity-60" : ""}`}
      >
        <TextInput
          {...inputProps}
          ref={inputRef}
          accessibilityLabel={label}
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
            multiline
              ? "min-h-[108px] flex-1 py-3 font-body text-base text-ink"
              : "min-h-[44px] flex-1 py-0 font-body text-base text-ink"
          }
        />
        {isPassword ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? "Hide password" : "Show password"}
            onPress={() => setRevealed((value) => !value)}
            className="-mr-2 h-11 w-11 items-center justify-center"
          >
            <Ionicons name={revealed ? "eye-off-outline" : "eye-outline"} size={22} color={INK} />
          </Pressable>
        ) : null}
      </View>
      {message || counter ? (
        <View className="mt-1.5 flex-row items-start justify-between gap-3">
          <View className="flex-1">{message}</View>
          {counter ? <Text className="font-body text-sm text-gray-600">{counter}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}
