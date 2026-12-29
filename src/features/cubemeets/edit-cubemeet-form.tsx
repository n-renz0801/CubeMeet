import { useRef, useState } from "react";
import { type TextInput, View } from "react-native";

import { ListRow } from "@/components/ui/list-row";
import { Note } from "@/components/ui/note";
import { Page } from "@/components/ui/page";
import { RoundButton } from "@/components/ui/round-button";
import { goBackOr } from "@/components/ui/screen";
import { TextField } from "@/components/ui/text-field";
import { Toolbar } from "@/components/ui/toolbar";
import { useDiscardGuard } from "@/components/ui/use-discard-guard";

import { CommunitySheet, formatCommunity } from "./community-sheet";
import { updateCubemeet, type CubemeetRecord } from "./cubemeets-api";
import { DatesSheet } from "./dates-sheet";
import { NAME_MAX, TEXT_MAX } from "./details-step";
import { formatLocation, LocationSheet } from "./location-sheet";
import { useCubemeetForm, useOwnedCommunities } from "./use-cubemeet-form";
import { shortWhen } from "./when-text";

// Changes the details of a Cubemeet that is not finished: the check saves and goes back. Leaving with
// changes asks first.
export function EditCubemeetForm({
  cubemeet,
  isCreator,
}: {
  cubemeet: CubemeetRecord;
  // An organizer who is not the creator can change everything except the community.
  isCreator: boolean;
}) {
  const form = useCubemeetForm(cubemeet, []);
  const { values, set } = form;
  const owned = useOwnedCommunities();
  const [open, setOpen] = useState<"location" | "dates" | "community" | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const aboutRef = useRef<TextInput>(null);
  const back = () => goBackOr({ pathname: "/cubemeet", params: { id: cubemeet.id } });
  const close = () => setOpen(null);

  const { leave, dialog } = useDiscardGuard({
    changed: form.hasUnsaved,
    busy: saving,
    message: "Your changes are not saved yet.",
  });

  async function save() {
    if (saving || !form.checkName()) return;
    if (!form.hasUnsaved) {
      back();
      return;
    }
    setSaving(true);
    setError(null);
    const { name, description, location, dates, community } = values;
    const result = await updateCubemeet({
      id: cubemeet.id,
      name,
      description,
      location,
      dates,
      communityId: community?.id ?? null,
    });
    if (result.ok) {
      leave(back);
      return;
    }
    setSaving(false);
    setError(result.message);
  }

  return (
    <Page
      toolbar={
        <Toolbar
          title="Edit Cubemeet"
          onClose={back}
          right={
            <RoundButton
              icon="check"
              kind="main"
              label="Save"
              loading={saving}
              onPress={() => void save()}
            />
          }
        />
      }
    >
      <View className="gap-6">
        {error ? <Note kind="problem" text={error} /> : null}
        <TextField
          label="Name"
          value={values.name}
          onChangeText={(name) => set({ name })}
          maxLength={NAME_MAX}
          autoCapitalize="words"
          returnKeyType="next"
          onSubmitEditing={() => aboutRef.current?.focus()}
          error={form.nameError}
        />
        <TextField
          label="About"
          inputRef={aboutRef}
          value={values.description}
          onChangeText={(description) => set({ description })}
          maxLength={TEXT_MAX}
          multiline
        />
        <View>
          <ListRow
            icon="meets"
            title="Date"
            value={shortWhen(values.dates, values.location) ?? "None"}
            onPress={() => setOpen("dates")}
          />
          <ListRow
            icon="pin"
            title="Place"
            value={values.location.type === "none" ? "None" : formatLocation(values.location)}
            onPress={() => setOpen("location")}
          />
          <ListRow
            icon="people"
            title="Community"
            value={values.community === null ? "None" : formatCommunity(values.community).value}
            detail={isCreator ? undefined : "Only the creator can change this"}
            onPress={isCreator ? () => setOpen("community") : undefined}
            last
          />
        </View>
      </View>

      <LocationSheet
        visible={open === "location"}
        initial={values.location}
        onClose={close}
        onConfirm={(location) => {
          set({ location });
          close();
        }}
      />
      <DatesSheet
        visible={open === "dates"}
        initial={values.dates}
        onClose={close}
        onConfirm={(dates) => {
          set({ dates });
          close();
        }}
      />
      <CommunitySheet
        visible={open === "community"}
        initial={values.community}
        communities={owned.items}
        state={owned.state}
        onRetry={owned.retry}
        onClose={close}
        onConfirm={(community) => {
          set({ community });
          close();
        }}
      />
      {dialog}
    </Page>
  );
}
