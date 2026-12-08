import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState, type ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { TextField } from "@/components/ui/text-field";

import type { MembershipType } from "./communities-api";
import { memberCountLabel } from "./community-card";
import type { CommunityDetail } from "./community-detail-api";
import { CommunityCover } from "./community-cover";
import { DeleteCommunity } from "./community-delete";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  createCommunity,
  normalizeName,
  updateCommunity,
  validateName,
} from "./community-form-api";

// Same values as the `primary` and `on-primary` tokens in tailwind.config.js and Tailwind
// gray-500 (Ionicons and placeholders need plain color strings).
const PRIMARY = "#2457F5";
const ON_PRIMARY = "#FFFFFF";
const PLACEHOLDER = "#6B7280";

type CommunityFormProps = { mode: "create" } | { mode: "edit"; community: CommunityDetail };

// After a saved edit: back to the detail screen (which reloads when it comes into focus).
function leaveEdit(communityId: string) {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace({ pathname: "/communities/[id]", params: { id: communityId } });
  }
}

export function CommunityForm(props: CommunityFormProps) {
  const editing = props.mode === "edit" ? props.community : null;
  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [type, setType] = useState<MembershipType>(editing?.membershipType ?? "open");
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (saving) return;
    setSaveError(null);
    const nameMessage = validateName(name);
    setNameError(nameMessage);
    if (nameMessage) return;

    const nextName = normalizeName(name);
    const nextDescription = description.trim();

    // Nothing changed: leave without a network call.
    if (
      editing &&
      nextName === editing.name &&
      nextDescription === (editing.description ?? "") &&
      type === editing.membershipType
    ) {
      leaveEdit(editing.id);
      return;
    }

    setSaving(true);
    const result = editing
      ? await updateCommunity(editing.id, nextName, nextDescription, type)
      : await createCommunity(nextName, nextDescription, type);

    if (!result.ok) {
      if (result.field === "name") {
        setNameError(result.message);
      } else {
        setSaveError(result.message);
      }
      setSaving(false);
      return;
    }

    if (editing) {
      leaveEdit(editing.id);
    } else {
      // Replace, so Back from the new community returns to the list and not to this form.
      router.replace({ pathname: "/communities/[id]", params: { id: result.id } });
    }
  }

  return (
    <ScrollView
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
    >
      <View className="w-full max-w-[600px] self-center">
        <PreviewCard
          name={name}
          membershipType={type}
          memberLabel={memberCountLabel(editing ? editing.memberCount : 1)}
        />

        <Section title="Details" hint="How your community looks in the list.">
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
        </Section>

        <Section title="Who can join" hint="You can change this later.">
          <View accessibilityRole="radiogroup" className="flex-row gap-3">
            <JoinTile
              title="Open"
              description="Anyone can join right away."
              icon="enter-outline"
              selected={type === "open"}
              onPress={() => setType("open")}
            />
            <JoinTile
              title="Approval"
              description="People send a request and you approve it."
              icon="shield-checkmark-outline"
              selected={type === "approval"}
              onPress={() => setType("approval")}
            />
          </View>
        </Section>

        <View className="mt-8">
          {saveError ? (
            <View className="mb-3">
              <FormError message={saveError} />
            </View>
          ) : null}
          <Button
            label={editing ? "Save changes" : "Create community"}
            onPress={submit}
            loading={saving}
          />
        </View>
        {editing ? <DeleteCommunity communityId={editing.id} /> : null}
      </View>
    </ScrollView>
  );
}

// A section title (22 px extrabold) with a one-line muted hint, 32 px above it.
function Section({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <View className="mt-8">
      <Text
        accessibilityRole="header"
        className="font-heading-extrabold text-[22px] leading-7 text-ink"
      >
        {title}
      </Text>
      <Text className="mt-1 font-body text-sm text-gray-600">{hint}</Text>
      <View className="mt-4">{children}</View>
    </View>
  );
}

// The same card as the list, built from what is typed. It is a visual only (not a feature), so
// screen readers skip it; the fields say everything it shows.
function PreviewCard({
  name,
  membershipType,
  memberLabel,
}: {
  name: string;
  membershipType: MembershipType;
  memberLabel: string;
}) {
  const typed = normalizeName(name);
  const empty = typed === "";

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="overflow-hidden rounded-[20px] bg-card"
    >
      <CommunityCover name={empty ? "Your community" : typed} membershipType={membershipType} />
      <View className="px-4 pb-4 pt-3">
        <Text
          className={`font-heading-extrabold text-[22px] leading-[28px] ${
            empty ? "text-gray-600" : "text-ink"
          }`}
        >
          {empty ? "Your community" : typed}
        </Text>
        <Text className="mt-1 font-body text-sm text-gray-600">{memberLabel}</Text>
      </View>
    </View>
  );
}

type JoinTileProps = {
  title: string;
  description: string;
  icon: "enter-outline" | "shield-checkmark-outline";
  selected: boolean;
  onPress: () => void;
};

// One of two side-by-side choices. The selected tile has a light blue fill, a 2 px blue ring, a
// solid blue icon and a check mark (so color is never the only signal). The unselected tile has
// a transparent 2 px border, so nothing moves when the choice changes.
function JoinTile({ title, description, icon, selected, onPress }: JoinTileProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, selected }}
      accessibilityLabel={`${title}. ${description}`}
      onPress={onPress}
      className={`flex-1 rounded-2xl border-2 p-3 ${
        selected ? "border-primary bg-primary/10" : "border-transparent bg-card active:bg-primary/5"
      }`}
    >
      <View
        className={`h-10 w-10 items-center justify-center rounded-xl ${
          selected ? "bg-primary" : "bg-primary/10"
        }`}
      >
        <Ionicons name={icon} size={22} color={selected ? ON_PRIMARY : PRIMARY} />
      </View>
      {selected ? (
        <View className="absolute right-2.5 top-2.5 h-6 w-6 items-center justify-center rounded-full bg-primary">
          <Ionicons name="checkmark" size={16} color={ON_PRIMARY} />
        </View>
      ) : null}
      <Text className="mt-3 font-heading-semibold text-lg text-ink">{title}</Text>
      <Text className="mt-1 font-body text-sm text-gray-600">{description}</Text>
    </Pressable>
  );
}
