import { Text, View } from "react-native";

import { goBackOr } from "@/components/ui/go-back";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { Toolbar } from "@/components/ui/toolbar";
import { LEGAL_DRAFT_NOTICE, type LegalContent } from "@/features/legal/legal-content";

// The Terms and the Privacy Policy read the same way.
export function LegalScreen({ content }: { content: LegalContent }) {
  return (
    <Page toolbar={<Toolbar title={content.title} onBack={() => goBackOr("/")} />}>
      <View className="gap-7">
        {/* Until the texts are reviewed (open item 13). */}
        <Note text={LEGAL_DRAFT_NOTICE} />
        {content.sections.map((section) => (
          <View key={section.heading} className="gap-2.5">
            <Text accessibilityRole="header" className="type-heading-section text-ink">
              {section.heading}
            </Text>
            {section.paragraphs?.map((paragraph) => (
              <Text key={paragraph} className="type-body-regular text-neutral">
                {paragraph}
              </Text>
            ))}
            {section.bullets?.map((bullet) => (
              <View key={bullet} className="flex-row gap-2">
                <Text
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                  className="type-body-regular text-neutral"
                >
                  {"\u2022"}
                </Text>
                <Text className="type-body-regular flex-1 text-neutral">{bullet}</Text>
              </View>
            ))}
          </View>
        ))}
      </View>
    </Page>
  );
}
