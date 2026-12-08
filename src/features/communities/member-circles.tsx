import { Text, View } from "react-native";

// Same values as the `primary` token and a light blue tint of it (needs plain strings for the
// background style), and Tailwind gray-200 for the "+n" circle.
const TINT = "#DCE9FF";
const COUNT_BG = "#E5E7EB";

const CIRCLE = 56;
const OVERLAP = 20;

// Up to two letters: the first letter of the first word and of the last word ("Renz Dela Cruz"
// gives "RC"). One word gives one letter. Array.from keeps an emoji or accented letter whole.
export function memberInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  const first = Array.from(words[0])[0] ?? "?";
  if (words.length === 1) return first.toUpperCase();
  const last = Array.from(words[words.length - 1])[0] ?? "";
  return (first + last).toUpperCase();
}

type MemberCirclesProps = {
  // Display names of the first members, owner first. Only the first two are drawn.
  names: string[];
  // All members of the community.
  total: number;
};

// At most two member circles, then one gray "+n" circle where n is the number of members not
// shown (128 members give "+126", 3 give "+1", one or two give no "+n"). Decorative: the card
// already says the member count in words.
export function MemberCircles({ names, total }: MemberCirclesProps) {
  const shown = names.slice(0, 2);
  const extra = Math.max(0, total - shown.length);
  if (shown.length === 0 && extra === 0) return null;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="flex-row"
    >
      {shown.map((name, index) => (
        <View
          key={index}
          className="items-center justify-center rounded-full border-[3px] border-card"
          style={{
            width: CIRCLE,
            height: CIRCLE,
            backgroundColor: TINT,
            marginLeft: index === 0 ? 0 : -OVERLAP,
            zIndex: 3 - index,
          }}
        >
          {/* Fixed size on purpose: the letters must stay inside the circle at any font scale. */}
          <Text allowFontScaling={false} className="font-body-semibold text-lg text-primary">
            {memberInitials(name)}
          </Text>
        </View>
      ))}
      {extra > 0 ? (
        <View
          className="items-center justify-center rounded-full border-[3px] border-card px-1"
          style={{
            width: CIRCLE,
            height: CIRCLE,
            backgroundColor: COUNT_BG,
            marginLeft: shown.length === 0 ? 0 : -OVERLAP,
            zIndex: 0,
          }}
        >
          <Text
            allowFontScaling={false}
            numberOfLines={1}
            adjustsFontSizeToFit
            className="font-body-semibold text-base text-gray-600"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {"+" + extra.toLocaleString("en-US")}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
