import { useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { colors } from "@/theme/colors";

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  // Also the accessible name of the field, so it must say what is searched ("Search communities").
  placeholder: string;
  maxLength?: number;
  // The keyboard's search key.
  onSubmit?: () => void;
  // The keyboard opens with the page.
  autoFocus?: boolean;
};

// The one search box of the app: a pale blue pill, a blue ring while it has
// focus, and a clear button while there is text.
export function SearchField({
  value,
  onChangeText,
  placeholder,
  maxLength = 60,
  onSubmit,
  autoFocus = false,
}: SearchFieldProps) {
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);

  return (
    <View
      style={{ borderWidth: 2, borderColor: focused ? colors.primary : "transparent" }}
      className="min-h-[46px] flex-row items-center rounded-full bg-bone pl-3.5"
    >
      <Icon name="search" size={20} color={colors.muted} />
      <TextInput
        ref={inputRef}
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        autoFocus={autoFocus}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={onSubmit}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={maxLength}
        className="ml-2.5 min-h-[42px] flex-1 p-0 font-body-medium text-base text-ink"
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
          <Icon name="close" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
