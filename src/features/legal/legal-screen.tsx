import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { goBackOr, Screen } from "@/components/ui/screen";
import {
  LEGAL_DRAFT_DATE,
  LEGAL_DRAFT_NOTICE,
  type LegalContent,
} from "@/features/legal/legal-content";

// Same value as the `ink` token in tailwind.config.js (Ionicons needs a plain color string).
const INK = "#151A24";

// Shared by the Terms and the Privacy Policy routes, so both read the same way.
export function LegalScreen({ content }: { content: LegalContent }) {
  return (
    <Screen title={content.title} onBack={() => goBackOr("/")}>
      <Text className="mb-4 font-body text-sm text-gray-600">{LEGAL_DRAFT_DATE}</Text>

      <View className="flex-row items-start gap-3 rounded-lg bg-ink/[0.06] px-4 py-3">
        <Ionicons
          name="information-circle-outline"
          size={20}
          color={INK}
          style={{ marginTop: 1 }}
        />
        <Text className="flex-1 font-body text-sm leading-5 text-ink">{LEGAL_DRAFT_NOTICE}</Text>
      </View>

      {content.sections.map((section) => (
        <View key={section.heading}>
          <Text
            accessibilityRole="header"
            className="mb-2 mt-6 font-heading-semibold text-lg text-ink"
          >
            {section.heading}
          </Text>
          {section.paragraphs?.map((paragraph) => (
            <Text key={paragraph} className="mb-3 font-body text-base leading-6 text-ink">
              {paragraph}
            </Text>
          ))}
          {section.bullets?.map((bullet) => (
            <View key={bullet} className="mb-2 flex-row gap-2">
              <Text className="font-body text-base leading-6 text-ink">{"\u2022"}</Text>
              <Text className="flex-1 font-body text-base leading-6 text-ink">{bullet}</Text>
            </View>
          ))}
        </View>
      ))}
    </Screen>
  );
}
