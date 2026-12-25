import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { colors } from "@/theme/colors";

import { CARD_SHADOW } from "./card-shadow";

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  // Also the accessible name of the field, so it must say what is searched ("Search communities").
  placeholder: string;
  maxLength?: number;
  // The keyboard's search key.
  onSubmit?: () => void;
};

// The one search box of the app: a white field with the card shadow, a blue ring while it has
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
      style={[
        CARD_SHADOW,
        { borderWidth: 2, borderColor: focused ? colors.primary : "transparent" },
      ]}
      className="h-[50px] flex-row items-center rounded-[10px] bg-card pl-3"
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
        className="ml-2 h-12 flex-1 p-0 font-body text-base text-ink"
      />
      {value !== "" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => {
            onChangeText("");
            inputRef.current?.focus();
          }}
          className="h-11 w-11 items-center justify-center"
        >
          <Ionicons name="close-circle" size={20} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
