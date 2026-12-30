import { useRef, useState } from "react";
import { type TextInput, View } from "react-native";

import { ListRow } from "@/components/ui/list-row";
import { TextField } from "@/components/ui/text-field";

import { CommunitySheet } from "./community-sheet";
import { DatesSheet } from "./dates-sheet";
import { KindTiles } from "./kind-tiles";
import { formatLocation, LocationSheet } from "./location-sheet";
import { isPrivateWith, useOwnedCommunities, type CubemeetForm } from "./use-cubemeet-form";
import { shortWhen } from "./when-text";

const NAME_MAX = 100;
const TEXT_MAX = 500;

// What a Cubemeet is: name, kind, about, date, place, community and who can see it. The first step of making one, and the
// whole of editing one.
export function DetailsStep({
  form,
  canChangeKind = true,
  canChangeCommunity = true,
}: {
  form: CubemeetForm;
  // Not after the start.
  canChangeKind?: boolean;
  // Only the creator can move a published Cubemeet to another community.
  canChangeCommunity?: boolean;
}) {
  const { values, set } = form;
  const owned = useOwnedCommunities();
  const [open, setOpen] = useState<"location" | "dates" | "community" | null>(null);
  const aboutRef = useRef<TextInput>(null);
  const close = () => setOpen(null);
  // Then the community decides, and the switch is on and fixed.
  const inPrivate = values.community?.isPrivate === true;

  return (
    <>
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
      {canChangeKind ? <KindTiles value={values.kind} onChange={(kind) => set({ kind })} /> : null}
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
          value={values.community?.name ?? "None"}
          detail={canChangeCommunity ? undefined : "Only the creator can change this"}
          onPress={canChangeCommunity ? () => setOpen("community") : undefined}
        />
        <ListRow
          icon="lock"
          title="Private"
          detail={inPrivate ? "Everyone in the community" : "Only people with the link"}
          on={isPrivateWith(values)}
          disabled={inPrivate}
          onPress={() => set({ ownPrivate: !values.ownPrivate })}
          last
        />
      </View>

      <DatesSheet
        visible={open === "dates"}
        initial={values.dates}
        onClose={close}
        onConfirm={(dates) => {
          set({ dates });
          close();
        }}
      />
      <LocationSheet
        visible={open === "location"}
        initial={values.location}
        onClose={close}
        onConfirm={(location) => {
          set({ location });
          close();
        }}
      />
      <CommunitySheet
        visible={open === "community"}
        chosen={values.community}
        communities={owned.items}
        state={owned.state}
        onRetry={owned.retry}
        onClose={close}
        onChoose={(community) => {
          set({ community });
          close();
        }}
      />
    </>
  );
}
