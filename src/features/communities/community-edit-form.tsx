import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";

import type { MembershipType } from "./communities-api";
import type { CommunityDetail } from "./community-detail-api";
import { DeleteCommunity } from "./community-delete";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  normalizeName,
  updateCommunity,
  validateName,
} from "./community-form-api";

// Same values as the `primary`, `ink` tokens in tailwind.config.js and Tailwind gray-500
// (icons and placeholders need plain color strings).
const PRIMARY = "#2457F5";
const INK = "#151A24";
const PLACEHOLDER = "#6B7280";

// After a saved edit: back to the community page (which reloads when it comes into focus).
function leaveEdit(communityId: string) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace({ pathname: "/communities/[id]", params: { id: communityId } });
  }
}

// The grouped form of picture p3e-04: Details, Who can join, Save changes, Ownership, and the
// Delete community button set apart at the bottom.
export function EditCommunityForm({ community }: { community: CommunityDetail }) {
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description ?? "");
  const [type, setType] = useState<MembershipType>(community.membershipType);
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (saving) return;
    setSaveError(null);
    const nameMessage = validateName(name);
    setNameError(nameMessage);
    if (nameMessage) return;

    const nextName = normalizeName(name);
    const nextDescription = description.trim();

    // Nothing changed: leave without a network call.
    if (
      nextName === community.name &&
      nextDescription === (community.description ?? "") &&
      type === community.membershipType
    ) {
      leaveEdit(community.id);
      return;
    }

    setSaving(true);
    const result = await updateCommunity(community.id, nextName, nextDescription, type);
    if (!result.ok) {
      if (result.field === "name") {
        setNameError(result.message);
      } else {
        setSaveError(result.message);
      }
      setSaving(false);
      return;
    }
    leaveEdit(community.id);
  }

  return (
    <View>
      <GroupTitle
        first
        title="Details"
        icon={<Ionicons name="id-card-outline" size={22} color={PRIMARY} />}
      />
      <View className="rounded-2xl bg-card p-4">
        <TextField
          label="Name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setNameError(null);
          }}
          maxLength={NAME_MAX}
          counter={`${name.length}/${NAME_MAX}`}
          error={nameError}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
        />
        <View className="mt-4">
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
            maxLength={DESCRIPTION_MAX}
            counter={`${description.length}/${DESCRIPTION_MAX}`}
            placeholder="Say what the community is about"
            placeholderTextColor={PLACEHOLDER}
            multiline
            autoCapitalize="sentences"
          />
        </View>
      </View>

      <GroupTitle
        title="Who can join"
        icon={<Ionicons name="lock-open-outline" size={22} color={PRIMARY} />}
      />
      <View accessibilityRole="radiogroup" className="gap-2 rounded-2xl bg-card p-4">
        <JoinChoice
          title="Open"
          description="Anyone can join."
          selected={type === "open"}
          onPress={() => setType("open")}
        />
        <JoinChoice
          title="Approval"
          description="You approve each request."
          selected={type === "approval"}
          onPress={() => setType("approval")}
        />
      </View>

      <View className="mt-3">
        {saveError ? (
          <View className="mb-3">
            <FormError message={saveError} />
          </View>
        ) : null}
        <Button label="Save changes" onPress={() => void save()} loading={saving} large />
      </View>

      <GroupTitle
        title="Ownership"
        icon={<MaterialCommunityIcons name="crown-outline" size={22} color={PRIMARY} />}
      />
      <View className="overflow-hidden rounded-2xl bg-card">
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({ pathname: "/transfer-ownership", params: { id: community.id } })
          }
          accessibilityLabel="Transfer ownership. The new owner has to accept."
          className="min-h-[64px] flex-row items-center px-4 py-3 active:bg-ink/5"
        >
          <View className="flex-1">
            <Text className="font-body-medium text-base text-ink">Transfer ownership</Text>
            <Text className="mt-0.5 font-body text-[15px] leading-5 text-gray-600">
              The new owner has to accept.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={22} color={INK} />
        </Pressable>
      </View>

      <DeleteCommunity communityId={community.id} />
    </View>
  );
}

// A group heading: one small blue icon and an 18 px extrabold title.
function GroupTitle({
  title,
  icon,
  first = false,
}: {
  title: string;
  icon: ReactNode;
  first?: boolean;
}) {
  return (
    <View className={`mb-3 flex-row items-center gap-2 px-1 ${first ? "" : "mt-6"}`}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {icon}
      </View>
      <Text
        accessibilityRole="header"
        className="font-heading-extrabold text-[18px] leading-6 text-ink"
      >
        {title}
      </Text>
    </View>
  );
}

type JoinChoiceProps = {
  title: string;
  description: string;
  selected: boolean;
  onPress: () => void;
};

// One of two stacked radio cards. The selected card has a light blue fill, a 2 px blue border and
// a filled radio dot (so color is never the only signal). The other card has a transparent 2 px
// border, so nothing moves when the choice changes.
function JoinChoice({ title, description, selected, onPress }: JoinChoiceProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, selected }}
      accessibilityLabel={`${title}. ${description}`}
      onPress={onPress}
      className={`min-h-[64px] flex-row items-center rounded-xl border-2 px-4 py-3 ${
        selected
          ? "border-primary bg-primary/10"
          : "border-transparent bg-surface active:bg-primary/5"
      }`}
    >
      <Ionicons
        name={selected ? "radio-button-on" : "radio-button-off"}
        size={24}
        color={selected ? PRIMARY : INK}
      />
      <View className="ml-3 flex-1">
        <Text className="font-body-medium text-[17px] leading-6 text-ink">{title}</Text>
        <Text className="font-body text-[15px] leading-5 text-gray-600">{description}</Text>
      </View>
    </Pressable>
  );
}
