import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";

import { CARD_SHADOW } from "@/components/ui/card-shadow";

const NAVY = "#1B3FB8";

const COPY = {
  events: {
    title: "Add events after you create it",
    body: "Events, such as 3x3 or 2x2, are added once the Cubemeet is created. Open it and use the Events section.",
  },
  rounds: {
    title: "Rounds are coming later",
    body: "Rounds belong to events, so there is nothing to set up yet. They will be added in a later update.",
  },
} as const;

// Steps 2 and 3 of the creation flow (Events, Rounds). Events are added on the Events screen once
// the Cubemeet exists (Phase 7 slice 7a); Rounds come in slice 7b. Until then each is a
// quiet placeholder with a short note; the screen's Continue button moves on. The step design is
// Claude's proposal (session 43) and is not confirmed by the owner.
export function ComingLaterStep({ kind }: { kind: "events" | "rounds" }) {
  const copy = COPY[kind];
  return (
    <View className="w-full max-w-[420px] self-center px-4 pb-2">
      <View style={CARD_SHADOW} className="mt-6 items-center rounded-2xl bg-card px-4 py-8">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="h-14 w-14 items-center justify-center rounded-[12px] bg-primary/10"
        >
          <Ionicons name="hourglass-outline" size={28} color={NAVY} />
        </View>
        <Text accessibilityRole="header" className="mt-4 font-heading-extrabold text-lg text-ink">
          {copy.title}
        </Text>
        <Text className="mt-1 text-center font-body text-base text-gray-600">{copy.body}</Text>
      </View>
    </View>
  );
}
