import { Text, View } from "react-native";

// First visible character of the display name, upper-cased. Array.from keeps an emoji or an
// accented letter in one piece. An empty name shows a question mark.
export function avatarInitial(name: string): string {
  const first = Array.from(name.trim())[0];
  return first ? first.toUpperCase() : "?";
}

// The placeholder avatar: a solid blue rounded square with the person's initial. A picture
// replaces it once profile picture upload exists. It is decorative, because the name is always
// shown as text next to it.
export function Avatar({ name }: { name: string }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-24 w-24 items-center justify-center rounded-[28px] bg-primary"
    >
      {/* Fixed size on purpose: the initial must stay inside the tile at any font scale. */}
      <Text
        allowFontScaling={false}
        className="font-heading text-[44px] leading-[52px] text-on-primary"
      >
        {avatarInitial(name)}
      </Text>
    </View>
  );
}
