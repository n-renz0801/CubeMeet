import { Linking, Pressable, Text, View } from "react-native";

import { goBackOr } from "@/components/ui/go-back";
import { Page } from "@/components/ui/page";
import { Toolbar } from "@/components/ui/toolbar";
import type { LegalContent } from "@/features/legal/legal-content";

// The Terms, the Privacy Policy and the Licenses read the same way.
export function LegalScreen({ content }: { content: LegalContent }) {
  return (
    <Page toolbar={<Toolbar title={content.title} onBack={() => goBackOr("/")} />}>
      <View className="gap-7">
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
            {section.links?.map(({ label, url }) => (
              <Pressable
                key={url}
                accessibilityRole="link"
                onPress={() => void Linking.openURL(url).catch(() => undefined)}
                className="min-h-11 justify-center self-start active:opacity-60"
              >
                <Text className="type-label-control text-primary">{label}</Text>
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </Page>
  );
}
