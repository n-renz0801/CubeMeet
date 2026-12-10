import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CommunityEmblem } from "@/features/communities/community-emblem";

import { CREATE_PAGE_BG } from "./create-header-backdrop";
import type { OwnedCommunity } from "./cubemeets-api";

// Plain color strings (icons and styles need them). Same family as the other Create sheets.
const PRIMARY = "#2457F5";
const NAVY = "#1B3FB8";
const INK_BLUE = "#0B1F66";
const TRACK_FILL = "#E3EAFB";
const TAG_FILL = "#F5F7FF";
const TAG_BORDER = "#C3CDEE";
// The unselected radio ring: about 3.4 to 1 on white, so the mark is visible without color alone
// (the selected one also carries a check).
const RING = "#7C8DB5";
const CARD_SHADOW = {
  boxShadow: "0px 6px 16px rgba(11, 31, 102, 0.08)",
  borderCurve: "continuous",
} as const;
// Corner scale, owner rule 9 Dec 2026: sheet 28, cards 16, nested shapes 10, tiles 12.
const SHEET_RADIUS = 28;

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
        borderColor: selected ? PRIMARY : RING,
        backgroundColor: selected ? PRIMARY : "transparent",
      }}
    >
      {selected ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
    </View>
  );
}

// One single-choice row: the mark, optional leading emblem, the text, optional role tag. The
// selected row is tinted and its mark is filled with a check (not color alone).
function ChoiceRow({
  selected,
  label,
  accessibilityLabel,
  onPress,
  leading,
  children,
  tag,
}: {
  selected: boolean;
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
  leading?: ReactNode;
  children: ReactNode;
  tag?: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      className="min-h-[64px] flex-row items-center gap-3 px-4 py-2.5 active:opacity-80"
      style={{ backgroundColor: selected ? TRACK_FILL : undefined }}
    >
      <RadioMark selected={selected} />
      {leading}
      <View className="flex-1">
        <Text numberOfLines={1} className="font-body-medium text-base text-ink">
          {label}
        </Text>
        {children}
      </View>
      {tag ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="rounded-full px-2.5 py-1"
          style={{ backgroundColor: TAG_FILL, borderWidth: 1, borderColor: TAG_BORDER }}
        >
          <Text className="font-body-medium text-xs" style={{ color: NAVY }}>
            {tag}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

// Screen 04b of Phase 5: Community, as a modal bottom sheet over Create Cubemeet (owner picture
// p5-04b, 9 Dec 2026, session 47). Single choice: "Independent" first and the default, then the
// person's communities. The sheet keeps the choice when closed; only "Confirm community" hands it
// to the Community row. No search (working choice, not confirmed). Shell: local state only.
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
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [choice, setChoice] = useState<CommunityChoice>(initial);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: "rgba(11, 31, 102, 0.5)" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close community"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View pointerEvents="box-none" style={{ flex: 1, justifyContent: "flex-end" }}>
          <View
            style={{
              backgroundColor: CREATE_PAGE_BG,
              borderTopLeftRadius: SHEET_RADIUS,
              borderTopRightRadius: SHEET_RADIUS,
              paddingBottom: Math.max(insets.bottom, 12) + 8,
              width: "100%",
              maxWidth: 460,
              alignSelf: "center",
            }}
          >
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mb-3 mt-2 h-1.5 w-10 self-center rounded-full bg-ink/20"
            />
            <View className="flex-row items-center justify-between px-4 pb-1">
              <Text
                accessibilityRole="header"
                className="font-heading-extrabold text-[22px] text-ink"
              >
                Community
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                className="h-11 w-11 items-center justify-center rounded-full bg-primary/10 active:bg-primary/20"
              >
                <Ionicons name="close" size={22} color={NAVY} />
              </Pressable>
            </View>
            <Text className="px-4 pb-3 font-body text-sm text-gray-600">
              Choose where this Cubemeet belongs. You can change it later.
            </Text>

            <ScrollView
              style={{ maxHeight: height * 0.6 }}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
            >
              <View accessibilityRole="radiogroup">
                <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
                  <ChoiceRow
                    selected={choice === null}
                    label="Independent"
                    accessibilityLabel="Independent, not part of any community"
                    onPress={() => setChoice(null)}
                  >
                    <Text numberOfLines={1} className="font-body text-sm text-gray-600">
                      Not part of any community.
                    </Text>
                  </ChoiceRow>
                </View>

                {state === "loading" ? (
                  <View
                    style={CARD_SHADOW}
                    className="mt-5 items-center rounded-2xl bg-card px-4 py-6"
                  >
                    <ActivityIndicator color={PRIMARY} />
                    <Text className="mt-3 font-body text-sm text-gray-600">
                      Loading your communities
                    </Text>
                  </View>
                ) : state === "error" ? (
                  <View
                    style={CARD_SHADOW}
                    className="mt-5 items-center rounded-2xl bg-card px-4 py-6"
                  >
                    <Text
                      accessibilityRole="header"
                      className="font-heading-extrabold text-lg"
                      style={{ color: INK_BLUE }}
                    >
                      {"Couldn\u2019t load your communities"}
                    </Text>
                    <Text className="mt-1 text-center font-body text-sm text-gray-600">
                      Check your connection. You can still choose Independent.
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Try again"
                      onPress={onRetry}
                      className="mt-3 min-h-11 items-center justify-center rounded-full bg-primary/10 px-5 active:bg-primary/20"
                    >
                      <Text className="font-body-medium text-sm text-primary">Try again</Text>
                    </Pressable>
                  </View>
                ) : communities.length > 0 ? (
                  <>
                    <View className="mb-2 mt-5 flex-row items-center gap-2 px-1">
                      <Text
                        accessibilityRole="header"
                        className="font-heading-extrabold text-lg text-ink"
                      >
                        Your communities
                      </Text>
                      <View className="rounded-full bg-primary/10 px-2 py-0.5">
                        <Text className="font-body-medium text-sm" style={{ color: NAVY }}>
                          {communities.length}
                        </Text>
                      </View>
                    </View>
                    <View style={CARD_SHADOW} className="overflow-hidden rounded-2xl bg-card">
                      {communities.map((community, index) => (
                        <View key={community.id}>
                          {index > 0 ? <View className="ml-[52px] h-px bg-ink/10" /> : null}
                          <ChoiceRow
                            selected={choice?.id === community.id}
                            label={community.name}
                            accessibilityLabel={
                              community.name +
                              ", " +
                              "Owner" +
                              ", " +
                              memberText(community.memberCount)
                            }
                            onPress={() => setChoice({ id: community.id, name: community.name })}
                            leading={<CommunityEmblem name={community.name} size={44} />}
                            tag="Owner"
                          >
                            <Text numberOfLines={1} className="font-body text-sm text-gray-600">
                              {memberText(community.memberCount)}
                            </Text>
                          </ChoiceRow>
                        </View>
                      ))}
                    </View>
                  </>
                ) : (
                  <View
                    style={CARD_SHADOW}
                    className="mt-5 items-center rounded-2xl bg-card px-4 py-6"
                  >
                    <View
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                      className="h-14 w-14 items-center justify-center rounded-xl bg-primary/10"
                    >
                      <MaterialCommunityIcons name="account-group-outline" size={30} color={NAVY} />
                    </View>
                    <Text
                      accessibilityRole="header"
                      className="mt-3 font-heading-extrabold text-lg"
                      style={{ color: INK_BLUE }}
                    >
                      No communities yet
                    </Text>
                    <Text className="mt-1 text-center font-body text-sm text-gray-600">
                      Communities you own show up here. This Cubemeet will be independent.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            <View className="px-4 pt-4">
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm community"
                onPress={() => onConfirm(choice)}
                style={{ borderRadius: 999, overflow: "hidden" }}
                className="active:opacity-90"
              >
                <LinearGradient
                  colors={[NAVY, "#2F5FE0"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{ minHeight: 52, alignItems: "center", justifyContent: "center" }}
                >
                  <Text className="font-body-medium text-base" style={{ color: "#FFFFFF" }}>
                    Confirm community
                  </Text>
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
