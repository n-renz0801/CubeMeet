import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, TextInput, View } from "react-native";

// Same value as the `ink` token in tailwind.config.js and Tailwind gray-600
// (Ionicons and the placeholder need plain color strings).
const INK = "#151A24";
const GRAY_600 = "#4B5563";

type SearchFieldProps = {
  value: string;
  onChangeText: (text: string) => void;
  // Also the accessible name of the field, so it must say what is searched ("Search communities").
  placeholder: string;
  maxLength?: number;
};

// A single-line search box: white with the visible gray border of the other text fields, a
// search icon on the left and a clear button on the right while there is text.
export function SearchField({ value, onChangeText, placeholder, maxLength }: SearchFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View
      className={`h-12 flex-row items-center rounded-lg bg-card ${
        focused ? "border-2 border-primary px-[11px]" : "border border-gray-500 px-3"
      }`}
    >
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Ionicons name="search-outline" size={22} color={GRAY_600} />
      </View>
      <TextInput
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={GRAY_600}
        maxLength={maxLength}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="ml-2 h-full flex-1 py-0 font-body text-base text-ink"
      />
      {value !== "" ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          className="-mr-2 h-11 w-11 items-center justify-center"
        >
          <Ionicons name="close" size={22} color={INK} />
        </Pressable>
      ) : null}
    </View>
  );
}
