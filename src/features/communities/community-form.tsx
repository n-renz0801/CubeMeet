import { router } from "expo-router";
import { useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";

import { Button } from "@/components/ui/button";
import { goBackOr } from "@/components/ui/go-back";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { SectionHeading } from "@/components/ui/section-heading";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TextField } from "@/components/ui/text-field";
import { Toolbar } from "@/components/ui/toolbar";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";
import { feel } from "@/lib/feel";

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

const WHO_CAN_JOIN = [
  { key: "open", label: "Anyone" },
  { key: "approval", label: "Ask first" },
  { key: "private", label: "Private" },
] as const;

// Makes a community, or changes the name and the text of one its owner already has. Who can join is
// chosen here only while making it; later Manage has it.
export function CommunityForm({ community = null }: { community?: CommunityDetail | null }) {
  const [name, setName] = useState(community?.name ?? "");
  const [about, setAbout] = useState(community?.description ?? "");
  const [type, setType] = useState<MembershipType>(community?.membershipType ?? "open");
  const [nameError, setNameError] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const aboutRef = useRef<TextInput>(null);

  const back = () =>
    goBackOr(
      community ? { pathname: "/community-manage", params: { id: community.id } } : "/communities",
    );

  const nextName = normalizeName(name);
  const nextAbout = about.trim();
  const changed =
    nextName !== (community?.name ?? "") ||
    nextAbout !== (community?.description ?? "") ||
    type !== (community?.membershipType ?? "open");
  const { leave, dialog } = useDiscardGuard({
    changed,
    busy: saving,
    ...(community
      ? null
      : {
          title: "Leave without creating?",
          message: "What you typed is not kept.",
          confirmLabel: "Leave",
        }),
  });

  async function save() {
    if (saving) return;
    setProblem(null);
    const nameMessage = validateName(name);
    setNameError(nameMessage);
    if (nameMessage) return;

    // Nothing changed: leave without a network call.
    if (community && !changed) {
      back();
      return;
    }

    setSaving(true);
    const result = community
      ? await updateCommunity(community.id, nextName, nextAbout, type)
      : await createCommunity(nextName, nextAbout, type);
    if (!result.ok) {
      if (result.field === "name") setNameError(result.message);
      else setProblem(result.message);
      setSaving(false);
      return;
    }
    feel.done();
    if (community) leave(back);
    // Replace, so Back from the new community returns to the list and not to this form.
    else {
      leave(() =>
        router.replace({
          pathname: "/communities/[id]",
          params: { id: result.id, ...(type === "private" ? { created: "1" } : {}) },
        }),
      );
    }
  }

  return (
    <Page
      arrives="afterLoading"
      toolbar={
        <Toolbar
          title={community ? "Edit community" : "New community"}
          onClose={back}
          right={
            community ? (
              <RoundButton
                icon="check"
                kind="main"
                label="Save"
                loading={saving}
                onPress={() => void save()}
              />
            ) : undefined
          }
        />
      }
      footer={
        community ? undefined : (
          <Button label="Create community" large loading={saving} onPress={() => void save()} />
        )
      }
    >
      <View className="gap-5">
        {problem !== null ? <Note kind="problem" text={problem} /> : null}
        <TextField
          label="Name"
          value={name}
          onChangeText={(value) => {
            setName(value);
            setNameError(null);
          }}
          maxLength={NAME_MAX}
          error={nameError}
          autoCapitalize="words"
          autoCorrect={false}
          returnKeyType="next"
          onSubmitEditing={() => aboutRef.current?.focus()}
        />
        <TextField
          label="About"
          inputRef={aboutRef}
          value={about}
          onChangeText={setAbout}
          maxLength={DESCRIPTION_MAX}
          multiline
        />
        {community ? null : (
          <View>
            <SectionHeading title="Who can join" />
            <SegmentedControl
              options={WHO_CAN_JOIN}
              value={type}
              onChange={setType}
              disabled={saving}
            />
            {type === "private" ? (
              <Text className="type-body-small pt-2.5 text-muted">
                Only people with the link can see and join it.
              </Text>
            ) : null}
          </View>
        )}
      </View>
      {dialog}
    </Page>
  );
}
