import { Ionicons } from "@expo/vector-icons";
import { useState, type Ref } from "react";
import { Pressable, Text, TextInput, View, type TextInputProps } from "react-native";

// Same values as the `ink` and `error` tokens in tailwind.config.js
// (Ionicons needs plain color strings).
const INK = "#151A24";
const ERROR = "#C62828";

type TextFieldProps = Omit<TextInputProps, "style" | "secureTextEntry"> & {
  label: string;
  error?: string | null;
  isPassword?: boolean;
  inputRef?: Ref<TextInput>;
};

export function TextField({
  label,
  error,
  isPassword = false,
  inputRef,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const hasError = Boolean(error);
  const disabled = inputProps.editable === false;

  let borderClass = "border border-gray-500 px-3";
  if (focused) {
    borderClass = "border-2 border-primary px-[11px]";
  } else if (hasError) {
    borderClass = "border-2 border-error px-[11px]";
  }

  return (
    <View>
      <Text className="mb-1 font-body-medium text-sm text-ink">{label}</Text>
      <View
        className={`h-12 flex-row items-center rounded-lg bg-card ${borderClass} ${
          disabled ? "opacity-60" : ""
        }`}
      >
        <TextInput
          {...inputProps}
          ref={inputRef}
          accessibilityLabel={label}
          secureTextEntry={isPassword && !revealed}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className="h-full flex-1 py-0 font-body text-base text-ink"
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
      {error ? (
        <View className="mt-1.5 flex-row items-start gap-1.5">
          <Ionicons name="alert-circle-outline" size={16} color={ERROR} style={{ marginTop: 2 }} />
          <Text className="flex-1 font-body text-sm text-error">{error}</Text>
        </View>
      ) : null}
    </View>
  );
}
