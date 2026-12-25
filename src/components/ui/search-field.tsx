import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { colors } from "@/theme/colors";

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  // Also the accessible name of the field, so it must say what is searched ("Search communities").
  placeholder: string;
  maxLength?: number;
  // The keyboard's search key.
  onSubmit?: () => void;
};

// The one search box of the app: a light gray field, a blue ring while it has
// focus, and a clear button while there is text.
export function SearchField({
  value,
  onChangeText,
  placeholder,
  maxLength = 60,
  onSubmit,
}: SearchFieldProps) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={{ borderWidth: 2, borderColor: focused ? colors.primary : "transparent" }}
      className="min-h-[48px] flex-row items-center rounded-lg bg-ink/[0.06] pl-3"
    >
      <Ionicons name="search" size={20} color={colors.muted} />
      <TextInput
        ref={inputRef}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={maxLength}
        className="ml-2 min-h-[44px] flex-1 p-0 font-body text-base text-ink"
      />
      {value !== "" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => {
            onChangeText("");
            inputRef.current?.focus();
          }}
          className="h-11 w-11 items-center justify-center active:opacity-70"
        >
          <Ionicons name="close-circle" size={20} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
