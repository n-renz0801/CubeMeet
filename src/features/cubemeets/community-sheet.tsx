import { Ionicons } from "@expo/vector-icons";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { Sheet } from "@/components/ui/sheet";
import { ErrorBlock, LoadingBlock } from "@/components/ui/state-block";
import { CommunityEmblem } from "@/features/communities/community-emblem";
import { colors } from "@/theme/colors";

import type { OwnedCommunity } from "./cubemeets-api";

// The unselected radio ring: about 3.4 to 1 on white. The selected one also carries a check.
const RING = "#7C8DB5";

// The choice: null means Independent (the default), otherwise a community the person owns. Only
// the owner of a community may attach a Cubemeet to it (decisions section 9).
export type CommunityChoice = { id: string; name: string } | null;
export const DEFAULT_COMMUNITY: CommunityChoice = null;

// How loading the person's communities went.
export type CommunitiesState = "loading" | "ready" | "error";

// What the Community row on Create Cubemeet shows: the value and a detail line.
export function formatCommunity(choice: CommunityChoice): { value: string; detail: string } {
  if (choice === null) return { value: "Independent", detail: "Not part of any community" };
  return { value: choice.name, detail: "Owner" };
}

function memberText(count: number): string {
  return count === 1 ? "1 member" : count + " members";
}

function RadioMark({ selected }: { selected: boolean }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="h-6 w-6 items-center justify-center rounded-full"
      style={{
        borderWidth: 2,
        borderColor: selected ? colors.primary : RING,
        backgroundColor: selected ? colors.primary : "transparent",
      }}
    >
      {selected ? <Ionicons name="checkmark" size={16} color={colors.onPrimary} /> : null}
    </View>
  );
}

// One single-choice row: the mark, optional leading emblem, the text and a line under it. The
// selected row is tinted and its mark is filled with a check (not color alone).
function ChoiceRow({
  selected,
  label,
  accessibilityLabel,
  onPress,
  leading,
  children,
}: {
  selected: boolean;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  leading?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="min-h-[64px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-80"
      style={{ backgroundColor: selected ? colors.surface : undefined }}
    >
      <RadioMark selected={selected} />
      {leading}
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {label}
        </Text>
        {children}
      </View>
    </Pressable>
  );
}

// Where the Cubemeet belongs: Independent (the default) or a community the person owns. Only
// "Confirm community" hands the choice back.
export function CommunitySheet({
  visible,
  initial,
  communities,
  state,
  onRetry,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  initial: CommunityChoice;
  // The communities the person owns, and how loading them went.
  communities: OwnedCommunity[];
  state: CommunitiesState;
  onRetry: () => void;
  onClose: () => void;
  onConfirm: (choice: CommunityChoice) => void;
}) {
  const [choice, setChoice] = useState<CommunityChoice>(initial);

  return (
    <Sheet
      visible={visible}
      title="Community"
      onClose={onClose}
      footer={<Button label="Confirm community" large onPress={() => onConfirm(choice)} />}
    >
      <View accessibilityRole="radiogroup" className="gap-5">
        <Card>
          <ChoiceRow
            selected={choice === null}
            label="Independent"
            accessibilityLabel="Independent, not part of any community"
            onPress={() => setChoice(null)}
          >
            <Text className="font-body text-sm text-gray-600">Not part of any community.</Text>
          </ChoiceRow>
        </Card>

        {state === "loading" ? (
          <LoadingBlock label="Loading your communities" />
        ) : state === "error" ? (
          <ErrorBlock
            title={"Couldn\u2019t load your communities"}
            line="Check your connection. You can still choose Independent."
            onRetry={onRetry}
          />
        ) : communities.length > 0 ? (
          <View>
            <SectionHeading title="Your communities" count={communities.length} />
            <Card>
              {communities.map((community, index) => (
                <View key={community.id}>
                  {index > 0 ? <View className="ml-[52px] h-px bg-ink/10" /> : null}
                  <ChoiceRow
                    selected={choice?.id === community.id}
                    label={community.name}
                    accessibilityLabel={community.name + ", " + memberText(community.memberCount)}
                    onPress={() => setChoice({ id: community.id, name: community.name })}
                    leading={<CommunityEmblem name={community.name} size={44} />}
                  >
                    <Text className="font-body text-sm text-gray-600">
                      {memberText(community.memberCount)}
                    </Text>
                  </ChoiceRow>
                </View>
              ))}
            </Card>
          </View>
        ) : (
          <Text className="px-1 font-body text-base text-gray-600">
            Communities you own show up here.
          </Text>
        )}
      </View>
    </Sheet>
  );
}
