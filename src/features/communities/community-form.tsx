import { router } from "expo-router";
import { useRef, useState } from "react";
import { TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { goBackOr, Screen } from "@/components/ui/screen";
import { SectionHeading } from "@/components/ui/section-heading";
import { TextField } from "@/components/ui/text-field";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";
import { colors } from "@/theme/colors";

import type { MembershipType } from "./communities-api";
import type { CommunityDetail } from "./community-detail-api";
import {
  DESCRIPTION_MAX,
  NAME_MAX,
  createCommunity,
  normalizeName,
  updateCommunity,
  validateName,
} from "./community-form-api";
import { RadioCard } from "./radio-card";

// Creates a community, or changes the details of one its owner already has.
export function CommunityForm({ community = null }: { community?: CommunityDetail | null }) {
  const [name, setName] = useState(community?.name ?? "");
  const [description, setDescription] = useState(community?.description ?? "");
  const [type, setType] = useState<MembershipType>(community?.membershipType ?? "open");
  const [nameError, setNameError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const descriptionRef = useRef<TextInput>(null);

  function goBack() {
    goBackOr(
      community ? { pathname: "/communities/[id]", params: { id: community.id } } : "/communities",
    );
  }

  const nextName = normalizeName(name);
  const nextDescription = description.trim();
  const changed =
    nextName !== (community?.name ?? "") ||
    nextDescription !== (community?.description ?? "") ||
    type !== (community?.membershipType ?? "open");
  const { leave, dialog } = useDiscardGuard({
    changed,
    busy: saving,
    ...(community
      ? null
      : {
          title: "Leave without creating?",
          message: "This community is not created yet, and what you typed is not kept.",
          confirmLabel: "Leave",
        }),
  });

  async function save() {
    if (saving) return;
    setSaveError(null);
    const nameMessage = validateName(name);
    setNameError(nameMessage);
    if (nameMessage) return;

    // Nothing changed: leave without a network call.
    if (community && !changed) {
      goBack();
      return;
    }

    setSaving(true);
    const result = community
      ? await updateCommunity(community.id, nextName, nextDescription, type)
      : await createCommunity(nextName, nextDescription, type);
    if (!result.ok) {
      if (result.field === "name") setNameError(result.message);
      else setSaveError(result.message);
      setSaving(false);
      return;
    }
    if (community) leave(goBack);
    // Replace, so Back from the new community returns to the list and not to this form.
    else {
      leave(() => router.replace({ pathname: "/communities/[id]", params: { id: result.id } }));
    }
  }

  return (
    <Screen
      title={community ? "Edit community" : "Create community"}
      onBack={goBack}
      footer={
        <View className="gap-2">
          {saveError ? <FormError message={saveError} /> : null}
          <Button
            label={community ? "Save changes" : "Create community"}
            large
            loading={saving}
            onPress={() => void save()}
          />
        </View>
      }
    >
      <View className="gap-6">
        <Card padded>
          <View className="gap-4">
            <TextField
              label="Name"
              value={name}
              onChangeText={(value) => {
                setName(value);
                setNameError(null);
              }}
              maxLength={NAME_MAX}
              counter={name.length + "/" + NAME_MAX}
              error={nameError}
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="next"
              onSubmitEditing={() => descriptionRef.current?.focus()}
            />
            <TextField
              label="Description (optional)"
              inputRef={descriptionRef}
              value={description}
              onChangeText={setDescription}
              maxLength={DESCRIPTION_MAX}
              counter={description.length + "/" + DESCRIPTION_MAX}
              placeholder="Say what the community is about"
              placeholderTextColor={colors.muted}
              multiline
              autoCapitalize="sentences"
            />
          </View>
        </Card>

        <View>
          <SectionHeading icon="lock-open" title="Who can join" />
          <Card padded>
            <View accessibilityRole="radiogroup" className="gap-2">
              <RadioCard
                title="Open"
                description={
                  community?.membershipType === "approval"
                    ? "Anyone can join. Switching to this accepts all pending requests at once."
                    : "Anyone can join."
                }
                selected={type === "open"}
                onPress={() => setType("open")}
              />
              <RadioCard
                title="Approval"
                description="You approve each request."
                selected={type === "approval"}
                onPress={() => setType("approval")}
              />
            </View>
          </Card>
        </View>
      </View>
      {dialog}
    </Screen>
  );
}
